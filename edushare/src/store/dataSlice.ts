import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { LogEntry, Material, Review, Role, User } from '@/lib/types';
import { seedMaterials, seedReviews, seedUsers } from '@/lib/seed';
import { uid } from '@/lib/utils';

export interface DataState {
  users: User[];
  materials: Material[];
  reviews: Review[];
  log: LogEntry[];
}

export const initialData = (): DataState => ({
  users: structuredClone(seedUsers),
  materials: structuredClone(seedMaterials),
  reviews: structuredClone(seedReviews),
  log: [],
});

function addLog(state: DataState, userId: string, action: string, details: string) {
  state.log.unshift({ id: uid('l-'), at: new Date().toISOString(), userId, action, details });
  if (state.log.length > 300) state.log.length = 300;
}

const dataSlice = createSlice({
  name: 'data',
  initialState: initialData,
  reducers: {
    replaceAll: (_s, a: PayloadAction<DataState>) => a.payload,

    addUser: (s, a: PayloadAction<User>) => { s.users.push(a.payload); },

    addMaterial: (s, a: PayloadAction<Material>) => {
      s.materials.unshift(a.payload);
      addLog(s, a.payload.authorId, 'Загрузка материала', a.payload.title);
    },
    updateMaterial: (s, a: PayloadAction<{ id: string; changes: Partial<Material>; by: string }>) => {
      const m = s.materials.find((x) => x.id === a.payload.id);
      if (!m) return;
      Object.assign(m, a.payload.changes, { updatedAt: new Date().toISOString() });
      addLog(s, a.payload.by, 'Изменение материала', m.title);
    },
    deleteMaterial: (s, a: PayloadAction<{ id: string; by: string }>) => {
      const m = s.materials.find((x) => x.id === a.payload.id);
      if (!m) return;
      s.materials = s.materials.filter((x) => x.id !== a.payload.id);
      s.reviews = s.reviews.filter((r) => r.materialId !== a.payload.id);
      addLog(s, a.payload.by, 'Удаление материала', m.title);
    },
    incrementDownload: (s, a: PayloadAction<string>) => {
      const m = s.materials.find((x) => x.id === a.payload);
      if (m) m.downloads += 1;
    },
    setMaterialStatus: (s, a: PayloadAction<{ id: string; hidden: boolean; reason?: string; by: string }>) => {
      const m = s.materials.find((x) => x.id === a.payload.id);
      if (!m) return;
      m.status = a.payload.hidden ? 'hidden' : 'published';
      m.hiddenReason = a.payload.hidden ? a.payload.reason || 'Нарушение правил размещения' : undefined;
      addLog(s, a.payload.by, a.payload.hidden ? 'Скрытие материала' : 'Восстановление материала',
        `${m.title}${a.payload.hidden ? ` — ${m.hiddenReason}` : ''}`);
    },

    upsertReview: (s, a: PayloadAction<Omit<Review, 'id' | 'createdAt'>>) => {
      const existing = s.reviews.find((r) => r.materialId === a.payload.materialId && r.userId === a.payload.userId);
      if (existing) {
        existing.rating = a.payload.rating;
        existing.text = a.payload.text;
        existing.createdAt = new Date().toISOString();
      } else {
        s.reviews.push({ ...a.payload, id: uid('r-'), createdAt: new Date().toISOString() });
      }
    },
    deleteReview: (s, a: PayloadAction<{ id: string; by: string }>) => {
      const r = s.reviews.find((x) => x.id === a.payload.id);
      s.reviews = s.reviews.filter((x) => x.id !== a.payload.id);
      if (r && r.userId !== a.payload.by) addLog(s, a.payload.by, 'Удаление отзыва', r.text.slice(0, 60));
    },

    setUserRole: (s, a: PayloadAction<{ id: string; role: Role; by: string }>) => {
      const u = s.users.find((x) => x.id === a.payload.id);
      if (!u) return;
      u.role = a.payload.role;
      addLog(s, a.payload.by, 'Изменение роли', `${u.name} → ${a.payload.role}`);
    },
    setUploadBlocked: (s, a: PayloadAction<{ id: string; blocked: boolean; by: string }>) => {
      const u = s.users.find((x) => x.id === a.payload.id);
      if (!u) return;
      u.uploadBlocked = a.payload.blocked;
      addLog(s, a.payload.by, a.payload.blocked ? 'Запрет загрузки' : 'Разрешение загрузки', u.name);
    },
    addLogEntry: (s, a: PayloadAction<{ by: string; action: string; details: string }>) => {
      addLog(s, a.payload.by, a.payload.action, a.payload.details);
    },
  },
});

export const dataActions = dataSlice.actions;
export default dataSlice.reducer;
