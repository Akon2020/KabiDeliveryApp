import { Tabs } from 'expo-router';
import {
  ChartNoAxesColumn,
  ClipboardList,
  Package,
  Route,
  Store,
  Wrench,
} from 'lucide-react-native';
import React from 'react';
import { PillTabs } from '@/components/PillTabs';
import { usePartner } from '@/lib/partner';

export default function PartnerTabsLayout() {
  const { family } = usePartner();
  const offers = {
    commerce: { label: 'Catalogue', icon: Package },
    services: { label: 'Prestations', icon: Wrench },
    transport: { label: 'Mes courses', icon: Route },
    delivery: { label: 'Mes missions', icon: Route },
  }[family];
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <PillTabs
          {...props}
          items={[
            { name: 'requests', label: 'Demandes', icon: ClipboardList },
            { name: 'offers', ...offers },
            { name: 'earnings', label: 'Gains', icon: ChartNoAxesColumn },
            { name: 'business', label: 'Mon activité', icon: Store },
          ]}
        />
      )}
    >
      <Tabs.Screen name="requests" />
      <Tabs.Screen name="offers" />
      <Tabs.Screen name="earnings" />
      <Tabs.Screen name="business" />
    </Tabs>
  );
}
