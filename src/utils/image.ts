const EXTENSION_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  avif: "image/avif",
};

/**
 * Returns a usable image MIME type. Mobile file pickers sometimes provide an
 * empty or generic MIME type; in that case the file extension is used.
 */
export function normalizeImageMime(declaredMime: string | undefined, filename: string): string | null {
  const declared = typeof declaredMime === "string" ? declaredMime.trim().toLowerCase() : "";
  if (declared === "image/jpg" || declared === "image/pjpeg") {
    return "image/jpeg";
  }
  if (declared === "image/x-png") {
    return "image/png";
  }
  if (declared.startsWith("image/")) {
    return declared;
  }
  const match = /\.([a-z0-9]+)$/i.exec(filename);
  if (!match) {
    return null;
  }
  return EXTENSION_MIME[match[1].toLowerCase()] ?? null;
}

/** Fits an image into the available box while preserving its aspect ratio. */
export function fitImageSize(
  availableWidth: number,
  availableHeight: number,
  imageWidth: number,
  imageHeight: number,
): { width: number; height: number } {
  if (
    !Number.isFinite(availableWidth) ||
    !Number.isFinite(availableHeight) ||
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    availableWidth <= 0 ||
    availableHeight <= 0 ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    return { width: 0, height: 0 };
  }
  const scale = Math.min(availableWidth / imageWidth, availableHeight / imageHeight);
  return { width: imageWidth * scale, height: imageHeight * scale };
}
