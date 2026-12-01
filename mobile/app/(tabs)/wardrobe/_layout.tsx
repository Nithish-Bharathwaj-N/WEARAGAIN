import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/theme/colors';

export default function WardrobeLayout() {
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
      <Stack.Screen name="add" options={{ title: 'Catalog Piece', presentation: 'modal' }} />
      <Stack.Screen name="quick-start" options={{title:"Wardrobe photos"}} />
      <Stack.Screen name="style" options={{title:"Style this piece"}} />
      <Stack.Screen name="[id]" options={{ title: 'Piece Details' }} />
    </Stack>
  );
}
