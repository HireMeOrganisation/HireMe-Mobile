import { useState, type FormEvent } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DnsIcon from "@mui/icons-material/Dns";
import DeleteIcon from "@mui/icons-material/Delete";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PublicIcon from "@mui/icons-material/Public";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import logoUrl from "../../assets/logo.png";
import { useInstancesStore } from "../../stores/instancesStore";
import { useUiStore } from "../../stores/uiStore";
import type { ProbeErrorKind } from "../../helpers/apiHelpers";

const DEFAULT_DEMO_HOST = "hireme.anims.club";

export const ConnectServerPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const instances = useInstancesStore((s) => s.instances);
  const activeInstanceId = useInstancesStore((s) => s.activeInstanceId);
  const connectInstance = useInstancesStore((s) => s.connectInstance);
  const selectInstance = useInstancesStore((s) => s.selectInstance);
  const removeInstance = useInstancesStore((s) => s.removeInstance);
  const showToast = useUiStore((s) => s.showToast);

  const [urlInput, setUrlInput] = useState("");
  const [labelInput, setLabelInput] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [errorKind, setErrorKind] = useState<ProbeErrorKind | null>(null);

  const handleConnect = async (targetUrl?: string) => {
    const raw = (targetUrl ?? urlInput).trim();
    if (!raw) {
      setErrorKind("invalidUrl");
      return;
    }

    setConnecting(true);
    setErrorKind(null);

    const res = await connectInstance(raw, targetUrl ? undefined : labelInput);
    setConnecting(false);

    if (!res.ok) {
      setErrorKind(res.errorKind);
      return;
    }

    showToast(t("mobile.instances.healthy"), "success");
    const status = useInstancesStore.getState().sessionStatus;
    navigate(status === "authenticated" ? "/tracker" : "/auth", {
      replace: true,
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleConnect();
  };

  const handleSelectSaved = async (instanceId: string) => {
    setConnecting(true);
    setErrorKind(null);
    await selectInstance(instanceId);
    setConnecting(false);
    const status = useInstancesStore.getState().sessionStatus;
    navigate(status === "authenticated" ? "/tracker" : "/auth", {
      replace: true,
    });
  };

  const renderError = () => {
    if (!errorKind) return null;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "this app";
    const key = `mobile.instances.errors.${errorKind}` as const;
    return (
      <Alert severity="error" sx={{ borderRadius: 2 }}>
        {t(key, { origin })}
      </Alert>
    );
  };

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
        py: 4,
      }}
    >
      <Stack spacing={2.5} sx={{ width: "100%", maxWidth: 460 }}>
        {/* Brand header */}
        <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center" }}>
          <Avatar
            src={logoUrl}
            alt="HireMe!"
            variant="rounded"
            sx={{ width: 72, height: 72, borderRadius: 3 }}
          />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {t("mobile.instances.title")}
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {t("mobile.instances.subtitle")}
          </Typography>
        </Stack>

        {/* Connect form */}
        <Card variant="outlined">
          <CardContent sx={{ p: 2.5 }}>
            <Box component="form" onSubmit={onSubmit}>
              <Stack spacing={2}>
                <TextField
                  label={t("mobile.instances.serverUrlLabel")}
                  placeholder={t("mobile.instances.serverUrlPlaceholder")}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  fullWidth
                  type="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={connecting}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PublicIcon fontSize="small" color="action" />
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <TextField
                  label={t("mobile.instances.labelOptional")}
                  placeholder={t("mobile.instances.labelPlaceholder")}
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  fullWidth
                  disabled={connecting}
                />

                {renderError()}

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={connecting}
                  endIcon={
                    connecting ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : (
                      <ArrowForwardIcon />
                    )
                  }
                >
                  {connecting
                    ? t("mobile.instances.connecting")
                    : t("mobile.instances.connect")}
                </Button>

                <Box sx={{ display: "flex", justifyContent: "center" }}>
                  <Chip
                    size="small"
                    variant="outlined"
                    icon={<DnsIcon />}
                    label={t("mobile.instances.quickPreset", {
                      host: DEFAULT_DEMO_HOST,
                    })}
                    disabled={connecting}
                    onClick={() => {
                      const demoUrl = `https://${DEFAULT_DEMO_HOST}`;
                      setUrlInput(demoUrl);
                      void handleConnect(demoUrl);
                    }}
                  />
                </Box>
              </Stack>
            </Box>
          </CardContent>
        </Card>

        {/* Saved instances */}
        {instances.length > 0 && (
          <Card variant="outlined">
            <CardContent sx={{ p: 2, "&:last-child": { pb: 1.5 } }}>
              <Typography
                variant="subtitle2"
                sx={{
                  px: 1,
                  pb: 1,
                  color: "text.secondary",
                  fontWeight: 600,
                }}
              >
                {t("mobile.instances.savedServers")}
              </Typography>
              <Divider />
              <List disablePadding>
                {instances.map((inst) => {
                  const isActive = inst.id === activeInstanceId;
                  return (
                    <ListItem
                      key={inst.id}
                      disablePadding
                      secondaryAction={
                        <IconButton
                          edge="end"
                          aria-label={t("mobile.instances.removeServer")}
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeInstance(inst.id);
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      }
                    >
                      <ListItemButton
                        onClick={() => void handleSelectSaved(inst.id)}
                        disabled={connecting}
                        sx={{ borderRadius: 1.5, pr: 6 }}
                      >
                        <ListItemText
                          primary={
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ alignItems: "center" }}
                            >
                              <Typography
                                variant="body1"
                                sx={{ fontWeight: 600 }}
                                noWrap
                              >
                                {inst.label}
                              </Typography>
                              {isActive && (
                                <CheckCircleIcon
                                  color="primary"
                                  sx={{ fontSize: 16 }}
                                />
                              )}
                            </Stack>
                          }
                          secondary={
                            <Stack spacing={0.25}>
                              <Typography
                                variant="caption"
                                sx={{ color: "text.secondary" }}
                                noWrap
                              >
                                {inst.url}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{
                                  color: inst.token
                                    ? "success.main"
                                    : "text.secondary",
                                }}
                              >
                                {inst.token && inst.username
                                  ? t("mobile.instances.signedInAs", {
                                      username: inst.username,
                                    })
                                  : t("mobile.instances.signedOut")}
                              </Typography>
                            </Stack>
                          }
                        />
                      </ListItemButton>
                    </ListItem>
                  );
                })}
              </List>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Box>
  );
};

export default ConnectServerPage;
