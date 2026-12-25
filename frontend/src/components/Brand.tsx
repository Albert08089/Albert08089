import Image from "next/image";
import Link from "next/link";

type BrandProps = {
  href?: string;
  compact?: boolean;
};

const LOCKUP_WIDTH = 1469;
const LOCKUP_HEIGHT = 326;

export function Brand({ href = "/", compact = false }: BrandProps) {
  const height = compact ? 32 : 44;
  const width = Math.round((LOCKUP_WIDTH / LOCKUP_HEIGHT) * height);

  const content = (
    <Image
      src="/logo.png"
      alt="Modern Trades"
      width={width}
      height={height}
      className={compact ? "h-8 w-auto" : "h-10 w-auto sm:h-11"}
      priority
    />
  );

  if (!href) {
    return <div className="flex min-w-0 items-center">{content}</div>;
  }

  return (
    <Link href={href} className="flex min-w-0 items-center hover:opacity-90">
      {content}
    </Link>
  );
}
