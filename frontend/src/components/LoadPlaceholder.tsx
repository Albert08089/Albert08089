export function LoadPlaceholder({ className = "" }: { className?: string }) {
  return <div className={`load-shimmer ${className}`.trim()} aria-hidden="true" />;
}
