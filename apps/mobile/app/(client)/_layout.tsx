import { Tabs } from 'expo-router';
import { House, ReceiptText, ShoppingBag, User } from 'lucide-react-native';
import React from 'react';
import { PillTabs } from '@/components/PillTabs';
import { cartCount, useCart } from '@/lib/cart';

export default function ClientTabsLayout() {
  const count = useCart((s) => cartCount(s.items));
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <PillTabs
          {...props}
          items={[
            { name: 'home', label: 'Accueil', icon: House },
            { name: 'history', label: 'Historique', icon: ReceiptText },
            { name: 'cart', label: 'Panier', icon: ShoppingBag, badge: count },
            { name: 'account', label: 'Mon compte', icon: User },
          ]}
        />
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="cart" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
