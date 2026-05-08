import { getHistoryProviderLabel, getVehicleImageUrl, supabase } from "@repo/db";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

export const storefrontDayKeys = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type StorefrontDayKey = (typeof storefrontDayKeys)[number];

export type StorefrontHoursEntry = {
  open?: string;
  close?: string;
  closed?: boolean;
};

export type Dealership = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  phone: string | null;
  address: string | null;
  website_url: string | null;
  business_settings: {
    tagline: string;
    store_information: string;
    secondary_logo_url: string;
    hours: Record<StorefrontDayKey, StorefrontHoursEntry>;
    socials: {
      facebook: string;
      instagram: string;
      tiktok: string;
    };
    colors: {
      primary: string;
      secondary: string;
    };
  };
};

export type InventoryVehicle = {
  id: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  received_at: string | null;
  trim: string | null;
  price: number | null;
  mileage: number | null;
  accident_count: number | null;
  owner_count: number | null;
  usage_type: string | null;
  exterior_color: string | null;
  interior_color: string | null;
  transmission: string | null;
  drivetrain: string | null;
  fuel_economy: string | null;
  history_report_url: string | null;
  history_provider_id: string | null;
  engine: string | null;
  horsepower: string | null;
  description: string | null;
  status: string | null;
  images: string[] | null;
  stock_number: string | null;
  is_featured: boolean | null;
  is_electric: boolean | null;
  ev_range_miles: number | null;
  battery_capacity_kwh: number | null;
  battery_health_percent: number | null;
};

export const inventorySortOptions = [
  "newest",
  "price_asc",
  "price_desc",
  "year_desc",
  "mileage_asc",
] as const;

export type InventorySortOption = (typeof inventorySortOptions)[number];
export const inventoryPageSize = 12;
export type DealerInventoryFilters = {
  query: string;
  make: string;
  maxPrice: number | null;
  evOnly: boolean;
};

type DealerInventoryFacets = {
  makes: string[];
};

export function normalizeInventorySort(value: string | null | undefined): InventorySortOption {
  if (value && inventorySortOptions.includes(value as InventorySortOption)) {
    return value as InventorySortOption;
  }

  return "newest";
}

export function getInventorySortLabel(sort: InventorySortOption) {
  switch (sort) {
    case "price_asc":
      return "Price: Low to High";
    case "price_desc":
      return "Price: High to Low";
    case "year_desc":
      return "Year: Newest First";
    case "mileage_asc":
      return "Mileage: Low to High";
    case "newest":
    default:
      return "Newest arrivals";
  }
}

export function normalizeInventoryPage(value: string | null | undefined) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return 1;
  }

  return Math.min(Math.floor(parsedValue), 999);
}

export function normalizeInventoryQuery(value: string | null | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

export function normalizeInventoryMake(value: string | null | undefined) {
  return typeof value === "string" ? value.trim().slice(0, 40) : "";
}

export function normalizeInventoryMaxPrice(value: string | null | undefined) {
  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return null;
  }

  return Math.min(Math.floor(parsedValue), 1_000_000);
}

export function normalizeInventoryEvOnly(value: string | null | undefined) {
  return value === "1" || value === "true" || value === "on";
}

export async function getDealershipBySlug(slug: string): Promise<Dealership> {
  const { data, error } = await supabase
    .from("dealerships")
    .select("id, name, slug, logo_url, phone, address, website_url, business_settings")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    notFound();
  }

  const rawSettings =
    data.business_settings &&
    typeof data.business_settings === "object" &&
    !Array.isArray(data.business_settings)
      ? (data.business_settings as Record<string, unknown>)
      : {};
  const rawSocials =
    rawSettings.socials &&
    typeof rawSettings.socials === "object" &&
    !Array.isArray(rawSettings.socials)
      ? (rawSettings.socials as Record<string, unknown>)
      : {};
  const rawColors =
    rawSettings.colors &&
    typeof rawSettings.colors === "object" &&
    !Array.isArray(rawSettings.colors)
      ? (rawSettings.colors as Record<string, unknown>)
      : {};
  const rawHours =
    rawSettings.hours &&
    typeof rawSettings.hours === "object" &&
    !Array.isArray(rawSettings.hours)
      ? (rawSettings.hours as Record<string, unknown>)
      : {};

  return {
    ...data,
    business_settings: {
      tagline: typeof rawSettings.tagline === "string" ? rawSettings.tagline : "",
      store_information:
        typeof rawSettings.store_information === "string" ? rawSettings.store_information : "",
      secondary_logo_url:
        typeof rawSettings.secondary_logo_url === "string" ? rawSettings.secondary_logo_url : "",
      hours: storefrontDayKeys.reduce((acc, day) => {
        const rawEntry = rawHours[day];
        if (rawEntry && typeof rawEntry === "object" && !Array.isArray(rawEntry)) {
          const record = rawEntry as Record<string, unknown>;
          acc[day] = {
            open: typeof record.open === "string" ? record.open : undefined,
            close: typeof record.close === "string" ? record.close : undefined,
            closed: Boolean(record.closed),
          };
        } else {
          acc[day] = { closed: day === "sunday" };
        }
        return acc;
      }, {} as Record<StorefrontDayKey, StorefrontHoursEntry>),
      socials: {
        facebook: typeof rawSocials.facebook === "string" ? rawSocials.facebook : "",
        instagram: typeof rawSocials.instagram === "string" ? rawSocials.instagram : "",
        tiktok: typeof rawSocials.tiktok === "string" ? rawSocials.tiktok : "",
      },
      colors: {
        primary: typeof rawColors.primary === "string" ? rawColors.primary : "#c65b2a",
        secondary: typeof rawColors.secondary === "string" ? rawColors.secondary : "#112031",
      },
    },
  };
}

