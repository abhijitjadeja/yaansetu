"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import { inventoryUpdateSchema } from "./schema";
import { getStoragePathFromPublicUrl } from "./photo-path";

function parseVehicleId(formData: FormData) {
  return String(formData.get("id") ?? "").trim();
}

function parseInventoryReturnTo(formData: FormData) {
  const returnTo = String(formData.get("returnTo") ?? "").trim();
  return returnTo.startsWith("/dashboard/inventory") ? returnTo : "/dashboard/inventory";
}

async function getDealershipId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: dealership, error } = await supabase
    .from("dealerships")
    .select("id, slug")
    .eq("owner_id", user.id)
    .single();

  if (error || !dealership) {
    redirect("/setup?error=Create%20your%20dealership%20before%20editing%20inventory");
  }

  return { supabase, dealershipId: dealership.id, dealershipSlug: dealership.slug };
}

async function getOwnedVehicle(supabase: Awaited<ReturnType<typeof createClient>>, dealershipId: string, id: string) {
  const { data: vehicle, error } = await supabase
    .from("inventory")
    .select("id, vin, images")
    .eq("id", id)
    .eq("dealer_id", dealershipId)
    .single();

  if (error || !vehicle) {
    redirect(
      `/dashboard/inventory?error=${encodeURIComponent(
        "Vehicle was not found or does not belong to this dealer.",
      )}`,
    );
  }

  return vehicle;
}

type AppendVehiclePhotoUrlsInput = {
  id: string;
  imageUrls: string[];
};

export async function appendVehiclePhotoUrls(input: AppendVehiclePhotoUrlsInput) {
  const { supabase, dealershipId } = await getDealershipId();
  const id = String(input.id ?? "").trim();
  const imageUrls = Array.isArray(input.imageUrls)
    ? input.imageUrls.filter((imageUrl) => {
        try {
          new URL(imageUrl);
          return true;
        } catch {
          return false;
        }
      })
    : [];

  if (!id) {
    return { error: "Vehicle id is required." };
  }

  if (imageUrls.length === 0) {
    return { error: "Select at least one photo to upload." };
  }

  const vehicle = await getOwnedVehicle(supabase, dealershipId, id);
  const existingImages = Array.isArray(vehicle.images) ? vehicle.images.filter(Boolean) : [];
  const nextImages = [...existingImages, ...imageUrls];

  const { error: updateError } = await supabase
    .from("inventory")
    .update({
      images: nextImages,
    })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath(`/dashboard/inventory/${id}`);
  revalidatePath("/dashboard/inventory");

  return { success: true };
}

