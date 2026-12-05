'use client';

import { Car, Plus } from 'lucide-react';
import { useState } from 'react';
import { RequireApproved } from '@/components/partner/Locked';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  KeyValue,
  Modal,
  PageHeader,
  Select,
  Toggle,
} from '@/components/ui';
import { vehicleSchema, type Vehicle } from '@/domain';
import { useForm } from '@/lib/form';
import { usePartner } from '@/lib/partner';
import { useAction } from '@/lib/providers';

const KINDS: { value: Vehicle['kind']; label: string }[] = [
  { value: 'car', label: 'Voiture' },
  { value: 'moto', label: 'Moto' },
  { value: 'tricycle', label: 'Tricycle' },
  { value: 'minibus', label: 'Minibus' },
  { value: 'bus', label: 'Bus' },
];
const STATUS = {
  pending: { label: 'À vérifier', tone: 'warning' as const },
  approved: { label: 'Validé', tone: 'success' as const },
  rejected: { label: 'Refusé', tone: 'danger' as const },
};

export default function VehiclesPage() {
  const { file } = usePartner();
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<Vehicle['kind']>('car');
  const [thirdParty, setThirdParty] = useState(false);
  const form = useForm(vehicleSchema, {
    make: '',
    model: '',
    year: '',
    color: '',
    plate: '',
    chassisNumber: '',
    seats: '',
  });
  const save = useAction(
    (s, data: ReturnType<typeof vehicleSchema.parse>) => s.partnerSpace.saveVehicle(data),
    { success: 'Véhicule envoyé pour vérification', onSuccess: () => setAdding(false) },
  );
  return (
    <>
      <PageHeader
        title="Véhicules"
        subtitle="Chaque véhicule est vérifié avant de pouvoir recevoir des courses."
        actions={
          <Button icon={Plus} onClick={() => setAdding(true)}>
            Déclarer un véhicule
          </Button>
        }
      />
      <RequireApproved>
        {file?.vehicles.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {file.vehicles.map((v) => (
              <Card key={v.id}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">
                    {v.make} {v.model}, {v.year}
                  </p>
                  <Badge tone={STATUS[v.status].tone}>{STATUS[v.status].label}</Badge>
                </div>
                <KeyValue label="Plaque" value={v.plate} />
                <KeyValue label="Couleur" value={v.color} />
                <KeyValue label="Places autorisées" value={v.seats} />
                <KeyValue label="Châssis" value={v.chassisNumber} />
                <KeyValue
                  label="Propriétaire"
                  value={v.ownedByThirdParty ? 'Tiers, autorisation fournie' : 'Personnel'}
                />
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <EmptyState icon={Car} title="Aucun véhicule" />
          </Card>
        )}
      </RequireApproved>
      <Modal
        open={adding}
        wide
        onClose={() => setAdding(false)}
        title="Déclarer un véhicule"
        footer={
          <Button
            loading={save.isPending}
            onClick={() =>
              form.submit((d) => save.mutate(d), {
                kind,
                ownedByThirdParty: thirdParty,
                year: Number(form.values.year) || undefined,
                seats: Number(form.values.seats) || undefined,
              })
            }
          >
            Envoyer
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Select label="Type" value={kind} onChange={setKind} options={KINDS} />
          <Field label="Marque" {...form.bind('make')} />
          <Field label="Modèle" {...form.bind('model')} />
          <Field label="Année" inputMode="numeric" {...form.bind('year')} />
          <Field label="Couleur" {...form.bind('color')} />
          <Field label="Plaque" {...form.bind('plate')} />
          <Field label="Places autorisées" inputMode="numeric" {...form.bind('seats')} />
          <Field
            className="md:col-span-2"
            label="Numéro de châssis"
            {...form.bind('chassisNumber')}
          />
          <div className="md:col-span-3">
            <Toggle
              label="Le véhicule appartient à un tiers"
              checked={thirdParty}
              onChange={setThirdParty}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
