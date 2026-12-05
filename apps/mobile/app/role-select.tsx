import { Store, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, IconTile, Radio, Screen, styles, T } from '@/components/ui';
import { go } from '@/lib/app';
import { useTheme } from '@/lib/theme';

const ROLES = [
  {
    id: 'client',
    icon: User,
    title: 'Je suis client',
    text: 'Commander, me déplacer, envoyer un colis, réserver un service.',
    tags: ['Commandes', 'Trajets', 'Colis'],
  },
  {
    id: 'partner',
    icon: Store,
    title: 'Je suis partenaire',
    text: 'Proposer mes produits, mes trajets, mes livraisons ou mes services.',
    tags: ['Commerce', 'Transport', 'Coursier', 'Prestataire'],
  },
];

export default function RoleSelectScreen() {
  const theme = useTheme();
  const [role, setRole] = useState('client');
  return (
    <Screen
      title=""
      footer={
        <>
          <Button title="Continuer" onPress={() => go(`/register?role=${role}`)} />
          <Button title="J'ai déjà un compte" kind="ghost" onPress={() => go('/login')} />
        </>
      }
    >
      <T v="display">Comment utiliserez-vous Kabi ?</T>
      <T color="secondary">
        Vous pourrez ajouter une activité de partenaire plus tard depuis votre profil.
      </T>
      {ROLES.map((r) => (
        <Card key={r.id} selected={r.id === role} onPress={() => setRole(r.id)} label={r.title}>
          <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
            <IconTile icon={r.icon} tone="navy" size={52} round={false} />
            <Radio selected={r.id === role} />
          </View>
          <T v="heading">{r.title}</T>
          <T v="small" color="secondary">
            {r.text}
          </T>
          <View style={[styles.wrap, { marginTop: 12 }]}>
            {r.tags.map((tag) => (
              <View
                key={tag}
                style={{
                  backgroundColor: theme.muted,
                  borderRadius: 14,
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                }}
              >
                <T v="tiny">{tag}</T>
              </View>
            ))}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
