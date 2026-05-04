import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseMenuDocument } from "@/lib/content/parse-menu-document";

import type { MenuItem } from "./types";

/** Baked-in demo menu when not using `HCI_FOOD_MENU_SOURCE=disk`. Must stay aligned with `content/menu/sample.menu.json` for a consistent demo. */
export const DEFAULT_FOOD_MENU_SEED: readonly MenuItem[] = [
  {
    id: "mi-burger",
    name: "Classic burger",
    description: "Beef patty, lettuce, tomato, house sauce.",
    unitPriceCents: 899,
    stockRemaining: 40,
  },
  {
    id: "mi-fries",
    name: "Fries",
    description: "Crispy salted fries.",
    unitPriceCents: 349,
    stockRemaining: 80,
  },
  {
    id: "mi-drink",
    name: "Iced tea",
    description: "House iced tea.",
    unitPriceCents: 249,
    stockRemaining: 60,
  },
];

export const FOOD_MENU_REPO_RELATIVE_PATH = "content/menu/sample.menu.json";

/** True when the food demo loads its seed from disk (`content/menu/` JSON), not from `DEFAULT_FOOD_MENU_SEED`. */
export function isFoodMenuDiskSourceEnabled(): boolean {
  return process.env.HCI_FOOD_MENU_SOURCE === "disk";
}

export function resolveFoodMenuJsonPath(): string {
  const override = process.env.HCI_FOOD_MENU_PATH?.trim();
  if (override && override.length > 0) {
    return override;
  }
  return join(process.cwd(), FOOD_MENU_REPO_RELATIVE_PATH);
}

export function loadFoodMenuFromJsonFile(filePath: string): readonly MenuItem[] {
  const raw: unknown = JSON.parse(readFileSync(filePath, "utf8"));
  return parseMenuDocument(raw);
}
