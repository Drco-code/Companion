import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Deadline } from '@/data/sakai';
import { formatDue, MS } from '@/lib/time';

export type ReminderPrefs = {
  remind24h: boolean;
  remind1h: boolean;
  remind3d: boolean;
  mutedIds: string[];
  onboarded: boolean;
};

export const DEFAULT_PREFS: ReminderPrefs = {
  remind24h: true,
  remind1h: true,
  remind3d: false,
  mutedIds: [],
  onboarded: false,
};

/** iOS keeps at most 64 pending local notifications per app. */
const MAX_SCHEDULED = 60;

/**
 * Expo Go on Android ships without expo-notifications' channel support (SDK 53+),
 * so reminders are only available in a development or store build there.
 */
const inExpoGoAndroid =
  Platform.OS === 'android' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export const remindersSupported = Platform.OS !== 'web' && !inExpoGoAndroid;
const supported = remindersSupported;

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Deadline reminders',
    description: '24 hours and 3 days before a deadline',
    importance: Notifications.AndroidImportance.HIGH,
  });
  await Notifications.setNotificationChannelAsync('urgent', {
    name: 'Urgent — 1 hour before',
    description: 'The last reminder before a deadline',
    importance: Notifications.AndroidImportance.MAX,
  });
}

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getPermission(): Promise<PermissionState> {
  if (!supported) return 'unsupported';
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status as PermissionState;
  } catch {
    return 'unsupported';
  }
}

export async function requestPermission(): Promise<PermissionState> {
  if (!supported) return 'unsupported';
  try {
    await ensureChannels();
    const { status } = await Notifications.requestPermissionsAsync();
    return status as PermissionState;
  } catch {
    return 'unsupported';
  }
}

type Slot = { offset: number; label: string; urgent: boolean };

function slotsFor(prefs: ReminderPrefs): Slot[] {
  const slots: Slot[] = [];
  if (prefs.remind3d) slots.push({ offset: 72 * MS.HOUR, label: 'Due in 3 days', urgent: false });
  if (prefs.remind24h) slots.push({ offset: 24 * MS.HOUR, label: 'Due in 24 hours', urgent: false });
  if (prefs.remind1h) slots.push({ offset: MS.HOUR, label: 'Due in 1 hour', urgent: true });
  return slots;
}

/**
 * Re-schedules every local reminder from the latest synced deadlines.
 * Runs after each sync and whenever reminder settings change, so reminders
 * fire on time even when the phone is offline.
 */
export async function scheduleReminders(deadlines: Deadline[], prefs: ReminderPrefs): Promise<number> {
  if (!supported) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = Date.now();
  const muted = new Set(prefs.mutedIds);
  const jobs: { at: number; deadline: Deadline; slot: Slot }[] = [];
  for (const deadline of deadlines) {
    if (deadline.status === 'submitted' || muted.has(deadline.id)) continue;
    const due = new Date(deadline.dueAt).getTime();
    for (const slot of slotsFor(prefs)) {
      const at = due - slot.offset;
      if (at > now + 60_000) jobs.push({ at, deadline, slot });
    }
  }
  jobs.sort((a, b) => a.at - b.at);
  for (const { at, deadline, slot } of jobs.slice(0, MAX_SCHEDULED)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${deadline.courseCode} · ${slot.label}`,
        body: `${deadline.title} is due ${formatDue(deadline.dueAt, new Date(at)).replace(/^(\w)/, (c) => c.toLowerCase())}. Not submitted yet.`,
        data: { deadlineId: deadline.id },
        interruptionLevel: slot.urgent ? 'timeSensitive' : 'active',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: slot.urgent ? 'urgent' : 'reminders',
      },
    });
  }
  return Math.min(jobs.length, MAX_SCHEDULED);
}

export async function cancelReminders(): Promise<void> {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