export async function updateVehicle(formData: FormData) {
  const { supabase, dealershipId } = await getDealershipId();

  const id = parseVehicleId(formData);
  const returnTo = parseInventoryReturnTo(formData);
  const parsedVehicle = inventoryUpdateSchema.safeParse({
    id,
    vin: formData.get("vin"),
    make: formData.get("make"),
    model: formData.get("model"),
    year: formData.get("year"),
    price: formData.get("price"),
    mileage: formData.get("mileage"),
    accident_count: formData.get("accident_count"),
    owner_count: formData.get("owner_count"),
    usage_type: formData.get("usage_type"),
    exterior_color: formData.get("exterior_color"),
    interior_color: formData.get("interior_color"),
    stock_number: formData.get("stock_number"),
    trim: formData.get("trim"),
    engine: formData.get("engine"),
    horsepower: formData.get("horsepower"),
    transmission: formData.get("transmission"),
    drivetrain: formData.get("drivetrain"),
    fuel_economy: formData.get("fuel_economy"),
    history_report_url: formData.get("history_report_url"),
    history_provider_id: formData.get("history_provider_id"),
    received_at: formData.get("received_at"),
    sold_at: formData.get("sold_at"),
    internal_notes: formData.get("internal_notes"),
    description: formData.get("description"),
    status: formData.get("statusOverride") ?? formData.get("status") ?? "draft",
    is_featured: formData.get("is_featured"),
    images: [],
    raw_vpic_data: {},
  });

  if (!parsedVehicle.success) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        parsedVehicle.error.issues[0]?.message ?? "Vehicle details are invalid.",
      )}`,
    );
  }

  const { error } = await supabase
    .from("inventory")
    .update(
      {
        vin: parsedVehicle.data.vin,
        make: parsedVehicle.data.make,
        model: parsedVehicle.data.model,
        year: parsedVehicle.data.year,
        price: parsedVehicle.data.price,
        mileage: parsedVehicle.data.mileage ?? null,
        accident_count: parsedVehicle.data.accident_count ?? null,
        owner_count: parsedVehicle.data.owner_count ?? null,
        usage_type: parsedVehicle.data.usage_type ?? null,
        exterior_color: parsedVehicle.data.exterior_color ?? null,
        interior_color: parsedVehicle.data.interior_color ?? null,
        stock_number: parsedVehicle.data.stock_number ?? null,
        trim: parsedVehicle.data.trim ?? null,
        engine: parsedVehicle.data.engine ?? null,
        horsepower: parsedVehicle.data.horsepower ?? null,
        transmission: parsedVehicle.data.transmission ?? null,
        drivetrain: parsedVehicle.data.drivetrain ?? null,
        fuel_economy: parsedVehicle.data.fuel_economy ?? null,
        history_report_url: parsedVehicle.data.history_report_url ?? null,
        history_provider_id: parsedVehicle.data.history_provider_id ?? null,
        received_at: parsedVehicle.data.received_at ?? null,
        sold_at: parsedVehicle.data.sold_at ?? null,
        internal_notes: parsedVehicle.data.internal_notes ?? null,
        description: parsedVehicle.data.description ?? null,
        status: parsedVehicle.data.status,
        is_featured: parsedVehicle.data.is_featured,
      },
      { count: "exact" },
    )
    .eq("id", parsedVehicle.data.id)
    .eq("dealer_id", dealershipId);

  if (error) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(error.message)}`);
  }

  const { count } = await supabase
    .from("inventory")
    .select("id", { count: "exact", head: true })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (count === 0) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Vehicle update was blocked or the record no longer exists.",
      )}`,
    );
  }

  revalidatePath("/dashboard/inventory");
  revalidatePath(`/dashboard/inventory/${id}`);
  redirect(returnTo);
}

export async function toggleVehicleFeatured(formData: FormData) {
  const { supabase, dealershipId, dealershipSlug } = await getDealershipId();
  const id = parseVehicleId(formData);
  const nextFeaturedState = String(formData.get("is_featured") ?? "").trim() === "true";

  if (!id) {
    redirect(`/dashboard/inventory?error=${encodeURIComponent("Vehicle id is required.")}`);
  }

  const { error, count } = await supabase
    .from("inventory")
    .update({ is_featured: nextFeaturedState }, { count: "exact" })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (error) {
    redirect(`/dashboard/inventory?error=${encodeURIComponent(error.message)}`);
  }

  if (!count) {
    redirect(
      `/dashboard/inventory?error=${encodeURIComponent(
        "Vehicle feature update was blocked or the record no longer exists.",
      )}`,
    );
  }

  revalidatePath("/dashboard/inventory");
  if (dealershipSlug) {
    revalidatePath(`/${dealershipSlug}`);
    revalidatePath(`/${dealershipSlug}/inventory`);
  }
  redirect("/dashboard/inventory");
}

export async function deleteVehicle(formData: FormData) {
  const { supabase, dealershipId } = await getDealershipId();

  const id = parseVehicleId(formData);
  const returnTo = parseInventoryReturnTo(formData);
  const confirmText = String(formData.get("confirmText") ?? "").trim().toLowerCase();

  if (!id) {
    redirect(`/dashboard/inventory?error=${encodeURIComponent("Vehicle id is required.")}`);
  }

  if (confirmText !== "confirm") {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Type confirm to delete this vehicle.",
      )}`,
    );
  }

  const vehicle = await getOwnedVehicle(supabase, dealershipId, id);
  const imagePaths = (Array.isArray(vehicle.images) ? vehicle.images : [])
    .map((imageUrl) => getStoragePathFromPublicUrl(imageUrl))
    .filter((path): path is string => Boolean(path));

  if (imagePaths.length > 0) {
    const { error: storageDeleteError } = await supabase.storage
      .from("vehicle-photos")
      .remove(imagePaths);

    if (storageDeleteError) {
      redirect(`/dashboard/inventory?error=${encodeURIComponent(storageDeleteError.message)}`);
    }
  }

  const { error, count } = await supabase
    .from("inventory")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (error) {
    redirect(`/dashboard/inventory?error=${encodeURIComponent(error.message)}`);
  }

  if (!count) {
    redirect(
      `/dashboard/inventory?error=${encodeURIComponent(
        "Vehicle delete was blocked or the record no longer exists.",
      )}`,
    );
  }

  revalidatePath("/dashboard/inventory");
  redirect(returnTo);
}

