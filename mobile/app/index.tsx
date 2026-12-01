import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';
import { useAuthStore } from '../src/store/authStore';
import { colors, typography } from '../src/theme/colors';
import { HangerLogo } from '../src/components/ui/HangerLogo';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  const router = useRouter();
  const { isInitialized } = useAuthStore();

  useEffect(() => {
    if (isInitialized) {
      const timer = setTimeout(() => {
        router.replace('/(tabs)');
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [isInitialized, router]);

  return (
    <View style={styles.container}>
      {/* Botanical Organic Background Curves matching Mockup Screen 1 */}
      <Svg
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
        viewBox={`0 0 ${width} ${height}`}
      >
        <Path
          d={`M -50 100 Q 120 220 30 ${height * 0.45} T -80 ${height * 0.75} Z`}
          fill="#1A3828"
          opacity={0.7}
        />
        <Path
          d={`M ${width + 50} ${height * 0.2} Q ${width - 100} ${height * 0.4} ${width + 40} ${height * 0.65} Z`}
          fill="#1D402E"
          opacity={0.6}
        />
        {/* Subtle Warm Leaf Gold Accent */}
        <Path
          d={`M ${width + 20} ${height * 0.3} C ${width - 60} ${height * 0.38} ${width - 30} ${height * 0.52} ${width + 30} ${height * 0.55} Z`}
          fill="#C49B66"
          opacity={0.25}
        />
      </Svg>

      {/* Center Brand Identity */}
      <View style={styles.brandBox}>
        <HangerLogo
          size={56}
          color="#D8BA8E"
          showText={true}
          textColor="#FBF9F5"
          tagline={true}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#12261B', // Deep Luxury Botanical Green from Mockup
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBox: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
});
