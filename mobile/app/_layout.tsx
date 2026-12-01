import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/store/authStore';
import { useWardrobeStore } from '../src/store/wardrobeStore';
import { colors } from '../src/theme/colors';
import { useTheme } from '../src/hooks/useTheme';
import { OfflineBanner } from '../src/components/ui/OfflineBanner';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});

export default function RootLayout() {
  const initializeAuth = useAuthStore((state) => state.initialize);
  const loadWardrobe = useWardrobeStore((state) => state.loadWardrobe);
  const { isDark, theme } = useTheme();

  useEffect(() => {
    initializeAuth().then(() => {
      loadWardrobe();
    });
  }, [initializeAuth, loadWardrobe]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <OfflineBanner />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: theme.warmIvory },
            headerTintColor: theme.charcoal,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: theme.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
