import { create } from "zustand";
import type { AlertColor } from "@mui/material";
import type { IncomingSharePayload } from "../helpers/apiHelpers";

export type ThemePreference = "system" | "light" | "dark";

const THEME_STORAGE_KEY = "hireme.mobile.theme";

const readStoredTheme = (): ThemePreference => {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch {
    // ignore
  }
  return "system";
};

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface ToastState {
  message: string;
  severity: AlertColor;
}

interface UiState {
  themePreference: ThemePreference;
  toast: ToastState | null;
  installPrompt: BeforeInstallPromptEvent | null;
  isOnline: boolean;
  pendingShare: IncomingSharePayload | null;

  setThemePreference: (pref: ThemePreference) => void;
  showToast: (message: string, severity?: AlertColor) => void;
  clearToast: () => void;
  setInstallPrompt: (event: BeforeInstallPromptEvent | null) => void;
  setIsOnline: (online: boolean) => void;
  setPendingShare: (payload: IncomingSharePayload | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  themePreference: readStoredTheme(),
  toast: null,
  installPrompt: null,
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
  pendingShare: null,

  setThemePreference: (pref) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // ignore
    }
    set({ themePreference: pref });
  },

  showToast: (message, severity = "info") =>
    set({ toast: { message, severity } }),

  clearToast: () => set({ toast: null }),

  setInstallPrompt: (event) => set({ installPrompt: event }),

  setIsOnline: (online) => set({ isOnline: online }),

  setPendingShare: (payload) => set({ pendingShare: payload }),
}));
