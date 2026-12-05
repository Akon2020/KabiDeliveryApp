import { useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { PinCard } from '@/components/order';
import { Async, Badge, Button, Card, Hero, Screen, styles, T } from '@/components/ui';
import { PARTNER_ORDER_STATUS } from '@/domain';
import { openSpace, replace, useData } from '@/lib/app';

export default function ConfirmedScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useData(['order', id], (s) => s.orders.get(id));
  return (
    <Screen
      noBack
      footer={
        <>
          <Button title="Suivre ma commande" onPress={() => replace(`/order/${id}`)} />
          <Button title="Retour à l'accueil" kind="secondary" onPress={() => openSpace('/home')} />
        </>
      }
    >
      <Async query={query}>
        {(order) => (
          <>
            <Hero
              icon={Check}
              title="Commande envoyée"
              text={`${order.paymentStatus === 'success' ? 'Paiement confirmé' : 'Paiement en espèces à la livraison'} · ${order.reference}`}
            />
            {order.partnerOrders.length > 0 ? (
              <Card style={{ gap: 12 }}>
                <T v="medium">Chaque commerce confirme sa part</T>
                {order.partnerOrders.map((po) => (
                  <View
                    key={po.id}
                    style={[styles.row, { justifyContent: 'space-between', gap: 10 }]}
                  >
                    <T style={{ flex: 1 }}>{po.partnerName}</T>
                    <Badge
                      {...PARTNER_ORDER_STATUS[po.status]}
                      label={
                        po.status === 'pending'
                          ? 'En attente'
                          : PARTNER_ORDER_STATUS[po.status].label
                      }
                    />
                  </View>
                ))}
              </Card>
            ) : null}
            <PinCard pin={order.deliveryPin} />
          </>
        )}
      </Async>
    </Screen>
  );
}
