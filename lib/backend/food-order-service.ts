import { AppError } from "@/lib/backend/errors";
import { db } from "@/lib/backend/store";
import { FoodOrder, FoodOrderStatus, OrderLine, User, UserRole } from "@/lib/backend/types";

const nowIso = () => new Date().toISOString();

export type FoodOrderAction = "mark_ready" | "start_delivery" | "mark_delivered";

export interface PlaceOrderLineInput {
  menuItemId: string;
  quantity: number;
}

export interface PlaceOrderInput {
  customerUserId: string;
  lines: PlaceOrderLineInput[];
  simulatePaymentFailure?: boolean;
}

function totalQuantityPerItem(lines: PlaceOrderLineInput[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of lines) {
    const trimmedId = line.menuItemId.trim();
    const qty = line.quantity;
    if (!trimmedId || !Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      throw new AppError("Each line needs a menuItemId and a positive integer quantity", 400);
    }
    map.set(trimmedId, (map.get(trimmedId) ?? 0) + qty);
  }
  return map;
}

export function placeOrder(input: PlaceOrderInput): FoodOrder {
  if (input.simulatePaymentFailure) {
    throw new AppError("Payment declined (simulated)", 400);
  }

  if (!input.lines.length) {
    throw new AppError("Cart is empty", 400);
  }

  const totals = totalQuantityPerItem(input.lines);

  const lines: OrderLine[] = [];
  let subtotal = 0;

  for (const [menuItemId, quantity] of totals) {
    const item = db.getMenuItemById(menuItemId);
    if (!item) {
      throw new AppError(`Unknown menu item: ${menuItemId}`, 400);
    }
    if (item.stockRemaining < quantity) {
      throw new AppError(`Insufficient stock for ${item.name}`, 409);
    }
    const lineTotal = item.unitPriceCents * quantity;
    subtotal += lineTotal;
    lines.push({
      menuItemId,
      nameSnapshot: item.name,
      quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: lineTotal,
    });
  }

  for (const [menuItemId, quantity] of totals) {
    const ok = db.tryDecrementStock(menuItemId, quantity);
    if (!ok) {
      throw new AppError("Inventory changed while placing order; try again", 409);
    }
  }

  const id = db.nextFoodOrderId();
  const order: FoodOrder = {
    id,
    customerUserId: input.customerUserId,
    lines,
    subtotalCents: subtotal,
    status: "preparing",
    driverUserId: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  return db.createFoodOrder(order);
}

function canAct(role: UserRole, action: FoodOrderAction): boolean {
  if (action === "mark_ready") {
    return role === "kitchen" || role === "admin";
  }
  if (action === "start_delivery" || action === "mark_delivered") {
    return role === "driver" || role === "admin";
  }
  return false;
}

function nextStatus(current: FoodOrderStatus, action: FoodOrderAction): FoodOrderStatus {
  if (action === "mark_ready") {
    if (current !== "preparing") {
      throw new AppError("Only preparing orders can be marked ready", 400);
    }
    return "ready";
  }
  if (action === "start_delivery") {
    if (current !== "ready") {
      throw new AppError("Only ready orders can start delivery", 400);
    }
    return "out_for_delivery";
  }
  if (action === "mark_delivered") {
    if (current !== "out_for_delivery") {
      throw new AppError("Only in-flight orders can be completed", 400);
    }
    return "delivered";
  }
  throw new AppError("Unsupported action", 400);
}

export function applyFoodOrderAction(requester: User, orderId: string, action: FoodOrderAction): FoodOrder {
  if (!canAct(requester.role, action)) {
    throw new AppError("You cannot perform this action", 403);
  }

  const existing = db.getFoodOrderById(orderId);
  if (!existing) {
    throw new AppError("Order not found", 404);
  }

  const status = nextStatus(existing.status, action);

  if (action === "mark_delivered" && requester.role === "driver") {
    if (existing.driverUserId !== requester.id) {
      throw new AppError("This delivery is assigned to another driver", 403);
    }
  }

  let driverUserId = existing.driverUserId;
  if (action === "start_delivery") {
    driverUserId = requester.id;
  }

  const updated = db.updateFoodOrder(orderId, {
    status,
    driverUserId,
  });
  if (!updated) {
    throw new AppError("Order not found", 404);
  }
  return updated;
}

export function listFoodOrdersVisibleTo(user: User): FoodOrder[] {
  const all = db.listFoodOrders();
  if (user.role === "admin") {
    return all;
  }
  if (user.role === "member") {
    return all.filter((o) => o.customerUserId === user.id);
  }
  if (user.role === "kitchen") {
    return all.filter((o) => o.status === "preparing" || o.status === "ready");
  }
  if (user.role === "driver") {
    return all.filter(
      (o) =>
        o.status === "ready" ||
        (o.status === "out_for_delivery" && o.driverUserId === user.id),
    );
  }
  return [];
}

export function getFoodOrderForUser(user: User, orderId: string): FoodOrder {
  const order = db.getFoodOrderById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  if (user.role === "admin" || user.role === "kitchen") {
    return order;
  }
  if (user.role === "member" && order.customerUserId === user.id) {
    return order;
  }
  if (user.role === "driver") {
    const visible =
      order.status === "ready" ||
      (order.status === "out_for_delivery" && order.driverUserId === user.id);
    if (visible) {
      return order;
    }
  }
  throw new AppError("Order not found", 404);
}

export function foodSalesReport(): {
  deliveredOrders: number;
  revenueCents: number;
  unitsSold: Record<string, number>;
  inventorySnapshot: { id: string; name: string; stockRemaining: number }[];
} {
  const orders = db.listFoodOrders().filter((o) => o.status === "delivered");
  let revenueCents = 0;
  const unitsSold: Record<string, number> = {};
  for (const order of orders) {
    revenueCents += order.subtotalCents;
    for (const line of order.lines) {
      unitsSold[line.menuItemId] = (unitsSold[line.menuItemId] ?? 0) + line.quantity;
    }
  }
  const inventorySnapshot = db.listAllMenuItems().map((m) => ({
    id: m.id,
    name: m.name,
    stockRemaining: m.stockRemaining,
  }));
  return {
    deliveredOrders: orders.length,
    revenueCents,
    unitsSold,
    inventorySnapshot,
  };
}
