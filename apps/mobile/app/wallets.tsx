import { Banknote, Phone, Trash2, Wallet as WalletIcon } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  Chips,
  Field,
  IconButton,
  IconTile,
  List,
  Radio,
  Row,
  Screen,
  Section,
  styles,
  T,
} from '@/components/ui';
import {
  formatMoney,
  formatRdcPhone,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS,
  phoneSchema,
  z,
  type Wallet,
} from '@/domain';
import { confirm, go, useAction, useData } from '@/lib/app';
import { relativeDay, useForm } from '@/lib/helpers';

const METHODS: Wallet['method'][] = ['mpesa', 'airtel', 'orange'];
const schema = z.object({ phone: phoneSchema });

export default function WalletsScreen() {
  const wallets = useData(['wallets'], (s) => s.account.listWallets());
  const payments = useData(['payments'], (s) => s.payments.listMine({ pageSize: 5 }));
  const [method, setMethod] = useState<Wallet['method']>('mpesa');
  const form = useForm(schema, { phone: '' });
  const save = useAction((s, phone: string) => s.account.saveWallet(method, phone), {
    success: 'Numéro enregistré',
    onSuccess: () => form.set('phone', ''),
  });
  const choose = useAction((s, id: string) => s.account.setDefaultWallet(id));
  const remove = useAction((s, id: string) => s.account.deleteWallet(id));
  return (
    <Screen title="Moyens de paiement">
      <Async query={wallets}>
        {(list) =>
          list.map((w) => (
            <Card
              key={w.id}
              selected={w.isDefault}
              onPress={() => choose.mutate(w.id)}
              label={PAYMENT_METHOD_LABELS[w.method]}
              style={[styles.row, { gap: 12 }]}
            >
              <IconTile icon={WalletIcon} tone="navy" round={false} />
              <View style={{ flex: 1 }}>
                <T v="strong">{PAYMENT_METHOD_LABELS[w.method]}</T>
                <T v="small" color="secondary">
                  {formatRdcPhone(w.phoneNumber)}
                </T>
              </View>
              <IconButton
                icon={Trash2}
                kind="muted"
                size={40}
                label={`Supprimer ${PAYMENT_METHOD_LABELS[w.method]}`}
                onPress={() =>
                  confirm('Supprimer ce numéro', formatRdcPhone(w.phoneNumber), 'Supprimer', () =>
                    remove.mutate(w.id),
                  )
                }
              />
              <Radio selected={w.isDefault} />
            </Card>
          ))
        }
      </Async>
      <List>
        <Row
          icon={Banknote}
          title="Espèces à la livraison"
          subtitle="Toujours disponible, au moment de commander"
        />
      </List>
      <Section title="Ajouter un numéro">
        <Chips
          value={method}
          onChange={setMethod}
          options={METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
        />
        <Field
          label="Numéro mobile money"
          icon={Phone}
          keyboardType="phone-pad"
          {...form.bind('phone')}
        />
        <Button
          title="Enregistrer"
          kind="secondary"
          loading={save.isPending}
          onPress={() => form.submit(({ phone }) => save.mutate(phone))}
        />
      </Section>
      {payments.data?.results.length ? (
        <Section title="Derniers paiements" action="Tout voir" onAction={() => go('/activity')}>
          <List>
            {payments.data.results.map((p) => (
              <Row
                key={p.id}
                title={formatMoney(p.amount)}
                subtitle={`${PAYMENT_METHOD_LABELS[p.method]} · ${relativeDay(p.createdAt)}`}
                right={<Badge {...PAYMENT_STATUS[p.status]} />}
              />
            ))}
          </List>
        </Section>
      ) : null}
    </Screen>
  );
}
