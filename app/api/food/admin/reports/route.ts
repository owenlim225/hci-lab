import { NextRequest } from "next/server";

import { requireAdmin, requireUser } from "@/lib/backend/auth";
import { getClientErrorMessage, getErrorStatus } from "@/lib/backend/errors";
import { fail, ok } from "@/lib/backend/http";
import { foodSalesReport } from "@/lib/backend/food-order-service";

export async function GET(request: NextRequest) {
  try {
    const user = requireUser(request);
    requireAdmin(user);
    return ok(foodSalesReport());
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}
