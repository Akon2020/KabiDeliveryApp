'use client';

import { Bike, Car } from 'lucide-react';
import { useState } from 'react';
import { Can, useCan } from '@/components/admin/Can';
import { CityFilter } from '@/components/admin/CityFilter';
import {
  Async,
  Badge,
  Button,
  Card,
  EmptyState,
  KeyValue,
  PageHeader,
  Select,
  SimulationNote,
} from '@/components/ui';
import {
  DELIVERY_STATUS,
  formatMoney,
  getCity,
  RIDE_STATUS,
  VEHICLE_KIND_LABELS,
  type Order,
  type Partner,
} from '@/domain';
import { timeOf } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

function Assign({ order, couriers }: { order: Order; couriers: Partner[] }) {
  const [courierId, setCourier] = useState('');
  const assign = useAction((s) => s.admin.assignCourier(order.delivery!.id, courierId), {
    success: 'Coursier affecté',
  });
  const options = couriers.filter((c) => c.cityId === order.cityId);
  return (
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <Select
        label="Coursier"
        value={courierId}
        placeholder={options.length ? 'Choisir un coursier' : 'Aucun coursier disponible'}
        onChange={setCourier}
        options={options.map((c) => ({
          value: c.id,
          label: `${c.displayName}${c.isAvailable ? '' : ' (hors ligne)'}`,
        }))}
      />
      <Button
        disabled={!courierId}
        loading={assign.isPending}
        onClick={() => assign.mutate(undefined)}
      >
        Affecter
      </Button>
    </div>
  );
}

export default function DispatchPage() {
  const allowed = useCan();
  const [cityId, setCity] = useState('');
  const query = useData(['admin-dispatch'], async (s) => {
    const [orders, rides, partners] = await Promise.all([
      s.admin.listOrders(),
      s.admin.listRides(),
      s.admin.listPartners(),
    ]);
    return {
      orders,
      rides,
      couriers: partners.filter(
        (p) => p.status === 'approved' && p.activities.some((a) => a.type === 'courier'),
      ),
    };
  });
  return (
    <Can permission="admin.operations.view">
      <PageHeader
        title="Dispatch"
        subtitle="Livraisons sans coursier et courses en cours."
        actions={<CityFilter value={cityId} onChange={setCity} />}
      />
      <Async query={query}>
        {({ orders, rides, couriers }) => {
          const waiting = orders.filter(
            (o) =>
              o.delivery &&
              !o.delivery.courierPartnerId &&
              !['cancelled', 'rejected', 'delivered'].includes(o.status) &&
              (!cityId || o.cityId === cityId),
          );
          const moving = orders.filter(
            (o) =>
              o.delivery?.courierPartnerId &&
              ['accepted', 'picked_up', 'in_transit'].includes(o.delivery.status) &&
              (!cityId || o.cityId === cityId),
          );
          const liveRides = rides.filter(
            (r) =>
              ['requested', 'driver_assigned', 'driver_arriving', 'in_progress'].includes(
                r.status,
              ) &&
              (!cityId || r.cityId === cityId),
          );
          return (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <section>
                <h2 className="mb-3 font-semibold">Sans coursier ({waiting.length})</h2>
                {waiting.length === 0 ? (
                  <Card>
                    <EmptyState icon={Bike} title="Toutes les livraisons sont affectées" />
                  </Card>
                ) : (
                  <div className="flex flex-col gap-3">
                    {waiting.map((o) => (
                      <Card key={o.id}>
                        <div className="flex justify-between gap-2">
                          <p className="font-semibold">{o.reference}</p>
                          <Badge>{getCity(o.cityId)?.name}</Badge>
                        </div>
                        <KeyValue label="Arrêts" value={o.delivery!.stops.length} />
                        <KeyValue label="Livraison" value={o.deliveryAddress.line} />
                        <KeyValue label="Créée à" value={timeOf(o.createdAt)} />
                        {allowed('admin.operations.manage') ? (
                          <Assign order={o} couriers={couriers} />
                        ) : null}
                      </Card>
                    ))}
                  </div>
                )}
              </section>
              <section>
                <h2 className="mb-3 font-semibold">Livraisons en cours ({moving.length})</h2>
                <div className="flex flex-col gap-3">
                  {moving.map((o) => (
                    <Card key={o.id}>
                      <div className="flex justify-between gap-2">
                        <p className="font-semibold">{o.reference}</p>
                        <Badge tone={DELIVERY_STATUS[o.delivery!.status].tone}>
                          {DELIVERY_STATUS[o.delivery!.status].label}
                        </Badge>
                      </div>
                      <KeyValue label="Coursier" value={o.delivery!.courierName} />
                      <KeyValue label="Frais" value={formatMoney(o.delivery!.fee)} />
                    </Card>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="mb-3 font-semibold">Courses en cours ({liveRides.length})</h2>
                {liveRides.length === 0 ? (
                  <Card>
                    <EmptyState icon={Car} title="Aucune course en cours" />
                  </Card>
                ) : (
                  <div className="flex flex-col gap-3">
                    {liveRides.map((r) => (
                      <Card key={r.id}>
                        <div className="flex justify-between gap-2">
                          <p className="font-semibold">
                            {r.reference}, {VEHICLE_KIND_LABELS[r.vehicleKind].label}
                          </p>
                          <Badge tone={RIDE_STATUS[r.status].tone}>
                            {RIDE_STATUS[r.status].label}
                          </Badge>
                        </div>
                        <KeyValue label="Conducteur" value={r.driverName ?? 'Recherche'} />
                        <KeyValue
                          label="Trajet"
                          value={`${r.pickup.line} vers ${r.destination.line}`}
                        />
                      </Card>
                    ))}
                  </div>
                )}
              </section>
              <div className="xl:col-span-3">
                <SimulationNote>
                  Positions et statuts mis à jour par le simulateur de démonstration.
                </SimulationNote>
              </div>
            </div>
          );
        }}
      </Async>
    </Can>
  );
}
