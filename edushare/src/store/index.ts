import { configureStore, createSelector } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import dataReducer, { type DataState } from './dataSlice';
import authReducer from './authSlice';
import appReducer from './appSlice';
import { materialStats } from '@/lib/analytics';
import type { PublicUser } from '@/lib/types';

export const makeStore = () =>
  configureStore({
    reducer: { data: dataReducer, auth: authReducer, app: appReducer },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/* ---------- Селекторы ---------- */

export const selectUsers = (s: RootState) => s.data.users;
export const selectMaterials = (s: RootState) => s.data.materials;
export const selectReviews = (s: RootState) => s.data.reviews;

export const selectPublicUsers = createSelector([selectUsers], (users): PublicUser[] =>
  users.map(({ password: _p, ...u }) => u),
);

export const selectCurrentUser = createSelector(
  [selectPublicUsers, (s: RootState) => s.auth.currentUserId],
  (users, id) => users.find((u) => u.id === id) ?? null,
);

export const selectAllStats = createSelector(
  [selectMaterials, selectReviews, selectPublicUsers],
  (m, r, u) => materialStats(m, r, u),
);

/** Опубликованные материалы — то, что видят все пользователи в реестре */
export const selectPublishedStats = createSelector([selectAllStats], (all) =>
  all.filter((m) => m.status === 'published'),
);

export type { DataState };
