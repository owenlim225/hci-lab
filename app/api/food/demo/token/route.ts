import { NextRequest } from "next/server";

import { buildAuthHeaderValue } from "@/lib/backend/auth";
import { getClientErrorMessage, getErrorStatus } from "@/lib/backend/errors";
import { isFoodDemoAuthEnabled } from "@/lib/backend/food-demo";
import { fail, ok } from "@/lib/backend/http";
import { db } from "@/lib/backend/store";

export async function POST(request: NextRequest) {
  try {
    if (!isFoodDemoAuthEnabled()) {
      return fail(404, "Not found");
    }
    const body = (await request.json()) as { userId?: string };
    const userId = (body.userId ?? "").trim();
    if (!userId) {
      return fail(400, "userId is required");
    }
    const user = db.getUserById(userId);
    if (!user) {
      return fail(400, "Unknown userId");
    }
    const token = buildAuthHeaderValue(user.id);
    return ok({ token, user: { id: user.id, role: user.role, displayName: user.displayName } });
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}
