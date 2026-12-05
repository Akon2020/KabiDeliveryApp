'use client';

import { Can } from '@/components/admin/Can';
import { Async, Badge, Card, PageHeader, Toggle } from '@/components/ui';
import { ACTIVITIES, CITIES, getDistrictsOfCity, type PartnerActivityType } from '@/domain';
import { useAction, useData } from '@/lib/providers';

export default function CitiesPage() {
  const query = useData(['admin-settings'], (s) => s.admin.getSettings());
  const update = useAction(
    (s, patch: Parameters<typeof s.admin.updateSettings>[0]) => s.admin.updateSettings(patch),
    { success: 'Paramètres enregistrés' },
  );
  return (
    <Can permission="admin.settings.manage">
      <PageHeader
        title="Villes et activités"
        subtitle="Ouverture des villes et des activités. Ajouter une ville ne demande pas de modifier le code."
      />
      <Async query={query}>
        {(settings) => (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card title="Villes pilotes">
              <div className="divide-y divide-border">
                {CITIES.map((c) => {
                  const active = !settings.inactiveCityIds.includes(c.id);
                  return (
                    <div key={c.id} className="py-2">
                      <Toggle
                        label={`${c.name}, ${c.province}`}
                        description={getDistrictsOfCity(c.id)
                          .map((d) => d.name)
                          .join(', ')}
                        checked={active}
                        onChange={(on) =>
                          update.mutate({
                            inactiveCityIds: on
                              ? settings.inactiveCityIds.filter((x) => x !== c.id)
                              : [...settings.inactiveCityIds, c.id],
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
            <Card title="Activités">
              <div className="divide-y divide-border">
                {(Object.keys(ACTIVITIES) as PartnerActivityType[]).map((a) => {
                  const paused = settings.pausedActivities.includes(a);
                  return (
                    <div key={a} className="py-2">
                      <Toggle
                        label={ACTIVITIES[a].label}
                        description={
                          ACTIVITIES[a].ordersComingSoon ? (
                            <Badge tone="warning">Commandes bientôt disponibles</Badge>
                          ) : (
                            `Conditions : section ${ACTIVITIES[a].termsSection ?? 'à compléter'}`
                          )
                        }
                        checked={!paused}
                        onChange={(on) =>
                          update.mutate({
                            pausedActivities: on
                              ? settings.pausedActivities.filter((x) => x !== a)
                              : [...settings.pausedActivities, a],
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}
      </Async>
    </Can>
  );
}
