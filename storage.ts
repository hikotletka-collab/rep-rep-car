import type { StateStorage } from 'zustand/middleware';

// Данные лежат в IndexedDB: там намного больше места, чем в localStorage.
let opening: Promise<IDBDatabase> | null = null;
const open = () => (opening ??= new Promise((resolve, reject) => {
  const request = indexedDB.open('character-archive', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('data');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
}));

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('data', mode);
    const request = action(transaction.objectStore('data'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = transaction.onerror = () => reject(transaction.error);
  });
}

let warned = false;
export const bigStorage: StateStorage = {
  async getItem(key) {
    const saved = await run<string | undefined>('readonly', (s) => s.get(key));
    // Первый запуск после обновления: берём старые данные. Оригинал не удаляется.
    return saved ?? localStorage.getItem(key);
  },
  async setItem(key, value) {
    try {
      await run('readwrite', (s) => s.put(value, key));
      warned = false;
    } catch {
      if (!warned) window.alert('Не удалось сохранить изменения: возможно, на устройстве закончилось место. Сделайте резервную копию.');
      warned = true;
    }
  },
  async removeItem(key) {
    await run('readwrite', (s) => s.delete(key));
  },
};
