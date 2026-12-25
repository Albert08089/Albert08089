"use client";

import { IpadLandscapeDashboard } from "./landscape/IpadLandscapeDashboard";
import { IpadPortraitDashboard } from "./portrait/IpadPortraitDashboard";
import { useIpadMarket } from "./useIpadMarket";
import { useIpadOrientation } from "./useIpadOrientation";

export function IpadDashboard({
  deskPathPrefix = "/stocks",
}: {
  deskPathPrefix?: string;
}) {
  const orientation = useIpadOrientation();
  const market = useIpadMarket();

  return (
    <div className="ipad-orientation-root">
      <div className="ipad-portrait-tree">
        <IpadPortraitDashboard
          market={market}
          deskPathPrefix={deskPathPrefix}
          chartsActive={orientation === "portrait"}
        />
      </div>
      <div className="ipad-landscape-tree">
        <IpadLandscapeDashboard
          market={market}
          deskPathPrefix={deskPathPrefix}
          chartsActive={orientation === "landscape"}
        />
      </div>
    </div>
  );
}
