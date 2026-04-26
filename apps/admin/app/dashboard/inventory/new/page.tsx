import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import { NewVehicleForm } from "./new-vehicle-form";

export const dynamic = "force-dynamic";

export default async function NewVehiclePage() {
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
    redirect("/setup?error=Create%20your%20dealership%20before%20adding%20inventory");
  }

  return <NewVehicleForm dealershipId={dealership.id} />;
}
