"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import {
  type InventoryVehicleInput,
  inventoryVehicleSchema,
} from "../schema";

export async function saveVehicle(formData: InventoryVehicleInput) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: dealership, error: dealershipError } = await supabase
    .from("dealerships")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (dealershipError || !dealership) {
    redirect("/setup?error=Create%20your%20dealership%20before%20adding%20inventory");
  }

  const parsedVehicle = inventoryVehicleSchema.safeParse(formData);

  if (!parsedVehicle.success) {
    return { error: parsedVehicle.error.issues[0]?.message ?? "Vehicle details are invalid." };
  }

  const { error } = await supabase
    .from("inventory")
    .insert([
      {
        ...parsedVehicle.data,
        dealer_id: dealership.id,
        accident_count: parsedVehicle.data.accident_count ?? null,
        owner_count: parsedVehicle.data.owner_count ?? null,
        usage_type: parsedVehicle.data.usage_type ?? null,
        ev_range_miles: parsedVehicle.data.is_electric
          ? (parsedVehicle.data.ev_range_miles ?? null)
          : null,
        battery_capacity_kwh: parsedVehicle.data.is_electric
          ? (parsedVehicle.data.battery_capacity_kwh ?? null)
          : null,
        battery_health_percent: parsedVehicle.data.is_electric
          ? (parsedVehicle.data.battery_health_percent ?? null)
          : null,
      },
    ])
    .select();

  if (error) {
    console.error("Error saving vehicle:", error.message);
    return { error: error.message };
  }

  // This clears the cache so the Inventory Table shows the new car immediately
  revalidatePath("/dashboard/inventory");
  
  // Send them back to the list
  redirect("/dashboard/inventory");
}
