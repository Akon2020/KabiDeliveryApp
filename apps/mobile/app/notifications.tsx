import {
  Bell,
  Calendar,
  Car,
  CreditCard,
  MessageSquare,
  Package,
  Settings,
  Store,
} from 'lucide-react-native';
import React from 'react';
import { Async, Button, Hero, IconButton, List, Row, Screen, Section, T } from '@/components/ui';
import type { NotificationKind } from '@/domain';
import { go, useAction, useData, useUser } from '@/lib/app';
import { relativeDay, timeOf } from '@/lib/helpers';

const ICONS: Record<NotificationKind, typeof Bell> = {
  order: Package,
  ride: Car,
  booking: Calendar,
  partner_account: Store,
  payment: CreditCard,
  message: MessageSquare,
  system: Bell,
};

/** Les liens de la couche de données suivent la forme de l'API, pas celle des écrans. */
function routeOf(link: string | undefined, isPartner: boolean): string | null {
  const match = link?.match(/^\/(?:partner\/)?(\w+)(?:\/(.+))?$/);
  if (!match) return null;
  const [, resource, id] = match;
  if (resource === 'conversations' && id) return `/chat/${id}`;
  if (isPartner) return '/requests';
  if (resource === 'orders' && id) return `/order/${id}`;
  if (resource === 'rides' && id) return `/ride/${id}`;
  if (resource === 'bookings' && id) return `/booking/${id}`;
  if (resource === 'quotes') return '/quotes';
  return null;
}

export default function NotificationsScreen() {
  const user = useUser();
  const query = useData(['notifications'], (s) => s.notifications.listMine());
  const read = useAction((s, id: string) => s.notifications.markRead(id), { silent: true });
  const readAll = useAction((s) => s.notifications.markAllRead());
  return (
    <Screen
      title="Notifications"
      right={
        <IconButton
          icon={Settings}
          label="Réglages des notifications"
          onPress={() => go('/notification-settings')}
        />
      }
    >
      <Async query={query}>
        {({ results }) => {
          if (results.length === 0) {
            return <Hero icon={Bell} title="Aucune notification" text="Tout est à jour." />;
          }
          const days = [...new Set(results.map((n) => relativeDay(n.createdAt)))];
          return (
            <>
              {results.some((n) => !n.readAt) ? (
                <Button
                  small
                  kind="secondary"
                  title="Tout marquer comme lu"
                  loading={readAll.isPending}
                  onPress={() => readAll.mutate(undefined)}
                />
              ) : null}
              {days.map((day) => (
                <Section key={day} title={day}>
                  <List>
                    {results
                      .filter((n) => relativeDay(n.createdAt) === day)
                      .map((n) => (
                        <Row
                          key={n.id}
                          icon={ICONS[n.kind]}
                          tone={n.readAt ? 'neutral' : 'brand'}
                          title={n.title}
                          subtitle={n.body}
                          right={
                            <T v="tiny" color={n.readAt ? 'secondary' : 'link'}>
                              {timeOf(n.createdAt)}
                            </T>
                          }
                          onPress={() => {
                            if (!n.readAt) read.mutate(n.id);
                            const route = routeOf(n.link, !!user.partnerId);
                            if (route) go(route);
                          }}
                        />
                      ))}
                  </List>
                </Section>
              ))}
            </>
          );
        }}
      </Async>
    </Screen>
  );
}
