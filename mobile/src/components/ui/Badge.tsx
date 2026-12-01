import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, typography } from '../../theme/colors';

interface BadgeProps {
  label: string;
  variant?: 'forest' | 'beige' | 'taupe' | 'charcoal' | 'success' | 'warning' | 'outline';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'forest',
  style,
  textStyle,
}) => {
  const getBadgeStyle = () => {
    switch (variant) {
      case 'beige':
        return { bg: colors.softBeige, text: colors.forestGreen };
      case 'taupe':
        return { bg: colors.taupeLight, text: colors.charcoal };
      case 'charcoal':
        return { bg: colors.charcoal, text: colors.white };
      case 'success':
        return { bg: colors.successLight, text: colors.success };
      case 'warning':
        return { bg: colors.warningLight, text: colors.warning };
      case 'outline':
        return { bg: 'transparent', text: colors.charcoal, border: true };
      default:
        return { bg: colors.forestGreen, text: colors.white };
    }
  };

  const scheme = getBadgeStyle();

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: scheme.bg },
        scheme.border && styles.bordered,
        style,
      ]}
    >
      <Text style={[styles.text, { color: scheme.text }, textStyle]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  bordered: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
