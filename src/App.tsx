import { useEffect, useMemo } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  CssBaseline,
  Snackbar,
  ThemeProvider,
  useMediaQuery,
} from "@mui/material";
import { deDE, enUS, plPL } from "@mui/material/locale";
import { Navigate, Route, Routes } from "react-router";
import { useTranslation } from "react-i18next";
import { buildTheme } from "./theme";
import {
  ensureAuthInterceptor,
  useInstancesStore,
} from "./stores/instancesStore";
import {
  useUiStore,
  type BeforeInstallPromptEvent,
} from "./stores/uiStore";
import { consumeIncomingShareParams } from "./helpers/apiHelpers";
import { ConnectServerPage } from "./features/instances/ConnectServerPage";
import { AuthPage } from "./features/auth/AuthPage";
import { MobileShell } from "./components/MobileShell";
import { PwaUpdatePrompt } from "./components/PwaUpdatePrompt";
import { TrackerPage } from "./features/tracker/TrackerPage";
import { MailboxPage } from "./features/mailbox/MailboxPage";
import { ProfilePage } from "./features/profile/ProfilePage";
import { MorePage } from "./features/more/MorePage";

ensureAuthInterceptor();

const MUI_LOCALES = {
  en: enUS,
  de: deDE,
  pl: plPL,
} as const;

export const App = () => {
  const { i18n } = useTranslation();
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");

  const themePreference = useUiStore((s) => s.themePreference);
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);
  const setInstallPrompt = useUiStore((s) => s.setInstallPrompt);
  const setIsOnline = useUiStore((s) => s.setIsOnline);
  const setPendingShare = useUiStore((s) => s.setPendingShare);

  const activeInstanceId = useInstancesStore((s) => s.activeInstanceId);
  const sessionStatus = useInstancesStore((s) => s.sessionStatus);
  const hydrateSession = useInstancesStore((s) => s.hydrateSession);

  // Hydrate initial session & capture Android Web Share Target parameters
  useEffect(() => {
    const sharePayload = consumeIncomingShareParams();
    if (sharePayload) {
      setPendingShare(sharePayload);
    }
    void hydrateSession();
  }, [hydrateSession, setPendingShare]);

  // Network & PWA install prompt listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, [setInstallPrompt, setIsOnline]);

  const resolvedMode: "light" | "dark" =
    themePreference === "system"
      ? prefersDark
        ? "dark"
        : "light"
      : themePreference;

  const langKey = ((i18n.resolvedLanguage ?? "en").split("-")[0] ||
    "en") as keyof typeof MUI_LOCALES;

  const theme = useMemo(
    () => buildTheme(resolvedMode, MUI_LOCALES[langKey] ?? enUS),
    [resolvedMode, langKey],
  );

  // Sync browser status bar color to active theme
  useEffect(() => {
    const color = resolvedMode === "dark" ? "#0E1120" : "#1E275C";
    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]:not([media])',
    );
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = color;
  }, [resolvedMode]);

  const renderLandingRedirect = () => {
    if (!activeInstanceId) return <Navigate to="/connect" replace />;
    if (sessionStatus === "checking") {
      return (
        <Box
          sx={{
            minHeight: "100dvh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress />
        </Box>
      );
    }
    return (
      <Navigate
        to={sessionStatus === "authenticated" ? "/tracker" : "/auth"}
        replace
      />
    );
  };

  const requireAuth = (element: React.ReactElement) => {
    if (!activeInstanceId) return <Navigate to="/connect" replace />;
    if (sessionStatus === "checking") {
      return (
        <Box
          sx={{
            minHeight: "100dvh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress />
        </Box>
      );
    }
    if (sessionStatus !== "authenticated") {
      return <Navigate to="/auth" replace />;
    }
    return element;
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <Routes>
        <Route path="/" element={renderLandingRedirect()} />
        <Route path="/connect" element={<ConnectServerPage />} />
        <Route
          path="/auth"
          element={
            !activeInstanceId ? (
              <Navigate to="/connect" replace />
            ) : sessionStatus === "authenticated" ? (
              <Navigate to="/tracker" replace />
            ) : (
              <AuthPage />
            )
          }
        />

        <Route element={requireAuth(<MobileShell />)}>
          <Route path="/tracker" element={<TrackerPage />} />
          <Route path="/mailbox" element={<MailboxPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/more" element={<MorePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <PwaUpdatePrompt />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={clearToast}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        sx={{ mt: "env(safe-area-inset-top, 0px)" }}
      >
        <Alert
          onClose={clearToast}
          severity={toast?.severity ?? "info"}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
};

export default App;
