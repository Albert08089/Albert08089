import Image from "next/image";
import Link from "next/link";

type PcBrandProps = {
  href?: string;
};

export function PcBrand({ href = "/" }: PcBrandProps) {
  const logo = (
    <Image
      src="/logo-pc.png"
      alt="Modern Trades"
      width={220}
      height={49}
      className="h-11 w-auto"
      priority
    />
  );

  if (!href) {
    return <div className="flex items-center">{logo}</div>;
  }

  return (
    <Link href={href} className="flex items-center hover:opacity-90">
      {logo}
    </Link>
  );
}
