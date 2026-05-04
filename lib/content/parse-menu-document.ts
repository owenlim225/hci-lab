import type { MenuItem } from "@/lib/backend/types";

function parseMenuItem(input: unknown): MenuItem {
  if (typeof input !== "object" || input === null) {
    throw new Error("Menu item must be an object");
  }
  const row = input as Record<string, unknown>;
  const id = row.id;
  const name = row.name;
  const description = row.description;
  const unitPriceCents = row.unitPriceCents;
  const stockRemaining = row.stockRemaining;

  if (typeof id !== "string" || id.length === 0) {
    throw new Error('Menu item requires non-empty string "id"');
  }
  if (typeof name !== "string" || name.length === 0) {
    throw new Error('Menu item requires non-empty string "name"');
  }
  if (typeof description !== "string") {
    throw new Error('Menu item requires string "description"');
  }
  if (typeof unitPriceCents !== "number" || !Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new Error('Menu item requires non-negative integer "unitPriceCents"');
  }
  if (typeof stockRemaining !== "number" || !Number.isInteger(stockRemaining) || stockRemaining < 0) {
    throw new Error('Menu item requires non-negative integer "stockRemaining"');
  }

  return {
    id,
    name,
    description,
    unitPriceCents,
    stockRemaining,
  };
}

/** Parses repo-authored menu JSON shaped like `{ items: MenuItem[] }`. */
export function parseMenuDocument(input: unknown): readonly MenuItem[] {
  if (typeof input !== "object" || input === null) {
    throw new Error("Menu document must be an object");
  }
  const doc = input as Record<string, unknown>;
  const items = doc.items;
  if (!Array.isArray(items)) {
    throw new Error('Menu document requires an array "items"');
  }
  return items.map(parseMenuItem);
}
