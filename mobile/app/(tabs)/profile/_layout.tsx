import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/colors';

export default function ProfileLayout() {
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
      <Stack.Screen name="capsule" options={{ headerShown: false }} />
      <Stack.Screen name="insights" options={{ headerShown: false }} />
      <Stack.Screen name="shopping" options={{ headerShown: false }} />
      <Stack.Screen name="travel" options={{ headerShown: false }} />
      <Stack.Screen name="settings" options={{ title: 'Account Settings' }} />
      <Stack.Screen name="stylist" options={{ title: 'AI Personal Stylist' }} />
    </Stack>
  );
}
