type VehicleImageOptions = {
  width?: number;
  height?: number;
  quality?: number;
  resize?: "cover" | "contain" | "fill";
};

const STORAGE_PUBLIC_MARKER = "/storage/v1/object/public/vehicle-photos/";
const BRAND_ASSET_PUBLIC_MARKER = "/storage/v1/object/public/brand-assets/";

export function getVehicleImagePath(imageUrl: string) {
  const startIndex = imageUrl.indexOf(STORAGE_PUBLIC_MARKER);

  if (startIndex === -1) {
    return null;
  }

  return decodeURIComponent(imageUrl.slice(startIndex + STORAGE_PUBLIC_MARKER.length));
}

export function getVehicleImageUrl(
  imageUrl: string,
  _options: VehicleImageOptions = {},
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const imagePath = getVehicleImagePath(imageUrl);

  if (!supabaseUrl || !imagePath) {
    return imageUrl;
  }

  return new URL(
    `/storage/v1/object/public/vehicle-photos/${imagePath}`,
    supabaseUrl,
  ).toString();
}

export function getBrandAssetPath(assetUrl: string) {
  const startIndex = assetUrl.indexOf(BRAND_ASSET_PUBLIC_MARKER);

  if (startIndex === -1) {
    return null;
  }

  return decodeURIComponent(assetUrl.slice(startIndex + BRAND_ASSET_PUBLIC_MARKER.length));
}
