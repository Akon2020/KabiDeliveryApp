import { Image } from 'expo-image';
import { Car, ChevronRight, Package, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, IconButton, Screen, styles, T } from '@/components/ui';
import { replace, useApp } from '@/lib/app';
import { useTheme } from '@/lib/theme';

const SLIDES = [
  {
    icon: Car,
    title: 'Se déplacer',
    text: "Un taxi, une moto ou un tricycle, demandé en quelques secondes depuis l'application.",
  },
  {
    icon: Package,
    title: 'Envoyer un colis',
    text: 'Un coursier récupère votre colis et le remet en ville. Vous suivez chaque étape.',
  },
  {
    icon: Store,
    title: 'Acheter près de chez vous',
    text: 'Restaurants, boutiques et petits commerces dans un seul panier, livrés par un seul coursier.',
  },
];

export default function OnboardingScreen() {
  const theme = useTheme();
  const { setPreferences } = useApp();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index] ?? SLIDES[0]!;
  const Icon = slide.icon;
  const finish = () => {
    setPreferences({ onboarded: true });
    replace('/role-select');
  };
  return (
    <Screen
      header={
        <View style={[styles.header, { justifyContent: 'space-between' }]}>
          <Image
            source={require('@/assets/images/logo.png')}
            tintColor={theme.dark ? '#FFFFFF' : undefined}
            style={{ width: 84, height: 46 }}
            contentFit="contain"
            accessibilityLabel="Kabi Delivery"
          />
          <Button small kind="secondary" title="Passer" onPress={finish} />
        </View>
      }
      footer={
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {SLIDES.map((s, i) => (
              <View
                key={s.title}
                style={{
                  width: i === index ? 28 : 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: i === index ? theme.primary : theme.border,
                }}
              />
            ))}
          </View>
          <IconButton
            icon={ChevronRight}
            kind="primary"
            size={64}
            label={index === SLIDES.length - 1 ? 'Commencer' : 'Suivant'}
            onPress={() => (index === SLIDES.length - 1 ? finish() : setIndex(index + 1))}
          />
        </View>
      }
    >
      <View
        style={[
          styles.center,
          {
            backgroundColor: theme.primary,
            borderRadius: 30,
            flexGrow: 1,
            minHeight: 260,
            maxHeight: 400,
          },
        ]}
      >
        <View
          style={[
            styles.center,
            { width: 168, height: 168, borderRadius: 84, backgroundColor: 'rgba(255,255,255,0.1)' },
          ]}
        >
          <View
            style={[
              styles.center,
              { width: 112, height: 112, borderRadius: 56, backgroundColor: '#258675' },
            ]}
          >
            <Icon size={46} color="#FFFFFF" />
          </View>
        </View>
      </View>
      <T v="display" style={{ marginTop: 14 }}>
        {slide.title}
      </T>
      <T color="secondary">{slide.text}</T>
    </Screen>
  );
}
