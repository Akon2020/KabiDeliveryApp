import { StorefrontBrowser } from '@/components/StorefrontBrowser';
import { PageHeader } from '@/components/ui';

export default function ProvidersPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <PageHeader
        title="Prestataires"
        subtitle="Artisans, réparateurs et services à domicile. Réservez un créneau ou demandez un devis."
      />
      <StorefrontBrowser services />
    </div>
  );
}
