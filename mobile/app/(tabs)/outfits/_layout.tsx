import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/colors';

export default function OutfitsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.warmIvory },
        headerShadowVisible: false,
        headerTintColor: colors.charcoal,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="studio" options={{ title: 'Outfit Studio' }} />
      <Stack.Screen name="[id]" options={{ title: 'Ensemble Details' }} />
    </Stack>
  );
}
