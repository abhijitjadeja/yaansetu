"use server";

import {
  createServiceRoleClient,
  getPreferredContactMethodLabel,
  preferredContactMethodIds,
} from "@repo/db";

import { sendNewLeadEmail } from "./lead-email";

type LeadFormState = {
  status: "idle" | "success" | "error";
  message: string;
};

function toOptionalString(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function submitVehicleLead(
  _prevState: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  const honeypot = toOptionalString(formData.get("website"));

  if (honeypot) {
    return {
      status: "success",
      message: "Thanks. Your request has been received.",
    };
  }

  const dealerSlug = toOptionalString(formData.get("dealerSlug"));
  const vin = toOptionalString(formData.get("vin"));
  const sourcePath = toOptionalString(formData.get("sourcePath"));
  const customerName = toOptionalString(formData.get("customer_name"));
  const customerEmail = toOptionalString(formData.get("customer_email"));
  const customerPhone = toOptionalString(formData.get("customer_phone"));
  const message = toOptionalString(formData.get("message"));
  const preferredContactMethod = toOptionalString(
    formData.get("preferred_contact_method"),
  );

  if (!dealerSlug || !vin) {
    return {
      status: "error",
      message: "Vehicle details are missing. Refresh the page and try again.",
    };
  }

  if (!customerName || !customerEmail) {
    return {
      status: "error",
      message: "Name and email are required.",
    };
  }

  if (!isValidEmail(customerEmail)) {
    return {
      status: "error",
      message: "Enter a valid email address.",
    };
  }

  if (
    !preferredContactMethod ||
    !preferredContactMethodIds.includes(
      preferredContactMethod as (typeof preferredContactMethodIds)[number],
    )
  ) {
    return {
      status: "error",
      message: "Select how you would like the dealer to contact you.",
    };
  }

  if (
    (preferredContactMethod === "phone" || preferredContactMethod === "text") &&
    !customerPhone
  ) {
    return {
      status: "error",
      message: "Phone number is required for phone calls or text messages.",
    };
  }

  try {
    const supabase = createServiceRoleClient();

    const { data: dealership, error: dealershipError } = await supabase
      .from("dealerships")
      .select("id, slug, name, owner_id")
      .eq("slug", dealerSlug)
      .single();

    if (dealershipError || !dealership) {
      return {
        status: "error",
        message: "The dealership could not be found.",
      };
    }

    const { data: vehicle, error: vehicleError } = await supabase
      .from("inventory")
      .select("id, vin, year, make, model, images")
      .eq("dealer_id", dealership.id)
      .eq("vin", vin)
      .single();

    if (vehicleError || !vehicle) {
      return {
        status: "error",
        message: "The vehicle could not be found.",
      };
    }

    const vehicleImages = Array.isArray(vehicle.images)
      ? vehicle.images.filter(Boolean)
      : [];
    const vehicleTitle = [vehicle.year, vehicle.make, vehicle.model]
      .filter(Boolean)
      .join(" ");

    const { data: lead, error: insertError } = await supabase
      .from("leads")
      .insert({
        vehicle_id: vehicle.id,
        dealer_id: dealership.id,
        vehicle_vin: vehicle.vin,
        vehicle_title: vehicleTitle || null,
        vehicle_image_url: vehicleImages[0] ?? null,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        preferred_contact_method: preferredContactMethod,
        message,
        source: "storefront",
        source_path: sourcePath,
        dealer_slug: dealership.slug,
      })
      .select("id")
      .single();

    if (insertError) {
      return {
        status: "error",
        message: insertError.message,
      };
    }

    if (dealership.owner_id && lead?.id) {
      try {
        const { data: ownerResult } = await supabase.auth.admin.getUserById(
          dealership.owner_id,
        );
        const dealerEmail = ownerResult.user?.email;

        if (dealerEmail) {
          await sendNewLeadEmail({
            customerEmail,
            customerName,
            customerPhone,
            dealerEmail,
            dealerName: dealership.name || "Your dealership",
            message,
            preferredContactMethod: getPreferredContactMethodLabel(preferredContactMethod),
            vehicleVin: vehicle.vin,
            vehicleTitle: vehicleTitle || "Vehicle inquiry",
          });
        }
      } catch (emailError) {
        console.error(
          "Lead was saved, but the dealer email notification failed:",
          emailError,
        );
      }
    }

    return {
      status: "success",
      message:
        "Your message has been sent to the dealer. They can now follow up using your preferred contact method.",
    };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error ? error.message : "Lead submission failed. Please try again.",
    };
  }
}
