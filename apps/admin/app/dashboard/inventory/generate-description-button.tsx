"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

import {
  type VehicleDescriptionInput,
  generateVehicleDescription,
} from "./ai-actions";

type GenerateDescriptionButtonProps = {
  formId: string;
  rawVpicData: unknown;
};

function toOptionalString(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim() ? value : undefined;
}

export function GenerateDescriptionButton({
  formId,
  rawVpicData,
}: GenerateDescriptionButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    const form = document.getElementById(formId);

    if (!(form instanceof HTMLFormElement)) {
      setError("Vehicle form was not found.");
      return;
    }

    const formData = new FormData(form);
    const payload: VehicleDescriptionInput = {
      vin: String(formData.get("vin") ?? ""),
      year: String(formData.get("year") ?? ""),
      make: String(formData.get("make") ?? ""),
      model: String(formData.get("model") ?? ""),
      trim: toOptionalString(formData.get("trim")),
      mileage: toOptionalString(formData.get("mileage")),
      price: toOptionalString(formData.get("price")),
      exterior_color: toOptionalString(formData.get("exterior_color")),
      interior_color: toOptionalString(formData.get("interior_color")),
      engine: toOptionalString(formData.get("engine")),
      horsepower: toOptionalString(formData.get("horsepower")),
      transmission: toOptionalString(formData.get("transmission")),
      drivetrain: toOptionalString(formData.get("drivetrain")),
      fuel_economy: toOptionalString(formData.get("fuel_economy")),
      stock_number: toOptionalString(formData.get("stock_number")),
      history_provider_id: toOptionalString(formData.get("history_provider_id")),
      history_report_url: toOptionalString(formData.get("history_report_url")),
      raw_vpic_data: rawVpicData,
    };

    setIsGenerating(true);
    setError(null);

    const result = await generateVehicleDescription(payload);

    if ("error" in result) {
      setError(result.error);
      setIsGenerating(false);
      return;
    }

    const descriptionField = form.querySelector('textarea[name="description"]');

    if (descriptionField instanceof HTMLTextAreaElement) {
      descriptionField.value = result.description;
      descriptionField.dispatchEvent(new Event("input", { bubbles: true }));
    }

    setIsGenerating(false);
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
      >
        <Sparkles className="h-4 w-4" />
        {isGenerating ? "Generating..." : "Generate with AI"}
      </button>
      {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}
