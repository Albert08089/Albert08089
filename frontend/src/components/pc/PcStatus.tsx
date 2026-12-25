type PcStatusProps = {
  source?: string;
  fallbackReason?: string | null;
  asOf?: string;
};

export function PcStatus({ source, fallbackReason, asOf }: PcStatusProps) {
  const demo = source === "demo";
  return (
    <div
      className={`flex shrink-0 items-center justify-between gap-4 rounded-xl border px-4 py-2 text-sm ${
        demo
          ? "border-amber-300/30 bg-amber-400/10 text-amber-100"
          : "border-emerald-300/20 bg-emerald-400/10 text-emerald-100"
      }`}
    >
      <p className="font-medium">{demo ? "Demo / sample market data" : "Live market data"}</p>
      <p className="truncate text-xs opacity-80">
        {fallbackReason
          ? `Fallback reason: ${fallbackReason}`
          : asOf
            ? `Updated ${new Date(asOf).toLocaleString("en-US", {
                timeZone: "America/New_York",
                timeZoneName: "short",
              })}`
            : "Quotes, charts, and headlines from the Rust API"}
      </p>
    </div>
  );
}
