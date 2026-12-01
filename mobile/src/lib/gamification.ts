import { WearLog } from '../types/database';
import { localDate } from './local-date';

export interface WearStreak {
  currentStreak: number;
  longestStreak: number;
  totalOutfitsLogged: number;
  lastWornDate: string | null;
}

export function calculateWearStreak(wearLogs: WearLog[]): WearStreak {
  if (wearLogs.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalOutfitsLogged: 0, lastWornDate: null };
  }

  // Get unique dates worn (deduplicated by date string)
  const dateset = new Set<string>();
  for (const log of wearLogs) {
    const rawDate = log.worn_at || (log as any).worn_date;
    if (rawDate) {
      dateset.add(String(rawDate).substring(0, 10)); // YYYY-MM-DD
    }
  }
  const sortedDates = Array.from(dateset).sort().reverse(); // newest first
  const lastWornDate = sortedDates[0] || null;

  // Calculate current streak
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 1;
  const today = localDate();
  const yesterday = localDate(new Date(Date.now() - 86400000));

  // Check if streak is still active (worn today or yesterday)
  if (lastWornDate !== today && lastWornDate !== yesterday) {
    currentStreak = 0;
  } else {
    currentStreak = 1;
    for (let i = 0; i < sortedDates.length - 1; i++) {
      const curr = new Date(sortedDates[i]);
      const prev = new Date(sortedDates[i + 1]);
      const diff = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      if (diff === 1) {
        currentStreak++;
        tempStreak++;
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  tempStreak = 1;
  for (let i = 0; i < sortedDates.length - 1; i++) {
    const curr = new Date(sortedDates[i]);
    const prev = new Date(sortedDates[i + 1]);
    const diff = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diff === 1) {
      tempStreak++;
      if (tempStreak > longestStreak) longestStreak = tempStreak;
    } else {
      tempStreak = 1;
    }
  }
  if (currentStreak > longestStreak) longestStreak = currentStreak;

  return {
    currentStreak,
    longestStreak,
    totalOutfitsLogged: wearLogs.length,
    lastWornDate,
  };
}

export function getStreakEmoji(streak: number): string {
  if (streak >= 30) return '🏆';
  if (streak >= 14) return '⭐';
  if (streak >= 7) return '🔥';
  if (streak >= 3) return '✨';
  return '👗';
}

export function getMilestone(totalLogged: number): string | null {
  const milestones: Record<number, string> = {
    1: '🎉 First outfit logged!',
    10: '👏 10 outfits logged!',
    30: '🌟 30-day style journey!',
    50: '💪 50 looks documented!',
    100: '🏆 Style Legend — 100 outfits!',
  };
  return milestones[totalLogged] || null;
}
