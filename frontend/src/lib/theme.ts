'use client';
import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1A73E8',
      light: '#49A3F1',
      contrastText: '#FFFFFF',
    },
    secondary: { main: '#7B809A' },
    success: { main: '#4CAF50' },
    warning: { main: '#FB8C00' },
    error: { main: '#F44336' },
    background: {
      default: '#F8F9FA',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#344767',
      secondary: '#7B809A',
    },
    divider: '#E9ECEF',
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: { color: '#344767', fontWeight: 700 },
    h2: { color: '#344767', fontWeight: 700 },
    h3: { color: '#344767', fontWeight: 600 },
    h4: { color: '#344767', fontWeight: 600 },
    h5: { color: '#344767', fontWeight: 600 },
    h6: { color: '#344767', fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 500 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow:
            '0rem 0.25rem 0.375rem -0.0625rem rgba(0,0,0,0.1), 0rem 0.125rem 0.25rem -0.0625rem rgba(0,0,0,0.06)',
        },
      },
    },
  },
});
