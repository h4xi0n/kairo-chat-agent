import { describe, expect, it } from 'vitest';
import { PendingQueue } from '../storage/pendingQueue.js';
import { SessionStore } from '../storage/sessionStore.js';
import type { ChatSession } from '../schema/entities.js';

function createMockLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('SessionStore & PendingQueue (#7)', () => {
  it('performs CRUD and sorts sessions by updatedAt descending in MemoryStorage fallback', async () => {
    const store = new SessionStore({ indexedDB: null, localStorage: null });
    expect(store.backendKind).toBe('memory');

    const s1: ChatSession = {
      id: 's1',
      title: 'Older session',
      createdAt: 1000,
      updatedAt: 1000,
      messages: [],
    };
    const s2: ChatSession = {
      id: 's2',
      title: 'Newer session',
      createdAt: 2000,
      updatedAt: 3000,
      messages: [],
    };

    await store.saveSession(s1);
    await store.saveSession(s2);

    const list = await store.listSessions();
    expect(list.map((s) => s.id)).toEqual(['s2', 's1']);

    expect(await store.getSession('s1')).toEqual(s1);
    await store.deleteSession('s1');
    expect(await store.getSession('s1')).toBeNull();
  });

  it('falls back to localStorage when IndexedDB is unavailable and persists PendingQueue', async () => {
    const mockLs = createMockLocalStorage();
    const queue = new PendingQueue({ indexedDB: null, localStorage: mockLs });
    expect(queue.backendKind).toBe('localstorage');

    await queue.enqueue({
      id: 'p2',
      sessionId: 's1',
      prompt: 'Second offline prompt',
      createdAt: 2000,
    });
    await queue.enqueue({
      id: 'p1',
      sessionId: 's1',
      prompt: 'First offline prompt',
      createdAt: 1000,
    });

    const pending = await queue.listPending();
    expect(pending.map((p) => p.id)).toEqual(['p1', 'p2']);

    await queue.remove('p1');
    const afterRemove = await queue.listPending();
    expect(afterRemove.map((p) => p.id)).toEqual(['p2']);
  });
});
