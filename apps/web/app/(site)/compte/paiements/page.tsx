'use client';

import { Plus, Smartphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Async,
  Badge,
  Button,
  Card,
  Field,
  IconButton,
  Modal,
  PageHeader,
  Select,
} from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import {
  formatMoney,
  formatRdcPhone,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
  phoneSchema,
  type Wallet,
} from '@/domain';
import { exactDate } from '@/lib/format';
import { useAction, useData } from '@/lib/providers';

const WALLET_METHODS: Wallet['method'][] = ['mpesa', 'airtel', 'orange'];

export default function PaymentsPage() {
  const wallets = useData(['wallets'], (s) => s.account.listWallets());
  const payments = useData(['payments', 'mine'], (s) => s.payments.listMine({ pageSize: 200 }));
  const [adding, setAdding] = useState(false);
  const [method, setMethod] = useState<Wallet['method']>('mpesa');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string>();
  const save = useAction((s) => s.account.saveWallet(method, phone), {
    success: 'Numéro enregistré',
    onSuccess: () => setAdding(false),
  });
  const setDefault = useAction((s, id: string) => s.account.setDefaultWallet(id), {
    success: 'Moyen par défaut modifié',
  });
  const remove = useAction((s, id: string) => s.account.deleteWallet(id), {
    success: 'Numéro supprimé',
  });
  return (
    <>
      <PageHeader
        title="Moyens de paiement"
        actions={
          <Button icon={Plus} onClick={() => setAdding(true)}>
            Ajouter un numéro
          </Button>
        }
      />
      <Async query={wallets} rows={2}>
        {(list) => (
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {list.map((w) => (
              <Card key={w.id}>
                <div className="flex items-start justify-between gap-2">
                  <Smartphone className="size-5 text-link" aria-hidden />
                  <IconButton
                    icon={Trash2}
                    label={`Supprimer ${PAYMENT_METHOD_LABELS[w.method]}`}
                    onClick={() => remove.mutate(w.id)}
                  />
                </div>
                <p className="font-semibold">{PAYMENT_METHOD_LABELS[w.method]}</p>
                <p className="text-sm text-text-secondary">{formatRdcPhone(w.phoneNumber)}</p>
                {w.isDefault ? (
                  <Badge tone="brand" className="mt-3">
                    Par défaut
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    kind="ghost"
                    className="mt-2 px-0"
                    onClick={() => setDefault.mutate(w.id)}
                  >
                    Utiliser par défaut
                  </Button>
                )}
              </Card>
            ))}
            <Card>
              <p className="font-semibold">Espèces</p>
              <p className="text-sm text-text-secondary">
                Payées au coursier à la livraison. Toujours disponibles.
              </p>
            </Card>
          </div>
        )}
      </Async>
      <h2 className="mb-3 text-lg font-semibold">Historique des paiements</h2>
      <Async query={payments}>
        {(page) => (
          <DataTable
            label="Paiements"
            rows={page.results}
            rowKey={(p) => p.id}
            search={(p) => `${p.transactionRef ?? ''} ${PAYMENT_METHOD_LABELS[p.method]}`}
            columns={[
              {
                key: 'date',
                header: 'Date',
                render: (p) => exactDate(p.createdAt),
                sort: (p) => p.createdAt,
              },
              { key: 'method', header: 'Moyen', render: (p) => PAYMENT_METHOD_LABELS[p.method] },
              { key: 'ref', header: 'Référence', render: (p) => p.transactionRef ?? '' },
              {
                key: 'amount',
                header: 'Montant',
                render: (p) => formatMoney(p.amount),
                sort: (p) => p.amount.amount,
              },
              {
                key: 'status',
                header: 'Statut',
                render: (p) => (
                  <Badge tone={PAYMENT_STATUS[p.status].tone}>
                    {PAYMENT_STATUS[p.status].label}
                  </Badge>
                ),
              },
            ]}
          />
        )}
      </Async>
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Nouveau numéro mobile money"
        footer={
          <Button
            loading={save.isPending}
            onClick={() => {
              const parsed = phoneSchema.safeParse(phone);
              if (!parsed.success) setError(parsed.error.issues[0]?.message);
              else save.mutate(undefined);
            }}
          >
            Enregistrer
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <Select
            label="Opérateur"
            value={method}
            onChange={setMethod}
            options={WALLET_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
          />
          <Field
            label="Numéro"
            type="tel"
            value={phone}
            error={error}
            onChange={(e) => {
              setPhone(e.target.value);
              setError(undefined);
            }}
          />
        </div>
      </Modal>
    </>
  );
}
