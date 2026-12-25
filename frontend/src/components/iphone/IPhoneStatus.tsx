import { formatUpdatedTime } from "@/lib/format";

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
          : "border-[#14a3a1]/25 bg-[#14a3a1]/10 text-[#d7f6f5]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">{demo ? "Demo data" : "Live data"}</p>
        {asOf ? (
          <p className="opacity-80">{formatUpdatedTime(asOf)}</p>
        ) : null}
      </div>
      {fallbackReason ? <p className="mt-1 opacity-75">{fallbackReason}</p> : null}
    </div>
  );
}
