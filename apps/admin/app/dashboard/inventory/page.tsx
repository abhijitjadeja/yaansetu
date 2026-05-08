import { createClient } from "@/utils/supabase/server";
import { getVehicleImageUrl } from "@repo/db";
import { Car, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toggleVehicleFeatured } from "./actions";

export const dynamic = "force-dynamic";

type InventoryPageProps = {
  searchParams?: Promise<{
    error?: string;
    q?: string;
    sort?: string;
  }>;
};

const inventorySortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "mileage_desc", label: "Mileage: high to low" },
  { value: "mileage_asc", label: "Mileage: low to high" },
] as const;

type InventorySortValue = (typeof inventorySortOptions)[number]["value"];

function normalizeInventorySort(value: string | undefined): InventorySortValue {
  return inventorySortOptions.some((option) => option.value === value)
    ? (value as InventorySortValue)
    : "newest";
}

function buildInventoryPath(query: string, sort: InventorySortValue) {
  const params = new URLSearchParams();

  if (query) {
    params.set("q", query);
  }

  if (sort !== "newest") {
    params.set("sort", sort);
  }

  const serialized = params.toString();
  return serialized ? `/dashboard/inventory?${serialized}` : "/dashboard/inventory";
}

export default async function InventoryPage({ searchParams }: InventoryPageProps) {
  const supabase = await createClient();
  const params = await searchParams;
  const query = String(params?.q ?? "").trim();
  const sort = normalizeInventorySort(params?.sort);
  const inventoryPath = buildInventoryPath(query, sort);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          You must be signed in to view inventory.
        </div>
      </div>
    );
  }

  const { data: dealership } = await supabase
    .from("dealerships")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  // Fetch only the cars belonging to the logged-in dealer
  let inventoryQuery = supabase
    .from("inventory")
    .select("*")
    .eq("dealer_id", dealership?.id ?? "");

  if (query) {
    const escapedQuery = query.replace(/[%_,]/g, "");
    inventoryQuery = inventoryQuery.or(
      [
        `vin.ilike.%${escapedQuery}%`,
        `make.ilike.%${escapedQuery}%`,
        `model.ilike.%${escapedQuery}%`,
        `trim.ilike.%${escapedQuery}%`,
        `stock_number.ilike.%${escapedQuery}%`,
      ].join(","),
    );
  }

  switch (sort) {
    case "oldest":
      inventoryQuery = inventoryQuery.order("created_at", { ascending: true });
      break;
    case "price_desc":
      inventoryQuery = inventoryQuery.order("price", { ascending: false });
      break;
    case "price_asc":
      inventoryQuery = inventoryQuery.order("price", { ascending: true });
      break;
    case "mileage_desc":
      inventoryQuery = inventoryQuery.order("mileage", { ascending: false, nullsFirst: false });
      break;
    case "mileage_asc":
      inventoryQuery = inventoryQuery.order("mileage", { ascending: true, nullsFirst: false });
      break;
    case "newest":
    default:
      inventoryQuery = inventoryQuery.order("created_at", { ascending: false });
      break;
  }

  const { data: inventory } = await inventoryQuery;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Vehicle Inventory</h1>
          <p className="mt-1 text-slate-500">Manage your active listings and pricing.</p>
        </div>
        
        <Link 
          href="/dashboard/inventory/new" 
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-100"
        >
          <Plus size={20} />
          Add Vehicle
        </Link>
      </div>

      <form className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_260px_auto]">
        <div className="space-y-2">
          <label
            htmlFor="inventory-search"
            className="text-[11px] font-bold uppercase tracking-widest text-slate-400"
          >
            Search inventory
          </label>
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="inventory-search"
              name="q"
              defaultValue={query}
              placeholder="Search by VIN, make, model, trim, or stock number"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition-all focus:border-blue-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="inventory-sort"
            className="text-[11px] font-bold uppercase tracking-widest text-slate-400"
          >
            Sort by
          </label>
          <select
            id="inventory-sort"
            name="sort"
            defaultValue={sort}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition-all focus:border-blue-500 focus:bg-white"
          >
            {inventorySortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-3">
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
          >
            Apply
          </button>
          <Link
            href="/dashboard/inventory"
            className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Reset
          </Link>
        </div>
      </form>

      {/* Stats Quick-Look */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Visible Units</p>
          <p className="text-2xl font-black text-slate-900">{inventory?.length || 0}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Visible Value</p>
          <p className="text-2xl font-black text-blue-600">
            ${(inventory?.reduce((acc, curr) => acc + (curr.price || 0), 0) ?? 0).toLocaleString()}
          </p>
        </div>
      </div>

      {params?.error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          {params.error}
        </div>
      ) : null}

      {/* Inventory Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Vehicle</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">VIN</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Price</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Featured</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {inventory && inventory.length > 0 ? (
                inventory.map((item) => (
                  <tr id={`vehicle-${item.id}`} key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <Link
                          href={`/dashboard/inventory/${item.id}?returnTo=${encodeURIComponent(
                            `${inventoryPath}#vehicle-${item.id}`,
                          )}`}
                          className="relative block h-[54px] w-[72px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm transition-transform hover:-translate-y-0.5 hover:border-blue-200"
                          aria-label={`Edit ${item.year} ${item.make} ${item.model}`}
                        >
                          {Array.isArray(item.images) && item.images[0] ? (
                            <Image
                              src={getVehicleImageUrl(item.images[0], {
                                width: 160,
                                height: 120,
                                quality: 56,
                                resize: "cover",
                              })}
                              alt={`${item.year} ${item.make} ${item.model}`}
                              fill
                              className="object-cover"
                              sizes="72px"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-slate-400">
                              <Car size={20} />
                            </span>
                          )}
                        </Link>
                        <div>
                          <p className="font-bold text-slate-900">{item.year} {item.make} {item.model}</p>
                          <p className="text-xs text-slate-400">Added on {new Date(item.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <code className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-600 uppercase">
                        {item.vin}
                      </code>
                    </td>
                    <td className="px-6 py-5">
                      <p className="font-black text-slate-900">${item.price?.toLocaleString()}</p>
                    </td>
                    <td className="px-6 py-5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 uppercase tracking-wider">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <form action={toggleVehicleFeatured}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="is_featured" value={item.is_featured ? "false" : "true"} />
                        <button
                          type="submit"
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                            item.is_featured
                              ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          <Star size={14} className={item.is_featured ? "fill-current" : ""} />
                          {item.is_featured ? "Featured" : "Set featured"}
                        </button>
                      </form>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-4">
                        <Link
                          href={`/dashboard/inventory/${item.id}?returnTo=${encodeURIComponent(
                            `${inventoryPath}#vehicle-${item.id}`,
                          )}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                          aria-label={`Edit ${item.year} ${item.make} ${item.model}`}
                        >
                          <Pencil size={16} />
                        </Link>
                        <Link
                          href={`/dashboard/inventory/${item.id}?returnTo=${encodeURIComponent(
                            `${inventoryPath}#vehicle-${item.id}`,
                          )}#delete`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${item.year} ${item.make} ${item.model}`}
                        >
                          <Trash2 size={16} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-300">
                        <Search size={24} />
                      </div>
                      <p className="text-slate-500 font-medium">
                        {query
                          ? "No vehicles matched this search. Try a different filter."
                          : "No vehicles found. Start by adding one!"}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
