import { z } from "zod";

const optionalText = z.preprocess((value) => {
  const normalized = String(value ?? "").trim();
  return normalized === "" ? undefined : normalized;
}, z.string().optional());

const optionalUrl = z.preprocess((value) => {
  const normalized = String(value ?? "").trim();
  return normalized === "" ? undefined : normalized;
}, z.url().optional());

const optionalHexColor = z.preprocess((value) => {
  const normalized = String(value ?? "").trim();
  return normalized === "" ? undefined : normalized;
}, z.string().regex(/^#([0-9a-fA-F]{6})$/, "Enter a valid hex color").optional());

export const dayKeys = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type DayKey = (typeof dayKeys)[number];

export const dayLabels: Record<DayKey, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

const optionalTime = z.preprocess((value) => {
  const normalized = String(value ?? "").trim();
  return normalized === "" ? undefined : normalized;
}, z.string().regex(/^\d{2}:\d{2}$/, "Enter a valid time").optional());

const hoursEntrySchema = z
  .object({
    open: optionalTime,
    close: optionalTime,
    closed: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    if (!value.closed && (!value.open || !value.close)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Open and close times are required unless the day is closed.",
      });
    }
  });

export type DealerHoursEntry = z.infer<typeof hoursEntrySchema>;
export type DealerHours = Record<DayKey, DealerHoursEntry>;

export const dealerSettingsSchema = z.object({
  name: z.string().trim().min(1, "Dealership name is required"),
  phone: optionalText,
  address: optionalText,
  website_url: optionalUrl,
  logo_url: optionalUrl,
  secondary_logo_url: optionalText,
  tagline: z.string().trim().max(80, "Tagline must be 80 characters or fewer").optional(),
  store_information: z.string().trim().max(2000, "Store information is too long").optional(),
  facebook_url: optionalUrl,
  instagram_url: optionalUrl,
  tiktok_url: optionalUrl,
  primary_color: optionalHexColor,
  secondary_color: optionalHexColor,
  hours: z.record(z.enum(dayKeys), hoursEntrySchema),
});

export type DealerSettingsInput = z.infer<typeof dealerSettingsSchema>;

export type DealerBusinessSettings = {
  tagline?: string;
  store_information?: string;
  secondary_logo_url?: string;
  custom_domain?: string;
  domain_status?: "not_connected" | "pending_dns" | "connected";
  domain_requested_at?: string;
  hours?: DealerHours;
  socials?: {
    facebook?: string;
    instagram?: string;
    tiktok?: string;
  };
  colors?: {
    primary?: string;
    secondary?: string;
  };
};

function emptyHours(): DealerHours {
  return dayKeys.reduce((acc, day) => {
    acc[day] = {
      open: day === "saturday" ? "10:00" : day === "sunday" ? undefined : "09:00",
      close: day === "saturday" ? "17:00" : day === "sunday" ? undefined : "18:00",
      closed: day === "sunday",
    };
    return acc;
  }, {} as DealerHours);
}

export function normalizeBusinessSettings(input: unknown): DealerBusinessSettings {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      tagline: "",
      store_information: "",
      secondary_logo_url: "",
      custom_domain: "",
      domain_status: "not_connected",
      domain_requested_at: "",
      hours: emptyHours(),
      socials: {},
      colors: {
        primary: "#c65b2a",
        secondary: "#112031",
      },
    };
  }

  const settings = input as Record<string, unknown>;
  const socials =
    settings.socials && typeof settings.socials === "object" && !Array.isArray(settings.socials)
      ? (settings.socials as Record<string, unknown>)
      : {};
  const colors =
    settings.colors && typeof settings.colors === "object" && !Array.isArray(settings.colors)
      ? (settings.colors as Record<string, unknown>)
      : {};
  const hours =
    settings.hours && typeof settings.hours === "object" && !Array.isArray(settings.hours)
      ? (settings.hours as Record<string, unknown>)
      : {};

  const normalizedHours = emptyHours();
  for (const day of dayKeys) {
    const raw = hours[day];
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const record = raw as Record<string, unknown>;
      normalizedHours[day] = {
        open: typeof record.open === "string" ? record.open : normalizedHours[day].open,
        close: typeof record.close === "string" ? record.close : normalizedHours[day].close,
        closed: Boolean(record.closed),
      };
    }
  }

  return {
    tagline: typeof settings.tagline === "string" ? settings.tagline : "",
    store_information:
      typeof settings.store_information === "string" ? settings.store_information : "",
    secondary_logo_url:
      typeof settings.secondary_logo_url === "string" ? settings.secondary_logo_url : "",
    custom_domain: typeof settings.custom_domain === "string" ? settings.custom_domain : "",
    domain_status:
      settings.domain_status === "pending_dns" || settings.domain_status === "connected"
        ? settings.domain_status
        : "not_connected",
    domain_requested_at:
      typeof settings.domain_requested_at === "string" ? settings.domain_requested_at : "",
    hours: normalizedHours,
    socials: {
      facebook: typeof socials.facebook === "string" ? socials.facebook : "",
      instagram: typeof socials.instagram === "string" ? socials.instagram : "",
      tiktok: typeof socials.tiktok === "string" ? socials.tiktok : "",
    },
    colors: {
      primary: typeof colors.primary === "string" ? colors.primary : "#c65b2a",
      secondary: typeof colors.secondary === "string" ? colors.secondary : "#112031",
    },
  };
}
