type IPhoneStatusProps = {
  source?: string;
  fallbackReason?: string | null;
  asOf?: string;
};

export function IPhoneStatus({ source, fallbackReason, asOf }: IPhoneStatusProps) {
  const demo = source === "demo";
  return (
    <div
      className={`rounded-2xl border px-3 py-2 text-xs ${
        demo
          ? "border-amber-300/30 bg-amber-400/10 text-amber-100"
          : "border-emerald-300/20 bg-emerald-400/10 text-emerald-100"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">{demo ? "Demo data" : "Live data"}</p>
        {asOf ? (
          <p className="opacity-80">
            {new Date(asOf).toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
              timeZone: "America/New_York",
              timeZoneName: "short",
            })}
          </p>
        ) : null}
      </div>
      {fallbackReason ? <p className="mt-1 opacity-75">{fallbackReason}</p> : null}
    </div>
  );
}
