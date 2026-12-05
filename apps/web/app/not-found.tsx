import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <title>Page introuvable - Kabi Delivery</title>
      <p className="text-6xl font-bold text-navy dark:text-white">404</p>
      <h1 className="text-2xl font-semibold">Cette page n&apos;existe pas</h1>
      <p className="max-w-md text-sm text-text-secondary">
        Le lien est peut-être incomplet, ou la vitrine n&apos;est plus publiée.
      </p>
      <Link
        href="/"
        className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
