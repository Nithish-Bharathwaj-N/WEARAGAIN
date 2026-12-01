import { useWardrobeStore } from '../../store/wardrobeStore';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';

export function OfflineBanner() {
  const error = useWardrobeStore(state => state.syncError);
  if (!error) return null;


  return (
    <View style={styles.banner}>
      <WifiOff size={13} color="#FFFFFF" />
      <Text style={styles.text}>{error}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#C86D51', // Warm terracotta
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 16,
    gap: 8,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
});
