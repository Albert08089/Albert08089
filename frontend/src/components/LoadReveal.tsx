import type { ReactNode } from "react";

export function LoadReveal({
  ready,
  children,
  className = "",
}: {
  ready: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`load-reveal ${ready ? "is-ready" : ""} ${className}`.trim()}>{children}</div>
  );
}
