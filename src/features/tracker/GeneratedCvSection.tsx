import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  Divider,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ShareIcon from "@mui/icons-material/Share";
import DownloadIcon from "@mui/icons-material/Download";
import DeleteIcon from "@mui/icons-material/Delete";
import CloseIcon from "@mui/icons-material/Close";
import PrintIcon from "@mui/icons-material/Print";
import { useTranslation } from "react-i18next";
import {
  deleteSpacesBySpaceIdCvTrackerByApplicationIdCvsByCvId,
  getSpacesBySpaceIdCvTrackerByApplicationIdCvs,
  getSpacesBySpaceIdCvTrackerByApplicationIdCvsByCvId,
  postSpacesBySpaceIdCvTrackerByApplicationIdGenerateCv,
  type CvGenerationMode,
  type GeneratedCvDetailDto,
  type GeneratedCvSummaryDto,
  type GeneratedCvStatus,
} from "../../api";
import {
  extractErrorMessage,
  fetchAuthenticatedBlob,
  parseFilenameFromHeader,
  shareOrDownloadPdf,
} from "../../helpers/apiHelpers";
import { useUiStore } from "../../stores/uiStore";
import { CV_GEN_STATUS_COLOR, IN_PROGRESS_CV_STATUSES } from "./statusColors";

interface GeneratedCvSectionProps {
  spaceId: string;
  applicationId: string;
  employerName: string;
}

const cvStatusI18nKey = (status: GeneratedCvStatus | undefined) => {
  switch (status) {
    case "FetchingJob":
      return "cv.generated.status.fetchingJob" as const;
    case "Planning":
      return "cv.generated.status.planning" as const;
    case "Generating":
      return "cv.generated.status.generating" as const;
    case "RenderingPdf":
      return "cv.generated.status.renderingPdf" as const;
    case "Completed":
      return "cv.generated.status.completed" as const;
    case "Failed":
      return "cv.generated.status.failed" as const;
    default:
      return "cv.generated.status.pending" as const;
  }
};

