import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import DeleteIcon from "@mui/icons-material/Delete";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import KeyIcon from "@mui/icons-material/Key";
import BoltIcon from "@mui/icons-material/Bolt";
import { useTranslation } from "react-i18next";
import {
  deleteAdminUsersDeleteByUserId,
  getAdminConfigGet,
  getAdminUsersList,
  postAdminConfigTestAiSlot,
  postAdminConfigUpdateAuth,
  postAdminUsersChangePassword,
  postAdminUsersCreate,
  postAdminUsersInvalidateTokens,
  postAdminUsersSetBan,
  postAdminUsersToggleActive,
  postAdminUsersToggleOp,
  type AppConfigurationDto,
  type AuthConfigDto,
  type UserDto,
} from "../../api";
import { useInstancesStore } from "../../stores/instancesStore";
import { useUiStore } from "../../stores/uiStore";
import { extractErrorMessage } from "../../helpers/apiHelpers";

interface OpDialogProps {
  open: boolean;
  onClose: () => void;
}

export const ManageUsersDialog = ({ open, onClose }: OpDialogProps) => {
  const { t } = useTranslation();
  const selfId = useInstancesStore((s) => s.user?.id);
  const showToast = useUiStore((s) => s.showToast);

  const [users, setUsers] = useState<UserDto[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create user modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newIsOp, setNewIsOp] = useState(false);

  // Reset user password modal
  const [pwdTarget, setPwdTarget] = useState<UserDto | null>(null);
  const [pwdValue, setPwdValue] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: apiErr } = await getAdminUsersList();
      if (apiErr) {
        setError(extractErrorMessage(apiErr, t("users.feedback.loadFailed")));
        return;
      }
      setUsers(data ?? []);
    } catch (err) {
      setError(extractErrorMessage(err, t("users.feedback.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (!cancelled) await loadUsers();
    })();
    return () => {
      cancelled = true;
    };
  }, [open, loadUsers]);

  const handleToggleActive = async (u: UserDto) => {
    if (!u.id) return;
    const { error: apiErr } = await postAdminUsersToggleActive({
      body: { userId: u.id },
    });
    if (apiErr) {
      showToast(
        extractErrorMessage(apiErr, t("users.feedback.toggleActiveFailed")),
        "error",
      );
      return;
    }
    void loadUsers();
  };

  const handleToggleOp = async (u: UserDto) => {
    if (!u.id) return;
    const { error: apiErr } = await postAdminUsersToggleOp({
      body: { userId: u.id },
    });
    if (apiErr) {
      showToast(
        extractErrorMessage(apiErr, t("users.feedback.toggleOpFailed")),
        "error",
      );
      return;
    }
    void loadUsers();
  };

  const handleToggleBan = async (u: UserDto) => {
    if (!u.id) return;
    const nextBanned = !u.isBanned;
    const { error: apiErr } = await postAdminUsersSetBan({
      body: { userId: u.id, isBanned: nextBanned, banReason: null },
    });
    if (apiErr) {
      showToast(
        extractErrorMessage(
          apiErr,
          nextBanned
            ? t("users.feedback.banFailed")
            : t("users.feedback.unbanFailed"),
        ),
        "error",
      );
      return;
    }
    void loadUsers();
  };

  const handleDeleteUser = async (u: UserDto) => {
    if (!u.id) return;
    const { error: apiErr } = await deleteAdminUsersDeleteByUserId({
      path: { userId: u.id },
    });
    if (apiErr) {
      showToast(
        extractErrorMessage(apiErr, t("users.feedback.deleteFailed")),
        "error",
      );
      return;
    }
    showToast(t("users.feedback.deleted", { name: u.username ?? "" }), "success");
    void loadUsers();
  };

  const handleCreateUser = async () => {
    const { error: apiErr } = await postAdminUsersCreate({
      body: {
        username: newUsername.trim(),
        email: newEmail.trim(),
        password: newPassword,
        isActive: true,
        isOp: newIsOp,
      },
    });
    if (apiErr) {
      showToast(
        extractErrorMessage(apiErr, t("users.feedback.createFailed")),
        "error",
      );
      return;
    }
    setCreateOpen(false);
    setNewUsername("");
    setNewEmail("");
    setNewPassword("");
    setNewIsOp(false);
    showToast(t("users.feedback.created", { name: newUsername.trim() }), "success");
    void loadUsers();
  };

  const handleChangePassword = async () => {
    if (!pwdTarget?.id || !pwdValue) return;
    const { error: apiErr } = await postAdminUsersChangePassword({
      body: { userId: pwdTarget.id, newPassword: pwdValue },
    });
    if (apiErr) {
      showToast(
        extractErrorMessage(apiErr, t("users.feedback.changePasswordFailed")),
        "error",
      );
      return;
    }
    showToast(
      t("users.feedback.passwordUpdated", { name: pwdTarget.username ?? "" }),
      "success",
    );
    setPwdTarget(null);
    setPwdValue("");
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.username ?? "").toLowerCase().includes(q) ||
      (u.email ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <>
      <Dialog fullScreen open={open} onClose={onClose}>
        <AppBar
          position="sticky"
          elevation={0}
          color="inherit"
          className="safe-top"
          sx={{
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Toolbar>
            <IconButton edge="start" onClick={onClose}>
              <CloseIcon />
            </IconButton>
            <Typography variant="h6" sx={{ ml: 1, flex: 1, fontWeight: 700 }}>
              {t("users.title")}
            </Typography>
            <Button
              size="small"
              variant="contained"
              startIcon={<PersonAddIcon />}
              onClick={() => setCreateOpen(true)}
            >
              {t("common.actions.add")}
            </Button>
          </Toolbar>
        </AppBar>

        <Box
          className="safe-bottom"
          sx={{ p: 2, maxWidth: 640, width: "100%", mx: "auto" }}
        >
          <Stack spacing={1.5}>
            <TextField
              placeholder={t("users.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
            />
            {error && <Alert severity="error">{error}</Alert>}
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              filtered.map((u) => {
                const isSelf = u.id === selfId;
                return (
                  <Card key={u.id} variant="outlined">
                    <CardContent sx={{ p: 1.75 }}>
                      <Stack spacing={1}>
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              variant="subtitle2"
                              noWrap
                              sx={{ fontWeight: 700 }}
                            >
                              {u.username}{" "}
                              {isSelf && `(${t("users.self")})`}
                            </Typography>
                            <Typography
                              variant="caption"
                              noWrap
                              sx={{ color: "text.secondary", display: "block" }}
                            >
                              {u.email}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={0.5}>
                            {u.isOp && (
                              <Chip
                                size="small"
                                color="secondary"
                                label={t("common.roles.op")}
                              />
                            )}
                            <Chip
                              size="small"
                              color={
                                u.isBanned
                                  ? "error"
                                  : u.isActive
                                    ? "success"
                                    : "default"
                              }
                              label={
                                u.isBanned
                                  ? t("users.status.banned")
                                  : u.isActive
                                    ? t("users.status.active")
                                    : t("users.status.disabled")
                              }
                            />
                          </Stack>
                        </Stack>

                        {!isSelf && (
                          <Stack
                            direction="row"
                            spacing={0.75}
                            sx={{ flexWrap: "wrap", gap: 0.75 }}
                          >
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => void handleToggleActive(u)}
                              sx={{ minHeight: 32 }}
                            >
                              {u.isActive ? t("users.status.disabled") : t("users.status.active")}
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => void handleToggleOp(u)}
                              sx={{ minHeight: 32 }}
                            >
                              {t("common.roles.op")}
                            </Button>
                            <IconButton
                              size="small"
                              onClick={() => setPwdTarget(u)}
                              aria-label={t("users.actions.changePassword")}
                            >
                              <KeyIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              color={u.isBanned ? "success" : "warning"}
                              onClick={() => void handleToggleBan(u)}
                              aria-label={
                                u.isBanned
                                  ? t("users.actions.unban")
                                  : t("users.actions.ban")
                              }
                            >
                              {u.isBanned ? (
                                <CheckCircleIcon fontSize="small" />
                              ) : (
                                <BlockIcon fontSize="small" />
                              )}
                            </IconButton>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => void handleDeleteUser(u)}
                              aria-label={t("users.actions.deleteUser")}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                            <Button
                              size="small"
                              onClick={async () => {
                                if (!u.id) return;
                                await postAdminUsersInvalidateTokens({
                                  body: { userId: u.id },
                                });
                                showToast(
                                  t("users.feedback.sessionsInvalidated", {
                                    name: u.username ?? "",
                                  }),
                                  "info",
                                );
                              }}
                              sx={{ minHeight: 32 }}
                            >
                              {t("common.logout")}
                            </Button>
                          </Stack>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </Stack>
        </Box>
      </Dialog>

      {/* Create User Modal */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} fullWidth>
        <DialogTitle>{t("users.createDialog.title")}</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <TextField
              label={t("users.fields.username")}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              fullWidth
            />
            <TextField
              label={t("users.fields.email")}
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              fullWidth
            />
            <TextField
              label={t("users.fields.password")}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={newIsOp}
                  onChange={(e) => setNewIsOp(e.target.checked)}
                />
              }
              label={t("users.fields.operator")}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>
            {t("common.actions.cancel")}
          </Button>
          <Button variant="contained" onClick={() => void handleCreateUser()}>
            {t("users.actions.create")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Password Reset Modal */}
      <Dialog
        open={Boolean(pwdTarget)}
        onClose={() => setPwdTarget(null)}
        fullWidth
      >
        <DialogTitle>
          {t("users.passwordDialog.title", { name: pwdTarget?.username ?? "" })}
        </DialogTitle>
        <DialogContent>
          <TextField
            label={t("users.passwordDialog.newPassword")}
            type="password"
            value={pwdValue}
            onChange={(e) => setPwdValue(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPwdTarget(null)}>
            {t("common.actions.cancel")}
          </Button>
          <Button
            variant="contained"
            onClick={() => void handleChangePassword()}
          >
            {t("users.passwordDialog.submit")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export const AppConfigDialog = ({ open, onClose }: OpDialogProps) => {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const refreshPublicSettings = useInstancesStore(
    (s) => s.refreshPublicSettings,
  );

  const [config, setConfig] = useState<AppConfigurationDto | null>(null);
  const [auth, setAuth] = useState<AuthConfigDto>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testingSlot, setTestingSlot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: apiErr } = await getAdminConfigGet();
        if (cancelled) return;
        setLoading(false);
        if (apiErr || !data) {
          setError(
            extractErrorMessage(apiErr, t("appConfig.feedback.loadFailed")),
          );
          return;
        }
        setConfig(data);
        setAuth(data.auth ?? {});
      } catch (err) {
        if (cancelled) return;
        setLoading(false);
        setError(extractErrorMessage(err, t("appConfig.feedback.loadFailed")));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, t]);

  const handleSaveAuth = async () => {
    setSaving(true);
    setError(null);
    try {
      const { error: apiErr } = await postAdminConfigUpdateAuth({
        body: auth,
      });
      setSaving(false);
      if (apiErr) {
        setError(
          extractErrorMessage(apiErr, t("appConfig.feedback.saveFailed")),
        );
        return;
      }
      await refreshPublicSettings();
      showToast(t("appConfig.feedback.saved"), "success");
    } catch (err) {
      setSaving(false);
      setError(extractErrorMessage(err, t("appConfig.feedback.saveFailed")));
    }
  };

  const handleTestSlot = async (slot: "Heavy" | "Workhorse") => {
    const cfg = slot === "Heavy" ? config?.heavyAi : config?.workhorseAi;
    if (!cfg) return;
    setTestingSlot(slot);
    try {
      const { data } = await postAdminConfigTestAiSlot({
        body: {
          slot,
          provider: cfg.provider,
          baseUrl: cfg.baseUrl ?? "",
          model: cfg.model ?? "",
          wireFormat: cfg.wireFormat,
          executablePath: cfg.executablePath ?? "",
          effort: cfg.effort ?? "",
          agent: cfg.agent ?? "",
          timeoutSeconds: cfg.timeoutSeconds ?? 120,
          temperature: cfg.temperature ?? 0.2,
          maxTokens: cfg.maxTokens ?? 4096,
        },
      });
      setTestingSlot(null);
      if (data?.success) {
        showToast(
          `${slot}: ${data.message || "OK"} (${data.latencyMs ?? 0}ms)`,
          "success",
        );
      } else {
        showToast(`${slot}: ${data?.message || "Failed"}`, "error");
      }
    } catch (err) {
      setTestingSlot(null);
      showToast(extractErrorMessage(err, "Test failed"), "error");
    }
  };

  return (
    <Dialog fullScreen open={open} onClose={onClose}>
      <AppBar
        position="sticky"
        elevation={0}
        color="inherit"
        className="safe-top"
        sx={{
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Toolbar>
          <IconButton edge="start" onClick={onClose}>
            <CloseIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1, flex: 1, fontWeight: 700 }}>
            {t("appConfig.title")}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        className="safe-bottom"
        sx={{ p: 2, maxWidth: 640, width: "100%", mx: "auto" }}
      >
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}

            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.25}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    {t("appConfig.general.title")}
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(auth.enableUserLogin)}
                        onChange={(e) =>
                          setAuth((p) => ({
                            ...p,
                            enableUserLogin: e.target.checked,
                          }))
                        }
                      />
                    }
                    label={t("appConfig.general.enableLogin")}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(auth.enableUserRegistration)}
                        onChange={(e) =>
                          setAuth((p) => ({
                            ...p,
                            enableUserRegistration: e.target.checked,
                          }))
                        }
                      />
                    }
                    label={t("appConfig.general.enableRegistration")}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(auth.enablePasswordReset)}
                        onChange={(e) =>
                          setAuth((p) => ({
                            ...p,
                            enablePasswordReset: e.target.checked,
                          }))
                        }
                      />
                    }
                    label={t("appConfig.general.enablePasswordReset")}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(auth.enableTurnstile)}
                        onChange={(e) =>
                          setAuth((p) => ({
                            ...p,
                            enableTurnstile: e.target.checked,
                          }))
                        }
                      />
                    }
                    label={t("appConfig.general.enableTurnstile")}
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(auth.enableInviteOnly)}
                        onChange={(e) =>
                          setAuth((p) => ({
                            ...p,
                            enableInviteOnly: e.target.checked,
                          }))
                        }
                      />
                    }
                    label={t("appConfig.general.enableInviteOnly")}
                  />
                  {auth.enableInviteOnly && (
                    <TextField
                      label={t("appConfig.general.inviteOnlyCode")}
                      value={auth.inviteOnlyCode ?? ""}
                      onChange={(e) =>
                        setAuth((p) => ({
                          ...p,
                          inviteOnlyCode: e.target.value,
                        }))
                      }
                      fullWidth
                    />
                  )}
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(auth.enableDirectAiProfileChat)}
                        onChange={(e) =>
                          setAuth((p) => ({
                            ...p,
                            enableDirectAiProfileChat: e.target.checked,
                          }))
                        }
                      />
                    }
                    label={t("appConfig.general.enableDirectAiChat")}
                  />
                  <TextField
                    label={t("appConfig.general.maxFileSize")}
                    type="number"
                    value={auth.maxProfileImportFileSizeMb ?? 25}
                    onChange={(e) =>
                      setAuth((p) => ({
                        ...p,
                        maxProfileImportFileSizeMb: Number(e.target.value) || 0,
                      }))
                    }
                    fullWidth
                  />
                  <Button
                    variant="contained"
                    disabled={saving}
                    onClick={() => void handleSaveAuth()}
                  >
                    {saving ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : (
                      t("appConfig.save")
                    )}
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {/* AI Slot status & connection tests */}
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    {t("appConfig.tabs.aiModels")}
                  </Typography>
                  {(["Heavy", "Workhorse"] as const).map((slot) => {
                    const cfg =
                      slot === "Heavy" ? config?.heavyAi : config?.workhorseAi;
                    return (
                      <Box key={slot}>
                        <Stack
                          direction="row"
                          sx={{
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              variant="subtitle2"
                              sx={{ fontWeight: 700 }}
                            >
                              {slot === "Heavy"
                                ? t("appConfig.slots.heavyTitle")
                                : t("appConfig.slots.workhorseTitle")}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{ color: "text.secondary" }}
                            >
                              {cfg?.provider ?? "-"} · {cfg?.model || "default"}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={
                              testingSlot === slot ? (
                                <CircularProgress size={14} />
                              ) : (
                                <BoltIcon />
                              )
                            }
                            disabled={testingSlot !== null}
                            onClick={() => void handleTestSlot(slot)}
                            sx={{ minHeight: 34 }}
                          >
                            Test
                          </Button>
                        </Stack>
                        {slot === "Heavy" && <Divider sx={{ mt: 1.5 }} />}
                      </Box>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        )}
      </Box>
    </Dialog>
  );
};
