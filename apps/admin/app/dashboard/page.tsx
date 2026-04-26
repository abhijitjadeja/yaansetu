import {
  ArrowUpRight,
  BadgeDollarSign,
  CarFront,
  CircleAlert,
  Clock3,
  Sparkles,
  Users,
} from "lucide-react";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

type InventoryRecord = {
  id: string;
  year: number | null;
  make: string | null;
  model: string | null;
  price: number | null;
  status: string | null;
  created_at: string | null;
  received_at: string | null;
  is_featured: boolean | null;
};

type LeadRecord = {
  id: string;
  status: string | null;
  customer_name: string | null;
  vehicle_title: string | null;
  created_at: string | null;
  contacted_at: string | null;
};

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatRelativeTime(value: string | null | undefined) {
  if (!value) {
    return "Unknown time";
  }

  const diffMs = Date.now() - new Date(value).getTime();
  const diffMinutes = Math.max(1, Math.round(diffMs / 60000));

  if (diffMinutes < 60) {
    return `${diffMinutes} min ago`;
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr ago`;
  }

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isWithinLastDays(value: string | null | undefined, days: number) {
  if (!value) {
    return false;
  }

  const createdAt = new Date(value).getTime();
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return createdAt >= cutoff;
}

function getInventoryAgeDays(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const createdAt = new Date(value).getTime();

  if (Number.isNaN(createdAt)) {
    return null;
  }

  return Math.max(0, Math.floor((Date.now() - createdAt) / (24 * 60 * 60 * 1000)));
}

function buildVehicleTitle(vehicle: InventoryRecord) {
  return [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");
}

export default async function Dashboard() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/login");
  }

  const { data: dealership, error: dealershipError } = await supabase
    .from("dealerships")
    .select("id, name")
    .eq("owner_id", user.id)
    .single();

  if (dealershipError || !dealership) {
    return redirect("/setup");
  }

  const [{ data: inventory }, { data: leads }] = await Promise.all([
    supabase
      .from("inventory")
      .select("id, year, make, model, price, status, created_at, received_at, is_featured")
      .eq("dealer_id", dealership.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("leads")
      .select("id, status, customer_name, vehicle_title, created_at, contacted_at")
      .eq("dealer_id", dealership.id)
      .order("created_at", { ascending: false }),
  ]);

  const inventoryRows: InventoryRecord[] = inventory ?? [];
  const leadRows: LeadRecord[] = leads ?? [];

  const liveInventory = inventoryRows.filter((vehicle) =>
    ["available", "pending"].includes(vehicle.status ?? ""),
  );
  const draftInventory = inventoryRows.filter((vehicle) => vehicle.status === "draft");
  const featuredInventory = inventoryRows.filter((vehicle) => vehicle.is_featured);
  const liveLotValue = liveInventory.reduce((sum, vehicle) => sum + (vehicle.price ?? 0), 0);
  const inventoryHealthRows = liveInventory.map((vehicle) => ({
    ...vehicle,
    ageDays: getInventoryAgeDays(vehicle.received_at),
  }));
  const healthyInventory = inventoryHealthRows.filter(
    (vehicle) => typeof vehicle.ageDays === "number" && vehicle.ageDays < 31,
  );
  const warningInventory = inventoryHealthRows.filter(
    (vehicle) =>
      typeof vehicle.ageDays === "number" && vehicle.ageDays >= 31 && vehicle.ageDays < 60,
  );
  const staleInventory = inventoryHealthRows.filter(
    (vehicle) => typeof vehicle.ageDays === "number" && vehicle.ageDays >= 60,
  );
  const unknownAgeInventory = inventoryHealthRows.filter((vehicle) => vehicle.ageDays === null);
  const healthAttentionList = [...staleInventory, ...warningInventory]
    .sort((a, b) => (b.ageDays ?? 0) - (a.ageDays ?? 0))
    .slice(0, 5);

  const activeLeads = leadRows.filter((lead) =>
    ["new", "contacted", "qualified"].includes(lead.status ?? ""),
  );
  const newLeads = leadRows.filter((lead) => lead.status === "new");
  const contactedLeads = leadRows.filter((lead) => lead.status === "contacted");
  const recentLeads = leadRows.filter((lead) => isWithinLastDays(lead.created_at, 7));

  const last7Days = Array.from({ length: 7 }, (_, index) => {
    const day = startOfDay(new Date(Date.now() - (6 - index) * 24 * 60 * 60 * 1000));
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);
    const count = leadRows.filter((lead) => {
      if (!lead.created_at) {
        return false;
      }
      const createdAt = new Date(lead.created_at).getTime();
      return createdAt >= day.getTime() && createdAt < nextDay.getTime();
    }).length;

    return {
      key: day.toISOString(),
      label: day.toLocaleDateString("en-US", { weekday: "narrow" }),
      count,
    };
  });

  const highestDayCount = Math.max(...last7Days.map((day) => day.count), 1);
  const leadTrendDelta =
    leadRows.length > 0
      ? `${recentLeads.length} in the last 7 days`
      : "No lead activity yet";

  const stats = [
    {
      label: "Vehicles Live",
      value: String(liveInventory.length),
      delta:
        draftInventory.length > 0
          ? `${draftInventory.length} draft${draftInventory.length === 1 ? "" : "s"} pending`
          : "No drafts waiting",
      icon: CarFront,
      tint: "bg-sky-50 text-sky-700",
    },
    {
      label: "Active Leads",
      value: String(activeLeads.length),
      delta:
        newLeads.length > 0
          ? `${newLeads.length} new waiting for reply`
          : contactedLeads.length > 0
            ? `${contactedLeads.length} already contacted`
            : "No open conversations",
      icon: Users,
      tint: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Live Lot Value",
      value: formatCompactCurrency(liveLotValue),
      delta:
        liveInventory.length > 0
          ? `${liveInventory.length} published unit${liveInventory.length === 1 ? "" : "s"}`
          : "Publish inventory to show value",
      icon: BadgeDollarSign,
      tint: "bg-orange-50 text-orange-700",
    },
  ];

  const priorities = [
    newLeads.length > 0
      ? {
          title: "Respond to new buyers",
          body: `${newLeads.length} lead${newLeads.length === 1 ? "" : "s"} still need a first response.`,
          tone: "border-orange-200 bg-orange-50/70",
        }
      : null,
    draftInventory.length > 0
      ? {
          title: "Publish fresh arrivals",
          body: `${draftInventory.length} vehicle${draftInventory.length === 1 ? "" : "s"} are still in draft status.`,
          tone: "border-sky-200 bg-sky-50/70",
        }
      : null,
    featuredInventory.length === 0 && liveInventory.length > 0
      ? {
          title: "Feature a hero vehicle",
          body: "No vehicles are marked as featured on the storefront yet.",
          tone: "border-emerald-200 bg-emerald-50/70",
        }
      : null,
    staleInventory.length > 0
      ? {
          title: "Review stale inventory",
          body: `${staleInventory.length} live vehicle${staleInventory.length === 1 ? "" : "s"} have been on the lot for 60+ days.`,
          tone: "border-rose-200 bg-rose-50/70",
        }
      : null,
  ].filter(Boolean) as Array<{ title: string; body: string; tone: string }>;

  const activityFeed = [
    ...leadRows.slice(0, 3).map((lead) => ({
      title: `Lead from ${lead.customer_name || "Unknown buyer"}`,
      body: lead.vehicle_title
        ? `New inquiry for ${lead.vehicle_title}.`
        : "New buyer inquiry came in from the storefront.",
      time: formatRelativeTime(lead.created_at),
      timestamp: lead.created_at ?? "",
    })),
    ...inventoryRows.slice(0, 3).map((vehicle) => ({
      title: `${buildVehicleTitle(vehicle) || "Vehicle"} ${vehicle.status === "draft" ? "saved" : "updated"}`,
      body:
        vehicle.status === "draft"
          ? "This vehicle is still hidden from the storefront."
          : "Inventory details are live on the storefront.",
      time: formatRelativeTime(vehicle.created_at),
      timestamp: vehicle.created_at ?? "",
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5);

  const publishingStatus =
    draftInventory.length > 0
      ? `${draftInventory.length} draft${draftInventory.length === 1 ? "" : "s"} pending`
      : "All inventory published";
  const momentumStatus =
    recentLeads.length > 0
      ? `${recentLeads.length} recent lead${recentLeads.length === 1 ? "" : "s"}`
      : "No recent lead activity";
  const healthStatus =
    staleInventory.length > 0
      ? `${staleInventory.length} stale unit${staleInventory.length === 1 ? "" : "s"} need attention`
      : liveInventory.length > 0
        ? `${healthyInventory.length} healthy unit${healthyInventory.length === 1 ? "" : "s"}`
      : "Add inventory to go live";
  const healthCards = [
    {
      label: "Healthy",
      value: healthyInventory.length,
      detail: "0-30 days",
      tone: "border-emerald-200 bg-emerald-50 text-emerald-800",
    },
    {
      label: "Warning",
      value: warningInventory.length,
      detail: "31-59 days",
      tone: "border-amber-200 bg-amber-50 text-amber-800",
    },
    {
      label: "Stale",
      value: staleInventory.length,
      detail: "60+ days",
      tone: "border-rose-200 bg-rose-50 text-rose-800",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
        <div className="overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#f97316_0%,#fb923c_45%,#fdba74_100%)] p-8 text-white shadow-[0_24px_80px_rgba(249,115,22,0.22)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-orange-50">
                <Sparkles className="h-3.5 w-3.5" />
                Daily Snapshot
              </div>
              <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-tight tracking-tight">
                {dealership.name} is organized and ready for the next buyer.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-orange-50/90">
                Live inventory, buyer demand, and storefront readiness in one place.
              </p>
            </div>
            <div className="hidden rounded-[1.5rem] bg-white/15 p-4 backdrop-blur md:block">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-100">
                Signed in
              </p>
              <p className="mt-2 max-w-[14rem] break-words text-sm font-medium text-white">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-3">
            <div className="rounded-[1.5rem] bg-white/14 p-4 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-orange-100">
                Health
              </p>
              <p className="mt-2 text-lg font-semibold">{healthStatus}</p>
            </div>
            <div className="rounded-[1.5rem] bg-white/14 p-4 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-orange-100">
                Publishing
              </p>
              <p className="mt-2 text-lg font-semibold">{publishingStatus}</p>
            </div>
            <div className="rounded-[1.5rem] bg-white/14 p-4 backdrop-blur">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-orange-100">
                Momentum
              </p>
              <p className="mt-2 text-lg font-semibold">{momentumStatus}</p>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                Priority Queue
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                What needs attention
              </h2>
            </div>
            <span className="rounded-2xl bg-amber-100 p-3 text-amber-700">
              <CircleAlert className="h-5 w-5" />
            </span>
          </div>

          <div className="mt-6 space-y-3">
            {priorities.length > 0 ? (
              priorities.map((item) => (
                <div
                  key={item.title}
                  className={`rounded-[1.4rem] border p-4 ${item.tone}`}
                >
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>
                </div>
              ))
            ) : (
              <div className="rounded-[1.4rem] border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-sm font-semibold text-slate-900">No urgent items</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Inventory and leads are in a good state right now.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-[1.75rem] border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                <span className={`rounded-2xl p-3 ${stat.tint}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-5 text-4xl font-semibold tracking-tight text-slate-950">
                {stat.value}
              </p>
              <p className="mt-2 text-sm text-slate-500">{stat.delta}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-[2rem] border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
              Inventory Health Check
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              Aging by days on lot
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Based on each vehicle&apos;s received date. Review warning and stale units first.
            </p>
          </div>
          {unknownAgeInventory.length > 0 ? (
            <span className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
              {unknownAgeInventory.length} unknown age
            </span>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {healthCards.map((card) => (
            <div key={card.label} className={`rounded-[1.5rem] border p-5 ${card.tone}`}>
              <p className="text-sm font-semibold">{card.label}</p>
              <p className="mt-3 text-4xl font-semibold tracking-tight">{card.value}</p>
              <p className="mt-1 text-sm opacity-80">{card.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">Needs attention</p>
              <p className="mt-1 text-sm text-slate-500">
                Oldest warning and stale vehicles, sorted by days on lot.
              </p>
            </div>
            <span className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-500">
              {healthAttentionList.length} shown
            </span>
          </div>

          <div className="mt-4 divide-y divide-slate-200">
            {healthAttentionList.length > 0 ? (
              healthAttentionList.map((vehicle) => {
                const isStale = (vehicle.ageDays ?? 0) >= 60;

                return (
                  <div
                    key={vehicle.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {buildVehicleTitle(vehicle) || "Untitled vehicle"}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {vehicle.price ? formatCompactCurrency(vehicle.price) : "No price set"} · {vehicle.status}
                      </p>
                    </div>
                    <span
                      className={`w-fit rounded-full px-3 py-2 text-xs font-semibold ${
                        isStale
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {vehicle.ageDays} days on lot
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="py-6 text-sm text-slate-500">
                No warning or stale vehicles right now.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                Weekly Lead Flow
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                Buyer inquiries, last 7 days
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {leadTrendDelta}
            </span>
          </div>

          <div className="mt-8 grid h-64 grid-cols-7 items-end gap-3">
            {last7Days.map((day) => (
              <div key={day.key} className="flex h-full flex-col justify-end gap-3">
                <div
                  className={`rounded-t-[1rem] ${
                    day.count > 0
                      ? "bg-[linear-gradient(180deg,#fb923c_0%,#ea580c_100%)]"
                      : "bg-[linear-gradient(180deg,#e2e8f0_0%,#cbd5e1_100%)]"
                  }`}
                  style={{
                    height: `${Math.max((day.count / highestDayCount) * 100, day.count > 0 ? 18 : 8)}%`,
                  }}
                />
                <p className="text-center text-xs font-medium text-slate-400">{day.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                Activity Feed
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                Recent updates
              </h2>
            </div>
            <span className="rounded-2xl bg-slate-100 p-3 text-slate-600">
              <Clock3 className="h-5 w-5" />
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {activityFeed.length > 0 ? (
              activityFeed.map((item) => (
                <div
                  key={`${item.title}-${item.timestamp}`}
                  className="relative border-l-2 border-orange-200 pl-5"
                >
                  <span className="absolute -left-[6px] top-1 h-3 w-3 rounded-full bg-orange-500" />
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    {item.time}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-[1.4rem] border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">No recent updates</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Activity will appear here as new leads arrive and inventory changes.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
