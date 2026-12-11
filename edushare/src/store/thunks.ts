import type { AppDispatch, RootState } from './index';
import { dataActions } from './dataSlice';
import { authActions } from './authSlice';
import { appActions } from './appSlice';
import { fileStore } from '@/lib/fileStore';
import { extOf, uid } from '@/lib/utils';
import { can } from '@/lib/permissions';
import { MIME_BY_TYPE } from '@/lib/constants';
import type { Material } from '@/lib/types';

type Thunk<R> = (dispatch: AppDispatch, getState: () => RootState) => Promise<R>;

export class AppError extends Error {}

const me = (s: RootState) => {
  const u = s.data.users.find((x) => x.id === s.auth.currentUserId);
  if (!u) throw new AppError('Требуется авторизация');
  const { password: _p, ...pub } = u;
  return pub;
};

/* ---------- Авторизация ---------- */

export const login = (email: string, password: string): Thunk<void> => async (dispatch, getState) => {
  const u = getState().data.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u || u.password !== password) throw new AppError('Неверный e-mail или пароль');
  dispatch(authActions.setCurrentUser(u.id));
  dispatch(appActions.notify(`Добро пожаловать, ${u.name}!`));
};

export const register = (v: { name: string; email: string; password: string; group?: string }): Thunk<void> =>
  async (dispatch, getState) => {
    const email = v.email.trim().toLowerCase();
    if (getState().data.users.some((x) => x.email.toLowerCase() === email)) {
      throw new AppError('Пользователь с таким e-mail уже зарегистрирован');
    }
    const id = uid('u-');
    dispatch(dataActions.addUser({
      id, name: v.name.trim(), email, password: v.password, role: 'student',
      group: v.group?.trim() || undefined, uploadBlocked: false, createdAt: new Date().toISOString(),
    }));
    dispatch(authActions.setCurrentUser(id));
    dispatch(appActions.notify('Регистрация прошла успешно'));
  };

export const logout = (): Thunk<void> => async (dispatch) => {
  dispatch(authActions.setCurrentUser(null));
  dispatch(appActions.notify('Вы вышли из системы', 'info'));
};

/* ---------- Материалы ---------- */

interface MaterialInput { title: string; discipline: string; semester: number; description?: string; file?: File | null }

export const uploadMaterial = (v: MaterialInput): Thunk<string> => async (dispatch, getState) => {
  const user = me(getState());
  if (!can.upload(user)) throw new AppError('Загрузка материалов для вашей учётной записи ограничена модератором');
  if (!v.file) throw new AppError('Выберите файл');
  const type = extOf(v.file.name);
  if (!type) throw new AppError('Недопустимый формат файла');
  const id = uid('m-');
  // Сначала сохраняем файл; запись о материале создаётся только после успешной записи файла,
  // поэтому при сбое в базе не появится материал без файла.
  await fileStore.put(id, v.file);
  const now = new Date().toISOString();
  dispatch(dataActions.addMaterial({
    id, title: v.title.trim(), discipline: v.discipline, semester: Number(v.semester),
    description: (v.description ?? '').trim(), authorId: user.id, createdAt: now, updatedAt: now,
    fileName: v.file.name, fileType: type, fileSize: v.file.size, hasStoredFile: true,
    downloads: 0, status: 'published',
  }));
  dispatch(appActions.notify('Материал загружен'));
  return id;
};

export const editMaterial = (id: string, v: MaterialInput): Thunk<void> => async (dispatch, getState) => {
  const s = getState();
  const user = me(s);
  const m = s.data.materials.find((x) => x.id === id);
  if (!m) throw new AppError('Материал не найден');
  if (!can.editMaterial(user, m)) throw new AppError('Редактировать можно только собственные материалы');
  const changes: Partial<Material> = {
    title: v.title.trim(), discipline: v.discipline, semester: Number(v.semester), description: (v.description ?? '').trim(),
  };
  if (v.file) {
    const type = extOf(v.file.name);
    if (!type) throw new AppError('Недопустимый формат файла');
    await fileStore.put(id, v.file);
    Object.assign(changes, { fileName: v.file.name, fileType: type, fileSize: v.file.size, hasStoredFile: true });
  }
  dispatch(dataActions.updateMaterial({ id, changes, by: user.id }));
  dispatch(appActions.notify('Изменения сохранены'));
};

export const removeMaterial = (id: string): Thunk<void> => async (dispatch, getState) => {
  const s = getState();
  const user = me(s);
  const m = s.data.materials.find((x) => x.id === id);
  if (!m) throw new AppError('Материал не найден');
  if (!can.deleteMaterial(user, m)) throw new AppError('Недостаточно прав для удаления');
  dispatch(dataActions.deleteMaterial({ id, by: user.id }));
  if (m.hasStoredFile) await fileStore.remove(id).catch(() => undefined);
  dispatch(appActions.notify('Материал удалён'));
};

/** Возвращает файл материала. Для демо-материалов без файла формирует текстовую заглушку. */
export async function getMaterialFile(m: Material): Promise<{ blob: Blob; name: string }> {
  if (m.hasStoredFile) {
    const blob = await fileStore.get(m.id);
    if (blob) return { blob: blob.type ? blob : new Blob([blob], { type: MIME_BY_TYPE[m.fileType] }), name: m.fileName };
  }
  const text = [
    `EduShare — демонстрационный файл`,
    ``,
    `Название: ${m.title}`,
    `Дисциплина: ${m.discipline}`,
    `Семестр: ${m.semester}`,
    ``,
    m.description,
    ``,
    `Это тестовый материал. Исходный файл «${m.fileName}» в демо-версии не хранится.`,
  ].join('\n');
  return { blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), name: m.fileName.replace(/\.\w+$/, '') + '.txt' };
}

export const downloadMaterial = (m: Material): Thunk<void> => async (dispatch) => {
  const { blob, name } = await getMaterialFile(m);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  dispatch(dataActions.incrementDownload(m.id));
};

/* ---------- Отзывы ---------- */

export const submitReview = (materialId: string, rating: number, text: string): Thunk<void> =>
  async (dispatch, getState) => {
    const s = getState();
    const user = me(s);
    const m = s.data.materials.find((x) => x.id === materialId);
    if (!m) throw new AppError('Материал не найден');
    if (!can.review(user, m)) throw new AppError('Нельзя оценивать собственный материал');
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new AppError('Оценка должна быть от 1 до 5');
    dispatch(dataActions.upsertReview({ materialId, userId: user.id, rating, text: text.trim() }));
    dispatch(appActions.notify('Отзыв сохранён'));
  };
