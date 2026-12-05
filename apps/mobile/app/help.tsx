import { ChevronDown, FileText, MessageSquare, Phone, TriangleAlert } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Card, List, Row, Screen, Section, styles, T } from '@/components/ui';
import { go, useAction } from '@/lib/app';
import { useTheme } from '@/lib/theme';

const FAQ = [
  {
    q: 'Où est ma commande ?',
    a: "Ouvrez Historique, puis la commande en cours : chaque étape s'affiche avec son heure.",
  },
  {
    q: 'Puis-je annuler une commande ?',
    a: "Oui, tant que la préparation n'a pas commencé. Le bouton Annuler se trouve dans le détail de la commande.",
  },
  {
    q: 'À quoi sert le code de remise ?',
    a: 'Donnez ce code au coursier uniquement quand vous avez reçu vos articles. Il confirme la livraison.',
  },
  {
    q: 'Mon paiement a été refusé',
    a: "La commande reste en attente de paiement et n'est pas envoyée aux commerces. Vous pouvez réessayer ou changer de numéro.",
  },
  {
    q: 'Comment obtenir un reçu ou une facture ?',
    a: 'Dans le détail de la commande, touchez Reçu PDF ou Facture. Mon activité permet aussi un export complet.',
  },
];

export default function HelpScreen() {
  const theme = useTheme();
  const [open, setOpen] = useState(0);
  const chat = useAction((s) => s.engagement.openConversation({ kind: 'support' }), {
    onSuccess: (c) => go(`/chat/${c.id}`),
  });
  return (
    <Screen title="Aide et support">
      <List>
        <Row
          icon={MessageSquare}
          title="Écrire au support"
          subtitle="Réponse simulée dans cette démonstration"
          onPress={() => chat.mutate(undefined)}
        />
        <Row icon={Phone} tone="navy" title="Appeler" subtitle="[Numéro à compléter]" />
        <Row
          icon={TriangleAlert}
          tone="warning"
          title="Signaler un problème"
          subtitle="Et suivre mes signalements"
          onPress={() => go('/problem')}
        />
      </List>
      <Section title="Questions fréquentes">
        {FAQ.map((item, i) => (
          <Card
            key={item.q}
            onPress={() => setOpen(open === i ? -1 : i)}
            label={item.q}
            style={{ gap: 8 }}
          >
            <View style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}>
              <T v="medium" style={{ flex: 1 }}>
                {item.q}
              </T>
              <ChevronDown
                size={18}
                color={theme.textSecondary}
                style={{ transform: [{ rotate: open === i ? '180deg' : '0deg' }] }}
              />
            </View>
            {open === i ? <T color="secondary">{item.a}</T> : null}
          </Card>
        ))}
      </Section>
      <List>
        <Row icon={FileText} title="Conditions et confidentialité" onPress={() => go('/terms')} />
      </List>
    </Screen>
  );
}
