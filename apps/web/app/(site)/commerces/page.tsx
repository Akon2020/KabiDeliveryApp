import { StorefrontBrowser } from '@/components/StorefrontBrowser';
import { PageHeader } from '@/components/ui';

export default function StorefrontsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <PageHeader
        title="Commerces"
        subtitle="Restaurants, boutiques, alimentation et petits commerces, par ville et par quartier."
      />
      <StorefrontBrowser />
    </div>
  );
}
