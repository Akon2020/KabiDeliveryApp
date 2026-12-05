import Image from 'next/image';

export function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-teal" aria-busy="true">
      <Image src="/logo-navy.png" alt="Kabi Delivery" width={180} height={96} priority />
    </div>
  );
}
