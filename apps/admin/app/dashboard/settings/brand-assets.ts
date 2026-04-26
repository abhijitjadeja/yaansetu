const BRAND_ASSETS_MARKER = "/storage/v1/object/public/brand-assets/";

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9.-]/g, "-").toLowerCase();
}

export function buildLogoPath(dealerId: string, fileName: string) {
  return `${dealerId}/logo-${Date.now()}-${sanitizeFileName(fileName)}`;
}

export function buildSecondaryLogoPath(dealerId: string, fileName: string) {
  return `${dealerId}/secondary-logo-${Date.now()}-${sanitizeFileName(fileName)}`;
}

export function getBrandAssetStoragePath(assetUrl: string) {
  const startIndex = assetUrl.indexOf(BRAND_ASSETS_MARKER);

  if (startIndex === -1) {
    return null;
  }

  return decodeURIComponent(assetUrl.slice(startIndex + BRAND_ASSETS_MARKER.length));
}
