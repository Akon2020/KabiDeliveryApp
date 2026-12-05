import Image from 'next/image';
import Link from 'next/link';

export function Logo({ href = '/', label }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2" aria-label="Kabi Delivery, accueil">
      <Image
        src="/logo-navy.png"
        alt="Kabi Delivery"
        width={86}
        height={44}
        priority
        className="h-9 w-auto dark:rounded-md dark:bg-white dark:px-1"
      />
      {label ? (
        <span className="text-xs font-semibold text-navy dark:text-white">{label}</span>
      ) : null}
    </Link>
  );
}
