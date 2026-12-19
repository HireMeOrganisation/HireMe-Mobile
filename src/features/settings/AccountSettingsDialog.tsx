import { useRef, useState, type ComponentRef, type FormEvent } from "react";
import AvatarEditor from "react-avatar-editor";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  Divider,
  IconButton,
  Slider,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import RotateLeftIcon from "@mui/icons-material/RotateLeft";
import RotateRightIcon from "@mui/icons-material/RotateRight";
import { useTranslation } from "react-i18next";
import {
  postAuthUpdateCredentials,
  postAvatarSetUserAvatar,
} from "../../api";
import { useInstancesStore } from "../../stores/instancesStore";
import { useUiStore } from "../../stores/uiStore";
import { extractErrorMessage } from "../../helpers/apiHelpers";

interface AccountSettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export const AccountSettingsDialog = ({
  open,
  onClose,
}: AccountSettingsDialogProps) => {
  const { t } = useTranslation();
  const activeInstance = useInstancesStore((s) => s.getActiveInstance());
  const user = useInstancesStore((s) => s.user);
  const avatarCacheBust = useInstancesStore((s) => s.avatarCacheBust);
  const bumpAvatarCacheBust = useInstancesStore((s) => s.bumpAvatarCacheBust);
  const setTokenAndAuthenticate = useInstancesStore(
    (s) => s.setTokenAndAuthenticate,
  );
  const hydrateSession = useInstancesStore((s) => s.hydrateSession);
  const showToast = useUiStore((s) => s.showToast);

  // Credentials form
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingCreds, setSavingCreds] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Avatar editor
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [scale, setScale] = useState(1.2);
  const [rotate, setRotate] = useState(0);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const editorRef = useRef<ComponentRef<typeof AvatarEditor>>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const avatarUrl =
    activeInstance && user?.id
      ? `${activeInstance.url}/Avatar/${user.id}?v=${avatarCacheBust}`
      : undefined;

  const handleUploadAvatar = async () => {
    if (!editorRef.current) return;
    setUploadingAvatar(true);
    setError(null);
    try {
      const canvas = editorRef.current.getImageScaledToCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b: Blob | null) => resolve(b), "image/png"),
      );
      if (!blob) {
        setUploadingAvatar(false);
        return;
      }
      const pngFile = new File([blob], "avatar.png", { type: "image/png" });
      const { error: apiErr } = await postAvatarSetUserAvatar({
        body: { avatarFile: pngFile },
      });
      setUploadingAvatar(false);
      if (apiErr) {
        setError(extractErrorMessage(apiErr, t("settings.avatarSaveFailed")));
        return;
      }
      setAvatarFile(null);
      bumpAvatarCacheBust();
      showToast(t("settings.updateSuccess"), "success");
    } catch (err) {
      setUploadingAvatar(false);
      setError(extractErrorMessage(err, t("settings.avatarSaveFailed")));
    }
  };

  const handleSaveCredentials = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentPassword.trim()) {
      setError(t("settings.currentPasswordRequired"));
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setError(t("common.validation.passwordMismatch"));
      return;
    }

    setSavingCreds(true);
    try {
      const { data, error: apiErr } = await postAuthUpdateCredentials({
        body: {
          username: username.trim(),
          email: email.trim(),
          password: currentPassword,
          newPassword: newPassword.trim() || null,
        },
      });
      setSavingCreds(false);
      if (apiErr || !data?.success) {
        setError(
          extractErrorMessage(
            apiErr ?? data?.resultMessage,
            t("settings.updateFailed"),
          ),
        );
        return;
      }
      if (data.newToken) {
        await setTokenAndAuthenticate(data.newToken);
      } else {
        await hydrateSession();
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(data.resultMessage || t("settings.updateSuccess"), "success");
    } catch (err) {
      setSavingCreds(false);
      setError(extractErrorMessage(err, t("settings.updateFailed")));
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
            {t("settings.title")}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        className="safe-bottom"
        sx={{ p: 2, maxWidth: 560, width: "100%", mx: "auto" }}
      >
        <Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}

          {/* Avatar section */}
          <Card variant="outlined">
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={1.5} sx={{ alignItems: "center" }}>
                {!avatarFile ? (
                  <>
                    <Avatar src={avatarUrl} sx={{ width: 84, height: 84 }}>
                      {(user?.username?.[0] ?? "U").toUpperCase()}
                    </Avatar>
                    <Button
                      variant="outlined"
                      startIcon={<PhotoCameraIcon />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {t("settings.updateAvatar")}
                    </Button>
                  </>
                ) : (
                  <>
                    <AvatarEditor
                      ref={editorRef}
                      image={avatarFile}
                      width={200}
                      height={200}
                      border={24}
                      borderRadius={100}
                      scale={scale}
                      rotate={rotate}
                    />
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ width: "100%", alignItems: "center" }}
                    >
                      <IconButton
                        size="small"
                        onClick={() => setRotate((r) => (r - 90) % 360)}
                      >
                        <RotateLeftIcon />
                      </IconButton>
                      <Slider
                        min={1}
                        max={3}
                        step={0.05}
                        value={scale}
                        onChange={(_, v) => setScale(v as number)}
                      />
                      <IconButton
                        size="small"
                        onClick={() => setRotate((r) => (r + 90) % 360)}
                      >
                        <RotateRightIcon />
                      </IconButton>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ width: "100%" }}>
                      <Button
                        fullWidth
                        variant="outlined"
                        disabled={uploadingAvatar}
                        onClick={() => setAvatarFile(null)}
                      >
                        {t("common.actions.cancel")}
                      </Button>
                      <Button
                        fullWidth
                        variant="contained"
                        disabled={uploadingAvatar}
                        onClick={() => void handleUploadAvatar()}
                      >
                        {uploadingAvatar ? (
                          <CircularProgress size={18} color="inherit" />
                        ) : (
                          t("common.actions.save")
                        )}
                      </Button>
                    </Stack>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setAvatarFile(f);
                      setScale(1.2);
                      setRotate(0);
                    }
                    e.target.value = "";
                  }}
                />
              </Stack>
            </CardContent>
          </Card>

          {/* Credentials form */}
          <Card variant="outlined">
            <CardContent sx={{ p: 2 }}>
              <Box component="form" onSubmit={handleSaveCredentials}>
                <Stack spacing={1.75}>
                  <TextField
                    label={t("settings.username")}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    fullWidth
                    disabled={savingCreds}
                  />
                  <TextField
                    label={t("settings.email")}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                    disabled={savingCreds}
                  />
                  <TextField
                    label={t("settings.currentPassword")}
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    fullWidth
                    disabled={savingCreds}
                  />
                  <Divider />
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary", fontWeight: 700 }}
                  >
                    {t("settings.changePassword")} ({t("common.actions.optional")})
                  </Typography>
                  <TextField
                    label={t("settings.newPassword")}
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    fullWidth
                    disabled={savingCreds}
                  />
                  <TextField
                    label={t("settings.confirmNewPassword")}
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    fullWidth
                    disabled={savingCreds}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={savingCreds}
                  >
                    {savingCreds ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      t("settings.save")
                    )}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default AccountSettingsDialog;
