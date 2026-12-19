import type { SakaiSnapshot } from '@/data/sakai';

const memoryCache = new Map<string, string>();

export async function readCachedSnapshot(): Promise<SakaiSnapshot | null> {
  const stored = memoryCache.get('snapshot');
  return stored ? (JSON.parse(stored) as SakaiSnapshot) : null;
}

export async function saveCachedSnapshot(snapshot: SakaiSnapshot): Promise<void> {
  memoryCache.set('snapshot', JSON.stringify(snapshot));
}

export async function readAnnouncementState(): Promise<string[]> {
  const stored = memoryCache.get('read-announcements');
  return stored ? (JSON.parse(stored) as string[]) : [];
}

export async function saveAnnouncementState(ids: string[]): Promise<void> {
  memoryCache.set('read-announcements', JSON.stringify(ids));
}

export async function readValue<T>(key: string): Promise<T | null> {
  const stored = memoryCache.get(key);
  return stored ? (JSON.parse(stored) as T) : null;
}

export async function saveValue<T>(key: string, value: T): Promise<void> {
  memoryCache.set(key, JSON.stringify(value));
}

export async function clearCachedData(): Promise<void> {
  memoryCache.clear();
}
