import { useLocalSearchParams } from 'expo-router';
import { Phone, ReceiptText, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  Divider,
  Field,
  Hero,
  IconTile,
  KeyValue,
  Screen,
  styles,
  T,
} from '@/components/ui';
import { formatMoney, formatRdcPhone, PAYMENT_METHOD_LABELS } from '@/domain';
import { authenticate } from '@/lib/device';
import { openSpace, replace, useAction, useApp, useData, useUser } from '@/lib/app';

export default function PaymentScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const { preferences } = useApp();
  const query = useData(['payment', id], async (s) => {
    const [order, wallets] = await Promise.all([s.orders.get(id), s.account.listWallets()]);
    return { order, phone: wallets.find((w) => w.method === order.paymentMethod)?.phoneNumber };
  });
  const [phone, setPhone] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [seconds, setSeconds] = useState(105);
  const started = useRef(false);

  const pay = useAction(
    (s, number: string | undefined) => s.payments.payOrder(id, { phoneNumber: number }),
    {
      silent: true,
      onSuccess: (payment) => {
        if (payment.status === 'success') replace(`/confirmed/${id}`);
      },
    },
  );
  const cancel = useAction((s) => s.orders.cancel(id), {
    success: 'Commande annulée',
    onSuccess: () => openSpace('/history'),
  });

  const number = phone ?? query.data?.phone ?? user.phone;
  const { mutate } = pay;
  const launch = useCallback(async () => {
    if (preferences.biometricPayments && !(await authenticate('Confirmer le paiement'))) return;
    setSeconds(105);
    mutate(number);
  }, [mutate, number, preferences.biometricPayments]);

  useEffect(() => {
    if (!query.data || started.current) return;
    started.current = true;
    void launch();
  }, [query.data, launch]);

  useEffect(() => {
    if (!pay.isPending) return;
    const timer = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [pay.isPending]);

  const failed = !pay.isPending && (pay.data?.status === 'failed' || pay.error);
  return (
    <Screen
      title="Paiement"
      footer={
        failed || !pay.isPending ? (
          <>
            <Button
              title={`${failed ? 'Réessayer' : 'Payer'} avec ${query.data ? PAYMENT_METHOD_LABELS[query.data.order.paymentMethod] : 'mobile money'}`}
              onPress={() => void launch()}
              disabled={!query.data}
            />
            <Button title="Changer de numéro" kind="secondary" onPress={() => setEditing(true)} />
            <Button
              title="Annuler la commande"
              kind="ghost"
              loading={cancel.isPending}
              onPress={() => cancel.mutate(undefined)}
            />
          </>
        ) : (
          <T v="tiny" color="secondary" center>
            Kabi ne vous demandera jamais votre code secret.
          </T>
        )
      }
    >
      <Async query={query}>
        {({ order }) =>
          failed ? (
            <>
              <Hero
                icon={X}
                tone="danger"
                title="Paiement refusé"
                text={pay.data?.failureReason ?? pay.error?.message}
              />
              <Card style={[styles.row, { gap: 14 }]}>
                <IconTile icon={ReceiptText} tone="warning" />
                <T v="small" style={{ flex: 1 }}>
                  Votre commande {order.reference} est gardée en attente de paiement. Elle {"n'est"}{' '}
                  pas encore envoyée aux commerces.
                </T>
              </Card>
              {editing ? (
                <Field
                  label="Numéro mobile money"
                  icon={Phone}
                  keyboardType="phone-pad"
                  value={phone ?? number ?? ''}
                  onChangeText={setPhone}
                />
              ) : null}
            </>
          ) : (
            <>
              <Hero
                icon={Phone}
                tone="navy"
                size={150}
                title="Confirmez sur votre téléphone"
                text={`${PAYMENT_METHOD_LABELS[order.paymentMethod]} vous a envoyé une demande de paiement de ${formatMoney(order.total)} au ${formatRdcPhone(number ?? '')}. Saisissez votre code secret pour valider. (Simulation)`}
              />
              <View style={{ alignItems: 'center' }}>
                <Badge
                  tone="warning"
                  label={`La demande expire dans ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}
                />
              </View>
              {editing ? (
                <Field
                  label="Numéro mobile money"
                  icon={Phone}
                  keyboardType="phone-pad"
                  value={phone ?? number ?? ''}
                  onChangeText={setPhone}
                />
              ) : null}
              <Card>
                <KeyValue label="Commande" value={order.reference} />
                <KeyValue label="Commerces" value={String(order.partnerOrders.length)} />
                <View style={{ marginVertical: 6 }}>
                  <Divider />
                </View>
                <KeyValue strong label="Montant" value={order.total} />
              </Card>
            </>
          )
        }
      </Async>
    </Screen>
  );
}
