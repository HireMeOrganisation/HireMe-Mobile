import { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import DnsIcon from "@mui/icons-material/Dns";
import LogoutIcon from "@mui/icons-material/Logout";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import SettingsBrightnessIcon from "@mui/icons-material/SettingsBrightness";
import InstallMobileIcon from "@mui/icons-material/InstallMobile";
import PeopleIcon from "@mui/icons-material/People";
import TuneIcon from "@mui/icons-material/Tune";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { getAppGetVersion } from "../../api";
import {
  changeLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from "../../i18n";
import { useInstancesStore } from "../../stores/instancesStore";
import { useSpaceStore } from "../../stores/spaceStore";
import { useUiStore, type ThemePreference } from "../../stores/uiStore";
import { AccountSettingsDialog } from "../settings/AccountSettingsDialog";
import { AppConfigDialog, ManageUsersDialog } from "../admin/OpAdminDialogs";

const isStandaloneMode = (): boolean => {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  );
};

const isIosDevice = (): boolean => {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
};

export const MorePage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const activeInstance = useInstancesStore((s) => s.getActiveInstance());
  const user = useInstancesStore((s) => s.user);
  const avatarCacheBust = useInstancesStore((s) => s.avatarCacheBust);
  const logout = useInstancesStore((s) => s.logout);
  const clearSpaces = useSpaceStore((s) => s.clearSpaces);

  const themePreference = useUiStore((s) => s.themePreference);
  const setThemePreference = useUiStore((s) => s.setThemePreference);
  const installPrompt = useUiStore((s) => s.installPrompt);
  const setInstallPrompt = useUiStore((s) => s.setInstallPrompt);

  const [accountOpen, setAccountOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [backendVersion, setBackendVersion] = useState<string | null>(null);

  const standalone = isStandaloneMode();
  const ios = isIosDevice();

  useEffect(() => {
    if (!user?.isOp) return;
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await getAppGetVersion();
        if (!cancelled && data) setBackendVersion(data);
      } catch {
        // Older backend without /App/GetVersion
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.isOp]);

  const avatarUrl =
    activeInstance && user?.id
      ? `${activeInstance.url}/Avatar/${user.id}?v=${avatarCacheBust}`
      : undefined;

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleLogout = () => {
    clearSpaces();
    logout();
    navigate("/auth", { replace: true });
  };

  return (
    <Stack spacing={2}>
      {/* Account Profile Card */}
      <Card variant="outlined">
        <CardContent sx={{ p: 2 }}>
          <Stack direction="row" spacing={1.75} sx={{ alignItems: "center" }}>
            <Avatar src={avatarUrl} sx={{ width: 56, height: 56 }}>
              {(user?.username?.[0] ?? "U").toUpperCase()}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
                  {user?.username}
                </Typography>
                {user?.isOp && (
                  <Chip
                    size="small"
                    color="secondary"
                    label={t("common.roles.op")}
                  />
                )}
              </Stack>
              <Typography
                variant="caption"
                noWrap
                sx={{ color: "text.secondary", display: "block" }}
              >
                {user?.email}
              </Typography>
            </Box>
          </Stack>
          <Button
            variant="outlined"
            fullWidth
            startIcon={<ManageAccountsIcon />}
            onClick={() => setAccountOpen(true)}
            sx={{ mt: 1.75 }}
          >
            {t("settings.title")}
          </Button>
        </CardContent>
      </Card>

      {/* Connected Server Card */}
      <Card variant="outlined">
        <List disablePadding>
          <ListItemButton onClick={() => navigate("/connect")}>
            <ListItemIcon>
              <DnsIcon color="primary" />
            </ListItemIcon>
            <ListItemText
              primary={activeInstance?.label}
              secondary={activeInstance?.url}
              slotProps={{ primary: { sx: { fontWeight: 600 } } }}
            />
            <Chip size="small" label={t("mobile.instances.switchServer")} />
          </ListItemButton>
        </List>
      </Card>

      {/* Appearance & Language */}
      <Card variant="outlined">
        <CardContent sx={{ p: 2 }}>
          <Stack spacing={2}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {t("mobile.more.appearance")}
            </Typography>

            <ToggleButtonGroup
              value={themePreference}
              exclusive
              fullWidth
              size="small"
              onChange={(_, v: ThemePreference | null) => {
                if (v) setThemePreference(v);
              }}
            >
              <ToggleButton value="light">
                <LightModeIcon fontSize="small" sx={{ mr: 0.75 }} />
                {t("mobile.more.themeLight")}
              </ToggleButton>
              <ToggleButton value="dark">
                <DarkModeIcon fontSize="small" sx={{ mr: 0.75 }} />
                {t("mobile.more.themeDark")}
              </ToggleButton>
              <ToggleButton value="system">
                <SettingsBrightnessIcon fontSize="small" sx={{ mr: 0.75 }} />
                {t("mobile.more.themeSystem")}
              </ToggleButton>
            </ToggleButtonGroup>

            <Box>
              <Typography
                variant="caption"
                sx={{
                  color: "text.secondary",
                  fontWeight: 700,
                  display: "block",
                  mb: 0.75,
                }}
              >
                {t("mobile.more.language")}
              </Typography>
              <ToggleButtonGroup
                value={(i18n.resolvedLanguage ?? "en").split("-")[0]}
                exclusive
                fullWidth
                size="small"
                onChange={(_, v: SupportedLanguage | null) => {
                  if (v) void changeLanguage(v);
                }}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <ToggleButton key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Install PWA on Phone */}
      <Card variant="outlined">
        <CardContent sx={{ p: 2 }}>
          <Stack spacing={1.25}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <InstallMobileIcon color="primary" fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {t("mobile.more.installApp")}
              </Typography>
            </Stack>

            {standalone ? (
              <Chip
                icon={<CheckCircleIcon />}
                color="success"
                label={t("mobile.more.installAlreadyInstalled")}
                sx={{ alignSelf: "flex-start" }}
              />
            ) : installPrompt ? (
              <>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {t("mobile.more.androidInstallSteps")}
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<InstallMobileIcon />}
                  onClick={() => void handleInstallPwa()}
                >
                  {t("mobile.more.installNow")}
                </Button>
              </>
            ) : ios ? (
              <Alert severity="info">
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {t("mobile.more.iosInstallTitle")}
                </Typography>
                <Typography variant="body2">
                  {t("mobile.more.iosInstallSteps")}
                </Typography>
              </Alert>
            ) : (
              <Alert severity="info">
                <Typography variant="body2">
                  {t("mobile.more.androidInstallSteps")}
                </Typography>
              </Alert>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Op-Only Administration */}
      {user?.isOp && (
        <Card variant="outlined">
          <Box sx={{ px: 2, pt: 1.75, pb: 0.75 }}>
            <Typography
              variant="caption"
              sx={{
                color: "text.secondary",
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              {t("mobile.more.adminSection")}
            </Typography>
          </Box>
          <List disablePadding>
            <ListItemButton onClick={() => setUsersOpen(true)}>
              <ListItemIcon>
                <PeopleIcon />
              </ListItemIcon>
              <ListItemText primary={t("mobile.more.manageUsers")} />
            </ListItemButton>
            <Divider />
            <ListItemButton onClick={() => setConfigOpen(true)}>
              <ListItemIcon>
                <TuneIcon />
              </ListItemIcon>
              <ListItemText primary={t("mobile.more.appConfiguration")} />
            </ListItemButton>
            {activeInstance && (
              <>
                <Divider />
                <ListItemButton
                  component="a"
                  href={`${activeInstance.url}/dashboard/hangfire`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ListItemIcon>
                    <OpenInNewIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={t("mobile.more.openHangfire")}
                    secondary={t("mobile.more.hangfireExternalNote")}
                  />
                </ListItemButton>
              </>
            )}
          </List>
        </Card>
      )}

      {/* Versions & Logout */}
      <Stack
        direction="row"
        spacing={1}
        sx={{ justifyContent: "center", flexWrap: "wrap", gap: 1 }}
      >
        <Chip
          size="small"
          variant="outlined"
          label={`${t("mobile.more.mobileVersion")} v${__APP_VERSION__}`}
        />
        {backendVersion && (
          <Chip
            size="small"
            variant="outlined"
            label={`${t("mobile.more.backendVersion")} v${backendVersion}`}
          />
        )}
      </Stack>

      <Button
        variant="outlined"
        color="error"
        size="large"
        fullWidth
        startIcon={<LogoutIcon />}
        onClick={handleLogout}
      >
        {t("common.logout")}
      </Button>

      {/* Dialogs */}
      <AccountSettingsDialog
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
      />
      {user?.isOp && (
        <>
          <ManageUsersDialog
            open={usersOpen}
            onClose={() => setUsersOpen(false)}
          />
          <AppConfigDialog
            open={configOpen}
            onClose={() => setConfigOpen(false)}
          />
        </>
      )}
    </Stack>
  );
};

export default MorePage;
