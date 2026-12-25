"use client";

import { useSyncExternalStore } from "react";

export type IpadOrientation = "portrait" | "landscape";

function readOrientation(): IpadOrientation {
  if (typeof window === "undefined") return "portrait";
  const flagged = document.documentElement.dataset.ipadOrientation;
  if (flagged === "portrait" || flagged === "landscape") return flagged;
  const media = window.matchMedia("(orientation: portrait)");
  const portrait = media.matches || window.innerHeight >= window.innerWidth;
  return portrait ? "portrait" : "landscape";
}

function subscribe(onStoreChange: () => void) {
  const media = window.matchMedia("(orientation: portrait)");
  const update = () => {
    const portrait = media.matches || window.innerHeight >= window.innerWidth;
    document.documentElement.dataset.ipadOrientation = portrait ? "portrait" : "landscape";
    onStoreChange();
  };
  media.addEventListener("change", update);
  window.addEventListener("resize", update);
  window.addEventListener("orientationchange", update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("resize", update);
    window.removeEventListener("orientationchange", update);
  };
}

export function useIpadOrientation(): IpadOrientation {
  return useSyncExternalStore(subscribe, readOrientation, () => "portrait");
}
