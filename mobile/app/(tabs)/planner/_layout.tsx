import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/colors';

export default function PlannerLayout() {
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
    </Stack>
  );
}
