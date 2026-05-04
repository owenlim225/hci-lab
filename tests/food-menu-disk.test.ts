import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  DEFAULT_FOOD_MENU_SEED,
  FOOD_MENU_REPO_RELATIVE_PATH,
  loadFoodMenuFromJsonFile,
} from "@/lib/backend/food-menu-disk";

describe("loadFoodMenuFromJsonFile", () => {
  it("loads repo sample menu JSON aligned with DEFAULT_FOOD_MENU_SEED", () => {
    const path = join(process.cwd(), FOOD_MENU_REPO_RELATIVE_PATH);
    const fromDisk = loadFoodMenuFromJsonFile(path);
    expect(JSON.stringify(fromDisk)).toBe(JSON.stringify(DEFAULT_FOOD_MENU_SEED));
  });
});
