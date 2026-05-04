import { getClientErrorMessage, getErrorStatus } from "@/lib/backend/errors";
import { isFoodDemoAuthEnabled } from "@/lib/backend/food-demo";
import { isFoodMenuDiskSourceEnabled } from "@/lib/backend/food-menu-disk";
import { fail, ok } from "@/lib/backend/http";
import { reloadFoodMenuFromDisk } from "@/lib/backend/store";

/** Deliberate bridge from `content/menu/*.json` into the in-memory food store — not silent at startup unless `HCI_FOOD_MENU_SOURCE=disk`. */
export async function POST() {
  try {
    if (!isFoodDemoAuthEnabled()) {
      return fail(404, "Not found");
    }

    const allowReload =
      process.env.NODE_ENV !== "production" || isFoodMenuDiskSourceEnabled();
    if (!allowReload) {
      return fail(
        403,
        "Menu reload is disabled in production unless HCI_FOOD_MENU_SOURCE=disk is set.",
      );
    }

    const { path, items } = reloadFoodMenuFromDisk();
    return ok({
      path,
      itemCount: items.length,
      itemIds: items.map((i) => i.id),
    });
  } catch (error) {
    return fail(getErrorStatus(error, 500), getClientErrorMessage(error));
  }
}
