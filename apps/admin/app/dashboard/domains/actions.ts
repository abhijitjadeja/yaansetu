"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/utils/supabase/server";

import { normalizeBusinessSettings } from "../settings/schema";

const domainSchema = z.preprocess(
  (value) => {
    const raw = String(value ?? "").trim().toLowerCase();
    const withoutProtocol = raw.replace(/^https?:\/\//, "");
    const withoutPath = withoutProtocol.split("/")[0] ?? "";
    return withoutPath.replace(/\.$/, "");
  },
  z
    .string()
    .min(4, "Enter a domain name.")
    .max(253, "Domain name is too long.")
    .regex(
      /^(?!-)(?:[a-z0-9-]{1,63}\.)+[a-z]{2,63}$/,
      "Enter a valid domain like www.luxurycars.com.",
    ),
);

export async function connectCustomDomain(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const parsedDomain = domainSchema.safeParse(formData.get("custom_domain"));

  if (!parsedDomain.success) {
    redirect(
      `/dashboard/domains?error=${encodeURIComponent(
        parsedDomain.error.issues[0]?.message ?? "Domain is invalid.",
      )}`,
    );
  }

  const { data: dealership, error: dealershipError } = await supabase
    .from("dealerships")
    .select("id, business_settings")
    .eq("owner_id", user.id)
    .single();

  if (dealershipError || !dealership) {
    redirect("/setup?error=Create%20your%20dealership%20first");
  }

  const businessSettings = {
    ...normalizeBusinessSettings(dealership.business_settings),
    custom_domain: parsedDomain.data,
    domain_status: "pending_dns" as const,
    domain_requested_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from("dealerships")
    .update({ business_settings: businessSettings })
    .eq("id", dealership.id);

  if (error) {
    redirect(`/dashboard/domains?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard/domains");
  redirect("/dashboard/domains?saved=1");
}
