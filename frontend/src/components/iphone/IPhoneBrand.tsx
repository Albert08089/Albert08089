import Image from "next/image";
import Link from "next/link";

type IPhoneBrandProps = {
  compact?: boolean;
};

export function IPhoneBrand({ compact = false }: IPhoneBrandProps) {
  if (compact) {
    return (
      <Link href="/" className="inline-flex items-center" aria-label="Modern Trades home">
        <Image
          src="/iphone/modern-trades-mark.png"
          alt="Modern Trades"
          width={44}
          height={36}
          className="h-9 w-11 object-contain"
          priority
        />
      </Link>
    );
  }

  return (
    <Link href="/" className="inline-flex min-w-0 items-center" aria-label="Modern Trades home">
      <Image
        src="/iphone/modern-trades-logo.png"
        alt="Modern Trades"
        width={220}
        height={50}
        className="h-11 w-auto max-w-[min(100%,16.5rem)] object-contain object-left"
        priority
      />
    </Link>
  );
}
