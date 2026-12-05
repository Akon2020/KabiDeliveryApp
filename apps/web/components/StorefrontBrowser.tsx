'use client';

import { Store } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { StorefrontCard } from '@/components/shop';
import { Chips, EmptyState, ErrorState, Field, LoadingRows, Select } from '@/components/ui';
import { CITIES, getDistrictsOfCity, SECTOR_LABELS, type Sector } from '@/domain';
import { useCity } from '@/lib/city';
import { useData } from '@/lib/providers';

const SECTORS: Sector[] = [
  'food',
  'groceries',
  'fashion',
  'electronics',
  'spare_parts',
  'beauty',
  'home',
  'health',
];

/** Liste des vitrines filtrée par ville, quartier, secteur et recherche (TASK-201, TASK-601). */
export function StorefrontBrowser({ services }: { services?: boolean }) {
  const params = useSearchParams();
  const [cityId, setCity] = useCity();
  const [districtId, setDistrict] = useState('');
  const [sector, setSector] = useState<Sector | 'all'>(
    (params.get('secteur') as Sector | null) ?? 'all',
  );
  const [search, setSearch] = useState(params.get('q') ?? '');
  const query = useData(
    ['storefronts', cityId, districtId, services ? 'services' : sector, search],
    (s) =>
      s.catalog.listStorefronts({
        cityId,
        districtId: districtId || undefined,
        sector: services ? 'services' : sector === 'all' ? undefined : sector,
        search: search.trim() || undefined,
        pageSize: 60,
      }),
  );
  const list = (query.data?.results ?? []).filter((s) => services || s.sector !== 'services');
  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-4 md:grid-cols-3">
        <Select
          label="Ville"
          value={cityId}
          onChange={(v) => {
            setCity(v);
            setDistrict('');
          }}
          options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
        />
        <Select
          label="Quartier"
          value={districtId}
          onChange={setDistrict}
          placeholder="Tous les quartiers"
          options={getDistrictsOfCity(cityId).map((d) => ({ value: d.id, label: d.name }))}
        />
        <Field
          label="Recherche"
          type="search"
          placeholder={services ? 'Électricien, coiffure...' : 'Commerce, plat, article...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {services ? null : (
          <div className="md:col-span-3">
            <Chips
              label="Secteur"
              value={sector}
              onChange={setSector}
              options={[
                { value: 'all' as const, label: 'Tous' },
                ...SECTORS.map((s) => ({ value: s, label: SECTOR_LABELS[s] })),
              ]}
            />
          </div>
        )}
      </div>
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <LoadingRows rows={4} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={Store}
          title="Aucun résultat"
          text="Essayez un autre quartier, un autre secteur ou une autre recherche."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((shop, i) => (
            <StorefrontCard key={shop.partnerId} shop={shop} index={i} />
          ))}
        </div>
      )}
    </>
  );
}
