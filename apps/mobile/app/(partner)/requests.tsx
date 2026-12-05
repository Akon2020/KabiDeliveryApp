import { Bell, FileText, MessageSquare, Store } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { BookingRequests } from '@/components/partner/BookingRequests';
import { DeliveryRequests } from '@/components/partner/DeliveryRequests';
import { RideRequests } from '@/components/partner/RideRequests';
import { ShopRequests } from '@/components/partner/ShopRequests';
import { TermsBanner } from '@/components/partner/TermsBanner';
import { Async, Card, Hero, IconButton, Screen, styles, T, Toggle } from '@/components/ui';
import { formatMoney, PARTNER_STATUS } from '@/domain';
import { go, useAction, useData, useUser } from '@/lib/app';
import { usePartner } from '@/lib/partner';
import { useTheme } from '@/lib/theme';

const REQUESTS = {
  commerce: ShopRequests,
  services: BookingRequests,
  transport: RideRequests,
  delivery: DeliveryRequests,
};

export default function RequestsScreen() {
  const theme = useTheme();
  const user = useUser();
  const { query, partner, family, approved } = usePartner();
  const stats = useData(['partner-stats', 1], (s) => s.partnerSpace.stats(1), approved);
  const available = useAction((s, value: boolean) =>
    s.partners.setAvailability(user.partnerId ?? '', value),
  );
  const pause = useAction((s, value: boolean) => s.partners.setPaused(user.partnerId ?? '', value));
  if (!user.partnerId) {
    return (
      <Screen tab title="Espace partenaire">
        <Hero
          icon={Store}
          title="Pas encore partenaire"
          text="Inscrivez votre activité pour recevoir des demandes."
          action="Devenir partenaire"
          onAction={() => go('/partner-onboarding')}
        />
      </Screen>
    );
  }
  const Requests = REQUESTS[family];
  return (
    <Screen
      tab
      title={partner?.displayName ?? 'Demandes'}
      right={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconButton icon={MessageSquare} label="Messages" onPress={() => go('/messages')} />
          <IconButton icon={Bell} label="Notifications" onPress={() => go('/notifications')} />
        </View>
      }
    >
      <Async query={query}>
        {({ partner: p }) =>
          approved ? (
            <>
              <TermsBanner />
              <Card style={{ backgroundColor: theme.primary, gap: 14 }}>
                <View style={[styles.row, { gap: 12 }]}>
                  <View style={{ flex: 1 }}>
                    <T v="heading" style={{ color: theme.onPrimary }}>
                      {p.isAvailable ? (p.isPaused ? 'En pause' : 'Disponible') : 'Indisponible'}
                    </T>
                    <T v="small" style={{ color: theme.onPrimary }}>
                      {p.isAvailable && !p.isPaused
                        ? 'Vous recevez des demandes'
                        : 'Aucune nouvelle demande'}
                    </T>
                  </View>
                  <Toggle
                    label="Disponible"
                    value={p.isAvailable}
                    onChange={(v) => available.mutate(v)}
                  />
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {[
                    [formatMoney(stats.data?.sales ?? 0), "Aujourd'hui"],
                    [String(stats.data?.orders ?? 0), 'Opérations'],
                    [p.ratingAverage?.toFixed(1).replace('.', ',') ?? '-', 'Note'],
                  ].map(([value, label]) => (
                    <View key={label} style={{ flex: label === "Aujourd'hui" ? 1.5 : 1 }}>
                      <T v="strong" style={{ color: theme.onPrimary }}>
                        {value}
                      </T>
                      <T v="tiny" style={{ color: theme.onPrimary }}>
                        {label}
                      </T>
                    </View>
                  ))}
                </View>
              </Card>
              {family === 'commerce' && p.isAvailable ? (
                <Card style={[styles.row, { gap: 12 }]}>
                  <View style={{ flex: 1 }}>
                    <T v="medium">Mettre en pause</T>
                    <T v="small" color="secondary">
                      Si la préparation est saturée
                    </T>
                  </View>
                  <Toggle
                    label="Mettre en pause"
                    value={p.isPaused}
                    onChange={(v) => pause.mutate(v)}
                  />
                </Card>
              ) : null}
              <Requests partner={p} />
            </>
          ) : (
            <Hero
              icon={FileText}
              tone={PARTNER_STATUS[p.status].tone}
              title={`Dossier : ${PARTNER_STATUS[p.status].label.toLowerCase()}`}
              text="Vous recevrez des demandes après validation de votre dossier."
              action="Suivre mon dossier"
              onAction={() => go('/partner-file')}
            />
          )
        }
      </Async>
    </Screen>
  );
}