function formatDisplayTime(value: string) {
  const parts = value.split(":");
  if (parts.length !== 2) {
    return value;
  }
  const rawHours = Number(parts[0]);
  const rawMinutes = Number(parts[1]);
  if (!Number.isFinite(rawHours) || !Number.isFinite(rawMinutes)) {
    return value;
  }
  const hours = rawHours;
  const minutes = rawMinutes;
  const suffix = hours >= 12 ? "PM" : "AM";
  const normalizedHours = hours % 12 || 12;
  return `${normalizedHours}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

const shortDayLabels: Record<StorefrontDayKey, string> = {
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
  sunday: "Sun",
};

function areHoursEqual(left: StorefrontHoursEntry, right: StorefrontHoursEntry) {
  return (
    Boolean(left.closed) === Boolean(right.closed) &&
    (left.open ?? "") === (right.open ?? "") &&
    (left.close ?? "") === (right.close ?? "")
  );
}

export function formatWeeklyHours(hours: Record<StorefrontDayKey, StorefrontHoursEntry>) {
  const ranges: Array<{ label: string; value: string }> = [];
  let rangeStart: StorefrontDayKey = storefrontDayKeys[0];
  let previousDay: StorefrontDayKey = storefrontDayKeys[0];

  for (let index = 1; index <= storefrontDayKeys.length; index += 1) {
    const day: StorefrontDayKey | undefined =
      index < storefrontDayKeys.length ? storefrontDayKeys[index] : undefined;
    const shouldFlush = !day || !areHoursEqual(hours[previousDay], hours[day]);

    if (shouldFlush) {
      const label =
        rangeStart === previousDay
          ? shortDayLabels[rangeStart]
          : `${shortDayLabels[rangeStart]}-${shortDayLabels[previousDay]}`;
      const value = hours[previousDay].closed
        ? "Closed"
        : `${formatDisplayTime(hours[previousDay].open ?? "")}-${formatDisplayTime(hours[previousDay].close ?? "")}`;
      ranges.push({ label, value });
      if (day) {
        rangeStart = day;
      }
    }

    if (day) {
      previousDay = day;
    }
  }

  return ranges;
}

type DealerInventoryResult = {
  vehicles: InventoryVehicle[];
  totalCount: number;
};

export async function getDealerInventoryCount(dealerId: string) {
  const { count, error } = await supabase
    .from("inventory")
    .select("id", { count: "exact", head: true })
    .eq("dealer_id", dealerId)
    .in("status", ["available", "pending"]);

  if (error) {
    return 0;
  }

  return count ?? 0;
}

export async function getDealerInventoryFacets(dealerId: string): Promise<DealerInventoryFacets> {
  const { data, error } = await supabase
    .from("inventory")
    .select("make")
    .eq("dealer_id", dealerId)
    .in("status", ["available", "pending"]);

  if (error || !data) {
    return { makes: [] };
  }

  const makes = Array.from(
    new Set(
      data
        .map((entry) => (typeof entry.make === "string" ? entry.make.trim() : ""))
        .filter(Boolean),
    ),
  ).sort((left, right) => left.localeCompare(right));

  return { makes };
}

export async function getDealerInventory(
  dealerId: string,
  sort: InventorySortOption = "newest",
  page = 1,
  filters: DealerInventoryFilters = {
    query: "",
    make: "",
    maxPrice: null,
    evOnly: false,
  },
): Promise<DealerInventoryResult> {
  const selection =
    "id, vin, make, model, year, received_at, trim, price, mileage, accident_count, owner_count, usage_type, exterior_color, interior_color, transmission, drivetrain, fuel_economy, history_report_url, history_provider_id, engine, horsepower, description, status, images, stock_number, is_featured, is_electric, ev_range_miles, battery_capacity_kwh, battery_health_percent";

  let query = supabase
    .from("inventory")
    .select(selection, { count: "exact" })
    .eq("dealer_id", dealerId)
    .in("status", ["available", "pending"]);

  if (filters.query) {
    const escapedQuery = filters.query.replace(/[%_,]/g, "");
    query = query.or(
      [
        `vin.ilike.%${escapedQuery}%`,
        `make.ilike.%${escapedQuery}%`,
        `model.ilike.%${escapedQuery}%`,
        `trim.ilike.%${escapedQuery}%`,
        `stock_number.ilike.%${escapedQuery}%`,
      ].join(","),
    );
  }

  if (filters.make) {
    query = query.eq("make", filters.make);
  }

  if (filters.maxPrice !== null) {
    query = query.lte("price", filters.maxPrice);
  }

  if (filters.evOnly) {
    query = query.eq("is_electric", true);
  }

  switch (sort) {
    case "price_asc":
      query = query
        .order("price", { ascending: true, nullsFirst: false })
        .order("received_at", { ascending: false, nullsFirst: false });
      break;
    case "price_desc":
      query = query
        .order("price", { ascending: false, nullsFirst: false })
        .order("received_at", { ascending: false, nullsFirst: false });
      break;
    case "year_desc":
      query = query
        .order("year", { ascending: false })
        .order("received_at", { ascending: false, nullsFirst: false });
      break;
    case "mileage_asc":
      query = query
        .order("mileage", { ascending: true, nullsFirst: false })
        .order("received_at", { ascending: false, nullsFirst: false });
      break;
    case "newest":
    default:
      query = query
        .order("received_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
  }

  const normalizedPage = Math.max(page, 1);
  const rangeStart = (normalizedPage - 1) * inventoryPageSize;
  const rangeEnd = rangeStart + inventoryPageSize - 1;
  const { data, error, count } = await query.range(rangeStart, rangeEnd);

  if (error || !data) {
    return {
      vehicles: [],
      totalCount: 0,
    };
  }

  return {
    vehicles: data,
    totalCount: count ?? data.length,
  };
}

export async function getDealerFeaturedInventory(dealerId: string): Promise<InventoryVehicle[]> {
  const featuredSelection =
    "id, vin, make, model, year, received_at, trim, price, mileage, accident_count, owner_count, usage_type, exterior_color, interior_color, transmission, drivetrain, fuel_economy, history_report_url, history_provider_id, engine, horsepower, description, status, images, stock_number, is_featured, is_electric, ev_range_miles, battery_capacity_kwh, battery_health_percent";

  const { data: featured, error: featuredError } = await supabase
    .from("inventory")
    .select(featuredSelection)
    .eq("dealer_id", dealerId)
    .eq("is_featured", true)
    .in("status", ["available", "pending"])
    .order("created_at", { ascending: false })
    .limit(3);

  if (!featuredError && featured && featured.length > 0) {
    return featured;
  }

  const { data: fallback, error: fallbackError } = await supabase
    .from("inventory")
    .select(featuredSelection)
    .eq("dealer_id", dealerId)
    .in("status", ["available", "pending"])
    .order("created_at", { ascending: false })
    .limit(3);

  if (fallbackError || !fallback) {
    return [];
  }

  return fallback;
}

export async function getDealerVehicleByVin(
  dealerId: string,
  vin: string,
): Promise<InventoryVehicle> {
  const normalizedVin = decodeURIComponent(vin).trim().toUpperCase();
  const { data, error } = await supabase
    .from("inventory")
    .select(
      "id, vin, make, model, year, received_at, trim, price, mileage, accident_count, owner_count, usage_type, exterior_color, interior_color, transmission, drivetrain, fuel_economy, history_report_url, history_provider_id, engine, horsepower, description, status, images, stock_number, is_featured, is_electric, ev_range_miles, battery_capacity_kwh, battery_health_percent",
    )
    .eq("dealer_id", dealerId)
    .in("status", ["available", "pending"])
    .order("created_at", { ascending: false });

  if (error || !data) {
    notFound();
  }

  const vehicle = data.find(
    (candidate) => typeof candidate.vin === "string" && candidate.vin.trim().toUpperCase() === normalizedVin,
  );

  if (!vehicle) {
    notFound();
  }

  return vehicle;
}

export function formatCurrency(price: number | null) {
  if (price === null) {
    return "Contact dealer";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatMileage(mileage: number | null) {
  if (mileage === null) {
    return "Mileage on request";
  }

  return `${new Intl.NumberFormat("en-US").format(mileage)} mi`;
}

export function formatVehicleHistorySummary(vehicle: Pick<InventoryVehicle, "accident_count" | "owner_count" | "usage_type">) {
  const parts: string[] = [];

  if (typeof vehicle.accident_count === "number") {
    if (vehicle.accident_count === 0) {
      parts.push("No accidents");
    } else if (vehicle.accident_count === 1) {
      parts.push("1 accident reported");
    } else if (vehicle.accident_count > 1) {
      parts.push(`${vehicle.accident_count} accidents reported`);
    }
  }

  if (typeof vehicle.owner_count === "number" && vehicle.owner_count > 0) {
    parts.push(vehicle.owner_count === 1 ? "1 owner" : `${vehicle.owner_count} owners`);
  }

  if (vehicle.usage_type) {
    const labelMap: Record<string, string> = {
      personal: "personal use",
      rental: "rental use",
      fleet: "fleet use",
      commercial: "commercial use",
    };
    parts.push(labelMap[vehicle.usage_type] ?? vehicle.usage_type);
  }

  return parts.join(", ");
}

function toFiniteNumber(value: number | string | null | undefined) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
  }

  return null;
}

export function formatEvRange(rangeMiles: number | null | undefined) {
  const value = toFiniteNumber(rangeMiles);
  if (value === null) {
    return null;
  }

  return `${new Intl.NumberFormat("en-US").format(value)} mi range`;
}

export function formatBatteryCapacity(kwh: number | null | undefined) {
  const value = toFiniteNumber(kwh);
  if (value === null) {
    return null;
  }

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 1,
  }).format(value)} kWh battery`;
}

