type SparklineProps = {
  values: number[];
  positive: boolean;
  className?: string;
};

export function Sparkline({ values, positive, className }: SparklineProps) {
  if (values.length < 2) {
    return <div className={`h-10 w-24 ${className ?? ""}`} />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const width = 120;
  const height = 40;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - ((value - min) / span) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(" ");
  const color = positive ? "#34d399" : "#fb7185";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className ?? "h-10 w-24"}
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
    </svg>
  );
}
