import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import type { SakaiSnapshot } from '@/data/sakai';

const DATABASE_NAME = 'sakai-companion.db';
let databasePromise: Promise<SQLiteDatabase> | null = null;

async function database(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openDatabaseAsync(DATABASE_NAME).then(async (db) => {
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS local_cache (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
      );
      return db;
    });
  }
  return databasePromise;
}

export async function readCachedSnapshot(): Promise<SakaiSnapshot | null> {
  const db = await database();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM local_cache WHERE key = ?',
    'snapshot',
  );
  return row ? (JSON.parse(row.value) as SakaiSnapshot) : null;
}

export async function saveCachedSnapshot(snapshot: SakaiSnapshot): Promise<void> {
  const value = JSON.stringify(snapshot);
  const db = await database();
  await db.runAsync(
    'INSERT OR REPLACE INTO local_cache (key, value) VALUES (?, ?)',
    'snapshot',
    value,
  );
}

export async function readAnnouncementState(): Promise<string[]> {
  const db = await database();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM local_cache WHERE key = ?',
    'read-announcements',
  );
  const value = row?.value ?? null;
  return value ? (JSON.parse(value) as string[]) : [];
}

export async function saveAnnouncementState(ids: string[]): Promise<void> {
  const value = JSON.stringify(ids);
  const db = await database();
  await db.runAsync(
    'INSERT OR REPLACE INTO local_cache (key, value) VALUES (?, ?)',
    'read-announcements',
    value,
  );
}

export async function readValue<T>(key: string): Promise<T | null> {
  const db = await database();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM local_cache WHERE key = ?', key);
  return row ? (JSON.parse(row.value) as T) : null;
}

export async function saveValue<T>(key: string, value: T): Promise<void> {
  const db = await database();
  await db.runAsync('INSERT OR REPLACE INTO local_cache (key, value) VALUES (?, ?)', key, JSON.stringify(value));
}

export async function clearCachedData(): Promise<void> {
  const db = await database();
  await db.runAsync('DELETE FROM local_cache');
}
