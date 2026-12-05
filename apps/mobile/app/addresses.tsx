import { Briefcase, House, MapPin, Plus, Trash2 } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  Hero,
  IconButton,
  IconTile,
  Radio,
  Screen,
  styles,
  T,
} from '@/components/ui';
import type { SavedAddress } from '@/domain';
import { confirm, go, useAction, useData } from '@/lib/app';
import { placeOf } from '@/lib/helpers';

const ICONS = { home: House, work: Briefcase, other: MapPin };

export default function AddressesScreen() {
  const query = useData(['addresses'], (s) => s.account.listAddresses());
  const choose = useAction((s, a: SavedAddress) =>
    s.account.saveAddress({ ...a, isDefault: true }),
  );
  const remove = useAction((s, id: string) => s.account.deleteAddress(id), {
    success: 'Adresse supprimée',
  });
  return (
    <Screen
      title="Adresses de livraison"
      footer={<Button title="Nouvelle adresse" icon={Plus} onPress={() => go('/address')} />}
    >
      <Async query={query}>
        {(list) =>
          list.length === 0 ? (
            <Hero icon={MapPin} title="Aucune adresse" text="Ajoutez votre première adresse." />
          ) : (
            list.map((a) => (
              <Card
                key={a.id}
                selected={a.isDefault}
                onPress={() => choose.mutate(a)}
                label={`Livrer à ${a.label ?? a.line}`}
                style={[styles.row, { gap: 12 }]}
              >
                <IconTile icon={ICONS[a.kind]} tone="navy" />
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="strong">{a.label ?? 'Adresse'}</T>
                  <T v="small" color="secondary">
                    {a.line}, {placeOf(a)}
                  </T>
                  {a.isDefault ? <Badge label="Par défaut" tone="brand" /> : null}
                </View>
                <IconButton
                  icon={Trash2}
                  kind="muted"
                  size={40}
                  label={`Supprimer ${a.label ?? a.line}`}
                  onPress={() =>
                    confirm("Supprimer l'adresse", a.line, 'Supprimer', () => remove.mutate(a.id))
                  }
                />
                <Radio selected={a.isDefault} />
              </Card>
            ))
          )
        }
      </Async>
    </Screen>
  );
}
