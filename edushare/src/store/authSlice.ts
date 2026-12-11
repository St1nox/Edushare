import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface AuthState {
  currentUserId: string | null;
}

const authSlice = createSlice({
  name: 'auth',
  initialState: { currentUserId: null } as AuthState,
  reducers: {
    setCurrentUser: (s, a: PayloadAction<string | null>) => { s.currentUserId = a.payload; },
  },
});

export const authActions = authSlice.actions;
export default authSlice.reducer;
