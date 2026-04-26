import { createClient } from "@/utils/supabase/server";
import { Car, Plus, Search, Star } from "lucide-react";
import Link from "next/link";
import { toggleVehicleFeatured } from "./actions";

export const dynamic = "force-dynamic";

type InventoryPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function InventoryPage({ searchParams }: InventoryPageProps) {
  const supabase = await createClient();
  const params = await searchParams;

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
  const { data: inventory } = await supabase
    .from("inventory")
    .select("*")
    .eq("dealer_id", dealership?.id ?? "")
    .order("created_at", { ascending: false });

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

      {/* Stats Quick-Look */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Units</p>
          <p className="text-2xl font-black text-slate-900">{inventory?.length || 0}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Value</p>
          <p className="text-2xl font-black text-blue-600">
            ${inventory?.reduce((acc, curr) => acc + (curr.price || 0), 0).toLocaleString()}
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
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Car size={20} />
                        </div>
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
                          href={`/dashboard/inventory/${item.id}`}
                          className="text-sm font-bold text-slate-400 transition-colors hover:text-blue-600"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/dashboard/inventory/${item.id}#delete`}
                          className="text-sm font-bold text-slate-400 transition-colors hover:text-rose-600"
                        >
                          Delete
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
                      <p className="text-slate-500 font-medium">No vehicles found. Start by adding one!</p>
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
