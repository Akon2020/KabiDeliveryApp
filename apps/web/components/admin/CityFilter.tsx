'use client';

import { Chips } from '@/components/ui';
import { CITIES } from '@/domain';

export function CityFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (cityId: string) => void;
}) {
  return (
    <Chips
      label="Ville"
      value={value}
      onChange={onChange}
      options={[
        { value: '', label: 'Toutes' },
        ...CITIES.map((c) => ({ value: c.id, label: c.name })),
      ]}
    />
  );
}

export const cityFilter = {
  key: 'city',
  label: 'Toutes les villes',
  options: CITIES.map((c) => ({ value: c.id, label: c.name })),
};
