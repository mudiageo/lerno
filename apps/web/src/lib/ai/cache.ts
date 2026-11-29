/**
 * Tiny local-first cache for Lerno's hybrid AI features.
 *
 * Only study notes, generated cards, confirmed courses, draft inputs and
 * aggregate counters are stored. No secrets, tokens or credentials are written
 * to IndexedDB or localStorage.
 */

import { browser } from '$app/env';

const DB_NAME = 'lerno-hybrid-ai';
const DB_VERSION = 2;
const COUNTER_KEY = 'lerno-hybrid-data-saved-v1';
const DRAFT_KEY = 'lerno-hybrid-drafts-v1';

export interface CachedNote {
  id: string;
  courseCode: string;
  topic: string;
  text: string;
  updatedAt: string;
}

export interface RevisionCard {
  front: string;
  back: string;
  hint?: string;
  topicTags?: string[];
}

export interface RevisionPack {
  id: string;
  courseCode: string;
  topic: string;
  cards: RevisionCard[];
  inferenceSource: 'on_device' | 'in_cloud' | 'unknown';
  createdAt: string;
  synced: boolean;
}

/** Curriculum confirmed without an account stays on this device until sign-in. */
export interface LocalCourse {
  id: string;
  code: string;
  title: string;
  units?: number;
  outline?: string;
  topics: string[];
  updatedAt: string;
  synced: boolean;
}

export interface DataSavedStats {
  onDeviceAnswers: number;
  cloudAnswers: number;
  bytesAvoided: number;
}

const EMPTY_STATS: DataSavedStats = {
  onDeviceAnswers: 0,
  cloudAnswers: 0,
  bytesAvoided: 0,
};

/** In-progress inputs are restored after navigation or a reload. */
export type HybridDraftKey = 'revision' | 'private' | 'instant' | 'mark';

export interface HybridDraftValues {
  revision: { courseCode: string; topic: string; notes: string };
  private: { text: string };
  instant: { question: string; courseCode: string; topic: string };
  mark: { courseCode: string; answerKey: string; fileName: string };
}

export interface HybridDrafts extends HybridDraftValues {
  savedAt: Partial<Record<HybridDraftKey, string>>;
}

export const EMPTY_HYBRID_DRAFTS: HybridDrafts = {
  revision: { courseCode: '', topic: '', notes: '' },
  private: { text: '' },
  instant: { question: '', courseCode: '', topic: '' },
  mark: { courseCode: '', answerKey: '', fileName: '' },
  savedAt: {},
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!browser) {
      reject(new Error('IndexedDB is available in the browser only.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('revisionPacks')) {
        db.createObjectStore('revisionPacks', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('localCourses')) {
        db.createObjectStore('localCourses', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local cache.'));
  });
}

function fromRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local cache request failed.'));
  });
}

function storeDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Local write failed.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('Local write aborted.'));
  });
}

export async function cacheStudyNote(input: {
  courseCode: string;
  topic: string;
  text: string;
}): Promise<CachedNote> {
  const db = await openDb();
  const note: CachedNote = {
    id: `${input.courseCode.toUpperCase()}:${input.topic.trim().toLowerCase()}`,
    courseCode: input.courseCode.trim().toUpperCase(),
    topic: input.topic.trim(),
    text: input.text.trim(),
    updatedAt: new Date().toISOString(),
  };

  const transaction = db.transaction('notes', 'readwrite');
  transaction.objectStore('notes').put(note);
  await storeDone(transaction);
  db.close();
  return note;
}

export async function getCachedStudyNote(
  courseCode: string,
  topic: string
): Promise<CachedNote | undefined> {
  const db = await openDb();
  const id = `${courseCode.trim().toUpperCase()}:${topic.trim().toLowerCase()}`;
  const result = await fromRequest<CachedNote | undefined>(
    db.transaction('notes', 'readonly').objectStore('notes').get(id)
  );
  db.close();
  return result;
}

export async function saveRevisionPack(pack: RevisionPack): Promise<void> {
  const db = await openDb();
  const transaction = db.transaction('revisionPacks', 'readwrite');
  transaction.objectStore('revisionPacks').put(pack);
  await storeDone(transaction);
  db.close();
}

