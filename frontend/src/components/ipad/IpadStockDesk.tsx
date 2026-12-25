"use client";

import { IpadLandscapeStockDesk } from "./landscape/IpadLandscapeStockDesk";
import { IpadPortraitStockDesk } from "./portrait/IpadPortraitStockDesk";
import { useIpadDesk } from "./useIpadDesk";
import { useIpadOrientation } from "./useIpadOrientation";

export function IpadStockDesk({
  symbol,
  deskPathPrefix = "/stocks",
}: {
  symbol: string;
  deskPathPrefix?: string;
}) {
  const orientation = useIpadOrientation();
  const desk = useIpadDesk(symbol);

  return (
    <div className="ipad-orientation-root">
      <div className="ipad-portrait-tree">
        <IpadPortraitStockDesk
          symbol={symbol}
          desk={desk}
          deskPathPrefix={deskPathPrefix}
          chartsActive={orientation === "portrait"}
        />
      </div>
      <div className="ipad-landscape-tree">
        <IpadLandscapeStockDesk
          symbol={symbol}
          desk={desk}
          deskPathPrefix={deskPathPrefix}
          chartsActive={orientation === "landscape"}
        />
      </div>
    </div>
  );
}
