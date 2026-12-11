import { STORAGE_KEY } from '@/lib/constants';
import type { DataState } from './dataSlice';
import type { AppStore } from './index';
import { dataActions } from './dataSlice';
import { authActions } from './authSlice';
import { appActions } from './appSlice';

/**
 * Сохранение данных демо-версии в localStorage браузера
 * и автоматическое резервное копирование (п. 4.2.1 ТЗ).
 * В рабочей версии эту роль выполняют Firestore и его плановые экспорты.
 */

const BACKUP_KEY = `${STORAGE_KEY}:backups`;
const MAX_BACKUPS = 5;
const BACKUP_INTERVAL_MS = 60 * 60 * 1000; // не чаще раза в час

export interface Persisted {
  version: 1;
  data: DataState;
  currentUserId: string | null;
}

export interface BackupEntry {
  at: string;
  data: DataState;
}

export function isValidData(d: unknown): d is DataState {
  if (!d || typeof d !== 'object') return false;
  const x = d as Record<string, unknown>;
  return Array.isArray(x.users) && Array.isArray(x.materials) && Array.isArray(x.reviews)
    && (x.users as unknown[]).every((u) => !!u && typeof (u as { id?: unknown }).id === 'string')
    && (x.materials as unknown[]).every((m) => !!m && typeof (m as { id?: unknown }).id === 'string');
}

function safeGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeSet(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

export function loadBackups(): BackupEntry[] {
  try {
    const raw = safeGet(BACKUP_KEY);
    const arr = raw ? (JSON.parse(raw) as BackupEntry[]) : [];
    return Array.isArray(arr) ? arr.filter((b) => isValidData(b.data)) : [];
  } catch { return []; }
}

export function createBackup(data: DataState, force = false): boolean {
  const list = loadBackups();
  const last = list[0];
  if (!force && last && Date.now() - new Date(last.at).getTime() < BACKUP_INTERVAL_MS) return false;
  list.unshift({ at: new Date().toISOString(), data });
  return safeSet(BACKUP_KEY, JSON.stringify(list.slice(0, MAX_BACKUPS)));
}

export function hydrateAndPersist(store: AppStore): () => void {
  const raw = safeGet(STORAGE_KEY);
  let needsSave = false;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Persisted;
      if (parsed.version === 1 && isValidData(parsed.data)) {
        if (!Array.isArray(parsed.data.log)) parsed.data.log = [];
        store.dispatch(dataActions.replaceAll(parsed.data));
        const exists = parsed.data.users.some((u) => u.id === parsed.currentUserId);
        store.dispatch(authActions.setCurrentUser(exists ? parsed.currentUserId : null));
      } else {
        throw new Error('bad format');
      }
    } catch {
      // Повреждённые данные: пытаемся восстановиться из последней резервной копии
      const backup = loadBackups()[0];
      if (backup) {
        store.dispatch(dataActions.replaceAll(backup.data));
        store.dispatch(appActions.notify('Данные были повреждены и восстановлены из резервной копии', 'warning'));
      }
      needsSave = true; // перезаписываем повреждённую запись корректными данными
    }
  }
  store.dispatch(appActions.setHydrated());
  createBackup(store.getState().data);

  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastData = store.getState().data;
  let lastUser = store.getState().auth.currentUserId;

  const save = () => {
    const s = store.getState();
    const payload: Persisted = { version: 1, data: s.data, currentUserId: s.auth.currentUserId };
    if (!safeSet(STORAGE_KEY, JSON.stringify(payload))) {
      store.dispatch(appActions.notify('Не удалось сохранить данные: хранилище браузера переполнено', 'error'));
    }
  };

  const unsubscribe = store.subscribe(() => {
    const s = store.getState();
    if (s.data === lastData && s.auth.currentUserId === lastUser) return;
    lastData = s.data;
    lastUser = s.auth.currentUserId;
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, 150);
  });

  if (needsSave) save();

  const onUnload = () => { if (timer) { clearTimeout(timer); save(); } };
  window.addEventListener('beforeunload', onUnload);
  return () => { unsubscribe(); window.removeEventListener('beforeunload', onUnload); };
}
