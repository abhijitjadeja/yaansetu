"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { leadStatusIds } from "@repo/db";

import { createClient } from "@/utils/supabase/server";

async function getDealershipContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: dealership, error } = await supabase
    .from("dealerships")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (error || !dealership) {
    redirect("/setup?error=Create%20your%20dealership%20before%20managing%20leads");
  }

  return { supabase, dealershipId: dealership.id };
}

export async function updateLeadStatus(formData: FormData) {
  const { supabase, dealershipId } = await getDealershipContext();
  const id = String(formData.get("id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();

  if (!id) {
    redirect("/dashboard/leads?error=Lead%20id%20is%20required.");
  }

  if (!leadStatusIds.includes(status as (typeof leadStatusIds)[number])) {
    redirect("/dashboard/leads?error=Lead%20status%20is%20invalid.");
  }

  const { data: existingLead, error: existingLeadError } = await supabase
    .from("leads")
    .select("id, contacted_at")
    .eq("id", id)
    .eq("dealer_id", dealershipId)
    .single();

  if (existingLeadError || !existingLead) {
    redirect("/dashboard/leads?error=Lead%20was%20not%20found.");
  }

  const nextContactedAt =
    status === "contacted" && !existingLead.contacted_at
      ? new Date().toISOString()
      : existingLead.contacted_at;

  const { error } = await supabase
    .from("leads")
    .update({
      status,
      contacted_at: nextContactedAt,
      last_activity_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (error) {
    redirect(`/dashboard/leads?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard/leads");
  redirect("/dashboard/leads");
}
