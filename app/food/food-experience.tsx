"use client";

/* eslint-disable react-hooks/set-state-in-effect -- client-side demo: sessionStorage hydrate + polling fetches */
import { useCallback, useEffect, useMemo, useState } from "react";

import type { FoodOrder, MenuItem, UserRole } from "@/lib/backend/types";

const TOKEN_KEY = "hci_food_demo_token";

type DemoUser = { id: string; role: UserRole; displayName: string };

type ApiEnvelope<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string };

function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

async function readEnvelope<T>(response: Response): Promise<ApiEnvelope<T>> {
  const json = (await response.json()) as ApiEnvelope<T>;
  return json;
}

export function FoodExperience() {
  const [demoUser, setDemoUser] = useState<DemoUser | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== "undefined" ? sessionStorage.getItem(TOKEN_KEY) : null,
  );
  const [loginError, setLoginError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      const active = token ?? sessionStorage.getItem(TOKEN_KEY);
      if (active) {
        headers.set("x-gdc-auth", active);
      }
      if (!headers.has("Content-Type") && init?.body) {
        headers.set("Content-Type", "application/json");
      }
      return fetch(input, { ...init, headers });
    },
    [token],
  );

  const loginAs = async (userId: string) => {
    setBusyUserId(userId);
    setLoginError(null);
    try {
      const res = await fetch("/api/food/demo/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const env = await readEnvelope<{ token: string; user: DemoUser }>(res);
      if (!env.success) {
        setLoginError(env.error);
        return;
      }
      sessionStorage.setItem(TOKEN_KEY, env.data.token);
      setToken(env.data.token);
      setDemoUser(env.data.user);
    } catch {
      setLoginError("Could not reach demo login endpoint.");
    } finally {
      setBusyUserId(null);
    }
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setDemoUser(null);
  };

  return (
    <main className="min-h-full flex-1 bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-950 text-zinc-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 md:px-6">
        <header className="space-y-3">
          <p className="text-sm font-medium text-emerald-300/90">Food ordering demo</p>
          <h1 className="text-3xl font-bold tracking-tight">Place an order, run the kitchen, deliver</h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Lab-only login issues a signed <code className="text-emerald-300/90">x-gdc-auth</code> token when{" "}
            <code className="text-emerald-300/90">NODE_ENV</code> is not production or{" "}
            <code className="text-emerald-300/90">FOOD_DEMO=1</code>. Set{" "}
            <code className="text-emerald-300/90">GDC_API_AUTH_SECRET</code> in{" "}
            <code className="text-emerald-300/90">.env.local</code>.
          </p>
        </header>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 shadow-lg shadow-black/30 md:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-zinc-200">Demo identity</p>
              <p className="text-xs text-zinc-500">
                {demoUser
                  ? `${demoUser.displayName} (${demoUser.role})`
                  : "Not signed in"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "member-1", label: "Customer" },
                { id: "kitchen-1", label: "Kitchen" },
                { id: "driver-1", label: "Driver" },
                { id: "admin-1", label: "Admin" },
              ].map((row) => (
                <button
                  key={row.id}
                  type="button"
                  disabled={busyUserId !== null}
                  onClick={() => loginAs(row.id)}
                  className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-emerald-500/60 hover:text-emerald-200 disabled:opacity-50"
                >
                  {busyUserId === row.id ? "…" : row.label}
                </button>
              ))}
              <button
                type="button"
                onClick={logout}
                className="rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-200"
              >
                Log out
              </button>
            </div>
          </div>
          {loginError ? <p className="mt-3 text-sm text-rose-400">{loginError}</p> : null}
        </section>

        {!demoUser ? (
          <p className="text-sm text-zinc-500">Pick a role to load the matching workspace.</p>
        ) : demoUser.role === "member" ? (
          <CustomerPanel authFetch={authFetch} />
        ) : demoUser.role === "kitchen" ? (
          <KitchenPanel authFetch={authFetch} />
        ) : demoUser.role === "driver" ? (
          <DriverPanel authFetch={authFetch} />
        ) : demoUser.role === "admin" ? (
          <AdminPanel authFetch={authFetch} />
        ) : (
          <p className="text-sm text-zinc-500">This role is not wired in the demo UI.</p>
        )}
      </div>
    </main>
  );
}

