import { NextRequest } from "next/server";

import { requireUser } from "@/lib/backend/auth";
import { getClientErrorMessage, getErrorStatus } from "@/lib/backend/errors";
import { fail, ok } from "@/lib/backend/http";
import {
  listFoodOrdersVisibleTo,
  placeOrder,
} from "@/lib/backend/food-order-service";

export async function GET(request: NextRequest) {
  try {
    const user = requireUser(request);
    const orders = listFoodOrdersVisibleTo(user);
    return ok({ orders });
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = requireUser(request);
    if (user.role !== "member") {
      return fail(403, "Only member accounts can place orders");
    }
    const body = (await request.json()) as {
      lines?: { menuItemId?: string; quantity?: number }[];
      simulatePaymentFailure?: boolean;
    };
    if (!body.lines || !Array.isArray(body.lines)) {
      return fail(400, "lines array is required");
    }
    const lines = body.lines.map((line) => ({
      menuItemId: line.menuItemId ?? "",
      quantity: Number(line.quantity ?? 0),
    }));
    const order = placeOrder({
      customerUserId: user.id,
      lines,
      simulatePaymentFailure: Boolean(body.simulatePaymentFailure),
    });
    return ok(order, { status: 201 });
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}
