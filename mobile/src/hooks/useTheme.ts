import { useColorScheme } from 'react-native';
import { colors, darkColors } from '../theme/colors';

/**
 * Dynamic theme hook for WearAgain
 * Seamlessly adapts between Warm Ivory light mode and Forest Charcoal dark mode
 */
export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    isDark,
    theme: isDark ? darkColors : colors,
    colors: isDark ? darkColors : colors,
  };
}
