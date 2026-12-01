import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, typography } from '../../theme/colors';

interface HangerLogoProps {
  size?: number;
  color?: string;
  showText?: boolean;
  textColor?: string;
  tagline?: boolean;
}

export const HangerLogo: React.FC<HangerLogoProps> = ({
  size = 36,
  color = colors.forestGreen,
  showText = true,
  textColor = colors.charcoal,
  tagline = false,
}) => {
  return (
    <View style={styles.container}>
      {/* Editorial Curved Coat Hanger SVG */}
      <Svg width={size} height={size * 0.7} viewBox="0 0 48 34" fill="none">
        {/* Hook */}
        <Path
          d="M24 13C24 10.5 25.5 8 28 8C30.2 8 32 9.8 32 12C32 14.5 30 16.5 27 18L24 19.5"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Triangular Hanger Base */}
        <Path
          d="M24 19.5L6 28.5C4.5 29.2 5 31.5 6.7 31.5H41.3C43 31.5 43.5 29.2 42 28.5L24 19.5Z"
          stroke={color}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </Svg>

      {showText ? (
        <View style={styles.textCol}>
          <Text style={[styles.brandText, { color: textColor }]}>
            Wear<Text style={{ fontWeight: '400', fontStyle: 'italic' }}>Again</Text>
          </Text>
          {tagline ? (
            <Text style={[styles.tagline, { color: textColor, opacity: 0.8 }]}>
              Wear more. Buy smarter. Waste less.
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    alignItems: 'center',
    marginTop: 8,
  },
  brandText: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 12,
    letterSpacing: 0.5,
    marginTop: 4,
  },
});
