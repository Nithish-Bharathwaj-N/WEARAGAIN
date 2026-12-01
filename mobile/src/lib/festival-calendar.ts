// Indian festival calendar — recurring annual dates
export interface FestivalEvent {
  name: string;
  emoji: string;
  month: number; // 1-12
  day: number;
  style: string[]; // recommended style tags
  occasion: string; // maps to recommendation engine occasion
  daysRange: number; // how many days before to start showing
}

// Fixed-date festivals (approximate — Diwali/Holi move each year but keeping fixed for now)
export const INDIAN_FESTIVALS: FestivalEvent[] = [
  { name: 'Pongal', emoji: '🌾', month: 1, day: 14, style: ['ethnic', 'traditional'], occasion: 'Pongal', daysRange: 3 },
  { name: 'Republic Day', emoji: '🇮🇳', month: 1, day: 26, style: ['formal', 'smart casual'], occasion: 'Office', daysRange: 2 },
  { name: 'Holi', emoji: '🎨', month: 3, day: 25, style: ['casual', 'ethnic'], occasion: 'Festival', daysRange: 2 },
  { name: 'Ugadi', emoji: '🌿', month: 4, day: 9, style: ['ethnic', 'traditional'], occasion: 'Festival', daysRange: 2 },
  { name: 'Onam', emoji: '🌺', month: 8, day: 29, style: ['ethnic', 'traditional'], occasion: 'Onam', daysRange: 3 },
  { name: 'Navratri', emoji: '💃', month: 10, day: 3, style: ['ethnic', 'festive'], occasion: 'Navratri', daysRange: 7 },
  { name: 'Diwali', emoji: '🪔', month: 10, day: 24, style: ['ethnic', 'festive', 'traditional'], occasion: 'Diwali', daysRange: 5 },
  { name: 'Christmas', emoji: '🎄', month: 12, day: 25, style: ['casual', 'festive'], occasion: 'Festival', daysRange: 3 },
];

export function getUpcomingFestival(daysAhead = 7, refDate: Date = new Date()): FestivalEvent | null {
  const thisYear = refDate.getFullYear();
  let closest: { festival: FestivalEvent; diffDays: number } | null = null;

  for (const festival of INDIAN_FESTIVALS) {
    let festDate = new Date(thisYear, festival.month - 1, festival.day);
    let diffMs = festDate.getTime() - refDate.getTime();
    let diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      festDate = new Date(thisYear + 1, festival.month - 1, festival.day);
      diffMs = festDate.getTime() - refDate.getTime();
      diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    }

    if (diffDays >= 0 && diffDays <= Math.max(festival.daysRange, daysAhead)) {
      if (!closest || diffDays < closest.diffDays) {
        closest = { festival, diffDays };
      }
    }
  }

  return closest ? closest.festival : null;
}

export function getDaysUntilFestival(festival: FestivalEvent, refDate: Date = new Date()): number {
  const thisYear = refDate.getFullYear();
  let festDate = new Date(thisYear, festival.month - 1, festival.day);
  let diffMs = festDate.getTime() - refDate.getTime();
  let diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    festDate = new Date(thisYear + 1, festival.month - 1, festival.day);
    diffMs = festDate.getTime() - refDate.getTime();
    diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  return diffDays;
}
