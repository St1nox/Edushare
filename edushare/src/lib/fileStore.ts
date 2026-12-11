/**
 * Хранилище файлов демо-версии — IndexedDB браузера.
 * В рабочей версии заменяется на Firebase Storage (те же три операции: put / get / remove).
 */
const DB_NAME = 'edushare-files';
const STORE = 'files';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Хранилище файлов недоступно в этом браузере'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Не удалось открыть хранилище файлов'));
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        let result: T;
        req.onsuccess = () => { result = req.result; };
        // Операция считается выполненной только после фиксации транзакции —
        // так при обрыве не остаётся «полузаписанных» файлов (п. 4.2.1 ТЗ).
        t.oncomplete = () => { db.close(); resolve(result); };
        t.onerror = () => { db.close(); reject(t.error ?? new Error('Ошибка записи файла')); };
        t.onabort = () => { db.close(); reject(t.error ?? new Error('Операция с файлом прервана')); };
      }),
  );
}

export const fileStore = {
  put: (id: string, file: Blob) => tx('readwrite', (s) => s.put(file, id)).then(() => undefined),
  get: (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>),
  remove: (id: string) => tx('readwrite', (s) => s.delete(id)).then(() => undefined),
  clear: () => tx('readwrite', (s) => s.clear()).then(() => undefined),
};
