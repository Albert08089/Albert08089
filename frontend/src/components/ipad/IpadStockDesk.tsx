"use client";

import { IpadLandscapeStockDesk } from "./landscape/IpadLandscapeStockDesk";
import { IpadPortraitStockDesk } from "./portrait/IpadPortraitStockDesk";
import { IpadBoot } from "./IpadWidgets";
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

  if (!orientation) return <IpadBoot />;

  return orientation === "portrait" ? (
    <IpadPortraitStockDesk symbol={symbol} desk={desk} deskPathPrefix={deskPathPrefix} />
  ) : (
    <IpadLandscapeStockDesk symbol={symbol} desk={desk} deskPathPrefix={deskPathPrefix} />
  );
}
