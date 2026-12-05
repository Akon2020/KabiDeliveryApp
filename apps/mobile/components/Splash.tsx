import { Image } from 'expo-image';
import React from 'react';
import { View, Text } from 'react-native';
import { font } from '@/lib/theme';

export function Splash() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#258675',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <View style={[circle, { width: 420, height: 420, top: -90, right: -190, borderWidth: 2 }]} />
      <View style={[circle, { width: 290, height: 290, top: -25, right: -125, borderWidth: 2 }]} />
      <View
        style={[
          circle,
          {
            width: 400,
            height: 400,
            bottom: -150,
            left: -150,
            backgroundColor: 'rgba(255,255,255,0.06)',
          },
        ]}
      />
      <Image
        source={require('@/assets/images/splash-icon.png')}
        style={{ width: 270, height: 150 }}
        contentFit="contain"
        accessibilityLabel="Kabi Delivery"
      />
      <Text
        style={{
          color: '#FFFFFF',
          textAlign: 'center',
          fontFamily: font.semibold,
          fontSize: 20,
          lineHeight: 29,
          marginTop: 14,
        }}
      >
        {'Une plateforme.\nDeux services.\nPlus de liberté.'}
      </Text>
    </View>
  );
}

const circle = {
  position: 'absolute',
  borderRadius: 999,
  borderColor: 'rgba(255,255,255,0.12)',
} as const;
