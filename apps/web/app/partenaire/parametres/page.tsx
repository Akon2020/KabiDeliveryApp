'use client';

import { useState } from 'react';
import { Button, Card, Field, LoadingRows, PageHeader, Toggle } from '@/components/ui';
import type { Partner } from '@/domain';
import { usePartner } from '@/lib/partner';
import { useAction } from '@/lib/providers';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

function Settings({ partner, family }: { partner: Partner; family: string }) {
  const [displayName, setName] = useState(partner.displayName);
  const [contactName, setContact] = useState(partner.contactName);
  const [address, setAddress] = useState(partner.address ?? '');
  const [hours, setHours] = useState(partner.openingHours);
  const save = useAction(
    (s) =>
      s.partnerSpace.updateInfo({
        displayName: displayName.trim(),
        contactName: contactName.trim(),
        address: address.trim(),
        openingHours: hours,
      }),
    { success: 'Informations enregistrées' },
  );
  const available = useAction((s, v: boolean) => s.partners.setAvailability(partner.id, v), {
    success: 'Disponibilité mise à jour',
  });
  const paused = useAction((s, v: boolean) => s.partners.setPaused(partner.id, v), {
    success: 'Statut mis à jour',
  });
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card title="Informations">
        <div className="flex flex-col gap-4">
          <Field
            label="Nom de l'activité"
            value={displayName}
            onChange={(e) => setName(e.target.value)}
          />
          <Field
            label="Personne joignable"
            value={contactName}
            onChange={(e) => setContact(e.target.value)}
          />
          <Field
            label="Adresse ou point de collecte"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <Button
            className="self-start"
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            Enregistrer
          </Button>
        </div>
      </Card>
      <Card title="Disponibilité">
        <Toggle
          label={
            family === 'transport' || family === 'delivery' ? 'Disponible' : 'Ouvert aux commandes'
          }
          description="Vous recevez des demandes pendant vos créneaux de disponibilité."
          checked={partner.isAvailable}
          onChange={(v) => available.mutate(v)}
          disabled={partner.status !== 'approved'}
        />
        {family === 'commerce' ? (
          <Toggle
            label="Mettre en pause les nouvelles commandes"
            description="Par exemple si la cuisine est saturée."
            checked={partner.isPaused}
            onChange={(v) => paused.mutate(v)}
            disabled={partner.status !== 'approved'}
          />
        ) : null}
      </Card>
      {family === 'commerce' || family === 'services' ? (
        <Card title="Horaires d'ouverture" className="xl:col-span-2">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {hours.map((h, i) => (
              <div key={h.day} className="flex items-center gap-3">
                <span className="w-24 text-sm">{DAYS[h.day]}</span>
                <label>
                  <span className="sr-only">Ouverture le {DAYS[h.day]}</span>
                  <input
                    type="time"
                    value={h.opensAt}
                    onChange={(e) =>
                      setHours((x) =>
                        x.map((y, j) => (j === i ? { ...y, opensAt: e.target.value } : y)),
                      )
                    }
                    className="h-9 rounded-lg border border-border bg-surface px-2 text-sm"
                  />
                </label>
                <span className="text-sm text-text-secondary">à</span>
                <label>
                  <span className="sr-only">Fermeture le {DAYS[h.day]}</span>
                  <input
                    type="time"
                    value={h.closesAt}
                    onChange={(e) =>
                      setHours((x) =>
                        x.map((y, j) => (j === i ? { ...y, closesAt: e.target.value } : y)),
                      )
                    }
                    className="h-9 rounded-lg border border-border bg-surface px-2 text-sm"
                  />
                </label>
              </div>
            ))}
          </div>
          <Button
            className="mt-4"
            kind="secondary"
            loading={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            Enregistrer les horaires
          </Button>
        </Card>
      ) : null}
    </div>
  );
}

export default function PartnerSettingsPage() {
  const { partner, family } = usePartner();
  return (
    <>
      <PageHeader title="Paramètres" />
      {partner ? <Settings key={partner.id} partner={partner} family={family} /> : <LoadingRows />}
    </>
  );
}
