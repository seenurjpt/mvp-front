"use client";

import { createTheme, ThemeProvider, CssBaseline } from "@mui/material";
import { ReactNode } from "react";

const theme = createTheme({
  palette: {
    primary: {
      light: "#818cf8",   // indigo-400
      main: "#4f46e5",    // indigo-600
      dark: "#3730a3",    // indigo-800
      contrastText: "#fff",
    },
    secondary: {
      light: "#a5b4fc",   // indigo-300
      main: "#6366f1",    // indigo-500
      dark: "#4338ca",    // indigo-700
      contrastText: "#fff",
    },
    success: {
      main: "#16a34a",    // green-600
    },
    error: {
      main: "#dc2626",    // red-600
    },
    info: {
      main: "#2563eb",    // blue-600
    },
    warning: {
      main: "#d97706",    // amber-600
    },
    background: {
      default: "#f8fafc", // slate-50
      paper: "#ffffff",
    },
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily: '"Montserrat", sans-serif',
    button: {
      textTransform: "none",
      fontWeight: 500,
    },
  },
});

export default function MuiThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
