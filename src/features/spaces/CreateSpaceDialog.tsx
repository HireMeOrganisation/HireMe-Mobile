import { useState, type FormEvent } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslation } from "react-i18next";
import { postSpacesCreate } from "../../api";
import { extractErrorMessage } from "../../helpers/apiHelpers";
import { useUiStore } from "../../stores/uiStore";

interface CreateSpaceDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (spaceId: string) => void;
}

export const CreateSpaceDialog = ({
  open,
  onClose,
  onCreated,
}: CreateSpaceDialogProps) => {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const [name, setName] = useState("");
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [description, setDescription] = useState("");
  const [aiStyleGuidance, setAiStyleGuidance] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName("");
    setFullName("");
    setHeadline("");
    setContactEmail("");
    setDescription("");
    setAiStyleGuidance("");
    setError(null);
  };

  const handleClose = () => {
    if (saving) return;
    reset();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError(t("spaces.create.validation.nameMin"));
      return;
    }
    if (fullName.trim().length < 2) {
      setError(t("spaces.create.validation.fullNameMin"));
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const { data, error: apiErr } = await postSpacesCreate({
        body: {
          name: name.trim(),
          fullName: fullName.trim(),
          headline: headline.trim() || null,
          contactEmail: contactEmail.trim() || null,
          description: description.trim() || null,
          aiStyleGuidance: aiStyleGuidance.trim() || null,
        },
      });

      setSaving(false);
      if (apiErr || !data?.id) {
        setError(extractErrorMessage(apiErr, t("spaces.create.error")));
        return;
      }

      showToast(t("common.actions.create") + ": " + data.name, "success");
      const id = data.id;
      reset();
      onCreated(id);
    } catch (err) {
      setSaving(false);
      setError(extractErrorMessage(err, t("spaces.create.error")));
    }
  };

  return (
    <Dialog fullScreen open={open} onClose={handleClose}>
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
          <IconButton edge="start" onClick={handleClose} disabled={saving}>
            <CloseIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1, flex: 1, fontWeight: 700 }}>
            {t("spaces.list.createSpace")}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        component="form"
        onSubmit={handleSubmit}
        className="safe-bottom"
        sx={{ p: 2, maxWidth: 640, width: "100%", mx: "auto" }}
      >
        <Stack spacing={2}>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {t("spaces.create.subtitle")}
          </Typography>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label={t("spaces.create.fields.name.label")}
            placeholder={t("spaces.create.fields.name.placeholder")}
            helperText={t("spaces.create.fields.name.helper")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("spaces.create.fields.fullName.label")}
            placeholder={t("spaces.create.fields.fullName.placeholder")}
            helperText={t("spaces.create.fields.fullName.helper")}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("spaces.create.fields.headline.label")}
            placeholder={t("spaces.create.fields.headline.placeholder")}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("spaces.create.fields.contactEmail.label")}
            helperText={t("spaces.create.fields.contactEmail.helper")}
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("spaces.create.fields.description.label")}
            placeholder={t("spaces.create.fields.description.placeholder")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            minRows={2}
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("spaces.create.fields.aiStyleGuidance.label")}
            placeholder={t("spaces.create.fields.aiStyleGuidance.placeholder")}
            helperText={t("spaces.create.fields.aiStyleGuidance.helper")}
            value={aiStyleGuidance}
            onChange={(e) => setAiStyleGuidance(e.target.value)}
            multiline
            minRows={3}
            fullWidth
            disabled={saving}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={saving}
          >
            {saving ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              t("spaces.create.submit")
            )}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default CreateSpaceDialog;
