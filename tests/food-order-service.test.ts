import { beforeEach, describe, expect, it } from "vitest";

import {
  applyFoodOrderAction,
  listFoodOrdersVisibleTo,
  placeOrder,
} from "@/lib/backend/food-order-service";
import { __resetFoodStoreForTests, db } from "@/lib/backend/store";
import type { User } from "@/lib/backend/types";

const member: User = {
  id: "member-1",
  email: "member@example.local",
  displayName: "Member",
  role: "member",
};
const kitchen: User = {
  id: "kitchen-1",
  email: "kitchen@example.local",
  displayName: "Kitchen",
  role: "kitchen",
};
const driver: User = {
  id: "driver-1",
  email: "driver@example.local",
  displayName: "Driver",
  role: "driver",
};
const admin: User = {
  id: "admin-1",
  email: "admin@example.local",
  displayName: "Admin",
  role: "admin",
};

describe("placeOrder", () => {
  beforeEach(() => {
    __resetFoodStoreForTests();
  });

  it("creates a preparing order and decrements stock", () => {
    const order = placeOrder({
      customerUserId: member.id,
      lines: [{ menuItemId: "mi-burger", quantity: 2 }],
    });
    expect(order.status).toBe("preparing");
    expect(order.subtotalCents).toBe(1798);
    const burger = db.getMenuItemById("mi-burger");
    expect(burger?.stockRemaining).toBe(38);
  });

  it("rejects simulated payment failure", () => {
    expect(() =>
      placeOrder({
        customerUserId: member.id,
        lines: [{ menuItemId: "mi-burger", quantity: 1 }],
        simulatePaymentFailure: true,
      }),
    ).toThrowError(/Payment declined/);
    expect(db.listFoodOrders().length).toBe(0);
  });

  it("rejects unknown menu items", () => {
    expect(() =>
      placeOrder({
        customerUserId: member.id,
        lines: [{ menuItemId: "missing", quantity: 1 }],
      }),
    ).toThrowError(/Unknown menu item/);
  });
});

describe("applyFoodOrderAction", () => {
  beforeEach(() => {
    __resetFoodStoreForTests();
  });

  it("runs kitchen then driver workflow", () => {
    const created = placeOrder({
      customerUserId: member.id,
      lines: [{ menuItemId: "mi-fries", quantity: 1 }],
    });
    const ready = applyFoodOrderAction(kitchen, created.id, "mark_ready");
    expect(ready.status).toBe("ready");
    const out = applyFoodOrderAction(driver, created.id, "start_delivery");
    expect(out.status).toBe("out_for_delivery");
    expect(out.driverUserId).toBe(driver.id);
    const done = applyFoodOrderAction(driver, created.id, "mark_delivered");
    expect(done.status).toBe("delivered");
  });

  it("blocks driver completing another drivers delivery", () => {
    const created = placeOrder({
      customerUserId: member.id,
      lines: [{ menuItemId: "mi-drink", quantity: 1 }],
    });
    applyFoodOrderAction(kitchen, created.id, "mark_ready");
    applyFoodOrderAction(driver, created.id, "start_delivery");
    const otherDriver: User = { ...driver, id: "driver-x" };
    expect(() => applyFoodOrderAction(otherDriver, created.id, "mark_delivered")).toThrowError(
      /another driver/,
    );
  });
});

describe("listFoodOrdersVisibleTo", () => {
  beforeEach(() => {
    __resetFoodStoreForTests();
  });

  it("scopes member to own orders", () => {
    placeOrder({
      customerUserId: member.id,
      lines: [{ menuItemId: "mi-burger", quantity: 1 }],
    });
    const visible = listFoodOrdersVisibleTo(member);
    expect(visible).toHaveLength(1);
    expect(visible[0]?.customerUserId).toBe(member.id);
  });

  it("lets admin see all orders", () => {
    placeOrder({
      customerUserId: member.id,
      lines: [{ menuItemId: "mi-burger", quantity: 1 }],
    });
    expect(listFoodOrdersVisibleTo(admin).length).toBe(1);
  });
});
