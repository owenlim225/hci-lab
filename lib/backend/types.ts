export type UserRole = "member" | "admin" | "kitchen" | "driver";

export type Provider = "itchio" | "medium";

export type LinkStatus = "pending_review" | "approved" | "rejected";

export type ModerationStatus = "pending_review" | "approved" | "rejected";

export type Visibility = "public" | "hidden_by_member";

export type MediaType = "game" | "article" | "event" | "other";

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface LinkedAccount {
  id: string;
  userId: string;
  provider: Provider;
  externalUsernameOrSlug: string;
  profileUrl: string;
  linkStatus: LinkStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ContentItem {
  id: string;
  userId: string;
  linkedAccountId: string;
  provider: Provider;
  externalItemId: string;
  mediaType: MediaType;
  title: string;
  canonicalUrl: string;
  thumbnailUrl: string | null;
  publishedAt: string | null;
  tags: string[];
  excerpt: string | null;
  moderationStatus: ModerationStatus;
  visibility: Visibility;
  fetchedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyncLog {
  id: string;
  linkedAccountId: string;
  triggeredByUserId: string;
  triggerMode: "manual";
  status: "success" | "partial_success" | "failed";
  itemsFetched: number;
  itemsNormalized: number;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: string;
}

/** Demo food-ordering domain (in-memory; see docs/superpowers/plans/2026-05-03-food-ordering-demo-mvp-plan.md) */

export type FoodOrderStatus = "preparing" | "ready" | "out_for_delivery" | "delivered";

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  unitPriceCents: number;
  stockRemaining: number;
}

export interface OrderLine {
  menuItemId: string;
  nameSnapshot: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface FoodOrder {
  id: string;
  customerUserId: string;
  lines: OrderLine[];
  subtotalCents: number;
  status: FoodOrderStatus;
  driverUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

