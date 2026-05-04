import {
  DEFAULT_FOOD_MENU_SEED,
  isFoodMenuDiskSourceEnabled,
  loadFoodMenuFromJsonFile,
  resolveFoodMenuJsonPath,
} from "@/lib/backend/food-menu-disk";
import {
  ContentItem,
  FoodOrder,
  LinkedAccount,
  MenuItem,
  SyncLog,
  User,
} from "@/lib/backend/types";

const nowIso = () => new Date().toISOString();

function resolveInitialMenuSeed(): readonly MenuItem[] {
  if (!isFoodMenuDiskSourceEnabled()) {
    return DEFAULT_FOOD_MENU_SEED;
  }
  const path = resolveFoodMenuJsonPath();
  try {
    return loadFoodMenuFromJsonFile(path);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new Error(
      `HCI_FOOD_MENU_SOURCE=disk but menu JSON could not be loaded from ${path}: ${message}`,
      { cause },
    );
  }
}

const users: User[] = [
  { id: "member-1", email: "member@example.local", displayName: "Member", role: "member" },
  { id: "admin-1", email: "admin@example.local", displayName: "Administrator", role: "admin" },
  { id: "kitchen-1", email: "kitchen@example.local", displayName: "Kitchen", role: "kitchen" },
  { id: "driver-1", email: "driver@example.local", displayName: "Driver", role: "driver" },
];

const linkedAccounts: LinkedAccount[] = [];
const contentItems: ContentItem[] = [];
const syncLogs: SyncLog[] = [];

const MENU_SEED: readonly MenuItem[] = resolveInitialMenuSeed();

function cloneMenu(): MenuItem[] {
  return MENU_SEED.map((item) => ({ ...item }));
}

/**
 * Replaces in-memory menu items with a fresh parse from `content/menu/` (or `HCI_FOOD_MENU_PATH`).
 * Use the POST `/api/food/demo/reload-menu` handler so disk updates are always explicit.
 */
export function reloadFoodMenuFromDisk(): { path: string; items: MenuItem[] } {
  const path = resolveFoodMenuJsonPath();
  const parsed = loadFoodMenuFromJsonFile(path);
  menuItems = parsed.map((item) => ({ ...item }));
  return { path, items: menuItems.map((item) => ({ ...item })) };
}

let menuItems: MenuItem[] = cloneMenu();
const foodOrders: FoodOrder[] = [];
let foodOrderSeq = 1;

export function __resetFoodStoreForTests(): void {
  menuItems = cloneMenu();
  foodOrders.length = 0;
  foodOrderSeq = 1;
}

export const db = {
  getUserById(id: string): User | null {
    return users.find((user) => user.id === id) ?? null;
  },
  createLinkedAccount(account: Omit<LinkedAccount, "createdAt" | "updatedAt">): LinkedAccount {
    const created: LinkedAccount = { ...account, createdAt: nowIso(), updatedAt: nowIso() };
    linkedAccounts.push(created);
    return created;
  },
  getLinkedAccountById(id: string): LinkedAccount | null {
    return linkedAccounts.find((account) => account.id === id) ?? null;
  },
  updateLinkedAccount(
    id: string,
    patch: Partial<Pick<LinkedAccount, "linkStatus">>,
  ): LinkedAccount | null {
    const existing = linkedAccounts.find((account) => account.id === id);
    if (!existing) {
      return null;
    }
    const updated: LinkedAccount = { ...existing, ...patch, updatedAt: nowIso() };
    const index = linkedAccounts.findIndex((account) => account.id === id);
    linkedAccounts.splice(index, 1, updated);
    return updated;
  },
  upsertContentItems(items: ContentItem[]): ContentItem[] {
    return items.map((incoming) => {
      const existingIndex = contentItems.findIndex(
        (item) =>
          item.provider === incoming.provider &&
          item.externalItemId === incoming.externalItemId &&
          item.linkedAccountId === incoming.linkedAccountId,
      );
      if (existingIndex < 0) {
        contentItems.push(incoming);
        return incoming;
      }
      const existing = contentItems[existingIndex];
      const merged: ContentItem = {
        ...existing,
        ...incoming,
        moderationStatus: existing.moderationStatus,
        updatedAt: nowIso(),
      };
      contentItems.splice(existingIndex, 1, merged);
      return merged;
    });
  },
  updateContentItemModeration(id: string, moderationStatus: ContentItem["moderationStatus"]): ContentItem | null {
    const existing = contentItems.find((item) => item.id === id);
    if (!existing) {
      return null;
    }
    const updated: ContentItem = { ...existing, moderationStatus, updatedAt: nowIso() };
    const index = contentItems.findIndex((item) => item.id === id);
    contentItems.splice(index, 1, updated);
    return updated;
  },
  getPublicContent(filters: {
    provider?: string;
    mediaType?: string;
    userId?: string;
    tag?: string;
  }): ContentItem[] {
    return contentItems.filter((item) => {
      if (item.moderationStatus !== "approved" || item.visibility !== "public") {
        return false;
      }
      if (filters.provider && item.provider !== filters.provider) {
        return false;
      }
      if (filters.mediaType && item.mediaType !== filters.mediaType) {
        return false;
      }
      if (filters.userId && item.userId !== filters.userId) {
        return false;
      }
      if (filters.tag && !item.tags.includes(filters.tag)) {
        return false;
      }
      return true;
    });
  },
  createSyncLog(log: SyncLog): SyncLog {
    syncLogs.push(log);
    return log;
  },

  getPublicMenu(): MenuItem[] {
    return menuItems.filter((item) => item.stockRemaining > 0);
  },

  listAllMenuItems(): MenuItem[] {
    return menuItems.map((item) => ({ ...item }));
  },

  getMenuItemById(id: string): MenuItem | null {
    return menuItems.find((item) => item.id === id) ?? null;
  },

  tryDecrementStock(menuItemId: string, quantity: number): boolean {
    const item = menuItems.find((m) => m.id === menuItemId);
    if (!item || item.stockRemaining < quantity) {
      return false;
    }
    const index = menuItems.findIndex((m) => m.id === menuItemId);
    const next: MenuItem = { ...item, stockRemaining: item.stockRemaining - quantity };
    menuItems = [...menuItems.slice(0, index), next, ...menuItems.slice(index + 1)];
    return true;
  },

  createFoodOrder(order: FoodOrder): FoodOrder {
    foodOrders.push(order);
    return order;
  },

  getFoodOrderById(id: string): FoodOrder | null {
    return foodOrders.find((o) => o.id === id) ?? null;
  },

  updateFoodOrder(id: string, patch: Partial<Pick<FoodOrder, "status" | "driverUserId" | "updatedAt">>): FoodOrder | null {
    const index = foodOrders.findIndex((o) => o.id === id);
    if (index < 0) {
      return null;
    }
    const existing = foodOrders[index];
    const updated: FoodOrder = { ...existing, ...patch, updatedAt: nowIso() };
    foodOrders.splice(index, 1, updated);
    return updated;
  },

  listFoodOrders(): FoodOrder[] {
    return [...foodOrders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  nextFoodOrderId(): string {
    const id = `ord-${foodOrderSeq}`;
    foodOrderSeq += 1;
    return id;
  },
};

