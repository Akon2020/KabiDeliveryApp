'use client';

import { Chips } from '@/components/ui';
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/domain';

export const PAYMENT_METHODS: PaymentMethod[] = ['mpesa', 'airtel', 'orange', 'cash'];

export function PaymentChoice({
  value,
  onChange,
}: {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Chips
        label="Moyen de paiement"
        value={value}
        onChange={onChange}
        options={PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
      />
      <p className="text-xs text-text-secondary">
        {value === 'cash'
          ? 'Paiement en espèces à la livraison : la commande part tout de suite chez les commerces.'
          : 'Mobile money : la commande est transmise aux commerces après confirmation du paiement.'}
      </p>
    </div>
  );
}
