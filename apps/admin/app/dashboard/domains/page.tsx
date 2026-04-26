import { Globe2 } from "lucide-react";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import { connectCustomDomain } from "./actions";
import { normalizeBusinessSettings } from "../settings/schema";

export const dynamic = "force-dynamic";

type DomainSettingsPageProps = {
  searchParams?: Promise<{
    error?: string;
    saved?: string;
  }>;
};

function getApexDomain(domain: string) {
  const labels = domain.split(".");
  if (labels[0] === "www" && labels.length > 2) {
    return labels.slice(1).join(".");
  }

  return domain;
}

function getWwwDomain(domain: string) {
  const apex = getApexDomain(domain);
  return `www.${apex}`;
}

function DnsRecordRow({
  label,
  name,
  type,
  value,
}: {
  label: string;
  name: string;
  type: string;
  value: string;
}) {
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_100px_1fr_1.5fr] md:items-center">
      <div>
        <p className="text-sm font-bold text-slate-900">{label}</p>
        <p className="mt-1 text-xs text-slate-500">Add this in your DNS provider.</p>
      </div>
      <code className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">
        {type}
      </code>
      <code className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
        {name}
      </code>
      <code className="break-all rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">
        {value}
      </code>
    </div>
  );
}

export default async function DomainSettingsPage({
  searchParams,
}: DomainSettingsPageProps) {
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
    .select("id, name, business_settings")
    .eq("owner_id", user.id)
    .single();

  if (!dealership) {
    redirect("/setup");
  }

  const settings = normalizeBusinessSettings(dealership.business_settings);
  const customDomain = settings.custom_domain ?? "";
  const apexDomain = customDomain ? getApexDomain(customDomain) : "";
  const wwwDomain = customDomain ? getWwwDomain(customDomain) : "";
  const apexTarget = process.env.YAANSETU_APEX_A_RECORD ?? "76.76.21.21";
  const cnameTarget = process.env.YAANSETU_CNAME_RECORD ?? "cname.vercel-dns.com";

  return (
    <div className="space-y-6">
      {params?.error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
          {params.error}
        </p>
      ) : null}

      {params?.saved ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          Domain settings saved. Add the DNS records below at your domain provider.
        </p>
      ) : null}

      <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.06)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-orange-700">
              <Globe2 className="h-4 w-4" />
              Domain Settings
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
              Connect a custom domain
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Let {dealership.name} use a professional domain like www.luxurycars.com for the storefront.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-600">
            Status: {settings.domain_status === "pending_dns" ? "Waiting on DNS" : "Not connected"}
          </div>
        </div>

        <form action={connectCustomDomain} className="mt-8 grid gap-4 md:grid-cols-[1fr_auto]">
          <label className="space-y-2">
            <span className="text-sm font-semibold text-slate-700">Dealer domain</span>
            <input
              name="custom_domain"
              defaultValue={customDomain}
              placeholder="www.luxurycars.com"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
              required
            />
          </label>
          <button className="self-end rounded-2xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_30px_rgba(249,115,22,0.24)] transition hover:bg-orange-600">
            Connect
          </button>
        </form>
      </section>

      <section className="rounded-[2rem] border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
            DNS Instructions
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            Copy these records into GoDaddy, Namecheap, or your DNS provider
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            DNS changes can take a few minutes, but some providers may take up to 24 hours.
          </p>
        </div>

        {customDomain ? (
          <div className="mt-6 space-y-4">
            <DnsRecordRow
              label={`Point ${apexDomain}`}
              type="A"
              name="@"
              value={apexTarget}
            />
            <DnsRecordRow
              label={`Point ${wwwDomain}`}
              type="CNAME"
              name="www"
              value={cnameTarget}
            />
          </div>
        ) : (
          <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center text-sm font-medium text-slate-500">
            Enter a domain above to see the exact DNS records.
          </div>
        )}
      </section>
    </div>
  );
}
