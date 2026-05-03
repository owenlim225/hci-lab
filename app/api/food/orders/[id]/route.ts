import { NextRequest } from "next/server";

import { requireUser } from "@/lib/backend/auth";
import { getClientErrorMessage, getErrorStatus } from "@/lib/backend/errors";
import { fail, ok } from "@/lib/backend/http";
import {
  applyFoodOrderAction,
  getFoodOrderForUser,
  type FoodOrderAction,
} from "@/lib/backend/food-order-service";

const isAction = (value: string): value is FoodOrderAction =>
  value === "mark_ready" || value === "start_delivery" || value === "mark_delivered";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = requireUser(request);
    const { id } = await context.params;
    const order = getFoodOrderForUser(user, id);
    return ok(order);
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = requireUser(request);
    const { id } = await context.params;
    const body = (await request.json()) as { action?: string };
    const action = body.action ?? "";
    if (!isAction(action)) {
      return fail(400, "action must be mark_ready, start_delivery, or mark_delivered");
    }
    const updated = applyFoodOrderAction(user, id, action);
    return ok(updated);
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}
