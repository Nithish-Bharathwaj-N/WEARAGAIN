/**
 * Color Palette Extractor (#12)
 * Extracts dominant color info from wardrobe items and provides
 * visual color swatch data for the Style DNA profile.
 */

export interface ColorSwatch {
  color: string;    // CSS/RN color string
  label: string;    // human readable
  count: number;    // how many items
  hex: string;      // approximate hex
}

// Map text color names to hex values for display swatches
const COLOR_HEX_MAP: Record<string, string> = {
  white: '#FFFFFF',
  black: '#1A1A1A',
  navy: '#1B2A6B',
  blue: '#2563EB',
  'light blue': '#93C5FD',
  red: '#DC2626',
  maroon: '#7F1D1D',
  pink: '#EC4899',
  yellow: '#EAB308',
  mustard: '#D97706',
  orange: '#EA580C',
  green: '#16A34A',
  olive: '#65A30D',
  teal: '#0D9488',
  purple: '#7C3AED',
  grey: '#6B7280',
  gray: '#6B7280',
  brown: '#92400E',
  beige: '#D6B99A',
  cream: '#FEF3C7',
  'off-white': '#F5F0E8',
  gold: '#B45309',
  saffron: '#F97316',
  'light pink': '#FCD5D5',
  coral: '#F87171',
  khaki: '#A16207',
  denim: '#3B6EA5',
  indigo: '#4338CA',
  magenta: '#C026D3',
  terracotta: '#C86D51',
  rust: '#B45309',
  tan: '#D2B48C',
  camel: '#C19A6B',
  sand: '#E2D4B7',
  taupe: '#8B7D6B',
  charcoal: '#374151',
  'light grey': '#D1D5DB',
  'dark grey': '#4B5563',
  'forest green': '#173B2A',
  'mint green': '#6EE7B7',
  lavender: '#C4B5FD',
  sage: '#84A98C',
  peach: '#FDBA74',
  burgundy: '#6B1D2F',
  wine: '#722F37',
  ivory: '#FFFFF0',
};

export function getHexForColor(colorName: string): string {
  const key = colorName.toLowerCase().trim();
  return COLOR_HEX_MAP[key] || '#9CA3AF'; // grey fallback
}

/**
 * Build a color palette from wardrobe items
 * Returns sorted by count descending
 */
export function extractWardrobePalette(items: { primary_color: string }[]): ColorSwatch[] {
  const counts: Record<string, number> = {};

  for (const item of items) {
    const color = (item.primary_color || 'unknown').toLowerCase().trim();
    counts[color] = (counts[color] || 0) + 1;
  }

  return Object.entries(counts)
    .map(([label, count]) => ({
      color: getHexForColor(label),
      label,
      count,
      hex: getHexForColor(label),
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Compute Style DNA percentages from item style tags
 */
export function computeStyleDNA(items: { style: string[] }[]): { style: string; percentage: number }[] {
  const counts: Record<string, number> = {};
  let total = 0;

  for (const item of items) {
    for (const s of item.style || []) {
      const key = s.toLowerCase().trim();
      counts[key] = (counts[key] || 0) + 1;
      total++;
    }
  }

  if (total === 0) return [];

  return Object.entries(counts)
    .map(([style, count]) => ({
      style,
      percentage: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 5);
}

/**
 * Returns the dominant signature color in the wardrobe
 */
export function getSignatureColor(items: { primary_color: string }[]): string | null {
  const palette = extractWardrobePalette(items);
  return palette.length > 0 ? palette[0].label : null;
}

/**
 * Calculate sustainability score
 * Based on total rewears vs total items (higher rewear rate = more sustainable)
 */
export function calculateSustainabilityScore(
  items: { wear_count?: number | null }[]
): number {
  if (items.length === 0) return 0;
  const totalWears = items.reduce((sum, i) => sum + (i.wear_count || 0), 0);
  const avgWears = totalWears / items.length;
  // 10 wears = 100 score, proportional
  return Math.min(100, Math.round(avgWears * 10));
}

/**
 * CO2 saved estimation: each rewear of an existing garment saves ~2.3kg CO2
 * compared to buying new (based on Ellen MacArthur Foundation data)
 */
export function calculateCO2Saved(items: { wear_count?: number | null }[]): number {
  const totalRewears = items.reduce((sum, i) => sum + Math.max(0, (i.wear_count || 0) - 1), 0);
  return Math.round(totalRewears * 2.3);
}
