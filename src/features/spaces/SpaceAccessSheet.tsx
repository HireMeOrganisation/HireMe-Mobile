import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { useTranslation } from "react-i18next";
import {
  deleteSpacesBySpaceId,
  deleteSpacesBySpaceIdAccessByTargetUserId,
  getSpacesBySpaceIdAccess,
  postSpacesBySpaceIdAccessAddMod,
  type SpaceAccessDto,
} from "../../api";
import { extractErrorMessage } from "../../helpers/apiHelpers";
import { useUiStore } from "../../stores/uiStore";

interface SpaceAccessSheetProps {
  open: boolean;
  spaceId: string;
  canDelete: boolean;
  onClose: () => void;
  onSpaceDeleted: () => void;
}

export const SpaceAccessSheet = ({
  open,
  spaceId,
  canDelete,
  onClose,
  onSpaceDeleted,
}: SpaceAccessSheetProps) => {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const [access, setAccess] = useState<SpaceAccessDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modInput, setModInput] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingSpace, setDeletingSpace] = useState(false);

  const fetchAccess = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: apiErr } = await getSpacesBySpaceIdAccess({
        path: { spaceId },
      });
      setLoading(false);
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("spaceAccess.loadError")));
        return;
      }
      setAccess(data);
    } catch (err) {
      setLoading(false);
      setError(extractErrorMessage(err, t("spaceAccess.loadError")));
    }
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: apiErr } = await getSpacesBySpaceIdAccess({
          path: { spaceId },
        });
        if (cancelled) return;
        setLoading(false);
        if (apiErr || !data) {
          setError(extractErrorMessage(apiErr, t("spaceAccess.loadError")));
          return;
        }
        setAccess(data);
      } catch (err) {
        if (cancelled) return;
        setLoading(false);
        setError(extractErrorMessage(err, t("spaceAccess.loadError")));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, spaceId, t]);

  const handleAddMod = async (e: FormEvent) => {
    e.preventDefault();
    if (!modInput.trim()) return;
    setAdding(true);
    setError(null);
    try {
      const { data, error: apiErr } = await postSpacesBySpaceIdAccessAddMod({
        path: { spaceId },
        body: { usernameOrEmail: modInput.trim() },
      });
      setAdding(false);
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("spaceAccess.grantError")));
        return;
      }
      setAccess(data);
      setModInput("");
      showToast(t("spaceAccess.grantSuccess"), "success");
    } catch (err) {
      setAdding(false);
      setError(extractErrorMessage(err, t("spaceAccess.grantError")));
    }
  };

  const handleRemoveMod = async (targetUserId: string, username: string) => {
    setError(null);
    try {
      const { data, error: apiErr } =
        await deleteSpacesBySpaceIdAccessByTargetUserId({
          path: { spaceId, targetUserId },
        });
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("spaceAccess.revokeError")));
        return;
      }
      setAccess(data);
      showToast(t("spaceAccess.revokeSuccess", { username }), "success");
    } catch (err) {
      setError(extractErrorMessage(err, t("spaceAccess.revokeError")));
    }
  };

  const handleDeleteSpace = async () => {
    setDeletingSpace(true);
    try {
      const { error: apiErr } = await deleteSpacesBySpaceId({
        path: { spaceId },
      });
      setDeletingSpace(false);
      if (apiErr) {
        setError(extractErrorMessage(apiErr, t("spaces.list.deleteError")));
        return;
      }
      setDeleteDialogOpen(false);
      showToast(
        t("spaces.list.deleted", { name: access?.spaceName ?? "" }),
        "success",
      );
      onSpaceDeleted();
    } catch (err) {
      setDeletingSpace(false);
      setError(extractErrorMessage(err, t("spaces.list.deleteError")));
    }
  };

  return (
    <>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={onClose}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              maxHeight: "85dvh",
              pb: "calc(20px + env(safe-area-inset-bottom, 0px))",
            },
          },
        }}
      >
        <Box sx={{ p: 2, overflowY: "auto" }}>
          <Box
            sx={{
              width: 36,
              height: 4,
              bgcolor: "divider",
              borderRadius: 2,
              mx: "auto",
              mb: 1.5,
            }}
          />

          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
            {t("spaceAccess.title", { name: access?.spaceName ?? "" })}
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
            {t("spaceAccess.subtitle")}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : !access ? (
            <Button onClick={() => void fetchAccess()}>
              {t("common.actions.retry")}
            </Button>
          ) : (
            <Stack spacing={2}>
              {/* Owner */}
              <Box>
                <Typography
                  variant="caption"
                  sx={{
                    color: "text.secondary",
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                >
                  {t("spaceAccess.ownerSection")}
                </Typography>
                <List dense disablePadding>
                  <ListItem disableGutters>
                    <ListItemText
                      primary={access.owner?.username || "-"}
                      secondary={access.owner?.email}
                    />
                    <Chip
                      size="small"
                      label={t("common.roles.owner")}
                      color="primary"
                    />
                  </ListItem>
                </List>
              </Box>

              <Divider />

              {/* Moderators */}
              <Box>
                <Typography
                  variant="caption"
                  sx={{
                    color: "text.secondary",
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                >
                  {t("spaceAccess.columns.moderator")} (
                  {access.mods?.length ?? 0})
                </Typography>

                {!access.mods?.length ? (
                  <Typography
                    variant="body2"
                    sx={{ color: "text.secondary", py: 1 }}
                  >
                    {t("spaceAccess.empty")}
                  </Typography>
                ) : (
                  <List dense disablePadding>
                    {access.mods.map((mod) => (
                      <ListItem
                        key={mod.userId}
                        disableGutters
                        secondaryAction={
                          access.canManageAccess && mod.userId ? (
                            <IconButton
                              edge="end"
                              color="error"
                              size="small"
                              onClick={() =>
                                void handleRemoveMod(
                                  mod.userId!,
                                  mod.username || t("spaceAccess.userFallback"),
                                )
                              }
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          ) : undefined
                        }
                      >
                        <ListItemText
                          primary={mod.username}
                          secondary={mod.email}
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </Box>

              {/* Add Mod */}
              {access.canManageAccess ? (
                <Box component="form" onSubmit={handleAddMod}>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label={t("spaceAccess.grantLabel")}
                      placeholder={t("spaceAccess.grantPlaceholder")}
                      value={modInput}
                      onChange={(e) => setModInput(e.target.value)}
                      fullWidth
                      disabled={adding}
                    />
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={adding || !modInput.trim()}
                      startIcon={<PersonAddIcon />}
                      sx={{ whiteSpace: "nowrap" }}
                    >
                      {t("spaceAccess.addMod")}
                    </Button>
                  </Stack>
                </Box>
              ) : (
                <Alert severity="info">{t("spaceAccess.moderatorNotice")}</Alert>
              )}

              {/* Delete Space */}
              {canDelete && (
                <>
                  <Divider />
                  <Button
                    color="error"
                    variant="outlined"
                    fullWidth
                    startIcon={<DeleteIcon />}
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    {t("spaces.list.deleteDialog.confirm")}
                  </Button>
                </>
              )}
            </Stack>
          )}
        </Box>
      </Drawer>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => !deletingSpace && setDeleteDialogOpen(false)}
      >
        <DialogTitle>
          {t("spaces.list.deleteDialog.title", {
            name: access?.spaceName ?? "",
          })}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">{t("common.confirm.deleteMessage")}</Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteDialogOpen(false)}
            disabled={deletingSpace}
          >
            {t("common.actions.cancel")}
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => void handleDeleteSpace()}
            disabled={deletingSpace}
          >
            {deletingSpace ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              t("spaces.list.deleteDialog.confirm")
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default SpaceAccessSheet;
