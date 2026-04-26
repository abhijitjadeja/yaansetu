import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import { updateDealerSettings } from "./actions";
import { normalizeBusinessSettings } from "./schema";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

type SettingsPageProps = {
  searchParams?: Promise<{
    error?: string;
    saved?: string;
  }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: dealership } = await supabase
    .from("dealerships")
    .select("id, name, slug, logo_url, phone, address, website_url, business_settings")
    .eq("owner_id", user.id)
    .single();

  if (!dealership) {
    redirect("/setup");
  }

  const businessSettings = normalizeBusinessSettings(dealership.business_settings);

  return (
    <div className="space-y-4">
      {params?.error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
          {params.error}
        </p>
      ) : null}

      {params?.saved ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          Settings updated.
        </p>
      ) : null}

      <SettingsForm
        dealershipId={dealership.id}
        dealershipName={dealership.name}
        slug={dealership.slug}
        logoUrl={dealership.logo_url}
        phone={dealership.phone}
        address={dealership.address}
        websiteUrl={dealership.website_url}
        businessSettings={businessSettings}
        action={updateDealerSettings}
      />
    </div>
  );
}
