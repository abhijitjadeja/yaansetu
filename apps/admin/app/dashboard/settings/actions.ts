"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import {
  dayKeys,
  dealerSettingsSchema,
  normalizeBusinessSettings,
} from "./schema";

export async function updateDealerSettings(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: dealership, error: dealershipError } = await supabase
    .from("dealerships")
    .select("id, slug, business_settings")
    .eq("owner_id", user.id)
    .single();

  if (dealershipError || !dealership) {
    redirect("/setup?error=Create%20your%20dealership%20first");
  }

  const parsed = dealerSettingsSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    website_url: formData.get("website_url"),
    logo_url: formData.get("logo_url"),
    secondary_logo_url: formData.get("secondary_logo_url"),
    tagline: formData.get("tagline"),
    store_information: formData.get("store_information"),
    facebook_url: formData.get("facebook_url"),
    instagram_url: formData.get("instagram_url"),
    tiktok_url: formData.get("tiktok_url"),
    primary_color: formData.get("primary_color"),
    secondary_color: formData.get("secondary_color"),
    hours: dayKeys.reduce((acc, day) => {
      acc[day] = {
        open: formData.get(`hours.${day}.open`),
        close: formData.get(`hours.${day}.close`),
        closed: formData.get(`hours.${day}.closed`) === "on",
      };
      return acc;
    }, {} as Record<(typeof dayKeys)[number], { open: FormDataEntryValue | null; close: FormDataEntryValue | null; closed: boolean }>),
  });

  if (!parsed.success) {
    redirect(
      `/dashboard/settings?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid settings")}`,
    );
  }

  const existingSettings = normalizeBusinessSettings(dealership.business_settings);
  const values = parsed.data;

  const business_settings = {
    ...existingSettings,
    tagline: values.tagline ?? "",
    store_information: values.store_information ?? "",
    secondary_logo_url: values.secondary_logo_url ?? "",
    socials: {
      ...(existingSettings.socials ?? {}),
      facebook: values.facebook_url ?? "",
      instagram: values.instagram_url ?? "",
      tiktok: values.tiktok_url ?? "",
    },
    hours: values.hours,
    colors: {
      ...(existingSettings.colors ?? {}),
      primary: values.primary_color ?? "#c65b2a",
      secondary: values.secondary_color ?? "#112031",
    },
  };

  const { error } = await supabase
    .from("dealerships")
    .update({
      name: values.name,
      phone: values.phone ?? null,
      address: values.address ?? null,
      website_url: values.website_url ?? null,
      logo_url: values.logo_url ?? null,
      business_settings,
    })
    .eq("id", dealership.id);

  if (error) {
    redirect(`/dashboard/settings?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/${dealership.slug}`);
  revalidatePath(`/${dealership.slug}/inventory`);
  redirect("/dashboard/settings?saved=1");
}
