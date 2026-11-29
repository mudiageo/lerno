import { browser } from '$app/env';

const STORAGE_KEY = 'lerno-hybrid-course-context-v1';

type StoredCourseContext = {
  code?: unknown;
  topic?: unknown;
};

/**
 * Course code and topic shared by the AI Lab tools on this device.
 * Only non-sensitive strings are stored; no account data or secrets.
 */
class HybridCourseContext {
  code = $state('');
  topic = $state('');
  private loaded = false;

  private persist(): void {
    if (!browser) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: this.code, topic: this.topic }));
    } catch {
      // Storage can be blocked (private browsing, quota); in-memory state still works.
    }
  }

  load(): void {
    if (!browser || this.loaded) return;
    this.loaded = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const stored = parsed as StoredCourseContext;
      this.code = typeof stored.code === 'string' ? stored.code.trim() : '';
      this.topic = typeof stored.topic === 'string' ? stored.topic.trim() : '';
    } catch {
      // Ignore malformed stored data and unavailable storage.
    }
  }

  setCode(code: string): void {
    this.code = code;
    this.persist();
  }

  setTopic(topic: string): void {
    this.topic = topic;
    this.persist();
  }

  set(code: string, topic?: string): void {
    this.code = code;
    if (topic !== undefined) this.topic = topic;
    this.persist();
  }

  clear(): void {
    this.code = '';
    this.topic = '';
    this.persist();
  }
}

export const hybridCourseContext = new HybridCourseContext();
