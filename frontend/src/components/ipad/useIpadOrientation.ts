"use client";

import { useEffect, useState } from "react";

export type IpadOrientation = "portrait" | "landscape";

export function useIpadOrientation(): IpadOrientation | null {
  const [orientation, setOrientation] = useState<IpadOrientation | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(orientation: portrait)");
    const update = () => {
      const portrait = media.matches || window.innerHeight >= window.innerWidth;
      setOrientation(portrait ? "portrait" : "landscape");
    };
    update();
    media.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return orientation;
}
