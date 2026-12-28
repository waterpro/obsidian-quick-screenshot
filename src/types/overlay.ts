import type { OutputAction } from "../annotation/model";

export type OverlayLanguage = "zh" | "en";

export type OverlayResultAction = OutputAction | "cancel";

export interface OverlayPayload {
  /** Base64 PNG of the frozen display, without the data URL prefix. */
  base64: string;
  mime: string;
  imageWidth: number;
  imageHeight: number;
  language: OverlayLanguage;
  defaultAction: OutputAction;
  format: "png" | "jpeg" | "webp";
  /** 1-100 */
  quality: number;
  color: string;
  /** Line width in CSS pixels, 1-12. */
  width: number;
  /** Preselect the whole image when the overlay opens (mobile import). */
  initialSelection?: "full";
  /** Show a toolbar button that clears the selection for a new crop. */
  showReselect?: boolean;
  /** Touch-oriented hints and larger text input (mobile). */
  touch?: boolean;
}

export interface OverlayResult {
  action: OverlayResultAction;
  dataUrl?: string;
  mime?: string;
  width?: number;
  height?: number;
  /** Set when the overlay failed after the user confirmed. */
  error?: string;
}
