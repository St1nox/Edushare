'use client';

import { createTheme } from '@mui/material/styles';
import { ruRU } from '@mui/material/locale';

export const theme = createTheme(
  {
    palette: {
      primary: { main: '#1f4e8c' },
      secondary: { main: '#e07a1f' },
      background: { default: '#f4f6fa' },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
      MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: '1px solid #e1e6ee' } } },
      MuiAppBar: { styleOverrides: { root: { border: 'none' } } },
      MuiTableCell: { styleOverrides: { head: { fontWeight: 700, backgroundColor: '#f8fafc' } } },
    },
  },
  ruRU,
);