export async function deleteVehiclePhoto(formData: FormData) {
  const { supabase, dealershipId, dealershipSlug } = await getDealershipId();

  const id = parseVehicleId(formData);
  const returnTo = parseInventoryReturnTo(formData);
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();

  if (!id || !imageUrl) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Photo deletion requires a vehicle and image url.",
      )}`,
    );
  }

  const vehicle = await getOwnedVehicle(supabase, dealershipId, id);
  const currentImages = Array.isArray(vehicle.images) ? vehicle.images.filter(Boolean) : [];

  if (!currentImages.includes(imageUrl)) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Photo was not found on this vehicle.",
      )}`,
    );
  }

  const storagePath = getStoragePathFromPublicUrl(imageUrl);

  if (!storagePath) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Photo url could not be mapped to storage.",
      )}`,
    );
  }

  const { error: removeError } = await supabase.storage
    .from("vehicle-photos")
    .remove([storagePath]);

  if (removeError) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(removeError.message)}`);
  }

  const { error: updateError } = await supabase
    .from("inventory")
    .update({
      images: currentImages.filter((image) => image !== imageUrl),
    })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (updateError) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(updateError.message)}`);
  }

  const { count: deleteUpdateCount } = await supabase
    .from("inventory")
    .select("id", { count: "exact", head: true })
    .eq("id", id)
    .eq("dealer_id", dealershipId)
    .contains("images", [imageUrl]);

  if (deleteUpdateCount) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Photo file was deleted, but the vehicle record still references it.",
      )}`,
    );
  }

  revalidatePath(`/dashboard/inventory/${id}`);
  revalidatePath("/dashboard/inventory");
  if (dealershipSlug) {
    revalidatePath(`/${dealershipSlug}`);
    revalidatePath(`/${dealershipSlug}/inventory`);
    revalidatePath(`/${dealershipSlug}/inventory/${encodeURIComponent(vehicle.vin)}`);
  }
  redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}`);
}

export async function deleteAllVehiclePhotos(formData: FormData) {
  const { supabase, dealershipId, dealershipSlug } = await getDealershipId();

  const id = parseVehicleId(formData);
  const returnTo = parseInventoryReturnTo(formData);
  const confirmText = String(formData.get("confirmText") ?? "").trim().toLowerCase();

  if (!id) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Bulk photo deletion requires a vehicle id.",
      )}`,
    );
  }

  if (confirmText !== "confirm") {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Type confirm to delete all vehicle photos.",
      )}`,
    );
  }

  const vehicle = await getOwnedVehicle(supabase, dealershipId, id);
  const currentImages = Array.isArray(vehicle.images) ? vehicle.images.filter(Boolean) : [];

  if (currentImages.length === 0) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}`);
  }

  const storagePaths = currentImages
    .map((imageUrl) => getStoragePathFromPublicUrl(imageUrl))
    .filter((path): path is string => Boolean(path));

  if (storagePaths.length !== currentImages.length) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "One or more photo urls could not be mapped to storage.",
      )}`,
    );
  }

  const { error: removeError } = await supabase.storage
    .from("vehicle-photos")
    .remove(storagePaths);

  if (removeError) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(removeError.message)}`);
  }

  const { error: updateError } = await supabase
    .from("inventory")
    .update({ images: [] })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (updateError) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(updateError.message)}`);
  }

  const { data: remainingVehicle, error: remainingVehicleError } = await supabase
    .from("inventory")
    .select("images")
    .eq("id", id)
    .eq("dealer_id", dealershipId)
    .single();

  if (remainingVehicleError || (Array.isArray(remainingVehicle?.images) && remainingVehicle.images.length > 0)) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Photo files were deleted, but the vehicle record still references images.",
      )}`,
    );
  }

  revalidatePath(`/dashboard/inventory/${id}`);
  revalidatePath("/dashboard/inventory");
  if (dealershipSlug) {
    revalidatePath(`/${dealershipSlug}`);
    revalidatePath(`/${dealershipSlug}/inventory`);
    revalidatePath(`/${dealershipSlug}/inventory/${encodeURIComponent(vehicle.vin)}`);
  }
  redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}`);
}

export async function setVehiclePrimaryPhoto(formData: FormData) {
  const { supabase, dealershipId, dealershipSlug } = await getDealershipId();

  const id = parseVehicleId(formData);
  const returnTo = parseInventoryReturnTo(formData);
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();

  if (!id || !imageUrl) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Primary photo update requires a vehicle and image url.",
      )}`,
    );
  }

  const vehicle = await getOwnedVehicle(supabase, dealershipId, id);
  const currentImages = Array.isArray(vehicle.images) ? vehicle.images.filter(Boolean) : [];

  if (!currentImages.includes(imageUrl)) {
    redirect(
      `/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(
        "Photo was not found on this vehicle.",
      )}`,
    );
  }

  if (currentImages[0] === imageUrl) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}`);
  }

  const nextImages = [
    imageUrl,
    ...currentImages.filter((image) => image !== imageUrl),
  ];

  const { error: updateError } = await supabase
    .from("inventory")
    .update({ images: nextImages })
    .eq("id", id)
    .eq("dealer_id", dealershipId);

  if (updateError) {
    redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}&error=${encodeURIComponent(updateError.message)}`);
  }

  revalidatePath(`/dashboard/inventory/${id}`);
  revalidatePath("/dashboard/inventory");
  if (dealershipSlug) {
    revalidatePath(`/${dealershipSlug}`);
    revalidatePath(`/${dealershipSlug}/inventory`);
    revalidatePath(`/${dealershipSlug}/inventory/${encodeURIComponent(vehicle.vin)}`);
  }
  redirect(`/dashboard/inventory/${id}?returnTo=${encodeURIComponent(returnTo)}`);
}
