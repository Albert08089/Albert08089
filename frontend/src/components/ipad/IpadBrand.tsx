import Image from "next/image";
import Link from "next/link";

type IpadBrandProps = {
  href: string;
  compact?: boolean;
};

export function IpadBrand({ href, compact = false }: IpadBrandProps) {
  return (
    <Link href={href} className="flex items-center hover:opacity-90" aria-label="Modern Trades">
      <Image
        src="/ipad/modern-trades-logo.png"
        alt="Modern Trades"
        width={1475}
        height={334}
        className={compact ? "h-8 w-auto" : "h-11 w-auto"}
        priority
      />
    </Link>
  );
}
