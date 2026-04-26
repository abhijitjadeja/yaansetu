"use server";

import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export type VehicleDescriptionInput = {
  vin: string;
  year: string | number;
  make: string;
  model: string;
  trim?: string;
  mileage?: string | number;
  price?: string | number;
  exterior_color?: string;
  interior_color?: string;
  engine?: string;
  horsepower?: string;
  transmission?: string;
  drivetrain?: string;
  fuel_economy?: string;
  stock_number?: string;
  history_report_url?: string;
  history_provider_id?: string;
  raw_vpic_data?: unknown;
};

type DescriptionGenerationResult =
  | { description: string }
  | { error: string };

type SupportedAiProvider = "openai" | "google" | "local" | "openai-compatible";

function cleanRecord(record: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]) => {
      if (value === null || value === undefined) {
        return false;
      }

      if (typeof value === "string") {
        return value.trim().length > 0;
      }

      return true;
    }),
  );
}

function getPrimaryVpicRecord(rawVpicData: unknown) {
  if (!rawVpicData || typeof rawVpicData !== "object") {
    return {};
  }

  const payload = rawVpicData as {
    Results?: unknown[];
  };
  const firstResult = Array.isArray(payload.Results) ? payload.Results[0] : rawVpicData;

  if (!firstResult || typeof firstResult !== "object") {
    return {};
  }

  return cleanRecord(firstResult as Record<string, unknown>);
}

function getProvider() {
  const provider = (process.env.AI_PROVIDER || "openai").trim().toLowerCase();

  if (
    provider === "openai" ||
    provider === "google" ||
    provider === "local" ||
    provider === "openai-compatible"
  ) {
    return provider satisfies SupportedAiProvider;
  }

  return "openai" as const;
}

function resolveModel(provider: SupportedAiProvider) {
  const explicitModel = process.env.AI_MODEL?.trim();

  if (explicitModel) {
    return explicitModel;
  }

  if (provider === "google") {
    return "gemini-2.5-flash";
  }

  if (provider === "local" || provider === "openai-compatible") {
    return "local-model";
  }

  return process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
}

function getLanguageModel(provider: SupportedAiProvider, model: string) {
  if (provider === "google") {
    const apiKey = process.env.GOOGLE_API_KEY?.trim();

    if (!apiKey) {
      throw new Error("Set GOOGLE_API_KEY before using Google AI generation.");
    }

    return createGoogleGenerativeAI({
      apiKey,
    })(model);
  }

  if (provider === "local" || provider === "openai-compatible") {
    const baseURL =
      process.env.AI_BASE_URL?.trim() ||
      process.env.LOCAL_LLM_BASE_URL?.trim() ||
      "http://127.0.0.1:11434/v1";
    const apiKey =
      process.env.AI_API_KEY?.trim() ||
      process.env.LOCAL_LLM_API_KEY?.trim() ||
      undefined;

    return createOpenAICompatible({
      name: provider === "local" ? "local-llm" : "openai-compatible",
      baseURL,
      apiKey,
    })(model);
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("Set OPENAI_API_KEY before using OpenAI AI generation.");
  }

  return createOpenAI({
    apiKey,
    baseURL: process.env.AI_BASE_URL?.trim() || undefined,
  })(model);
}

function buildDescriptionPrompt(input: VehicleDescriptionInput) {
  const vehicle = cleanRecord({
    vin: input.vin,
    year: String(input.year ?? "").trim(),
    make: input.make?.trim(),
    model: input.model?.trim(),
    trim: input.trim,
    mileage: input.mileage,
    price: input.price,
    exterior_color: input.exterior_color,
    interior_color: input.interior_color,
    engine: input.engine,
    horsepower: input.horsepower,
    transmission: input.transmission,
    drivetrain: input.drivetrain,
    fuel_economy: input.fuel_economy,
    stock_number: input.stock_number,
    history_provider_id: input.history_provider_id,
    history_report_url: input.history_report_url,
  });
  const vpicData = getPrimaryVpicRecord(input.raw_vpic_data);

  return {
    system:
      "You write retail-ready dealership inventory descriptions. Treat the provided vehicle fields and VPIC decode data as the only source of truth for this exact unit. You can provide general information about the make,model and trim first. This description should include 0-60 speed, horsepower, engine, torque, fuel economy and any review impressions if available. Do not invent packages, options, accident history, ownership history, service history, or condition claims. Do not mention any feature unless it is supported by the supplied vehicle fields or VPIC data or reliable sources. Write 2 short paragraphs in plain text, about 120 to 180 words total. Keep the tone polished, confident, and dealer-ready. No markdown, no bullets, no emojis, and no all-caps hype.",
    prompt: `Vehicle fields:
${JSON.stringify(vehicle, null, 2)}

Decoded VPIC data:
${JSON.stringify(vpicData, null, 2)}

Write a polished retail description for this exact unit using only the known facts above.`,
  };
}

export async function generateVehicleDescription(
  input: VehicleDescriptionInput,
): Promise<DescriptionGenerationResult> {
  const year = String(input.year ?? "").trim();
  const make = input.make?.trim();
  const modelName = input.model?.trim();

  if (!year || !make || !modelName) {
    return { error: "Year, make, and model are required before generating a description." };
  }

  try {
    const provider = getProvider();
    const model = resolveModel(provider);
    const { system, prompt } = buildDescriptionPrompt(input);
    const { text } = await generateText({
      model: getLanguageModel(provider, model),
      system,
      prompt,
      temperature: 0.7,
    });

    const description = text.trim();

    if (!description) {
      return { error: "The AI model returned an empty description." };
    }

    return { description };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Description generation failed.",
    };
  }
}
