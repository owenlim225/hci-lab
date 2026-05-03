import { ok } from "@/lib/backend/http";
import { db } from "@/lib/backend/store";

export async function GET() {
  const items = db.getPublicMenu();
  return ok({ items });
}
