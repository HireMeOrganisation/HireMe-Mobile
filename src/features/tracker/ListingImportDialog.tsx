import { useEffect, useRef, useState, type ClipboardEvent } from "react";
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
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import DeleteIcon from "@mui/icons-material/Delete";
import { useTranslation } from "react-i18next";
import {
  postSpacesBySpaceIdCvTrackerAiExtractListing,
  type AiExtractListingResponse,
  type AiSlot,
} from "../../api";
import { useInstancesStore } from "../../stores/instancesStore";
import { extractErrorMessage } from "../../helpers/apiHelpers";

interface AttachedItem {
  id: string;
  file: File;
  previewUrl: string | null;
}

interface ListingImportDialogProps {
  open: boolean;
  spaceId: string;
  initialUrl?: string;
  initialText?: string;
  isFromShareSheet?: boolean;
  onClose: () => void;
  onExtracted: (result: AiExtractListingResponse) => void;
}

export const ListingImportDialog = ({
  open,
  spaceId,
  initialUrl = "",
  initialText = "",
  isFromShareSheet = false,
  onClose,
  onExtracted,
}: ListingImportDialogProps) => {
  const { t } = useTranslation();
  const maxFileSizeMb =
    useInstancesStore((s) => s.publicSettings?.maxProfileImportFileSizeMb) ?? 25;

  const [url, setUrl] = useState(initialUrl);
  const [rawText, setRawText] = useState(initialText);
  const [modelSlot, setModelSlot] = useState<AiSlot>("Heavy");
  const [items, setItems] = useState<AttachedItem[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setUrl(initialUrl);
      setRawText(initialText);
      setError(null);
    });
    return () => {
      cancelled = true;
    };
  }, [open, initialUrl, initialText]);

  const clearItems = () => {
    setItems((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      return [];
    });
  };

  const handleClose = () => {
    if (extracting) return;
    clearItems();
    onClose();
  };

  const addFiles = (fileList: FileList | File[]) => {
    setError(null);
    const maxBytes = maxFileSizeMb > 0 ? maxFileSizeMb * 1024 * 1024 : null;
    const next: AttachedItem[] = [];

    for (const file of Array.from(fileList)) {
      if (maxBytes && file.size > maxBytes) {
        setError(
          t("cv.import.fileTooLarge", { name: file.name, max: maxFileSizeMb }),
        );
        continue;
      }
      const isImage = file.type.startsWith("image/");
      next.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: isImage ? URL.createObjectURL(file) : null,
      });
    }

    if (next.length > 0) {
      setItems((prev) => [...prev, ...next]);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handlePaste = (e: ClipboardEvent) => {
    const pastedFiles = Array.from(e.clipboardData.files);
    if (pastedFiles.length > 0) {
      e.preventDefault();
      addFiles(pastedFiles);
    }
  };

  const canExtract =
    url.trim().length > 0 || rawText.trim().length > 0 || items.length > 0;

  const modelLabel =
    modelSlot === "Heavy"
      ? t("cv.import.model.heavy")
      : t("cv.import.model.workhorse");

  const handleExtract = async () => {
    if (!canExtract) return;
    setExtracting(true);
    setError(null);

    try {
      const { data, error: apiErr } =
        await postSpacesBySpaceIdCvTrackerAiExtractListing({
          path: { spaceId },
          body: {
            url: url.trim() || undefined,
            rawText: rawText.trim() || undefined,
            files: items.length > 0 ? items.map((i) => i.file) : undefined,
            modelSlot,
          },
        });

      setExtracting(false);
      if (apiErr || !data) {
        setError(
          extractErrorMessage(
            apiErr,
            t("cv.import.extractFailed", { model: modelLabel }),
          ),
        );
        return;
      }

      clearItems();
      onExtracted(data);
    } catch (err) {
      setExtracting(false);
      setError(
        extractErrorMessage(
          err,
          t("cv.import.extractFailed", { model: modelLabel }),
        ),
      );
    }
  };

  return (
    <Dialog
      fullScreen
      open={open}
      onClose={handleClose}
      onPaste={handlePaste}
    >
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
          <IconButton edge="start" onClick={handleClose} disabled={extracting}>
            <CloseIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1, flex: 1, fontWeight: 700 }}>
            {t("mobile.tracker.quickCapture")}
          </Typography>
        </Toolbar>
      </AppBar>

      <Box
        className="safe-bottom"
        sx={{ p: 2, maxWidth: 640, width: "100%", mx: "auto" }}
      >
        <Stack spacing={2}>
          {isFromShareSheet && (
            <Alert severity="success">
              {t("mobile.tracker.sharedImportBanner")}
            </Alert>
          )}

          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {t("mobile.tracker.shareJobHint")}
          </Typography>

          {error && <Alert severity="error">{error}</Alert>}

          {/* AI Slot picker */}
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
              {t("cv.import.model.title")}
            </Typography>
            <ToggleButtonGroup
              value={modelSlot}
              exclusive
              fullWidth
              size="small"
              onChange={(_, val: AiSlot | null) => {
                if (val) setModelSlot(val);
              }}
              disabled={extracting}
            >
              <ToggleButton value="Heavy">
                {t("cv.import.model.heavy")}
              </ToggleButton>
              <ToggleButton value="Workhorse">
                {t("cv.import.model.workhorse")}
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {/* Job URL */}
          <TextField
            label={t("cv.import.urlLabel")}
            helperText={t("cv.import.urlHelper")}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            type="url"
            fullWidth
            disabled={extracting}
          />

          {/* Mobile Camera / Photos + Docs */}
          <Stack direction="row" spacing={1.25}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<PhotoCameraIcon />}
              disabled={extracting}
              onClick={() => photoInputRef.current?.click()}
            >
              {t("mobile.tracker.takeOrPickPhoto")}
            </Button>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<AttachFileIcon />}
              disabled={extracting}
              onClick={() => docInputRef.current?.click()}
            >
              {t("mobile.tracker.pickDocuments")}
            </Button>
          </Stack>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={docInputRef}
            type="file"
            accept=".pdf,.txt,.md,.zip,.html,.csv,.json"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          {/* Attached previews */}
          {items.length > 0 && (
            <Stack spacing={1}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ flexWrap: "wrap", gap: 1 }}
              >
                {items.map((item) =>
                  item.previewUrl ? (
                    <Box
                      key={item.id}
                      sx={{
                        position: "relative",
                        width: 84,
                        height: 84,
                        borderRadius: 2,
                        overflow: "hidden",
                        border: 1,
                        borderColor: "divider",
                      }}
                    >
                      <Box
                        component="img"
                        src={item.previewUrl}
                        alt={item.file.name}
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => removeItem(item.id)}
                        sx={{
                          position: "absolute",
                          top: 2,
                          right: 2,
                          bgcolor: "rgba(0,0,0,0.65)",
                          color: "#fff",
                          p: 0.4,
                        }}
                      >
                        <DeleteIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Box>
                  ) : (
                    <Chip
                      key={item.id}
                      label={item.file.name}
                      onDelete={() => removeItem(item.id)}
                    />
                  ),
                )}
              </Stack>
            </Stack>
          )}

          {/* Raw pasted text */}
          <TextField
            label={t("cv.import.rawText")}
            placeholder={t("cv.import.rawTextPlaceholder")}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            multiline
            minRows={4}
            fullWidth
            disabled={extracting}
          />

          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={extracting || !canExtract}
            startIcon={
              extracting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <AutoAwesomeIcon />
              )
            }
            onClick={() => void handleExtract()}
          >
            {extracting
              ? t("cv.import.extracting", { model: modelLabel })
              : t("cv.import.extract", { model: modelLabel })}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default ListingImportDialog;
