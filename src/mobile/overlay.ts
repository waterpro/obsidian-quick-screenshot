import { PICKER_PAGE } from "virtual:overlay-page";
import type { OverlayPayload, OverlayResult } from "../types/overlay";
import { fitImageSize } from "../utils/image";

interface ActiveMobileOverlay {
  host: HTMLDivElement;
  finish: (result: OverlayResult | null) => void;
}

let activeOverlay: ActiveMobileOverlay | null = null;

/** Cancels the open mobile annotation overlay, if any. */
export function closeMobileOverlay(): void {
  activeOverlay?.finish({ action: "cancel" });
}

/** Removes any leftover annotation overlay elements (used on plugin unload). */
export function removeMobileOverlays(): void {
  closeMobileOverlay();
  for (const element of Array.from(
    document.querySelectorAll<HTMLElement>(".quick-screenshot-mobile-overlay"),
  )) {
    element.remove();
  }
}

/**
 * Opens the same annotation page used on desktop inside an iframe, sized to the
 * image aspect ratio so selection coordinates map 1:1 to the source image.
 */
export function showMobileOverlay(payload: OverlayPayload): Promise<OverlayResult | null> {
  if (activeOverlay) {
    closeMobileOverlay();
  }
  const size = fitImageSize(
    window.innerWidth - 12,
    window.innerHeight - 12,
    payload.imageWidth,
    payload.imageHeight,
  );
  if (size.width <= 0 || size.height <= 0) {
    return Promise.resolve({ action: "cancel", error: "invalid-image" });
  }

  return new Promise((resolve) => {
    const host = document.createElement("div");
    host.className = "quick-screenshot-mobile-overlay";
    const frame = document.createElement("div");
    frame.className = "quick-screenshot-mobile-frame";
    frame.style.width = `${size.width}px`;
    frame.style.height = `${size.height}px`;
    const iframe = document.createElement("iframe");
    iframe.className = "quick-screenshot-mobile-frame-el";
    iframe.setAttribute("title", "Quick Screenshot");
    iframe.setAttribute("allow", "clipboard-write");
    iframe.srcdoc = PICKER_PAGE;
    frame.appendChild(iframe);
    host.appendChild(frame);

    let settled = false;
    const finish = (value: OverlayResult | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      iframe.onload = null;
      iframe.onerror = null;
      host.remove();
      if (activeOverlay?.host === host) {
        activeOverlay = null;
      }
      resolve(value);
    };
    activeOverlay = { host, finish };

    iframe.onload = () => {
      const start = iframe.contentWindow?.__qsStart;
      if (typeof start !== "function") {
        finish({ action: "cancel", error: "overlay-unavailable" });
        return;
      }
      void start(payload).then(
        (result) => finish(result),
        (error: unknown) =>
          finish({ action: "cancel", error: error instanceof Error ? error.message : String(error) }),
      );
    };
    iframe.onerror = () => finish({ action: "cancel", error: "overlay-load-failed" });
    document.body.appendChild(host);
  });
}
