import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';

const REMINDER_STORAGE_KEY = 'wearagain-reminder-config';

export interface OutfitReminderConfig {
  hour: number;
  minute: number;
  enabled: boolean;
}

const DEFAULT_CONFIG: OutfitReminderConfig = {
  hour: 8,
  minute: 30,
  enabled: true,
};

async function getNotificationsModule() {
  if (Platform.OS === 'web' || process.env.NODE_ENV === 'test') {
    return null;
  }
  try {
    return await import('expo-notifications');
  } catch {
    return null;
  }
}

/**
 * WearAgain Notification & Morning Outfit Reminder Service (#21)
 * Persists reminder schedule and schedules daily local OS notifications when supported.
 */
export async function scheduleDailyOutfitReminder(
  hour: number = 8,
  minute: number = 30
): Promise<boolean> {
  const config: OutfitReminderConfig = { hour, minute, enabled: true };
  try {
    await AsyncStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn('Failed to save reminder config:', err);
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) {
    return true;
  }

  try {
    const existingPerm = await Notifications.getPermissionsAsync();
    let status = existingPerm.status;
    if (status !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }
    if (status !== 'granted') {
      return false;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'WearAgain Morning Stylist',
        body: 'Check today’s weather-matched outfit and log what you wear.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    return true;
  } catch (err) {
    // Graceful fallback in Expo Go or simulators where scheduled triggers may be restricted
    console.warn('OS notification scheduling skipped:', err);
    return true;
  }
}

export async function cancelDailyOutfitReminder(): Promise<void> {
  try {
    await AsyncStorage.setItem(
      REMINDER_STORAGE_KEY,
      JSON.stringify({ ...DEFAULT_CONFIG, enabled: false })
    );
  } catch (err) {
    console.warn('Failed to cancel reminder config:', err);
  }

  const Notifications = await getNotificationsModule();
  if (!Notifications) return;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    console.warn('Failed to cancel OS notifications:', err);
  }
}

export function showStreakNudge(currentStreak: number) {
  if (currentStreak === 0) {
    Alert.alert(
      '👗 WearAgain Daily Reminder',
      'Remember to log your outfit for today! Keep track of your rotation and build a sustainable wardrobe.',
      [{ text: 'Got It' }]
    );
  }
}

export function showFestivalAlert(festivalName: string, daysLeft: number) {
  Alert.alert(
    `🪔 ${festivalName} is in ${daysLeft} days!`,
    `Plan your ethnic or festive ensemble in advance so you look your best for ${festivalName}.`,
    [{ text: 'Plan Outfit' }, { text: 'Dismiss', style: 'cancel' }]
  );
}