export function formatBatteryHealth(percent: number | null | undefined) {
  const value = toFiniteNumber(percent);
  if (value === null) {
    return null;
  }

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 1,
  }).format(value)}% battery health`;
}

export function formatEfficiencyLabel(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  if (/\bmpg(e)?\b/i.test(trimmed)) {
    return trimmed;
  }

  return `${trimmed} MPG`;
}

export function isElectricVehicle(vehicle: Pick<InventoryVehicle, "is_electric" | "model" | "trim" | "engine" | "ev_range_miles" | "battery_capacity_kwh" | "battery_health_percent">) {
  if (vehicle.is_electric) {
    return true;
  }

  if (
    vehicle.ev_range_miles !== null ||
    vehicle.battery_capacity_kwh !== null ||
    vehicle.battery_health_percent !== null
  ) {
    return true;
  }

  const searchText = [vehicle.model, vehicle.trim, vehicle.engine]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return /\bev\b|\belectric\b|e-tron|ioniq|leaf|bolt|tesla/.test(searchText);
}

export function getVehicleCardImage(imageUrl: string | null | undefined) {
  if (!imageUrl) {
    return null;
  }

  return getVehicleImageUrl(imageUrl, {
    width: 960,
    height: 720,
    quality: 58,
    resize: "cover",
  });
}

export function getVehicleHeroImage(imageUrl: string | null | undefined) {
  if (!imageUrl) {
    return null;
  }

  return getVehicleImageUrl(imageUrl, {
    width: 1440,
    height: 1080,
    quality: 62,
    resize: "cover",
  });
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return { r: 198, g: 91, b: 42 };
  }

  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

export function getBrandThemeStyle(dealership: Dealership) {
  const primary = dealership.business_settings.colors.primary || "#c65b2a";
  const secondary = dealership.business_settings.colors.secondary || "#112031";
  const { r, g, b } = hexToRgb(primary);

  return {
    "--brand": primary,
    "--brand-strong": secondary,
    "--brand-soft": `rgba(${r}, ${g}, ${b}, 0.12)`,
    "--brand-wash": `rgba(${r}, ${g}, ${b}, 0.24)`,
  } as CSSProperties;
}

export function getPhoneHref(phone: string) {
  const trimmed = phone.trim();
  const hasLeadingPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  const normalized = hasLeadingPlus ? `+${digits}` : digits;

  return `tel:${normalized}`;
}

export function getAddressMapHref(address: string) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", address);
  return url.toString();
}

export function getHistoryProviderAsset(providerId: string | null | undefined) {
  const normalized = providerId && ["carfax", "autocheck", "nicb", "epicvin", "other"].includes(providerId)
    ? providerId
    : "other";

  return {
    label: getHistoryProviderLabel(providerId),
    logoSrc: `/history-providers/${normalized}.svg`,
  };
}