export const GeneratedCvSection = ({
  spaceId,
  applicationId,
  employerName,
}: GeneratedCvSectionProps) => {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const [cvs, setCvs] = useState<GeneratedCvSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<CvGenerationMode>("TwoTier");
  const [includePhoto, setIncludePhoto] = useState(true);
  const [instructions, setInstructions] = useState("");
  const [enqueuing, setEnqueuing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Preview dialog
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewCv, setPreviewCv] = useState<GeneratedCvDetailDto | null>(null);
  const [previewTab, setPreviewTab] = useState<"html" | "blueprint">("html");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const loadCvs = useCallback(async () => {
    try {
      const { data, error: apiErr } =
        await getSpacesBySpaceIdCvTrackerByApplicationIdCvs({
          path: { spaceId, applicationId },
        });
      if (apiErr) {
        setError(extractErrorMessage(apiErr, t("cv.generated.loadFailed")));
        return;
      }
      setCvs(data ?? []);
    } catch (err) {
      setError(extractErrorMessage(err, t("cv.generated.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [spaceId, applicationId, t]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      await loadCvs();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadCvs]);

  const hasInProgress = cvs.some(
    (c) => c.status && IN_PROGRESS_CV_STATUSES.includes(c.status),
  );

  // Live Hangfire polling while generation runs
  useEffect(() => {
    if (!hasInProgress) return;
    const timer = window.setInterval(() => {
      void loadCvs();
    }, 3500);
    return () => window.clearInterval(timer);
  }, [hasInProgress, loadCvs]);

  const handleGenerate = async () => {
    setEnqueuing(true);
    setError(null);
    try {
      const { data, error: apiErr } =
        await postSpacesBySpaceIdCvTrackerByApplicationIdGenerateCv({
          path: { spaceId, applicationId },
          body: {
            mode,
            useWorkhorseOnly: mode === "WorkhorseOnly",
            includePhoto,
            customInstructions: instructions.trim() || null,
          },
        });
      setEnqueuing(false);
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("cv.generated.enqueueFailed")));
        return;
      }
      const key =
        mode === "HeavyOnly"
          ? "cv.generated.queued.heavy"
          : mode === "WorkhorseOnly"
            ? "cv.generated.queued.workhorse"
            : "cv.generated.queued.twoTier";
      showToast(t(key, { version: data.version ?? 1 }), "success");
      setInstructions("");
      void loadCvs();
    } catch (err) {
      setEnqueuing(false);
      setError(extractErrorMessage(err, t("cv.generated.enqueueFailed")));
    }
  };

  const handleOpenPreview = async (cvId: string) => {
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewTab("html");
    setPreviewCv(null);
    try {
      const { data, error: apiErr } =
        await getSpacesBySpaceIdCvTrackerByApplicationIdCvsByCvId({
          path: { spaceId, applicationId, cvId },
        });
      if (apiErr || !data) {
        showToast(
          extractErrorMessage(apiErr, t("cv.generated.previewLoadFailed")),
          "error",
        );
        setPreviewOpen(false);
        return;
      }
      setPreviewCv(data);
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("cv.generated.previewLoadFailed")),
        "error",
      );
      setPreviewOpen(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePdfAction = async (
    cv: GeneratedCvSummaryDto,
    preferShare: boolean,
  ) => {
    if (!cv.id) return;
    setDownloadingId(cv.id);
    try {
      const { blob, contentDisposition } = await fetchAuthenticatedBlob(
        `/Spaces/${spaceId}/CvTracker/${applicationId}/Cvs/${cv.id}/Download`,
      );
      const fallback = `${employerName || "CV"}_v${cv.version ?? 1}.pdf`.replace(
        /[^a-zA-Z0-9._-]+/g,
        "_",
      );
      const fileName = parseFilenameFromHeader(contentDisposition, fallback);
      await shareOrDownloadPdf(blob, fileName, preferShare);
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("cv.generated.downloadFailed")),
        "error",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDeleteCv = async (cvId: string) => {
    try {
      const { error: apiErr } =
        await deleteSpacesBySpaceIdCvTrackerByApplicationIdCvsByCvId({
          path: { spaceId, applicationId, cvId },
        });
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("cv.generated.deleteFailed")),
          "error",
        );
        return;
      }
      setCvs((prev) => prev.filter((c) => c.id !== cvId));
      showToast(t("common.actions.delete"), "success");
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("cv.generated.deleteFailed")),
        "error",
      );
    }
  };

  const generateButtonLabel =
    cvs.length > 0
      ? mode === "HeavyOnly"
        ? t("cv.generated.regenerate.heavy")
        : mode === "WorkhorseOnly"
          ? t("cv.generated.regenerate.workhorse")
          : t("cv.generated.regenerate.personalized")
      : mode === "HeavyOnly"
        ? t("cv.generated.generate.heavy")
        : mode === "WorkhorseOnly"
          ? t("cv.generated.generate.workhorse")
          : t("cv.generated.generate.personalized");

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between" }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {t("cv.generated.title", { count: cvs.length })}
        </Typography>
        <IconButton size="small" onClick={() => void loadCvs()}>
          <RefreshIcon fontSize="small" />
        </IconButton>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      {/* Generation Controls */}
      <Card variant="outlined">
        <CardContent sx={{ p: 2 }}>
          <Stack spacing={1.5}>
            <ToggleButtonGroup
              value={mode}
              exclusive
              fullWidth
              size="small"
              onChange={(_, v: CvGenerationMode | null) => {
                if (v) setMode(v);
              }}
              disabled={enqueuing}
            >
              <ToggleButton value="TwoTier">
                {t("cv.generated.mode.twoTier")}
              </ToggleButton>
              <ToggleButton value="HeavyOnly">
                {t("cv.generated.mode.heavyOnly")}
              </ToggleButton>
              <ToggleButton value="WorkhorseOnly">
                {t("cv.generated.mode.workhorseOnly")}
              </ToggleButton>
            </ToggleButtonGroup>

            <FormControlLabel
              control={
                <Checkbox
                  checked={includePhoto}
                  onChange={(e) => setIncludePhoto(e.target.checked)}
                  size="small"
                />
              }
              label={
                <Typography variant="body2">
                  {t("cv.generated.includePhoto")}
                </Typography>
              }
            />

            <TextField
              label={t("cv.generated.instructions")}
              placeholder={t("cv.generated.instructionsPlaceholder")}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              multiline
              minRows={2}
              fullWidth
              disabled={enqueuing}
            />

            <Button
              variant="contained"
              fullWidth
              startIcon={
                enqueuing ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <AutoAwesomeIcon />
                )
              }
              disabled={enqueuing}
              onClick={() => void handleGenerate()}
            >
              {generateButtonLabel}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* CV Versions List */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
          <CircularProgress size={24} />
        </Box>
      ) : cvs.length === 0 ? (
        <Alert severity="info">
          {mode === "HeavyOnly"
            ? t("cv.generated.empty.heavy")
            : mode === "WorkhorseOnly"
              ? t("cv.generated.empty.workhorse")
              : t("cv.generated.empty.twoTier")}
        </Alert>
      ) : (
        <Stack spacing={1.25}>
          {cvs.map((cv) => {
            const inProgress =
              cv.status !== undefined &&
              IN_PROGRESS_CV_STATUSES.includes(cv.status);
            const busyPdf = downloadingId === cv.id;

            return (
              <Card key={cv.id} variant="outlined">
                {inProgress && <LinearProgress />}
                <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
                  <Stack spacing={1.25}>
                    <Stack
                      direction="row"
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        v{cv.version}
                      </Typography>
                      <Chip
                        size="small"
                        color={
                          cv.status ? CV_GEN_STATUS_COLOR[cv.status] : "default"
                        }
                        label={t(cvStatusI18nKey(cv.status))}
                      />
                    </Stack>

                    {(cv.heavyModelUsed || cv.workhorseModelUsed) && (
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        {[cv.heavyModelUsed, cv.workhorseModelUsed]
                          .filter(Boolean)
                          .join(" → ")}
                      </Typography>
                    )}

                    {cv.errorMessage && (
                      <Alert severity="error" sx={{ py: 0.25 }}>
                        {cv.errorMessage}
                      </Alert>
                    )}

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexWrap: "wrap", gap: 1 }}
                    >
                      {cv.hasHtml && cv.id && (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityIcon />}
                          onClick={() => void handleOpenPreview(cv.id!)}
                        >
                          {t("mobile.tracker.previewCv")}
                        </Button>
                      )}
                      {cv.hasPdf && cv.id && (
                        <>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={
                              busyPdf ? (
                                <CircularProgress size={14} color="inherit" />
                              ) : (
                                <ShareIcon />
                              )
                            }
                            disabled={busyPdf}
                            onClick={() => void handlePdfAction(cv, true)}
                          >
                            {t("mobile.tracker.sharePdf")}
                          </Button>
                          <IconButton
                            size="small"
                            disabled={busyPdf}
                            aria-label={t("mobile.tracker.downloadPdf")}
                            onClick={() => void handlePdfAction(cv, false)}
                          >
                            <DownloadIcon fontSize="small" />
                          </IconButton>
                        </>
                      )}
                      {cv.id && (
                        <IconButton
                          size="small"
                          color="error"
                          sx={{ ml: "auto" }}
                          onClick={() => void handleDeleteCv(cv.id!)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}

      {/* Fullscreen CV HTML & Blueprint Preview Dialog */}
      <Dialog
        fullScreen
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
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
            <IconButton edge="start" onClick={() => setPreviewOpen(false)}>
              <CloseIcon />
            </IconButton>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ ml: 1, flex: 1, fontWeight: 700 }}
            >
              {previewCv?.version
                ? t("cv.generated.preview.titleWithVersion", {
                    employer: employerName,
                    version: previewCv.version,
                  })
                : t("cv.generated.preview.title", { employer: employerName })}
            </Typography>
            {previewTab === "html" && previewCv?.renderedHtml && (
              <IconButton
                onClick={() => iframeRef.current?.contentWindow?.print()}
                aria-label={t("cv.generated.preview.print")}
              >
                <PrintIcon />
              </IconButton>
            )}
          </Toolbar>
          <Divider />
          <Tabs
            value={previewTab}
            onChange={(_, v: "html" | "blueprint") => setPreviewTab(v)}
            variant="fullWidth"
          >
            <Tab
              value="html"
              label={t("cv.generated.preview.renderedTab")}
            />
            <Tab
              value="blueprint"
              label={t("cv.generated.preview.blueprintTab")}
            />
          </Tabs>
        </AppBar>

        {previewLoading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        ) : previewTab === "html" ? (
          <Box
            sx={{
              flex: 1,
              overflow: "auto",
              bgcolor: "#525659",
              p: 1,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <Box
              component="iframe"
              ref={iframeRef}
              title={t("cv.generated.preview.iframeTitle")}
              srcDoc={previewCv?.renderedHtml ?? ""}
              sandbox="allow-same-origin allow-modals"
              sx={{
                width: "100%",
                minHeight: "85dvh",
                border: 0,
                bgcolor: "#ffffff",
                borderRadius: 1,
              }}
            />
          </Box>
        ) : (
          <Box sx={{ p: 2, overflow: "auto", flex: 1 }}>
            {previewCv?.heavyBlueprintJson ? (
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: "background.paper",
                  border: 1,
                  borderColor: "divider",
                  fontSize: "0.78rem",
                  overflowX: "auto",
                }}
              >
                {previewCv.heavyBlueprintJson}
              </Box>
            ) : (
              <Alert severity="info">
                {t("cv.generated.preview.noBlueprint")}
              </Alert>
            )}
          </Box>
        )}
      </Dialog>
    </Stack>
  );
};

export default GeneratedCvSection;
