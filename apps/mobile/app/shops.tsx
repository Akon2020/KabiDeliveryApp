import { Search, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { ShopCard } from '@/components/shop';
import { Async, Chips, Field, Hero, Screen } from '@/components/ui';
import { CITIES, getDistrictsOfCity, SECTOR_LABELS, type Sector } from '@/domain';
import { useData, useUser } from '@/lib/app';

const SECTORS = Object.keys(SECTOR_LABELS) as Sector[];

export default function ShopsScreen() {
  const user = useUser();
  const [cityId, setCity] = useState(user.cityId ?? 'kinshasa');
  const [districtId, setDistrict] = useState('all');
  const [sector, setSector] = useState<Sector | 'all'>('all');
  const [search, setSearch] = useState('');
  const shops = useData(['shops', cityId, districtId, sector, search], (s) =>
    s.catalog.listStorefronts({
      cityId,
      districtId: districtId === 'all' ? undefined : districtId,
      sector: sector === 'all' ? undefined : sector,
      search: search || undefined,
      pageSize: 50,
    }),
  );
  return (
    <Screen title="Commerces">
      <Field icon={Search} placeholder="Nom du commerce" value={search} onChangeText={setSearch} />
      <Chips
        scroll
        value={cityId}
        onChange={(id) => {
          setCity(id);
          setDistrict('all');
        }}
        options={CITIES.map((c) => ({ value: c.id, label: c.name }))}
      />
      <Chips
        scroll
        outline
        value={districtId}
        onChange={setDistrict}
        options={[
          { value: 'all', label: 'Tous les quartiers' },
          ...getDistrictsOfCity(cityId).map((d) => ({ value: d.id, label: d.name })),
        ]}
      />
      <Chips
        scroll
        outline
        value={sector}
        onChange={setSector}
        options={[
          { value: 'all' as const, label: 'Tous les secteurs' },
          ...SECTORS.map((s) => ({ value: s, label: SECTOR_LABELS[s] })),
        ]}
      />
      <Async query={shops}>
        {(page) =>
          page.results.length === 0 ? (
            <Hero
              icon={Store}
              title="Aucun commerce trouvé"
              text="Essayez un autre quartier ou un autre secteur."
            />
          ) : (
            page.results.map((shop) => <ShopCard key={shop.partnerId} shop={shop} />)
          )
        }
      </Async>
    </Screen>
  );
}
