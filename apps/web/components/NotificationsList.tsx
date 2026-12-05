'use client';

import { Bell } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Async, Button, Card, cx, EmptyState } from '@/components/ui';
import { relativeDay, timeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

/** Liens de notification au format API (/orders/:id...) traduits en pages du site. */
function routeOf(link: string | undefined, partner: boolean): string | null {
  const match = link?.match(/^\/(?:partner\/)?(\w+)(?:\/(.+))?$/);
  if (!match) return null;
  const [, resource, id] = match;
  const base = partner ? '/partenaire' : '/compte';
  if (resource === 'conversations' && id) return `${base}/messages?c=${id}`;
  if (partner) return resource === 'partners' ? '/partenaire/dossier' : '/partenaire/demandes';
  if (resource === 'orders' && id) return `/compte/commandes/${id}`;
  if (resource === 'rides' && id) return `/compte/trajets/${id}`;
  if (resource === 'bookings' || resource === 'quotes') return '/compte/reservations';
  return null;
}

export function NotificationsList({ partner }: { partner?: boolean }) {
  const router = useRouter();
  const query = useData(['notifications'], (s) => s.notifications.listMine({ pageSize: 100 }));
  const read = useAction((s, id: string) => s.notifications.markRead(id), { silent: true });
  const readAll = useAction((s) => s.notifications.markAllRead(), {
    success: 'Notifications lues',
  });
  return (
    <Card
      padded={false}
      title="Toutes les notifications"
      action={
        <Button
          size="sm"
          kind="secondary"
          loading={readAll.isPending}
          onClick={() => readAll.mutate(undefined)}
        >
          Tout marquer comme lu
        </Button>
      }
    >
      <Async query={query}>
        {(page) =>
          page.results.length === 0 ? (
            <EmptyState icon={Bell} title="Aucune notification" />
          ) : (
            <ul className="divide-y divide-border">
              {page.results.map((n) => {
                const route = routeOf(n.link, !!partner);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.readAt) read.mutate(n.id);
                        if (route) router.push(route);
                      }}
                      className={cx(
                        'flex w-full gap-3 px-5 py-3 text-left hover:bg-surface-muted',
                        !n.readAt && 'bg-teal-50/50 dark:bg-teal-900/30',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cx(
                          'mt-2 size-2 shrink-0 rounded-full',
                          n.readAt ? 'bg-transparent' : 'bg-teal-700',
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{n.title}</span>
                        <span className="block text-sm text-text-secondary">{n.body}</span>
                      </span>
                      <span className="shrink-0 text-xs text-text-secondary">
                        {relativeDay(n.createdAt)}, {timeOf(n.createdAt)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )
        }
      </Async>
    </Card>
  );
}
