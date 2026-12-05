'use client';

import { RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Card, Chips, ConfirmDialog, PageHeader, Toggle } from '@/components/ui';
import { useApp } from '@/lib/providers';
import type { ThemeMode } from '@/lib/providers';

const NOTIFICATIONS = [
  { key: 'orders', label: 'Commandes et trajets', description: 'Changements de statut' },
  { key: 'messages', label: 'Messages', description: 'Réponses des commerces et coursiers' },
  { key: 'payments', label: 'Paiements', description: 'Confirmations et reçus' },
  { key: 'offers', label: 'Offres et nouveautés', description: 'Promotions des commerces suivis' },
  { key: 'email', label: 'Récapitulatif par e-mail', description: 'Une fois par semaine' },
];

export default function PreferencesPage() {
  const { preferences, setPreferences, layer, showToast } = useApp();
  const router = useRouter();
  const [resetting, setResetting] = useState(false);
  return (
    <>
      <PageHeader title="Préférences" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Apparence">
          <p className="mb-2 text-sm font-medium">Thème</p>
          <Chips<ThemeMode>
            label="Thème"
            value={preferences.themeMode}
            onChange={(themeMode) => setPreferences({ themeMode })}
            options={[
              { value: 'light', label: 'Clair' },
              { value: 'dark', label: 'Sombre' },
              { value: 'system', label: 'Système' },
            ]}
          />
          <p className="mb-2 mt-5 text-sm font-medium">Taille du texte</p>
          <Chips
            label="Taille du texte"
            value={String(preferences.textScale)}
            onChange={(v) => setPreferences({ textScale: Number(v) })}
            options={[
              { value: '0.9', label: 'Petite' },
              { value: '1', label: 'Normale' },
              { value: '1.15', label: 'Grande' },
            ]}
          />
          <p className="mb-2 mt-5 text-sm font-medium">Langue</p>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">Français</Badge>
            <Badge>English : bientôt disponible</Badge>
            <Badge>Lingala : bientôt disponible</Badge>
            <Badge>Swahili : bientôt disponible</Badge>
          </div>
        </Card>
        <Card title="Notifications">
          {NOTIFICATIONS.map((n) => (
            <Toggle
              key={n.key}
              label={n.label}
              description={n.description}
              checked={preferences.notifications[n.key] ?? false}
              onChange={(v) =>
                setPreferences({ notifications: { ...preferences.notifications, [n.key]: v } })
              }
            />
          ))}
        </Card>
        {layer.mock ? (
          <Card title="Démonstration">
            <p className="mb-4 text-sm text-text-secondary">
              Remet les commandes, comptes et commerces fictifs dans leur état initial, sur ce
              navigateur.
            </p>
            <Button kind="secondary" icon={RotateCcw} onClick={() => setResetting(true)}>
              Réinitialiser la démo
            </Button>
          </Card>
        ) : null}
      </div>
      <ConfirmDialog
        open={resetting}
        onClose={() => setResetting(false)}
        onConfirm={async () => {
          await layer.mock?.reset();
          setResetting(false);
          showToast('Démonstration réinitialisée');
          router.replace('/');
        }}
        danger
        title="Réinitialiser la démo"
        text="Toutes les données modifiées sur ce navigateur sont effacées. Vous serez déconnecté."
        confirmLabel="Réinitialiser"
      />
    </>
  );
}
