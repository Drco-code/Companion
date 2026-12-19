import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import {
  clearCachedData,
  readAnnouncementState,
  readCachedSnapshot,
  readValue,
  saveAnnouncementState,
  saveCachedSnapshot,
  saveValue,
} from '@/data/cache';
import type { Announcement, Deadline, SakaiCourse, SakaiSnapshot, SakaiStudent } from '@/data/sakai';
import {
  fetchSnapshot,
  hasSavedCredentials,
  SakaiError,
  signIn as sakaiSignIn,
  signOut as sakaiSignOut,
} from '@/services/sakai-direct';

export type SyncErrorKind = 'unreachable' | 'rejected' | 'server' | 'missing' | 'unknown';

type SakaiContextValue = {
  ready: boolean;
  connected: boolean;
  connecting: boolean;
  loading: boolean;
  syncing: boolean;
  error: string | null;
  errorKind: SyncErrorKind | null;
  student: SakaiStudent | null;
  courses: SakaiCourse[];
  deadlines: Deadline[];
  announcements: Announcement[];
  readAnnouncementIds: string[];
  /** Pinned to the top of Inbox (this phone only). */
  pinnedAnnouncementIds: string[];
  /** Hidden from Inbox (this phone only; still on Sakai). */
  hiddenAnnouncementIds: string[];
  syncedAt: string | null;
  connect: (studentId: string, pin: string) => Promise<boolean>;
  refresh: (force?: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  markAnnouncementRead: (id: string) => Promise<void>;
  setAnnouncementRead: (id: string, read: boolean) => Promise<void>;
  markAllAnnouncementsRead: () => Promise<void>;
  setAnnouncementPinned: (id: string, pinned: boolean) => Promise<void>;
  /** Hiding also marks the post read, so it stops counting as new. */
  setAnnouncementHidden: (id: string, hidden: boolean) => Promise<void>;
};

const PINNED_KEY = 'pinned-announcements';
const HIDDEN_KEY = 'hidden-announcements';

function toggled(list: string[], id: string, on: boolean): string[] {
  const has = list.includes(id);
  if (on === has) return list;
  return on ? [...list, id] : list.filter((item) => item !== id);
}

const SakaiContext = createContext<SakaiContextValue | null>(null);

/** Don't re-sync on app focus more often than this; pull-to-refresh always syncs. */
const MIN_AUTO_SYNC_MS = 5 * 60_000;

function describe(error: unknown): { message: string; kind: SyncErrorKind } {
  if (error instanceof SakaiError) return { message: error.message, kind: error.kind };
  return { message: 'Something went wrong while syncing with Sakai.', kind: 'unknown' };
}

export function SakaiProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<{ message: string; kind: SyncErrorKind } | null>(null);
  const [snapshot, setSnapshot] = useState<SakaiSnapshot | null>(null);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);
  const [pinnedAnnouncementIds, setPinnedAnnouncementIds] = useState<string[]>([]);
  const [hiddenAnnouncementIds, setHiddenAnnouncementIds] = useState<string[]>([]);
  const inFlight = useRef<Promise<void> | null>(null);
  const lastSync = useRef(0);

  const sync = useCallback((hasCache: boolean): Promise<void> => {
    // One sync at a time: Sakai's network drops bursts of requests.
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      setError(null);
      setSyncing(true);
      if (!hasCache) setLoading(true);
      try {
        const next = await fetchSnapshot();
        setSnapshot(next);
        lastSync.current = Date.now();
        try {
          await saveCachedSnapshot(next);
        } catch {
          setError({ message: 'Synced, but this phone couldn’t save an offline copy.', kind: 'unknown' });
        }
      } catch (syncError) {
        const described = describe(syncError);
        setError(described);
        if (described.kind === 'missing') setConnected(false);
      } finally {
        setLoading(false);
        setSyncing(false);
        inFlight.current = null;
      }
    })();
    inFlight.current = run;
    return run;
  }, []);

  const refresh = useCallback(async (force = false) => {
    if (!force && Date.now() - lastSync.current < MIN_AUTO_SYNC_MS) return;
    await sync(snapshot !== null);
  }, [sync, snapshot]);

  // Hydrate from the on-device cache first, then sync in the background.
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (Platform.OS === 'web') {
          setReady(true);
          return;
        }
        const [signedIn, cached, readIds, pinnedIds, hiddenIds] = await Promise.all([
          hasSavedCredentials(),
          readCachedSnapshot().catch(() => null),
          readAnnouncementState().catch(() => []),
          readValue<string[]>(PINNED_KEY).catch(() => null),
          readValue<string[]>(HIDDEN_KEY).catch(() => null),
        ]);
        if (!active) return;
        setSnapshot(cached);
        setReadAnnouncementIds(readIds);
        setPinnedAnnouncementIds(pinnedIds ?? []);
        setHiddenAnnouncementIds(hiddenIds ?? []);
        setConnected(signedIn);
        setReady(true);
        if (signedIn) void sync(cached !== null);
      } catch (hydrateError) {
        if (active) {
          setError(describe(hydrateError));
          setReady(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [sync]);

  // Re-sync when the app returns to the foreground (throttled).
  useEffect(() => {
    if (!connected) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh(false);
    });
    return () => sub.remove();
  }, [connected, refresh]);

  const connect = useCallback(async (studentId: string, pin: string) => {
    setConnecting(true);
    setError(null);
    try {
      await sakaiSignIn(studentId, pin);
      setSnapshot(null);
      setConnected(true);
      void sync(false);
      return true;
    } catch (signInError) {
      setError(describe(signInError));
      return false;
    } finally {
      setConnecting(false);
    }
  }, [sync]);

  const signOut = useCallback(async () => {
    await sakaiSignOut();
    setConnected(false);
    setSnapshot(null);
    setReadAnnouncementIds([]);
    setPinnedAnnouncementIds([]);
    setHiddenAnnouncementIds([]);
    setError(null);
    lastSync.current = 0;
    try {
      await clearCachedData();
    } catch {
      setError({ message: 'Signed out, but saved Sakai data couldn’t be removed from this phone.', kind: 'unknown' });
    }
  }, []);

  const markAnnouncementRead = useCallback(async (id: string) => {
    if (readAnnouncementIds.includes(id)) return;
    const next = [...readAnnouncementIds, id];
    setReadAnnouncementIds(next);
    await saveAnnouncementState(next).catch(() => {});
  }, [readAnnouncementIds]);

  const setAnnouncementRead = useCallback(async (id: string, read: boolean) => {
    const next = toggled(readAnnouncementIds, id, read);
    if (next === readAnnouncementIds) return;
    setReadAnnouncementIds(next);
    await saveAnnouncementState(next).catch(() => {});
  }, [readAnnouncementIds]);

  const markAllAnnouncementsRead = useCallback(async () => {
    const all = snapshot?.announcements.map((item) => item.id) ?? [];
    setReadAnnouncementIds(all);
    await saveAnnouncementState(all).catch(() => {});
  }, [snapshot]);

  const setAnnouncementPinned = useCallback(async (id: string, pinned: boolean) => {
    const next = toggled(pinnedAnnouncementIds, id, pinned);
    if (next === pinnedAnnouncementIds) return;
    setPinnedAnnouncementIds(next);
    await saveValue(PINNED_KEY, next).catch(() => {});
  }, [pinnedAnnouncementIds]);

  const setAnnouncementHidden = useCallback(async (id: string, hidden: boolean) => {
    const nextHidden = toggled(hiddenAnnouncementIds, id, hidden);
    setHiddenAnnouncementIds(nextHidden);
    // A hidden post shouldn't stay pinned or keep counting as new.
    const nextPinned = hidden ? toggled(pinnedAnnouncementIds, id, false) : pinnedAnnouncementIds;
    const nextRead = hidden ? toggled(readAnnouncementIds, id, true) : readAnnouncementIds;
    setPinnedAnnouncementIds(nextPinned);
    setReadAnnouncementIds(nextRead);
    await Promise.all([
      saveValue(HIDDEN_KEY, nextHidden),
      saveValue(PINNED_KEY, nextPinned),
      saveAnnouncementState(nextRead),
    ]).catch(() => {});
  }, [hiddenAnnouncementIds, pinnedAnnouncementIds, readAnnouncementIds]);

  const value = useMemo<SakaiContextValue>(() => ({
    ready,
    connected,
    connecting,
    loading,
    syncing,
    error: error?.message ?? null,
    errorKind: error?.kind ?? null,
    student: snapshot?.student ?? null,
    courses: snapshot?.courses ?? [],
    deadlines: snapshot?.deadlines ?? [],
    announcements: snapshot?.announcements ?? [],
    readAnnouncementIds,
    pinnedAnnouncementIds,
    hiddenAnnouncementIds,
    syncedAt: snapshot?.syncedAt ?? null,
    connect,
    refresh,
    signOut,
    markAnnouncementRead,
    setAnnouncementRead,
    markAllAnnouncementsRead,
    setAnnouncementPinned,
    setAnnouncementHidden,
  }), [ready, connected, connecting, loading, syncing, error, snapshot, readAnnouncementIds, pinnedAnnouncementIds, hiddenAnnouncementIds, connect, refresh, signOut, markAnnouncementRead, setAnnouncementRead, markAllAnnouncementsRead, setAnnouncementPinned, setAnnouncementHidden]);

  return <SakaiContext value={value}>{children}</SakaiContext>;
}

export function useSakai(): SakaiContextValue {
  const context = use(SakaiContext);
  if (!context) throw new Error('useSakai must be used inside SakaiProvider.');
  return context;
}
