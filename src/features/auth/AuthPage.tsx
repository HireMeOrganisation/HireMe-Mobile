import { useState, type FormEvent } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DnsIcon from "@mui/icons-material/Dns";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import logoUrl from "../../assets/logo.png";
import {
  postAuthLogin,
  postAuthRegister,
  postAuthRequestPasswordReset,
  postAuthResetPassword,
} from "../../api";
import { useInstancesStore } from "../../stores/instancesStore";
import { useUiStore } from "../../stores/uiStore";
import {
  extractErrorMessage,
  isSameOriginAsInstance,
} from "../../helpers/apiHelpers";

type AuthTab = "login" | "register" | "reset";

export const AuthPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const activeInstance = useInstancesStore((s) => s.getActiveInstance());
  const publicSettings = useInstancesStore((s) => s.publicSettings);
  const sessionNotice = useInstancesStore((s) => s.sessionNotice);
  const clearSessionNotice = useInstancesStore((s) => s.clearSessionNotice);
  const setTokenAndAuthenticate = useInstancesStore(
    (s) => s.setTokenAndAuthenticate,
  );
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<AuthTab>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [extendedPeriod, setExtendedPeriod] = useState(true);

  // Register
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  // Reset Password
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetStep, setResetStep] = useState<"request" | "confirm">("request");

  if (!activeInstance) {
    navigate("/connect", { replace: true });
    return null;
  }

  const enableLogin = publicSettings?.enableUserLogin ?? true;
  const enableRegister = publicSettings?.enableUserRegistration ?? false;
  const enableInviteOnly = publicSettings?.enableInviteOnly ?? false;
  const enableReset = publicSettings?.enablePasswordReset ?? false;
  const enableTurnstile = publicSettings?.enableTurnstile ?? false;
  const needsTurnstileHandoff =
    enableTurnstile && !isSameOriginAsInstance(activeInstance.url);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    clearSessionNotice();
    setBusy(true);

    try {
      const { data, error: apiErr } = await postAuthLogin({
        body: {
          email: loginEmail.trim(),
          password: loginPassword,
          extendedPeriod,
        },
      });

      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("auth.login.invalidCredentials")));
        setBusy(false);
        return;
      }

      const ok = await setTokenAndAuthenticate(data);
      setBusy(false);
      if (ok) {
        navigate("/tracker", { replace: true });
      } else {
        setError(t("auth.login.invalidCredentials"));
      }
    } catch (err) {
      setError(extractErrorMessage(err, t("auth.login.invalidCredentials")));
      setBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const { data, error: apiErr } = await postAuthRegister({
        body: {
          username: regUsername.trim(),
          email: regEmail.trim(),
          password: regPassword,
          inviteCode: enableInviteOnly ? inviteCode.trim() : null,
          turnstileToken: null,
        },
      });

      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("auth.login.registrationFailed")));
        setBusy(false);
        return;
      }

      const ok = await setTokenAndAuthenticate(data);
      setBusy(false);
      if (ok) {
        navigate("/tracker", { replace: true });
      } else {
        setError(t("auth.login.registrationFailed"));
      }
    } catch (err) {
      setError(extractErrorMessage(err, t("auth.login.registrationFailed")));
      setBusy(false);
    }
  };

  const handleRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setBusy(true);

    try {
      const { data, error: apiErr } = await postAuthRequestPasswordReset({
        body: { email: resetEmail.trim(), turnstileToken: null },
      });
      setBusy(false);
      if (apiErr) {
        setError(extractErrorMessage(apiErr, t("auth.resetDialog.unableToSend")));
        return;
      }
      setInfoMsg(data?.message || t("auth.resetDialog.sentFallback"));
      setResetStep("confirm");
    } catch (err) {
      setError(extractErrorMessage(err, t("auth.resetDialog.unableToSend")));
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const { data, error: apiErr } = await postAuthResetPassword({
        body: {
          email: resetEmail.trim(),
          token: resetToken.trim(),
          newPassword: resetNewPassword,
        },
      });
      setBusy(false);
      if (apiErr || !data?.success) {
        setError(extractErrorMessage(apiErr, t("auth.resetPassword.failureFallback")));
        return;
      }
      showToast(data.message || t("auth.resetPassword.successFallback"), "success");
      setTab("login");
      setLoginEmail(resetEmail.trim());
      setResetStep("request");
    } catch (err) {
      setError(extractErrorMessage(err, t("auth.resetPassword.failureFallback")));
      setBusy(false);
    }
  };

  const renderTurnstileHandoff = (webPath: string) => (
    <Stack spacing={2}>
      <Alert severity="info">
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
          {t("mobile.auth.turnstileHandoffTitle")}
        </Typography>
        <Typography variant="body2">
          {t("mobile.auth.turnstileHandoffBody")}
        </Typography>
      </Alert>
      <Button
        variant="contained"
        fullWidth
        endIcon={<OpenInNewIcon />}
        component="a"
        href={`${activeInstance.url}${webPath}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t("mobile.auth.openServerPage")}
      </Button>
    </Stack>
  );

  return (
    <Box
      className="safe-top safe-bottom"
      sx={{
        minHeight: "100dvh",
        bgcolor: "background.default",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        px: 2,
        py: 3,
      }}
    >
      <Stack spacing={2} sx={{ width: "100%", maxWidth: 440 }}>
        {/* Active Server pill */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1,
          }}
        >
          <Chip
            icon={<DnsIcon />}
            label={activeInstance.label}
            variant="outlined"
            sx={{ maxWidth: "65%" }}
          />
          <Button
            size="small"
            startIcon={<SwapHorizIcon />}
            onClick={() => navigate("/connect")}
          >
            {t("mobile.auth.changeServer")}
          </Button>
        </Box>

        {/* Brand */}
        <Stack spacing={0.75} sx={{ alignItems: "center", textAlign: "center" }}>
          <Avatar
            src={logoUrl}
            alt="HireMe!"
            variant="rounded"
            sx={{ width: 64, height: 64, borderRadius: 3 }}
          />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {t("mobile.appName")}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {activeInstance.url}
          </Typography>
        </Stack>

        {sessionNotice && (
          <Alert severity="warning" onClose={clearSessionNotice}>
            {sessionNotice}
          </Alert>
        )}

        <Card variant="outlined">
          <Tabs
            value={tab}
            onChange={(_, v: AuthTab) => {
              setTab(v);
              setError(null);
              setInfoMsg(null);
            }}
            variant="fullWidth"
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            <Tab value="login" label={t("auth.login.title")} />
            {enableRegister && (
              <Tab value="register" label={t("auth.login.registerTitle")} />
            )}
            {enableReset && (
              <Tab value="reset" label={t("auth.resetPassword.title")} />
            )}
          </Tabs>

          <CardContent sx={{ p: 2.5 }}>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            {infoMsg && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {infoMsg}
              </Alert>
            )}

            {tab === "login" && (
              <Box component="form" onSubmit={handleLogin}>
                <Stack spacing={2}>
                  {!enableLogin && (
                    <Alert severity="warning">
                      {t("auth.resetPassword.disabled")}
                    </Alert>
                  )}
                  <TextField
                    label={t("auth.login.identifierLabel")}
                    type="text"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    fullWidth
                    autoComplete="username"
                    disabled={busy || !enableLogin}
                  />
                  <TextField
                    label={t("auth.login.passwordLabel")}
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    fullWidth
                    autoComplete="current-password"
                    disabled={busy || !enableLogin}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              edge="end"
                              onClick={() => setShowPassword((v) => !v)}
                            >
                              {showPassword ? (
                                <VisibilityOffIcon fontSize="small" />
                              ) : (
                                <VisibilityIcon fontSize="small" />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={extendedPeriod}
                        onChange={(e) => setExtendedPeriod(e.target.checked)}
                        size="small"
                      />
                    }
                    label={
                      <Typography variant="body2">
                        {t("mobile.auth.staySignedIn")}
                      </Typography>
                    }
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={busy || !enableLogin}
                  >
                    {busy ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      t("auth.login.submit")
                    )}
                  </Button>
                </Stack>
              </Box>
            )}

            {tab === "register" &&
              (needsTurnstileHandoff ? (
                renderTurnstileHandoff("/login")
              ) : (
                <Box component="form" onSubmit={handleRegister}>
                  <Stack spacing={2}>
                    <TextField
                      label={t("auth.login.usernameLabel")}
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    <TextField
                      label={t("auth.login.emailLabel")}
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    <TextField
                      label={t("auth.login.passwordLabel")}
                      type={showPassword ? "text" : "password"}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    {enableInviteOnly && (
                      <TextField
                        label={t("auth.login.inviteCodeLabel")}
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        required
                        fullWidth
                        disabled={busy}
                      />
                    )}
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      fullWidth
                      disabled={busy}
                    >
                      {busy ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        t("auth.login.registerSubmit")
                      )}
                    </Button>
                  </Stack>
                </Box>
              ))}

            {tab === "reset" &&
              (needsTurnstileHandoff && resetStep === "request" ? (
                renderTurnstileHandoff("/reset-password")
              ) : resetStep === "request" ? (
                <Box component="form" onSubmit={handleRequestReset}>
                  <Stack spacing={2}>
                    <TextField
                      label={t("auth.resetDialog.identifierLabel")}
                      type="text"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={busy}
                    >
                      {busy ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        t("auth.resetDialog.send")
                      )}
                    </Button>
                    <Button
                      size="small"
                      onClick={() => setResetStep("confirm")}
                    >
                      {t("auth.login.haveToken")}
                    </Button>
                  </Stack>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleConfirmReset}>
                  <Stack spacing={2}>
                    <TextField
                      label={t("auth.resetPassword.emailLabel")}
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    <TextField
                      label={t("auth.resetPassword.tokenLabel")}
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    <TextField
                      label={t("auth.resetPassword.newPasswordLabel")}
                      type={showPassword ? "text" : "password"}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      required
                      fullWidth
                      disabled={busy}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      fullWidth
                      disabled={busy}
                    >
                      {busy ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        t("auth.resetPassword.submit")
                      )}
                    </Button>
                  </Stack>
                </Box>
              ))}
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
};

export default AuthPage;
