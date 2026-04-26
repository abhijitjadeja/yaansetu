import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import { setupDealership } from "./actions";

export const dynamic = "force-dynamic";

type SetupPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function SetupPage({ searchParams }: SetupPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: dealership } = await supabase
    .from("dealerships")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (dealership) redirect("/dashboard");

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50">
      <form
        action={setupDealership}
        className="bg-white p-8 rounded-lg shadow-md w-[400px] flex flex-col gap-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Welcome to Yaansetu
          </h1>
          <p className="text-sm text-slate-500">
            Let&apos;s build your bridge to customers.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold">Dealership Name</label>
          <input
            name="name"
            placeholder="e.g. Skyline Motors"
            required
            className="border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold">Your Subdomain</label>
          <div className="flex items-center border rounded overflow-hidden">
            <input
              name="slug"
              placeholder="skyline-motors"
              required
              className="p-2 flex-1 outline-none"
            />
            <span className="bg-slate-100 px-3 py-2 text-slate-500 text-sm">
              .yaansetu.com
            </span>
          </div>
        </div>

        {params?.error && (
          <p className="rounded bg-red-100 p-3 text-sm text-red-700">
            {params.error}
          </p>
        )}

        <button className="bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition-colors">
          Create My Dealership
        </button>
      </form>
    </div>
  );
}
