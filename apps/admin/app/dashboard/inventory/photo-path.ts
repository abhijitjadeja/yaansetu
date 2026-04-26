export function buildPhotoPath(
  dealershipId: string,
  vehicleVin: string,
  fileName: string,
) {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  return `${dealershipId}/${vehicleVin}/${Date.now()}-${safeName}`;
}

export function getStoragePathFromPublicUrl(imageUrl: string) {
  const marker = "/storage/v1/object/public/vehicle-photos/";
  const startIndex = imageUrl.indexOf(marker);

  if (startIndex === -1) {
    return null;
  }

  return decodeURIComponent(imageUrl.slice(startIndex + marker.length));
}
