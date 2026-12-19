import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { readValue, saveValue } from '@/data/cache';
import { useSakai } from '@/providers/sakai-provider';
import {
  DEFAULT_PREFS,
  getPermission,
  requestPermission,
  scheduleReminders,
  type PermissionState,
  type ReminderPrefs,
} from '@/services/reminders';

type SettingsValue = {
  loaded: boolean;
  prefs: ReminderPrefs;
  permission: PermissionState;
  scheduledCount: number;
  update: (patch: Partial<ReminderPrefs>) => Promise<void>;
  toggleMuted: (deadlineId: string) => Promise<void>;
  askPermission: () => Promise<PermissionState>;
};

const SettingsContext = createContext<SettingsValue | null>(null);
const PREFS_KEY = 'reminder-prefs';

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { deadlines, connected } = useSakai();
  const [loaded, setLoaded] = useState(false);
  const [prefs, setPrefs] = useState<ReminderPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [scheduledCount, setScheduledCount] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [stored, perm] = await Promise.all([
        readValue<ReminderPrefs>(PREFS_KEY).catch(() => null),
        getPermission().catch(() => 'undetermined' as PermissionState),
      ]);
      if (!active) return;
      setPrefs({ ...DEFAULT_PREFS, ...stored });
      setPermission(perm);
      setLoaded(true);
    })();
    // Re-read permission when returning from system Settings.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void getPermission().then(setPermission).catch(() => {});
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, [connected]);

  useEffect(() => {
    if (!loaded || !connected || permission !== 'granted') return;
    scheduleReminders(deadlines, prefs).then(setScheduledCount).catch(() => setScheduledCount(0));
  }, [loaded, connected, permission, deadlines, prefs]);

  const update = useCallback(async (patch: Partial<ReminderPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    await saveValue(PREFS_KEY, next);
  }, [prefs]);

  const toggleMuted = useCallback(async (deadlineId: string) => {
    const muted = prefs.mutedIds.includes(deadlineId)
      ? prefs.mutedIds.filter((id) => id !== deadlineId)
      : [...prefs.mutedIds, deadlineId];
    await update({ mutedIds: muted });
  }, [prefs, update]);

  const askPermission = useCallback(async () => {
    const result = await requestPermission();
    setPermission(result);
    return result;
  }, []);

  const value = useMemo<SettingsValue>(
    () => ({ loaded, prefs, permission, scheduledCount, update, toggleMuted, askPermission }),
    [loaded, prefs, permission, scheduledCount, update, toggleMuted, askPermission],
  );

  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings(): SettingsValue {
  const value = use(SettingsContext);
  if (!value) throw new Error('useSettings must be used inside SettingsProvider.');
  return value;
}
