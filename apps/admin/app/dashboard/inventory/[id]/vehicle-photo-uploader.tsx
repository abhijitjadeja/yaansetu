"use client";

import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";

import { createClient } from "@/utils/supabase/client";

import { appendVehiclePhotoUrls } from "../actions";
import { buildPhotoPath, getStoragePathFromPublicUrl } from "../photo-path";

type VehiclePhotoUploaderProps = {
  dealershipId: string;
  vehicleId: string;
  vin: string;
};

export function VehiclePhotoUploader({
  dealershipId,
  vehicleId,
  vin,
}: VehiclePhotoUploaderProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const uploadPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      setError("Select at least one photo to upload.");
      return;
    }

    setError("");
    setIsUploading(true);

    const supabase = createClient();
    const uploadedUrls: string[] = [];

    try {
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

        uploadedUrls.push(publicUrl);
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Photo upload failed.");
      setIsUploading(false);
      return;
    }

    const result = await appendVehiclePhotoUrls({
      id: vehicleId,
      imageUrls: uploadedUrls,
    });

    if (result?.error) {
      const uploadedPaths = uploadedUrls
        .map((imageUrl) => getStoragePathFromPublicUrl(imageUrl))
        .filter((path): path is string => Boolean(path));

      if (uploadedPaths.length > 0) {
        await supabase.storage.from("vehicle-photos").remove(uploadedPaths);
      }

      setError(result.error);
      setIsUploading(false);
      return;
    }

    setIsUploading(false);
    router.refresh();
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-col gap-4 rounded-[1.75rem] border border-slate-200 bg-slate-50 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Upload gallery images for this vehicle
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Choose photos once and upload starts immediately.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 font-bold text-white transition-colors hover:bg-blue-700">
          {isUploading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Upload size={18} />
          )}
          {isUploading ? "Uploading Photos..." : "Add Photos"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={isUploading}
            onChange={(event) => {
              void uploadPhotos(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}
