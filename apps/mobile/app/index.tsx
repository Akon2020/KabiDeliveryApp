import { Redirect, type Href } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Splash } from '@/components/Splash';
import { useApp } from '@/lib/app';

export default function IndexScreen() {
  const { user, preferences } = useApp();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(timer);
  }, []);
  if (!ready) return <Splash />;
  if (!user) return <Redirect href={(preferences.onboarded ? '/login' : '/onboarding') as Href} />;
  return <Redirect href={(user.role === 'partner' ? '/requests' : '/home') as Href} />;
}
