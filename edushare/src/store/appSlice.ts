import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface Notice { id: number; text: string; severity: 'success' | 'error' | 'info' | 'warning' }

interface AppState {
  hydrated: boolean;
  notice: Notice | null;
}

let counter = 0;

const appSlice = createSlice({
  name: 'app',
  initialState: { hydrated: false, notice: null } as AppState,
  reducers: {
    setHydrated: (s) => { s.hydrated = true; },
    notify: {
      reducer: (s, a: PayloadAction<Notice>) => { s.notice = a.payload; },
      prepare: (text: string, severity: Notice['severity'] = 'success') => ({ payload: { id: ++counter, text, severity } }),
    },
    clearNotice: (s) => { s.notice = null; },
  },
});

export const appActions = appSlice.actions;
export default appSlice.reducer;
