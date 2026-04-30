"use client";

import { useRef, useState } from "react";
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async () => {
    const files = fileInputRef.current?.files;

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

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setIsUploading(false);
    router.refresh();
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="space-y-2">
        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
          Add Photos
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="block w-full rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-600"
        />
      </div>
      {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
      <button
        type="button"
        onClick={() => void handleUpload()}
        disabled={isUploading}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 font-bold text-white transition-colors hover:bg-blue-700 disabled:bg-slate-200"
      >
        {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
        Upload Photos
      </button>
    </div>
  );
}
