type StatusBannerProps = {
  source?: string;
  fallbackReason?: string | null;
  asOf?: string;
};

export function StatusBanner({ source, fallbackReason, asOf }: StatusBannerProps) {
  const demo = source === "demo";
  return (
    <div
      className={`rounded-2xl border px-4 py-3 text-sm ${
        demo
          ? "border-amber-300/30 bg-amber-400/10 text-amber-100"
          : "border-emerald-300/20 bg-emerald-400/10 text-emerald-100"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          {demo ? "Demo / sample market data" : "Live market data"}
        </p>
        {asOf ? (
          <p className="text-xs opacity-80">
            Updated{" "}
            {new Date(asOf).toLocaleString("en-US", {
              timeZone: "America/New_York",
              timeZoneName: "short",
            })}
          </p>
        ) : null}
      </div>
      {demo ? (
        <p className="mt-1 text-xs opacity-90">
          Live public APIs were unavailable or demo mode is enabled. Figures below are sample
          values so the app still runs without API keys.
        </p>
      ) : (
        <p className="mt-1 text-xs opacity-80">
          Quotes, charts, and headlines are fetched by the Rust API from public internet sources.
        </p>
      )}
      {fallbackReason ? (
        <p className="mt-1 text-xs opacity-75">Fallback reason: {fallbackReason}</p>
      ) : null}
    </div>
  );
}
