import { NextRequest } from "next/server";
import crypto from "crypto";

import { AppError } from "@/lib/backend/errors";
import { db } from "@/lib/backend/store";
import { User } from "@/lib/backend/types";

const AUTH_HEADER = "x-gdc-auth";

export function computeSignature(userId: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(userId).digest("hex");
}

/** Full value for the `x-gdc-auth` header: `userId.signatureHex`. */
export function buildAuthHeaderValue(userId: string): string {
  const secret = process.env.GDC_API_AUTH_SECRET;
  if (!secret) {
    throw new AppError("Server auth is not configured", 500);
  }
  return `${userId}.${computeSignature(userId, secret)}`;
}

export function requireUser(request: NextRequest): User {
  const token = request.headers.get(AUTH_HEADER);
  if (!token) {
    throw new AppError("Missing x-gdc-auth header", 401);
  }
  const [userId, providedSignature] = token.split(".");
  const secret = process.env.GDC_API_AUTH_SECRET;
  if (!secret) {
    throw new AppError("Server auth is not configured", 500);
  }
  if (!userId || !providedSignature) {
    throw new AppError("Invalid auth token", 401);
  }
  const expectedSignature = computeSignature(userId, secret);
  if (providedSignature.length !== expectedSignature.length) {
    throw new AppError("Invalid auth token", 401);
  }
  const signaturesMatch = crypto.timingSafeEqual(Buffer.from(providedSignature), Buffer.from(expectedSignature));
  if (!signaturesMatch) {
    throw new AppError("Invalid auth token", 401);
  }

  const user = db.getUserById(userId);
  if (!user) {
    throw new AppError("Unknown user", 401);
  }
  return user;
}

export function requireAdmin(user: User): void {
  if (user.role !== "admin") {
    throw new AppError("Admin role is required", 403);
  }
}

