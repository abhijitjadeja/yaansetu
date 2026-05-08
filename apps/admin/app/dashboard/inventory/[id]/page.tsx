import { Pencil, Trash2 } from "lucide-react";
import { getVehicleImageUrl, historyProviderOptions } from "@repo/db";
import Image from "next/image";
import { notFound } from "next/navigation";

import { createClient } from "@/utils/supabase/server";

import {
  deleteAllVehiclePhotos,
  deleteVehicle,
  deleteVehiclePhoto,
  setVehiclePrimaryPhoto,
  updateVehicle,
} from "../actions";
import {
  InventoryEditorBackLink,
  InventoryEditorCard,
  InventoryEditorHeader,
  InventoryEditorHelperText,
  InventoryEditorStepLabel,
} from "../editor-shell";
import { GenerateDescriptionButton } from "../generate-description-button";
import { VehiclePhotoUploader } from "./vehicle-photo-uploader";

export const dynamic = "force-dynamic";

type InventoryEditPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    returnTo?: string;
  }>;
};

export default async function InventoryEditPage({
  params,
  searchParams,
}: InventoryEditPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: dealership } = await supabase
    .from("dealerships")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (!dealership) {
    notFound();
  }

  const { data: vehicle, error } = await supabase
    .from("inventory")
    .select("*")
    .eq("id", id)
    .eq("dealer_id", dealership.id)
    .single();

  if (error || !vehicle) {
    notFound();
  }

  const inventoryReturnHref =
    typeof query?.returnTo === "string" && query.returnTo.startsWith("/dashboard/inventory")
      ? query.returnTo
      : "/dashboard/inventory";

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <InventoryEditorBackLink href={inventoryReturnHref} />
      <InventoryEditorHeader
        eyebrow="Inventory Editor"
        title={`Edit ${vehicle.year} ${vehicle.make} ${vehicle.model}`}
        description="Update pricing, listing details, and vehicle media from the same editor flow."
      />

      {query?.error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          {query.error}
        </div>
      ) : null}

      <form
        id="vehicle-edit-form"
        action={updateVehicle}
        className="space-y-6"
      >
        <InventoryEditorCard>
        <input type="hidden" name="id" value={vehicle.id} />
        <input type="hidden" name="returnTo" value={inventoryReturnHref} />

        <div className="space-y-8">
          <div>
            <InventoryEditorStepLabel accent>
              Step 1: Vehicle Identification and Status
            </InventoryEditorStepLabel>
          <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              VIN
            </label>
            <input
              name="vin"
              defaultValue={vehicle.vin}
              maxLength={17}
              required
              className="w-full rounded-2xl border-2 border-slate-100 bg-slate-50 p-4 font-mono text-lg uppercase tracking-[0.16em] outline-none transition-all focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Year
            </label>
            <input
              name="year"
              type="number"
              defaultValue={vehicle.year}
              required
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Status
            </label>
            <select
              name="status"
              defaultValue={vehicle.status ?? "draft"}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            >
              <option value="draft">Draft</option>
              <option value="available">Available</option>
              <option value="pending">Pending</option>
              <option value="sold">Sold</option>
            </select>
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-4">
              <input
                name="is_featured"
                type="checkbox"
                defaultChecked={Boolean(vehicle.is_featured)}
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
          </div>
          </div>
          </div>

          <div>
            <InventoryEditorStepLabel className="mb-4">
              Step 2: Pricing and Vehicle Details
            </InventoryEditorStepLabel>
          <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Make
            </label>
            <input
              name="make"
              defaultValue={vehicle.make}
              required
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Model
            </label>
            <input
              name="model"
              defaultValue={vehicle.model}
              required
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Price
            </label>
            <div className="relative">
              <span className="absolute left-5 top-4 text-xl font-bold text-slate-400">$</span>
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                defaultValue={vehicle.price ?? ""}
                required
                className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 pl-10 font-black text-2xl text-slate-900 outline-none transition-all focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Mileage
            </label>
            <input
              name="mileage"
              type="number"
              min="0"
              defaultValue={vehicle.mileage ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Stock Number
            </label>
            <input
              name="stock_number"
              defaultValue={vehicle.stock_number ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Accident Count
            </label>
            <input
              name="accident_count"
              type="number"
              min="0"
              defaultValue={vehicle.accident_count ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Owner Count
            </label>
            <input
              name="owner_count"
              type="number"
              min="1"
              defaultValue={vehicle.owner_count ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Usage Type
            </label>
            <select
              name="usage_type"
              defaultValue={vehicle.usage_type ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            >
              <option value="">Select usage type</option>
              <option value="personal">Personal use</option>
              <option value="rental">Rental use</option>
              <option value="fleet">Fleet use</option>
              <option value="commercial">Commercial use</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Trim
            </label>
            <input
              name="trim"
              defaultValue={vehicle.trim ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Exterior Color
            </label>
            <input
              name="exterior_color"
              defaultValue={vehicle.exterior_color ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Interior Color
            </label>
            <input
              name="interior_color"
              defaultValue={vehicle.interior_color ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Engine
            </label>
            <input
              name="engine"
              defaultValue={vehicle.engine ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Horsepower
            </label>
            <input
              name="horsepower"
              defaultValue={vehicle.horsepower ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Transmission
            </label>
            <input
              name="transmission"
              defaultValue={vehicle.transmission ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Drivetrain
            </label>
            <input
              name="drivetrain"
              defaultValue={vehicle.drivetrain ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Fuel Economy
            </label>
            <input
              name="fuel_economy"
              defaultValue={vehicle.fuel_economy ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>
          </div>
          </div>

          <div>
            <InventoryEditorStepLabel className="mb-4">
              Step 3: Marketing and Timing
            </InventoryEditorStepLabel>
          <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              History Report URL
            </label>
            <input
              name="history_report_url"
              type="url"
              defaultValue={vehicle.history_report_url ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
              placeholder="https://www.carfax.com/vehicle/..."
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              History Provider ID
            </label>
            <select
              name="history_provider_id"
              defaultValue={vehicle.history_provider_id ?? ""}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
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
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Received At
            </label>
            <input
              name="received_at"
              type="datetime-local"
              defaultValue={
                vehicle.received_at
                  ? new Date(vehicle.received_at).toISOString().slice(0, 16)
                  : ""
              }
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Sold At
            </label>
            <input
              name="sold_at"
              type="datetime-local"
              defaultValue={
                vehicle.sold_at ? new Date(vehicle.sold_at).toISOString().slice(0, 16) : ""
              }
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Description
            </label>
            <GenerateDescriptionButton
              formId="vehicle-edit-form"
              rawVpicData={vehicle.raw_vpic_data ?? {}}
            />
            <textarea
              name="description"
              defaultValue={vehicle.description ?? ""}
              rows={5}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-medium text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Internal Notes
            </label>
            <textarea
              name="internal_notes"
              defaultValue={vehicle.internal_notes ?? ""}
              rows={4}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-medium text-slate-900 outline-none transition-all focus:border-blue-500"
            />
          </div>
          </div>
          </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          {vehicle.status === "draft" ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                name="statusOverride"
                value="draft"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-4 font-black text-slate-900 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <Pencil size={18} />
                Save Draft
              </button>
              <button
                type="submit"
                name="statusOverride"
                value="available"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 font-black text-white transition-colors hover:bg-blue-700"
              >
                <Pencil size={18} />
                Publish
              </button>
            </div>
          ) : (
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 font-black text-white transition-colors hover:bg-blue-700"
            >
              <Pencil size={18} />
              Save Changes
            </button>
          )}
        </div>
        <InventoryEditorHelperText>
          Save draft changes to keep the vehicle hidden, or publish when it is ready for the storefront.
        </InventoryEditorHelperText>
        </div>
        </InventoryEditorCard>
      </form>

      <InventoryEditorCard>
        <div className="flex flex-col gap-2">
          <InventoryEditorStepLabel accent className="mb-0">Step 4: Vehicle Photos</InventoryEditorStepLabel>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">
            Upload and manage images
          </h2>
          <p className="text-sm text-slate-500">
            Add gallery images for this vehicle and manage them here.
          </p>
        </div>

        <VehiclePhotoUploader
          dealershipId={dealership.id}
          vehicleId={vehicle.id}
          vin={vehicle.vin}
        />

        {Array.isArray(vehicle.images) && vehicle.images.length > 0 ? (
          <div className="mt-8 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {vehicle.images.map((imageUrl: string, index: number) => (
                <div
                  key={imageUrl}
                  className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-slate-50"
                >
                  <Image
                    src={getVehicleImageUrl(imageUrl, {
                      width: 960,
                      height: 720,
                      quality: 60,
                      resize: "cover",
                    })}
                    alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} photo ${index + 1}`}
                    width={1200}
                    height={900}
                    className="h-56 w-full object-cover"
                  />
                  <form action={deleteVehiclePhoto} className="p-4">
                    <input type="hidden" name="id" value={vehicle.id} />
                    <input type="hidden" name="imageUrl" value={imageUrl} />
                    <input type="hidden" name="returnTo" value={inventoryReturnHref} />
                    <div className="flex flex-wrap gap-2">
                      {index === 0 ? (
                        <span className="inline-flex items-center justify-center rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">
                          Main Photo
                        </span>
                      ) : (
                        <button
                          formAction={setVehiclePrimaryPhoto}
                          type="submit"
                          className="inline-flex items-center justify-center rounded-2xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-600 transition-colors hover:bg-blue-100"
                        >
                          Set as Main Photo
                        </button>
                      )}
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2 text-sm font-bold text-rose-600 transition-colors hover:bg-rose-50"
                      >
                        <Trash2 size={16} />
                        Delete Photo
                      </button>
                    </div>
                  </form>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 rounded-[1.5rem] border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-rose-900">Clear vehicle gallery</p>
                <p className="mt-1 text-sm text-rose-700">
                  Type <span className="font-black lowercase">confirm</span> to remove every uploaded photo for this vehicle in one step.
                </p>
              </div>
              <form action={deleteAllVehiclePhotos} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <input type="hidden" name="id" value={vehicle.id} />
                <input type="hidden" name="returnTo" value={inventoryReturnHref} />
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase tracking-widest text-rose-700">
                    Type Confirm
                  </label>
                  <input
                    name="confirmText"
                    placeholder="confirm"
                    autoComplete="off"
                    className="w-full rounded-2xl border-2 border-rose-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all focus:border-rose-500 sm:w-40"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700"
                >
                  <Trash2 size={16} />
                  Delete All Photos
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="mt-8 rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center text-sm font-medium text-slate-500">
            No photos uploaded yet.
          </div>
        )}
      </InventoryEditorCard>

      <form
        id="delete"
        action={deleteVehicle}
        className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6"
      >
        <input type="hidden" name="id" value={vehicle.id} />
        <input type="hidden" name="returnTo" value={inventoryReturnHref} />
        <InventoryEditorStepLabel accent className="mb-3 text-rose-700">
          Step 5: Remove Vehicle
        </InventoryEditorStepLabel>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-black text-rose-900">Remove this vehicle</h2>
            <p className="mt-1 text-sm text-rose-700">
              Type <span className="font-black lowercase">confirm</span> to delete this vehicle. This action cannot be undone.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-widest text-rose-700">
              Type Confirm
            </label>
            <input
              name="confirmText"
              placeholder="confirm"
              autoComplete="off"
              className="w-full rounded-2xl border-2 border-rose-200 bg-white p-4 text-sm text-slate-900 outline-none transition-all focus:border-rose-500"
              required
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 font-bold text-white transition-colors hover:bg-rose-700"
          >
            <Trash2 size={18} />
            Delete Vehicle
          </button>
        </div>
      </form>

      <div className="pt-2">
        <InventoryEditorBackLink href={inventoryReturnHref} />
      </div>
    </div>
  );
}
