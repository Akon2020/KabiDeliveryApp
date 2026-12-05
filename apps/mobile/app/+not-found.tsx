import { CircleAlert } from 'lucide-react-native';
import React from 'react';
import { Hero, Screen } from '@/components/ui';
import { openSpace } from '@/lib/app';

export default function NotFoundScreen() {
  return (
    <Screen title="Page introuvable">
      <Hero
        icon={CircleAlert}
        tone="warning"
        title="Cette page n'existe pas"
        action="Retour à l'accueil"
        onAction={() => openSpace('/')}
      />
    </Screen>
  );
}