function CustomerPanel({ authFetch }: { authFetch: typeof fetch }) {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [paymentFail, setPaymentFail] = useState(false);

  const loadMenu = useCallback(async () => {
    const res = await fetch("/api/public/food/menu");
    const env = await readEnvelope<{ items: MenuItem[] }>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    setMenu(env.data.items);
  }, []);

  const loadOrders = useCallback(async () => {
    const res = await authFetch("/api/food/orders");
    const env = await readEnvelope<{ orders: FoodOrder[] }>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    setOrders(env.data.orders);
  }, [authFetch]);

  useEffect(() => {
    loadMenu().catch(() => setError("Failed to load menu."));
  }, [loadMenu]);

  useEffect(() => {
    loadOrders().catch(() => setError("Failed to load orders."));
    const id = window.setInterval(() => {
      loadOrders().catch(() => undefined);
    }, 4000);
    return () => window.clearInterval(id);
  }, [loadOrders]);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
  };

  const checkout = async () => {
    setError(null);
    const lines = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
    if (!lines.length) {
      setError("Cart is empty.");
      return;
    }
    const res = await authFetch("/api/food/orders", {
      method: "POST",
      body: JSON.stringify({ lines, simulatePaymentFailure: paymentFail }),
    });
    const env = await readEnvelope<FoodOrder>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    setCart({});
    await loadOrders();
  };

  const cartSummary = useMemo(() => {
    let total = 0;
    for (const item of menu) {
      const qty = cart[item.id] ?? 0;
      if (qty > 0) {
        total += item.unitPriceCents * qty;
      }
    }
    return total;
  }, [cart, menu]);

  return (
    <div className="grid gap-6 md:grid-cols-[2fr,1fr]">
      <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Menu</h2>
          <button
            type="button"
            onClick={() => loadMenu()}
            className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
          >
            Refresh
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {menu.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
            >
              <div className="space-y-1">
                <h3 className="font-semibold text-zinc-100">{item.name}</h3>
                <p className="text-xs text-zinc-500">{item.description}</p>
                <p className="text-sm text-emerald-300">{formatMoney(item.unitPriceCents)}</p>
                <p className="text-xs text-zinc-600">Stock: {item.stockRemaining}</p>
              </div>
              <button
                type="button"
                onClick={() => addToCart(item)}
                className="mt-auto rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                Add
              </button>
            </article>
          ))}
        </div>
      </section>

      <aside className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:p-6">
        <h2 className="text-lg font-semibold">Cart</h2>
        <ul className="space-y-2 text-sm text-zinc-300">
          {menu.map((item) => {
            const qty = cart[item.id] ?? 0;
            if (!qty) {
              return null;
            }
            return (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.name} × {qty}
                </span>
                <span>{formatMoney(item.unitPriceCents * qty)}</span>
              </li>
            );
          })}
        </ul>
        <p className="text-sm font-semibold text-zinc-100">Total {formatMoney(cartSummary)}</p>
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          <input
            type="checkbox"
            checked={paymentFail}
            onChange={(event) => setPaymentFail(event.target.checked)}
          />
          Simulate failed payment
        </label>
        <button
          type="button"
          onClick={() => checkout()}
          className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          Place order
        </button>
        {error ? <p className="text-sm text-rose-400">{error}</p> : null}

        <div className="border-t border-zinc-800 pt-4">
          <h3 className="text-sm font-semibold text-zinc-200">Your orders</h3>
          <ul className="mt-2 space-y-3 text-xs text-zinc-400">
            {orders.map((order) => (
              <li key={order.id} className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
                <p className="font-semibold text-zinc-200">{order.id}</p>
                <p>Status: {order.status}</p>
                <p>Total: {formatMoney(order.subtotalCents)}</p>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function KitchenPanel({ authFetch }: { authFetch: typeof fetch }) {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch("/api/food/orders");
    const env = await readEnvelope<{ orders: FoodOrder[] }>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    setOrders(env.data.orders);
  }, [authFetch]);

  useEffect(() => {
    load().catch(() => setError("Failed to load kitchen queue."));
    const id = window.setInterval(() => load().catch(() => undefined), 4000);
    return () => window.clearInterval(id);
  }, [load]);

  const markReady = async (orderId: string) => {
    setError(null);
    const res = await authFetch(`/api/food/orders/${orderId}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "mark_ready" }),
    });
    const env = await readEnvelope<FoodOrder>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    await load();
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Kitchen queue</h2>
        <button
          type="button"
          onClick={() => load()}
          className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
        >
          Refresh
        </button>
      </div>
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
      <ul className="space-y-3">
        {orders.map((order) => (
          <li
            key={order.id}
            className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p className="font-semibold text-zinc-100">{order.id}</p>
              <p className="text-xs text-zinc-500">Status: {order.status}</p>
              <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                {order.lines.map((line) => (
                  <li key={`${order.id}-${line.menuItemId}`}>
                    {line.nameSnapshot} × {line.quantity}
                  </li>
                ))}
              </ul>
            </div>
            {order.status === "preparing" ? (
              <button
                type="button"
                onClick={() => markReady(order.id)}
                className="rounded-lg border border-emerald-400/60 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/10"
              >
                Mark ready
              </button>
            ) : (
              <span className="text-xs text-zinc-500">Waiting or handed off</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function DriverPanel({ authFetch }: { authFetch: typeof fetch }) {
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch("/api/food/orders");
    const env = await readEnvelope<{ orders: FoodOrder[] }>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    setOrders(env.data.orders);
  }, [authFetch]);

  useEffect(() => {
    load().catch(() => setError("Failed to load driver tasks."));
    const id = window.setInterval(() => load().catch(() => undefined), 4000);
    return () => window.clearInterval(id);
  }, [load]);

  const patch = async (orderId: string, action: "start_delivery" | "mark_delivered") => {
    setError(null);
    const res = await authFetch(`/api/food/orders/${orderId}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
    const env = await readEnvelope<FoodOrder>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    await load();
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Driver runs</h2>
        <button
          type="button"
          onClick={() => load()}
          className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
        >
          Refresh
        </button>
      </div>
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
      <ul className="space-y-3">
        {orders.map((order) => (
          <li
            key={order.id}
            className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p className="font-semibold text-zinc-100">{order.id}</p>
              <p className="text-xs text-zinc-500">Status: {order.status}</p>
              <p className="text-xs text-zinc-500">
                Driver slot: {order.driverUserId ?? "unassigned"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {order.status === "ready" ? (
                <button
                  type="button"
                  onClick={() => patch(order.id, "start_delivery")}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                >
                  Start delivery
                </button>
              ) : null}
              {order.status === "out_for_delivery" ? (
                <button
                  type="button"
                  onClick={() => patch(order.id, "mark_delivered")}
                  className="rounded-lg border border-emerald-400/60 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/10"
                >
                  Mark delivered
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

type AdminReport = {
  deliveredOrders: number;
  revenueCents: number;
  unitsSold: Record<string, number>;
  inventorySnapshot: { id: string; name: string; stockRemaining: number }[];
};

function AdminPanel({ authFetch }: { authFetch: typeof fetch }) {
  const [report, setReport] = useState<AdminReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await authFetch("/api/food/admin/reports");
    const env = await readEnvelope<AdminReport>(res);
    if (!env.success) {
      setError(env.error);
      return;
    }
    setReport(env.data);
  }, [authFetch]);

  useEffect(() => {
    load().catch(() => setError("Failed to load admin report."));
  }, [load]);

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Operations snapshot</h2>
        <button
          type="button"
          onClick={() => load()}
          className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
        >
          Refresh
        </button>
      </div>
      {error ? <p className="text-sm text-rose-400">{error}</p> : null}
      {report ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-sm text-zinc-300">
            <p>Delivered orders: {report.deliveredOrders}</p>
            <p>Revenue: {formatMoney(report.revenueCents)}</p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-xs text-zinc-400">
            <p className="font-semibold text-zinc-200">Units sold</p>
            <ul className="mt-2 space-y-1">
              {Object.entries(report.unitsSold).map(([id, qty]) => (
                <li key={id}>
                  {id}: {qty}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-xs text-zinc-400 md:col-span-2">
            <p className="font-semibold text-zinc-200">Inventory snapshot</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-3">
              {report.inventorySnapshot.map((row) => (
                <li key={row.id} className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2">
                  <p className="text-zinc-200">{row.name}</p>
                  <p>Stock: {row.stockRemaining}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="text-sm text-zinc-500">Loading…</p>
      )}
    </section>
  );
}
