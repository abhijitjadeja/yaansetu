import { z } from "zod";
import { historyProviderIds } from "@repo/db";

const currentYear = new Date().getFullYear() + 1;
const emptyToUndefined = (value: unknown) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

const optionalText = () =>
  z.preprocess(emptyToUndefined, z.string().trim().optional());

const optionalUrl = () =>
  z.preprocess(emptyToUndefined, z.url("Enter a valid URL.").optional());

const optionalNumber = () =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number().int("Must be a whole number.").min(0, "Must be zero or greater.").optional(),
  );

const optionalPositiveCount = () =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number().int("Must be a whole number.").min(1, "Must be at least 1.").optional(),
  );

const optionalDecimal = (minimum: number, message: string) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(minimum, message).optional(),
  );

const optionalPercentage = () =>
  z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int("Must be a whole number.")
      .min(1, "Battery health must be at least 1%.")
      .max(100, "Battery health cannot be more than 100%.")
      .optional(),
  );

const optionalTimestamp = () =>
  z.preprocess(
    emptyToUndefined,
    z
      .string()
      .transform((value) => new Date(value).toISOString())
      .refine((value) => !Number.isNaN(Date.parse(value)), "Date is invalid.")
      .optional(),
  );

const checkboxBoolean = z.preprocess((value) => value === "on" || value === true, z.boolean());

export const inventoryVehicleSchema = z.object({
  vin: z
    .string()
    .trim()
    .length(17, "VIN must be exactly 17 characters.")
    .regex(/^[A-HJ-NPR-Z0-9]+$/i, "VIN must contain only valid VIN characters.")
    .transform((value) => value.toUpperCase()),
  make: z.string().trim().min(1, "Make is required."),
  model: z.string().trim().min(1, "Model is required."),
  year: z.coerce
    .number()
    .int("Year must be a whole number.")
    .min(1886, "Year is too early to be a valid vehicle.")
    .max(currentYear, "Year is too far in the future."),
  price: z.coerce.number().min(0, "Price must be zero or greater."),
  mileage: optionalNumber(),
  exterior_color: optionalText(),
  interior_color: optionalText(),
  stock_number: optionalText(),
  trim: optionalText(),
  engine: optionalText(),
  horsepower: optionalText(),
  transmission: optionalText(),
  drivetrain: optionalText(),
  fuel_economy: optionalText(),
  accident_count: optionalNumber(),
  owner_count: optionalPositiveCount(),
  usage_type: z.preprocess(
    emptyToUndefined,
    z.enum(["personal", "rental", "fleet", "commercial"]).optional(),
  ),
  history_report_url: optionalUrl(),
  history_provider_id: z.preprocess(
    emptyToUndefined,
    z.enum(historyProviderIds).optional(),
  ),
  received_at: optionalTimestamp(),
  sold_at: optionalTimestamp(),
  internal_notes: optionalText(),
  description: optionalText(),
  status: z.enum(["draft", "available", "pending", "sold"]).default("draft"),
  is_featured: checkboxBoolean.default(false),
  is_electric: checkboxBoolean.default(false),
  ev_range_miles: optionalNumber(),
  battery_capacity_kwh: optionalDecimal(0, "Battery capacity must be zero or greater."),
  battery_health_percent: optionalPercentage(),
  images: z.array(z.url("Image url is invalid.")).default([]),
  raw_vpic_data: z.unknown().default({}),
});

export const inventoryUpdateSchema = inventoryVehicleSchema.extend({
  id: z.string().uuid("Vehicle id is invalid."),
});

export type InventoryVehicleInput = z.input<typeof inventoryVehicleSchema>;
