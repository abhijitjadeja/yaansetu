"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  Car,
  ChevronLeft,
  Loader2,
  Rocket,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

import { getVehicleImageUrl, historyProviderOptions } from "@repo/db";
import { createClient } from "@/utils/supabase/client";

import { buildPhotoPath, getStoragePathFromPublicUrl } from "../photo-path";
import { generateVehicleDescription } from "../ai-actions";
import { saveVehicle } from "./actions";

type NewVehicleFormProps = {
  dealershipId: string;
};

type InventoryStatus = "draft" | "available" | "pending" | "sold";

function getCurrentLocalDateTimeValue() {
  const now = new Date();
  const timezoneOffsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - timezoneOffsetMs).toISOString().slice(0, 16);
}

export function NewVehicleForm({ dealershipId }: NewVehicleFormProps) {
  const [vin, setVin] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [descriptionError, setDescriptionError] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [rawVpicData, setRawVpicData] = useState<Record<string, unknown>>({});

  const [vehicleData, setVehicleData] = useState({
    make: "",
    model: "",
    year: "",
    price: "",
    mileage: "",
    accident_count: "",
    owner_count: "",
    usage_type: "",
    exterior_color: "",
    interior_color: "",
    stock_number: "",
    trim: "",
    engine: "",
    horsepower: "",
    transmission: "",
    drivetrain: "",
    fuel_economy: "",
    history_report_url: "",
    history_provider_id: "",
    received_at: getCurrentLocalDateTimeValue(),
    sold_at: "",
    internal_notes: "",
    description: "",
    status: "draft" as InventoryStatus,
    is_featured: false,
    is_electric: false,
    ev_range_miles: "",
    battery_capacity_kwh: "",
    battery_health_percent: "",
  });

  const decodeVin = async (vinNumber: string) => {
    if (vinNumber.length !== 17) return;
    setLoading(true);
    setLookupError("");

    try {
      const res = await fetch(
        `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/${vinNumber}?format=json`,
      );
      const json = await res.json();
      const decodedVehicle = json?.Results?.[0];

      if (!decodedVehicle) {
        throw new Error("VIN decode returned no vehicle data.");
      }

      setVehicleData((prev) => ({
        ...prev,
        make: decodedVehicle.Make ?? "",
        model: decodedVehicle.Model ?? "",
        year: decodedVehicle.ModelYear ?? "",
        trim: decodedVehicle.Trim ?? "",
        engine:
          decodedVehicle.DisplacementL && decodedVehicle.EngineCylinders
            ? `${decodedVehicle.DisplacementL}L ${decodedVehicle.EngineCylinders}-cylinder`
            : decodedVehicle.DisplacementL
              ? `${decodedVehicle.DisplacementL}L`
              : decodedVehicle.EngineModel ?? "",
        horsepower:
          decodedVehicle.EngineHP ?? decodedVehicle.EngineKW
            ? `${decodedVehicle.EngineHP ?? decodedVehicle.EngineKW}${decodedVehicle.EngineHP ? " hp" : " kW"}`
            : "",
        transmission:
          decodedVehicle.TransmissionStyle ??
          decodedVehicle.TransmissionSpeeds ??
          "",
        drivetrain: decodedVehicle.DriveType ?? "",
        exterior_color: decodedVehicle.ExteriorColor ?? "",
        interior_color: decodedVehicle.InteriorColor ?? "",
        fuel_economy:
          decodedVehicle.CityMPG && decodedVehicle.HighwayMPG
            ? `${decodedVehicle.CityMPG}/${decodedVehicle.HighwayMPG} City/Hwy`
            : decodedVehicle.CityMPG
              ? `${decodedVehicle.CityMPG} City`
              : decodedVehicle.HighwayMPG
                ? `${decodedVehicle.HighwayMPG} Hwy`
                : "",
      }));
      setRawVpicData(json);
    } catch {
      setLookupError("VIN lookup is unavailable right now. You can try again in a moment.");
      setRawVpicData({});
    } finally {
      setLoading(false);
    }
  };

  const uploadPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    if (vin.length !== 17) {
      setPhotoError("Enter a valid 17-character VIN before uploading photos.");
      return;
    }

    setIsUploadingPhotos(true);
    setPhotoError("");

    const supabase = createClient();

    try {
      const newUrls: string[] = [];

      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) {
          throw new Error(`${file.name} is not a supported image file.`);
        }

        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 10MB upload limit.`);
        }

        const filePath = buildPhotoPath(dealershipId, vin, file.name);
        const { error: uploadError } = await supabase.storage
          .from("vehicle-photos")
          .upload(filePath, file, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("vehicle-photos").getPublicUrl(filePath);

        newUrls.push(publicUrl);
      }

      setPhotoUrls((current) => [...current, ...newUrls]);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Photo upload failed.");
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const removePhoto = async (imageUrl: string) => {
    const supabase = createClient();
    const storagePath = getStoragePathFromPublicUrl(imageUrl);

    if (!storagePath) {
      setPhotoError("Photo url could not be mapped to storage.");
      return;
    }

    setPhotoError("");
    const { error } = await supabase.storage.from("vehicle-photos").remove([storagePath]);

    if (error) {
      setPhotoError(error.message);
      return;
    }

    setPhotoUrls((current) => current.filter((url) => url !== imageUrl));
  };

  const setPrimaryPhoto = (imageUrl: string) => {
    setPhotoUrls((current) => [
      imageUrl,
      ...current.filter((url) => url !== imageUrl),
    ]);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    const submitEvent = e.nativeEvent as SubmitEvent;
    const submitter = submitEvent.submitter;
    const submitIntent =
      submitter instanceof HTMLButtonElement ? submitter.value : vehicleData.status;
    const nextStatus: InventoryStatus =
      submitIntent === "available" ? "available" : "draft";

    const result = await saveVehicle({
      vin,
      ...vehicleData,
      images: photoUrls,
      status: nextStatus,
      is_featured: vehicleData.is_featured,
      raw_vpic_data: rawVpicData,
    });

    if (result?.error) {
      setPhotoError("");
      setLookupError("");
      alert(`Error: ${result.error}`);
      setIsSaving(false);
    }
  };

  const handleGenerateDescription = async () => {
    setDescriptionError("");
    setIsGeneratingDescription(true);

    const result = await generateVehicleDescription({
      vin,
      year: vehicleData.year,
      make: vehicleData.make,
      model: vehicleData.model,
      trim: vehicleData.trim,
      mileage: vehicleData.mileage,
      price: vehicleData.price,
      exterior_color: vehicleData.exterior_color,
      interior_color: vehicleData.interior_color,
      engine: vehicleData.engine,
      horsepower: vehicleData.horsepower,
      transmission: vehicleData.transmission,
      drivetrain: vehicleData.drivetrain,
      fuel_economy: vehicleData.fuel_economy,
      stock_number: vehicleData.stock_number,
      history_provider_id: vehicleData.history_provider_id,
      history_report_url: vehicleData.history_report_url,
      raw_vpic_data: rawVpicData,
    });

    if ("error" in result) {
      setDescriptionError(result.error);
      setIsGeneratingDescription(false);
      return;
    }

    setVehicleData((current) => ({ ...current, description: result.description }));
    setIsGeneratingDescription(false);
  };

  return (
    <div className="mx-auto max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Link
        href="/dashboard/inventory"
        className="group mb-6 flex items-center gap-2 text-slate-500 transition-colors hover:text-blue-600"
      >
        <ChevronLeft size={18} className="transition-transform group-hover:-translate-x-1" />
        <span className="text-sm font-medium">Back to Inventory</span>
      </Link>

      <header className="mb-10">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Add Vehicle</h1>
        <p className="mt-2 text-lg text-slate-500">
          Decode a VIN, upload your gallery, and publish the vehicle in one pass.
        </p>
      </header>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
          <div className="space-y-6">
            <div>
              <label className="mb-3 block text-[11px] font-bold uppercase tracking-widest text-blue-600">
                Step 1: Vehicle Identification (VIN)
              </label>
              <div className="relative">
                <input
                  value={vin}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setVin(val);
                    setLookupError("");
                    setRawVpicData({});
                    if (val.length === 17) decodeVin(val);
                  }}
                  placeholder="ENTER 17-DIGIT VIN"
                  className="w-full rounded-2xl border-2 border-slate-100 bg-slate-50 p-5 font-mono text-xl tracking-[0.2em] outline-none transition-all focus:border-blue-500 focus:bg-white"
                  maxLength={17}
                  required
                />
                <div className="absolute right-5 top-5">
                  {loading ? (
                    <Loader2 className="animate-spin text-blue-600" size={24} />
                  ) : vin.length === 17 ? (
                    <div className="rounded-full bg-emerald-100 p-1 text-emerald-600">
                      <Car size={18} />
                    </div>
                  ) : null}
                </div>
              </div>
              {vin.length > 0 && vin.length < 17 ? (
                <p className="mt-2 flex items-center gap-1 text-xs font-medium text-amber-600">
                  <AlertCircle size={12} /> Needs {17 - vin.length} more characters
                </p>
              ) : null}
              {lookupError ? (
                <p className="mt-2 text-sm font-medium text-rose-600">{lookupError}</p>
              ) : null}
            </div>

            <hr className="border-slate-100" />

            <div>
              <label className="mb-4 block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Step 2: Verify Details
              </label>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Year</p>
                  <input
                    value={vehicleData.year}
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-slate-100 bg-slate-50 p-4 font-bold text-slate-900 focus:outline-none"
                    placeholder="-"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Make</p>
                  <input
                    value={vehicleData.make}
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-slate-100 bg-slate-50 p-4 font-bold text-slate-900 focus:outline-none"
                    placeholder="-"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Model</p>
                  <input
                    value={vehicleData.model}
                    readOnly
                    className="w-full cursor-not-allowed rounded-xl border border-slate-100 bg-slate-50 p-4 font-bold text-slate-900 focus:outline-none"
                    placeholder="-"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4">
              <label className="mb-3 block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Step 3: Set Pricing
              </label>
              <div className="relative">
                <span className="absolute left-5 top-4 text-xl font-bold text-slate-400">$</span>
                <input
                  type="number"
                  value={vehicleData.price}
                  onChange={(e) =>
                    setVehicleData((current) => ({ ...current, price: e.target.value }))
                  }
                  placeholder="0.00"
                  className="w-full rounded-2xl border-2 border-slate-100 p-4 pl-10 text-2xl font-black text-slate-900 outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div className="pt-4">
              <label className="mb-4 block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Step 4: Add Details
              </label>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Mileage</p>
                  <input
                    type="number"
                    value={vehicleData.mileage}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, mileage: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. 42500"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Stock Number</p>
                  <input
                    value={vehicleData.stock_number}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, stock_number: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="Dealer stock number"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Accident Count</p>
                  <input
                    type="number"
                    min="0"
                    value={vehicleData.accident_count}
                    onChange={(e) =>
                      setVehicleData((current) => ({
                        ...current,
                        accident_count: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Owner Count</p>
                  <input
                    type="number"
                    min="1"
                    value={vehicleData.owner_count}
                    onChange={(e) =>
                      setVehicleData((current) => ({
                        ...current,
                        owner_count: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. 1"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Usage Type</p>
                  <select
                    value={vehicleData.usage_type}
                    onChange={(e) =>
                      setVehicleData((current) => ({
                        ...current,
                        usage_type: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                  >
                    <option value="">Select usage type</option>
                    <option value="personal">Personal use</option>
                    <option value="rental">Rental use</option>
                    <option value="fleet">Fleet use</option>
                    <option value="commercial">Commercial use</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Trim</p>
                  <input
                    value={vehicleData.trim}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, trim: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. XLE, EX, Sport"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Exterior Color</p>
                  <input
                    value={vehicleData.exterior_color}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, exterior_color: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. Pearl White"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Interior Color</p>
                  <input
                    value={vehicleData.interior_color}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, interior_color: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. Black"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Engine</p>
                  <input
                    value={vehicleData.engine}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, engine: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. 1.8L 4-cylinder"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Horsepower</p>
                  <input
                    value={vehicleData.horsepower}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, horsepower: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. 126 hp"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Transmission</p>
                  <input
                    value={vehicleData.transmission}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, transmission: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. Automatic"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Drivetrain</p>
                  <input
                    value={vehicleData.drivetrain}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, drivetrain: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. AWD"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Fuel Economy</p>
                  <input
                    value={vehicleData.fuel_economy}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, fuel_economy: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="e.g. 25/31 City/Hwy"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="flex items-start justify-between gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-4">
                    <span>
                      <span className="block text-sm font-bold text-slate-900">
                        Electric Vehicle
                      </span>
                      <span className="mt-1 block text-sm text-slate-500">
                        Add EV-specific range and battery details for this listing.
                      </span>
                    </span>
                    <span className="relative mt-1 inline-flex h-7 w-12 shrink-0 items-center">
                      <input
                        type="checkbox"
                        checked={vehicleData.is_electric}
                        onChange={(e) =>
                          setVehicleData((current) => ({
                            ...current,
                            is_electric: e.target.checked,
                          }))
                        }
                        className="peer sr-only"
                        aria-label="Electric Vehicle"
                      />
                      <span className="absolute inset-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-emerald-600" />
                      <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
                    </span>
                  </label>
                </div>
                {vehicleData.is_electric ? (
                  <section className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:col-span-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-600">
                        EV Specifications
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold uppercase text-slate-400">
                          Range
                        </p>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            value={vehicleData.ev_range_miles}
                            onChange={(e) =>
                              setVehicleData((current) => ({
                                ...current,
                                ev_range_miles: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white p-4 pr-16 font-medium text-slate-900 outline-none focus:border-blue-500"
                            placeholder="0"
                          />
                          <span className="absolute right-4 top-4 text-sm font-bold text-slate-400">
                            Miles
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold uppercase text-slate-400">
                          Battery Capacity
                        </p>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={vehicleData.battery_capacity_kwh}
                            onChange={(e) =>
                              setVehicleData((current) => ({
                                ...current,
                                battery_capacity_kwh: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white p-4 pr-14 font-medium text-slate-900 outline-none focus:border-blue-500"
                            placeholder="0"
                          />
                          <span className="absolute right-4 top-4 text-sm font-bold text-slate-400">
                            kWh
                          </span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="text-[10px] font-bold uppercase text-slate-400">
                          Battery Health
                        </p>
                        <div className="relative">
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={vehicleData.battery_health_percent}
                            onChange={(e) =>
                              setVehicleData((current) => ({
                                ...current,
                                battery_health_percent: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white p-4 pr-12 font-medium text-slate-900 outline-none focus:border-blue-500"
                            placeholder="100"
                          />
                          <span className="absolute right-4 top-4 text-sm font-bold text-slate-400">
                            %
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>
                ) : null}
                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">History Report URL</p>
                  <input
                    type="url"
                    value={vehicleData.history_report_url}
                    onChange={(e) =>
                      setVehicleData((current) => ({
                        ...current,
                        history_report_url: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="https://www.carfax.com/vehicle/..."
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">History Provider ID</p>
                  <select
                    value={vehicleData.history_provider_id}
                    onChange={(e) =>
                      setVehicleData((current) => ({
                        ...current,
                        history_provider_id: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                  >
                    <option value="">Select provider</option>
                    {historyProviderOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Received At</p>
                  <input
                    type="datetime-local"
                    value={vehicleData.received_at}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, received_at: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Sold At</p>
                  <input
                    type="datetime-local"
                    value={vehicleData.sold_at}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, sold_at: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-4">
                    <input
                      type="checkbox"
                      checked={vehicleData.is_featured}
                      onChange={(e) =>
                        setVehicleData((current) => ({
                          ...current,
                          is_featured: e.target.checked,
                        }))
                      }
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <span>
                      <span className="block text-sm font-bold text-slate-900">
                        Feature this vehicle on the storefront
                      </span>
                      <span className="mt-1 block text-sm text-slate-500">
                        Featured vehicles are prioritized on your public homepage.
                      </span>
                    </span>
                  </label>
                  {vehicleData.status === "draft" ? (
                    <p className="text-sm font-medium text-slate-500">
                      Draft vehicles stay in Dealer Hub and do not appear on the storefront.
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Description</p>
                  <div className="mb-3">
                    <button
                      type="button"
                      onClick={() => void handleGenerateDescription()}
                      disabled={isGeneratingDescription || loading}
                      className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                    >
                      <Sparkles size={16} />
                      {isGeneratingDescription ? "Generating..." : "Generate with AI"}
                    </button>
                  </div>
                  <textarea
                    value={vehicleData.description}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, description: e.target.value }))
                    }
                    rows={5}
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="Public marketing description"
                  />
                  {descriptionError ? (
                    <p className="text-sm font-medium text-rose-600">{descriptionError}</p>
                  ) : null}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Internal Notes</p>
                  <textarea
                    value={vehicleData.internal_notes}
                    onChange={(e) =>
                      setVehicleData((current) => ({ ...current, internal_notes: e.target.value }))
                    }
                    rows={4}
                    className="w-full rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 outline-none focus:border-blue-500"
                    placeholder="Private notes for the dealership team"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4">
              <label className="mb-3 block text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Step 5: Add Photos
              </label>
              <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Upload gallery images before publishing
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Photos upload directly and will be attached when the vehicle is created.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 font-bold text-white transition-colors hover:bg-blue-700">
                    {isUploadingPhotos ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Upload size={18} />
                    )}
                    Add Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        void uploadPhotos(event.target.files);
                        event.target.value = "";
                      }}
                    />
                  </label>
                </div>

                {photoError ? (
                  <p className="mt-4 text-sm font-medium text-rose-600">{photoError}</p>
                ) : null}

                {photoUrls.length > 0 ? (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {photoUrls.map((imageUrl, index) => (
                      <div
                        key={imageUrl}
                        className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white"
                      >
                        <Image
                          src={getVehicleImageUrl(imageUrl, {
                            width: 960,
                            height: 720,
                            quality: 60,
                            resize: "cover",
                          })}
                          alt={`Vehicle photo ${index + 1}`}
                          width={1200}
                          height={900}
                          className="h-44 w-full object-cover"
                        />
                        <div className="p-4">
                          <div className="flex flex-wrap gap-2">
                            {index === 0 ? (
                              <span className="inline-flex items-center justify-center rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">
                                Main Photo
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPrimaryPhoto(imageUrl)}
                                className="inline-flex items-center justify-center rounded-2xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-600 transition-colors hover:bg-blue-100"
                              >
                                Make Main
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void removePhoto(imageUrl)}
                              className="inline-flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-2 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-100"
                            >
                              <Trash2 size={16} />
                              Remove Photo
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-200 bg-white px-5 py-8 text-center text-sm font-medium text-slate-500">
                    No photos uploaded yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="submit"
                name="submitIntent"
                value="draft"
                disabled={
                  isSaving || isGeneratingDescription || isUploadingPhotos || !vehicleData.make
                }
                className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-lg font-black text-slate-900 shadow-xl shadow-slate-200/40 transition-all active:scale-[0.98] hover:border-slate-300 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400"
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : (
                  <>
                    <Save size={22} />
                    Save as Draft
                  </>
                )}
              </button>
              <button
                type="submit"
                name="submitIntent"
                value="available"
                disabled={
                  isSaving || isGeneratingDescription || isUploadingPhotos || !vehicleData.make
                }
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 p-5 text-lg font-black text-white shadow-xl shadow-blue-200 transition-all active:scale-[0.98] hover:bg-blue-700 disabled:bg-slate-200"
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : (
                  <>
                    <Rocket size={22} />
                    Publish
                  </>
                )}
              </button>
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">
              Save as draft to keep the vehicle hidden, or publish when it is ready for the storefront.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