export async function listRevisionPacks(): Promise<RevisionPack[]> {
  const db = await openDb();
  const packs = await fromRequest<RevisionPack[]>(
    db.transaction('revisionPacks', 'readonly').objectStore('revisionPacks').getAll()
  );
  db.close();
  return packs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function markRevisionPackSynced(id: string): Promise<void> {
  const db = await openDb();
  const transaction = db.transaction('revisionPacks', 'readwrite');
  const store = transaction.objectStore('revisionPacks');
  const existing = await fromRequest<RevisionPack | undefined>(store.get(id));
  if (existing) {
    store.put({ ...existing, synced: true });
  }
  await storeDone(transaction);
  db.close();
}

export async function saveLocalCourses(
  courses: Array<{
    code: string;
    title: string;
    units?: number;
    outline?: string;
    topics: string[];
  }>
): Promise<LocalCourse[]> {
  const db = await openDb();
  const transaction = db.transaction('localCourses', 'readwrite');
  const store = transaction.objectStore('localCourses');
  const now = new Date().toISOString();
  const rows = courses.map((course) => ({
    id: course.code.trim().toUpperCase(),
    code: course.code.trim().toUpperCase(),
    title: course.title.trim(),
    ...(course.units !== undefined ? { units: course.units } : {}),
    ...(course.outline?.trim() ? { outline: course.outline.trim() } : {}),
    topics: course.topics.map((topic) => topic.trim()).filter(Boolean),
    updatedAt: now,
    synced: false,
  }));
  for (const row of rows) store.put(row);
  await storeDone(transaction);
  db.close();
  return rows;
}

export async function listLocalCourses(): Promise<LocalCourse[]> {
  const db = await openDb();
  const courses = await fromRequest<LocalCourse[]>(
    db.transaction('localCourses', 'readonly').objectStore('localCourses').getAll()
  );
  db.close();
  return courses.sort((a, b) => a.code.localeCompare(b.code));
}

export async function markLocalCoursesSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openDb();
  const transaction = db.transaction('localCourses', 'readwrite');
  const store = transaction.objectStore('localCourses');
  for (const id of ids) {
    const existing = await fromRequest<LocalCourse | undefined>(store.get(id));
    if (existing) store.put({ ...existing, synced: true });
  }
  await storeDone(transaction);
  db.close();
}

export function getDataSaved(): DataSavedStats {
  if (!browser) return EMPTY_STATS;
  try {
    const raw = localStorage.getItem(COUNTER_KEY);
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw) as Partial<DataSavedStats>;
    return {
      onDeviceAnswers: Number(parsed.onDeviceAnswers) || 0,
      cloudAnswers: Number(parsed.cloudAnswers) || 0,
      bytesAvoided: Number(parsed.bytesAvoided) || 0,
    };
  } catch {
    return EMPTY_STATS;
  }
}

/** Counts only aggregate usage. `bytes` is an estimate, never user content. */
export function recordInference(
  source: 'on_device' | 'in_cloud' | 'unknown',
  bytes = 2_400
): DataSavedStats {
  if (!browser) return EMPTY_STATS;
  const stats = getDataSaved();
  if (source === 'on_device') {
    stats.onDeviceAnswers += 1;
    stats.bytesAvoided += bytes;
  } else if (source === 'in_cloud') {
    stats.cloudAnswers += 1;
  }
  localStorage.setItem(COUNTER_KEY, JSON.stringify(stats));
  return stats;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function emptyDrafts(): HybridDrafts {
  return JSON.parse(JSON.stringify(EMPTY_HYBRID_DRAFTS)) as HybridDrafts;
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * Restores only plain text inputs. Uploaded images are deliberately excluded so
 * a photo never lingers in browser storage after the tab is closed.
 */
export function loadHybridDrafts(): HybridDrafts {
  const drafts = emptyDrafts();
  if (!browser) return drafts;

  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return drafts;
    const parsed = JSON.parse(raw) as Partial<HybridDrafts>;

    drafts.revision = {
      courseCode: readText(parsed.revision?.courseCode),
      topic: readText(parsed.revision?.topic),
      notes: readText(parsed.revision?.notes),
    };
    drafts.private = { text: readText(parsed.private?.text) };
    drafts.instant = {
      question: readText(parsed.instant?.question),
      courseCode: readText(parsed.instant?.courseCode),
      topic: readText(parsed.instant?.topic),
    };
    drafts.mark = {
      courseCode: readText(parsed.mark?.courseCode),
      answerKey: readText(parsed.mark?.answerKey),
      fileName: readText(parsed.mark?.fileName),
    };
    drafts.savedAt = {
      ...(readText(parsed.savedAt?.revision)
        ? { revision: readText(parsed.savedAt?.revision) }
        : {}),
      ...(readText(parsed.savedAt?.private) ? { private: readText(parsed.savedAt?.private) } : {}),
      ...(readText(parsed.savedAt?.instant) ? { instant: readText(parsed.savedAt?.instant) } : {}),
      ...(readText(parsed.savedAt?.mark) ? { mark: readText(parsed.savedAt?.mark) } : {}),
    };
  } catch {
    return emptyDrafts();
  }

  return drafts;
}

export function saveHybridDraft<K extends HybridDraftKey>(
  key: K,
  value: HybridDraftValues[K]
): void {
  if (!browser) return;
  const drafts = loadHybridDrafts();
  (drafts as unknown as Record<string, unknown>)[key] = value;
  drafts.savedAt[key] = new Date().toISOString();
  localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
}

export function clearHybridDraft(key: HybridDraftKey): void {
  if (!browser) return;
  const drafts = loadHybridDrafts();
  (drafts as unknown as Record<string, unknown>)[key] = emptyDrafts()[key];
  delete drafts.savedAt[key];
  localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
}
