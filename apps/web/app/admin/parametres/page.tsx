'use client';

import { RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Can } from '@/components/admin/Can';
import {
  Async,
  Button,
  Card,
  ConfirmDialog,
  Field,
  KeyValue,
  PageHeader,
  SimulationNote,
  TextArea,
} from '@/components/ui';
import { DEMO_PRICING } from '@/data';
import { formatMoney, type PlatformSettings } from '@/domain';
import { useAction, useApp, useData } from '@/lib/providers';

function SettingsForm({ settings }: { settings: PlatformSettings }) {
  const [supportPhone, setPhone] = useState(settings.supportPhone);
  const [supportEmail, setEmail] = useState(settings.supportEmail);
  const [maintenanceMessage, setMessage] = useState(settings.maintenanceMessage);
  const save = useAction(
    (s) =>
      s.admin.updateSettings({
        supportPhone: supportPhone.trim(),
        supportEmail: supportEmail.trim(),
        maintenanceMessage: maintenanceMessage.trim(),
      }),
    { success: 'Paramètres enregistrés' },
  );
  return (
    <Card title="Support et messages">
      <div className="flex flex-col gap-4">
        <Field
          label="Téléphone du support"
          value={supportPhone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Field
          label="E-mail du support"
          value={supportEmail}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextArea
          label="Message de maintenance"
          rows={3}
          value={maintenanceMessage}
          onChange={(e) => setMessage(e.target.value)}
          hint="Laissez vide pour ne rien afficher."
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
  );
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const { layer, showToast } = useApp();
  const query = useData(['admin-settings'], (s) => s.admin.getSettings());
  const [resetting, setResetting] = useState(false);
  return (
    <Can permission="admin.settings.manage">
      <PageHeader title="Paramètres" />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Async query={query}>{(settings) => <SettingsForm settings={settings} />}</Async>
        <Card title="Tarifs et commissions">
          <KeyValue label="Livraison, base" value={formatMoney(DEMO_PRICING.baseDeliveryFee)} />
          <KeyValue
            label={`Livraison au-delà de ${formatMoney(DEMO_PRICING.reducedFeeThreshold)}`}
            value={formatMoney(DEMO_PRICING.reducedDeliveryFee)}
          />
          <KeyValue
            label="Par point d'enlèvement supplémentaire"
            value={formatMoney(DEMO_PRICING.extraPickupFee)}
          />
          <KeyValue label="Envoi de colis" value={formatMoney(DEMO_PRICING.parcelFee)} />
          <KeyValue label="Commissions partenaires" value="À compléter" />
          <div className="mt-3">
            <SimulationNote>
              Valeurs de démonstration. Le calcul réel des frais et commissions sera fait par le
              serveur.
            </SimulationNote>
          </div>
        </Card>
        {layer.mock ? (
          <Card title="Démonstration">
            <p className="mb-4 text-sm text-text-secondary">
              Remet toutes les données fictives dans leur état initial sur ce navigateur.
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
          router.replace('/admin/connexion');
        }}
        danger
        title="Réinitialiser la démo"
        text="Toutes les données modifiées sur ce navigateur sont effacées. Vous serez déconnecté."
        confirmLabel="Réinitialiser"
      />
    </Can>
  );
}
