import { createClient } from "@supabase/supabase-js";

export const leadStatusIds = [
  "new",
  "contacted",
  "qualified",
  "sold",
  "lost",
  "spam",
] as const;

export type LeadStatus = (typeof leadStatusIds)[number];

export const leadStatusOptions: Array<{ id: LeadStatus; label: string }> = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "qualified", label: "Qualified" },
  { id: "sold", label: "Sold" },
  { id: "lost", label: "Lost" },
  { id: "spam", label: "Spam" },
];

export const preferredContactMethodIds = ["email", "phone", "text"] as const;

export type PreferredContactMethod = (typeof preferredContactMethodIds)[number];

export const preferredContactMethodOptions: Array<{
  id: PreferredContactMethod;
  label: string;
}> = [
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone call" },
  { id: "text", label: "Text message" },
];

export function getLeadStatusLabel(status: string | null | undefined) {
  return leadStatusOptions.find((option) => option.id === status)?.label ?? "Unknown";
}

export function getPreferredContactMethodLabel(method: string | null | undefined) {
  return (
    preferredContactMethodOptions.find((option) => option.id === method)?.label ?? "Unknown"
  );
}

export function createServiceRoleClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before using service-role actions.",
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
