import Image from "next/image";
import Link from "next/link";

type BrandProps = {
  href?: string;
  compact?: boolean;
};

export function Brand({ href = "/", compact = false }: BrandProps) {
  const content = (
    <>
      <Image
        src="/logo.png"
        alt="moderntrades.net logo"
        width={compact ? 36 : 48}
        height={compact ? 36 : 48}
        className="rounded-xl border border-white/10"
        priority
      />
      <span className="min-w-0">
        <span className="block text-lg font-semibold tracking-tight text-white sm:text-xl">
          moderntrades.net
        </span>
        <span className="block text-xs text-cyan-200/90 sm:text-sm">Information is power.</span>
      </span>
    </>
  );

  if (!href) {
    return <div className="flex items-center gap-3">{content}</div>;
  }

  return (
    <Link href={href} className="flex items-center gap-3 hover:opacity-90">
      {content}
    </Link>
  );
}
