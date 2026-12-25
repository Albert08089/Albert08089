"use client";

import { IpadLandscapeDashboard } from "./landscape/IpadLandscapeDashboard";
import { IpadPortraitDashboard } from "./portrait/IpadPortraitDashboard";
import { IpadBoot } from "./IpadWidgets";
import { useIpadMarket } from "./useIpadMarket";
import { useIpadOrientation } from "./useIpadOrientation";

export function IpadDashboard({
  deskPathPrefix = "/stocks",
}: {
  deskPathPrefix?: string;
}) {
  const orientation = useIpadOrientation();
  const market = useIpadMarket();

  if (!orientation) return <IpadBoot />;

  return orientation === "portrait" ? (
    <IpadPortraitDashboard market={market} deskPathPrefix={deskPathPrefix} />
  ) : (
    <IpadLandscapeDashboard market={market} deskPathPrefix={deskPathPrefix} />
  );
}
