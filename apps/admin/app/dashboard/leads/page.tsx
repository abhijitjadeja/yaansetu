import Link from "next/link";

import {
  getLeadStatusLabel,
  getPreferredContactMethodLabel,
  leadStatusOptions,
} from "@repo/db";
import { Mail, MessageSquareMore, Phone } from "lucide-react";

import { createClient } from "@/utils/supabase/server";

import { updateLeadStatus } from "./actions";

export const dynamic = "force-dynamic";

type LeadsPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const supabase = await createClient();
  const params = await searchParams;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
        You must be signed in to view leads.
      </div>
    );
  }

  const { data: dealership } = await supabase
    .from("dealerships")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  const { data: leads } = await supabase
    .from("leads")
    .select("*")
    .eq("dealer_id", dealership?.id ?? "")
    .order("created_at", { ascending: false });

  const totalLeads = leads?.length ?? 0;
  const newLeads = leads?.filter((lead) => lead.status === "new").length ?? 0;
  const contactedLeads = leads?.filter((lead) => lead.status === "contacted").length ?? 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Lead Management</h1>
          <p className="mt-1 text-slate-500">
            Review buyer inquiries and update their status as you work the deal.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Leads</p>
          <p className="text-2xl font-black text-slate-900">{totalLeads}</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">New Leads</p>
          <p className="text-2xl font-black text-orange-600">{newLeads}</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Contacted
          </p>
          <p className="text-2xl font-black text-blue-600">{contactedLeads}</p>
        </div>
      </div>

      {params?.error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Buyer
                </th>
                <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Vehicle
                </th>
                <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Contact
                </th>
                <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Message
                </th>
                <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Status
                </th>
                <th className="px-6 py-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {leads && leads.length > 0 ? (
                leads.map((lead) => (
                  <tr
                    id={`lead-${lead.id}`}
                    key={lead.id}
                    className="scroll-mt-28 align-top transition-colors hover:bg-slate-50/60 target:bg-orange-50/80"
                  >
                    <td className="px-6 py-5">
                      <p className="font-bold text-slate-900">{lead.customer_name}</p>
                      <div className="mt-3 flex flex-col gap-2 text-sm text-slate-500">
                        <a
                          href={`mailto:${lead.customer_email}`}
                          className="inline-flex items-center gap-2 hover:text-blue-600"
                        >
                          <Mail className="h-4 w-4" />
                          {lead.customer_email}
                        </a>
                        {lead.customer_phone ? (
                          <a
                            href={`tel:${String(lead.customer_phone).replace(/\D/g, "")}`}
                            className="inline-flex items-center gap-2 hover:text-blue-600"
                          >
                            <Phone className="h-4 w-4" />
                            {lead.customer_phone}
                          </a>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      {lead.vehicle_id ? (
                        <Link
                          href={`/dashboard/inventory/${lead.vehicle_id}`}
                          className="font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {lead.vehicle_title || "Vehicle record"}
                        </Link>
                      ) : (
                        <p className="font-semibold text-slate-900">
                          {lead.vehicle_title || "Vehicle record"}
                        </p>
                      )}
                      {lead.vehicle_vin ? (
                        <p className="mt-2 text-xs font-mono uppercase tracking-[0.14em] text-slate-400">
                          {lead.vehicle_vin}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-6 py-5">
                      <div className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-slate-600">
                        {getPreferredContactMethodLabel(lead.preferred_contact_method)}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="max-w-sm text-sm leading-6 text-slate-600">
                        {lead.message ? (
                          <>
                            <span className="mr-2 inline-flex align-top text-slate-400">
                              <MessageSquareMore className="h-4 w-4" />
                            </span>
                            {lead.message}
                          </>
                        ) : (
                          <span className="text-slate-400">No message left.</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <form action={updateLeadStatus} className="space-y-3">
                        <input type="hidden" name="id" value={lead.id} />
                        <select
                          name="status"
                          defaultValue={lead.status ?? "new"}
                          className="w-full min-w-[150px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-500"
                        >
                          {leadStatusOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <p className="text-xs font-medium text-slate-400">
                          Current: {getLeadStatusLabel(lead.status)}
                        </p>
                      </form>
                    </td>
                    <td className="px-6 py-5 text-sm text-slate-500">
                      <p>{formatDateTime(lead.created_at)}</p>
                      {lead.contacted_at ? (
                        <p className="mt-2 text-xs text-slate-400">
                          Contacted {formatDateTime(lead.contacted_at)}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                        <MessageSquareMore className="h-6 w-6" />
                      </div>
                      <p className="font-medium text-slate-500">
                        No leads yet. New storefront inquiries will appear here.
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
