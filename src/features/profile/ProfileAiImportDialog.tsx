import { useRef, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  IconButton,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useTranslation } from "react-i18next";
import {
  postSpacesBySpaceIdAiAssistProfile,
  postSpacesBySpaceIdAiAssistProfileFromFiles,
  type AiAssistProfileResponse,
  type AiSlot,
} from "../../api";
import { useInstancesStore } from "../../stores/instancesStore";
import { extractErrorMessage } from "../../helpers/apiHelpers";

interface ProfileAiImportDialogProps {
  open: boolean;
  spaceId: string;
  onClose: () => void;
  onParsed: (result: AiAssistProfileResponse, fileCount: number, model: AiSlot) => void;
}

export const ProfileAiImportDialog = ({
  open,
  spaceId,
  onClose,
  onParsed,
}: ProfileAiImportDialogProps) => {
  const { t } = useTranslation();
  const maxFileSizeMb =
    useInstancesStore((s) => s.publicSettings?.maxProfileImportFileSizeMb) ?? 25;

  const [modelSlot, setModelSlot] = useState<AiSlot>("Heavy");
  const [files, setFiles] = useState<File[]>([]);
  const [rawCvText, setRawCvText] = useState("");
  const [styleNotes, setStyleNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    if (busy) return;
    setError(null);
    onClose();
  };

  const addFiles = (list: FileList) => {
    setError(null);
    const maxBytes = maxFileSizeMb > 0 ? maxFileSizeMb * 1024 * 1024 : null;
    const accepted: File[] = [];
    for (const file of Array.from(list)) {
      if (maxBytes && file.size > maxBytes) {
        setError(
          t("profile.feedback.fileTooLarge", {
            name: file.name,
            max: maxFileSizeMb,
          }),
        );
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length) setFiles((prev) => [...prev, ...accepted]);
  };

  const canRun = files.length > 0 || rawCvText.trim().length > 0;
  const modelLabel =
    modelSlot === "Heavy"
      ? t("profile.aiChat.heavyModel")
      : t("profile.aiChat.workhorse");

  const handleParse = async () => {
    if (!canRun) return;
    setBusy(true);
    setError(null);

    try {
      const res =
        files.length > 0
          ? await postSpacesBySpaceIdAiAssistProfileFromFiles({
              path: { spaceId },
              body: {
                files,
                rawCvText: rawCvText.trim() || undefined,
                desiredStyleNotes: styleNotes.trim() || undefined,
                modelSlot,
              },
            })
          : await postSpacesBySpaceIdAiAssistProfile({
              path: { spaceId },
              body: {
                rawCvText: rawCvText.trim(),
                desiredStyleNotes: styleNotes.trim() || null,
                modelSlot,
              },
            });

      setBusy(false);
      if (res.error || !res.data) {
        setError(
          extractErrorMessage(
            res.error,
            t("profile.feedback.parseError", { model: modelLabel }),
          ),
        );
        return;
      }

      const count = files.length;
      setFiles([]);
      setRawCvText("");
      setStyleNotes("");
      onParsed(res.data, count, modelSlot);
    } catch (err) {
      setBusy(false);
      setError(
        extractErrorMessage(
          err,
          t("profile.feedback.parseError", { model: modelLabel }),
        ),
      );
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
          <IconButton edge="start" onClick={handleClose} disabled={busy}>
            <CloseIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1, flex: 1, fontWeight: 700 }}>
            {t("profile.aiImport.title")}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        className="safe-bottom"
        sx={{ p: 2, maxWidth: 640, width: "100%", mx: "auto" }}
      >
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}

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
              {t("profile.aiImport.modelLabel")}
            </Typography>
            <ToggleButtonGroup
              value={modelSlot}
              exclusive
              fullWidth
              size="small"
              onChange={(_, v: AiSlot | null) => {
                if (v) setModelSlot(v);
              }}
              disabled={busy}
            >
              <ToggleButton value="Heavy">
                {t("profile.aiChat.heavyModel")}
              </ToggleButton>
              <ToggleButton value="Workhorse">
                {t("profile.aiChat.workhorse")}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Button
            variant="outlined"
            fullWidth
            startIcon={<UploadFileIcon />}
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            {t("profile.aiImport.chooseFiles")} (PDF, TXT, MD, ZIP)
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.html,.csv,.json,.zip"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          {files.length > 0 && (
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
              {files.map((f, idx) => (
                <Chip
                  key={`${f.name}-${idx}`}
                  label={f.name}
                  onDelete={() =>
                    setFiles((prev) => prev.filter((_, i) => i !== idx))
                  }
                />
              ))}
            </Stack>
          )}

          <TextField
            label={t("profile.aiImport.rawText")}
            placeholder={t("profile.aiImport.rawTextPlaceholder")}
            value={rawCvText}
            onChange={(e) => setRawCvText(e.target.value)}
            multiline
            minRows={5}
            fullWidth
            disabled={busy}
          />

          <TextField
            label={t("profile.aiImport.styleNotes")}
            placeholder={t("profile.aiImport.styleNotesPlaceholder")}
            value={styleNotes}
            onChange={(e) => setStyleNotes(e.target.value)}
            multiline
            minRows={2}
            fullWidth
            disabled={busy}
          />

          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={busy || !canRun}
            startIcon={
              busy ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <AutoAwesomeIcon />
              )
            }
            onClick={() => void handleParse()}
          >
            {busy
              ? t("profile.aiImport.analyzing", { model: modelLabel })
              : t("profile.aiImport.parseAndFill", { model: modelLabel })}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default ProfileAiImportDialog;
