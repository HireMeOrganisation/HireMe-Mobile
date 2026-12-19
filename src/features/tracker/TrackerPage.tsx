import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Drawer,
  Fab,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import RefreshIcon from "@mui/icons-material/Refresh";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PaymentsIcon from "@mui/icons-material/Payments";
import CheckIcon from "@mui/icons-material/Check";
import { useTranslation } from "react-i18next";
import {
  getSpacesBySpaceIdCvTracker,
  patchSpacesBySpaceIdCvTrackerByApplicationIdStatus,
  type AiExtractListingResponse,
  type CvApplicationDto,
  type CvApplicationStatus,
} from "../../api";
import { useSpaceStore } from "../../stores/spaceStore";
import { useUiStore } from "../../stores/uiStore";
import { extractErrorMessage } from "../../helpers/apiHelpers";
import { EmptySpaceState } from "../spaces/EmptySpaceState";
import { APP_STATUS_COLOR, APP_STATUS_I18N_KEY, CV_STATUSES } from "./statusColors";
import { ListingImportDialog } from "./ListingImportDialog";
import { ApplicationFormDialog } from "./ApplicationFormDialog";
import { ApplicationDetailDialog } from "./ApplicationDetailDialog";

export const TrackerPage = () => {
  const { t } = useTranslation();
  const activeSpaceId = useSpaceStore((s) => s.activeSpaceId);
  const loadingSpaces = useSpaceStore((s) => s.loading);
  const showToast = useUiStore((s) => s.showToast);
  const pendingShare = useUiStore((s) => s.pendingShare);
  const setPendingShare = useUiStore((s) => s.setPendingShare);

  const [applications, setApplications] = useState<CvApplicationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CvApplicationStatus | "All">(
    "All",
  );

  // Dialogs & Sheets
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importPrefill, setImportPrefill] = useState<{
    url?: string;
    text?: string;
    fromShare?: boolean;
  }>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<CvApplicationDto | null>(null);
  const [scaffoldedData, setScaffoldedData] =
    useState<AiExtractListingResponse | null>(null);
  const [detailApp, setDetailApp] = useState<CvApplicationDto | null>(null);
  const [statusTarget, setStatusTarget] = useState<CvApplicationDto | null>(
    null,
  );

  const loadApplications = useCallback(async () => {
    if (!activeSpaceId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: apiErr } = await getSpacesBySpaceIdCvTracker({
        path: { spaceId: activeSpaceId },
      });
      if (apiErr) {
        setError(extractErrorMessage(apiErr, t("cv.tracker.loadFailed")));
        return;
      }
      setApplications(data ?? []);
    } catch (err) {
      setError(extractErrorMessage(err, t("cv.tracker.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [activeSpaceId, t]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (!cancelled) await loadApplications();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadApplications]);

  // Consume Android Web Share Target payload into Quick Capture
  useEffect(() => {
    if (!pendingShare || !activeSpaceId) return;
    const textParts = [pendingShare.title, pendingShare.text].filter(Boolean);
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setImportPrefill({
        url: pendingShare.url ?? "",
        text: textParts.join("\n"),
        fromShare: true,
      });
      setImportOpen(true);
      setPendingShare(null);
    });
    return () => {
      cancelled = true;
    };
  }, [pendingShare, activeSpaceId, setPendingShare]);

  const countsByStatus = useMemo(() => {
    const map: Partial<Record<CvApplicationStatus, number>> = {};
    for (const app of applications) {
      const st = app.status ?? "Draft";
      map[st] = (map[st] ?? 0) + 1;
    }
    return map;
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "All" && (app.status ?? "Draft") !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return [
        app.employerName,
        app.jobTitle,
        app.location,
        app.employerNotes,
        app.salaryRange,
      ]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [applications, search, statusFilter]);

  const handleStatusChange = async (
    app: CvApplicationDto,
    nextStatus: CvApplicationStatus,
  ) => {
    if (!activeSpaceId || !app.id) return;
    setStatusTarget(null);
    try {
      const { data, error: apiErr } =
        await patchSpacesBySpaceIdCvTrackerByApplicationIdStatus({
          path: { spaceId: activeSpaceId, applicationId: app.id },
          body: { status: nextStatus },
        });
      if (apiErr || !data) {
        showToast(
          extractErrorMessage(apiErr, t("cv.tracker.statusUpdateFailed")),
          "error",
        );
        return;
      }
      setApplications((prev) =>
        prev.map((item) => (item.id === data.id ? data : item)),
      );
      if (detailApp?.id === data.id) {
        setDetailApp(data);
      }
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("cv.tracker.statusUpdateFailed")),
        "error",
      );
    }
  };

  if (loadingSpaces) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!activeSpaceId) {
    return <EmptySpaceState />;
  }

  return (
    <Stack spacing={1.75}>
      {/* Search + Refresh */}
      <Stack direction="row" spacing={1}>
        <TextField
          placeholder={t("cv.tracker.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
        <IconButton
          onClick={() => void loadApplications()}
          disabled={loading}
          aria-label={t("common.actions.refresh")}
        >
          <RefreshIcon />
        </IconButton>
      </Stack>

      {/* Scrollable Status Chips */}
      <Box
        sx={{
          display: "flex",
          gap: 0.75,
          overflowX: "auto",
          pb: 0.5,
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        <Chip
          label={t("cv.tracker.allCount", { count: applications.length })}
          color={statusFilter === "All" ? "primary" : "default"}
          variant={statusFilter === "All" ? "filled" : "outlined"}
          onClick={() => setStatusFilter("All")}
        />
        {CV_STATUSES.map((st) => {
          const count = countsByStatus[st] ?? 0;
          if (count === 0 && statusFilter !== st) return null;
          return (
            <Chip
              key={st}
              label={t("cv.tracker.statusCount", {
                status: t(APP_STATUS_I18N_KEY[st]),
                count,
              })}
              color={statusFilter === st ? APP_STATUS_COLOR[st] : "default"}
              variant={statusFilter === st ? "filled" : "outlined"}
              onClick={() => setStatusFilter(st)}
            />
          );
        })}
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      {/* List */}
      {loading && applications.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress />
        </Box>
      ) : filtered.length === 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ p: 3, textAlign: "center" }}>
            <Stack spacing={1.5} sx={{ alignItems: "center" }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {applications.length === 0
                  ? t("mobile.tracker.noApplications")
                  : t("cv.tracker.empty.noMatch")}
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {t("mobile.tracker.noApplicationsHint")}
              </Typography>
              {applications.length === 0 && (
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    startIcon={<AutoAwesomeIcon />}
                    onClick={() => {
                      setImportPrefill({});
                      setImportOpen(true);
                    }}
                  >
                    {t("mobile.tracker.quickCapture")}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={() => {
                      setEditingApp(null);
                      setScaffoldedData(null);
                      setFormOpen(true);
                    }}
                  >
                    {t("common.actions.add")}
                  </Button>
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1.25}>
          {filtered.map((app) => {
            const st = app.status ?? "Draft";
            return (
              <Card key={app.id} variant="outlined">
                <CardActionArea onClick={() => setDetailApp(app)}>
                  <CardContent sx={{ p: 1.75 }}>
                    <Stack spacing={0.85}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                        }}
                      >
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography
                            variant="subtitle1"
                            noWrap
                            sx={{ fontWeight: 700, lineHeight: 1.25 }}
                          >
                            {app.employerName}
                          </Typography>
                          <Typography
                            variant="body2"
                            noWrap
                            sx={{ color: "text.secondary" }}
                          >
                            {app.jobTitle}
                          </Typography>
                        </Box>
                        <Chip
                          size="small"
                          color={APP_STATUS_COLOR[st]}
                          label={t(APP_STATUS_I18N_KEY[st])}
                          onClick={(e) => {
                            e.stopPropagation();
                            setStatusTarget(app);
                          }}
                        />
                      </Stack>

                      {(app.location || app.salaryRange) && (
                        <Stack
                          direction="row"
                          spacing={1.5}
                          sx={{
                            flexWrap: "wrap",
                            gap: 0.75,
                            color: "text.secondary",
                          }}
                        >
                          {app.location && (
                            <Stack
                              direction="row"
                              spacing={0.4}
                              sx={{ alignItems: "center" }}
                            >
                              <LocationOnIcon sx={{ fontSize: 15 }} />
                              <Typography variant="caption">
                                {app.location}
                              </Typography>
                            </Stack>
                          )}
                          {app.salaryRange && (
                            <Stack
                              direction="row"
                              spacing={0.4}
                              sx={{ alignItems: "center" }}
                            >
                              <PaymentsIcon sx={{ fontSize: 15 }} />
                              <Typography variant="caption">
                                {app.salaryRange}
                              </Typography>
                            </Stack>
                          )}
                        </Stack>
                      )}
                    </Stack>
                  </CardContent>
                </CardActionArea>
              </Card>
            );
          })}
        </Stack>
      )}

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label={t("cv.tracker.addApplication")}
        onClick={() => setAddSheetOpen(true)}
        sx={{
          position: "fixed",
          right: 18,
          bottom: "calc(78px + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <AddIcon />
      </Fab>

      {/* Quick Add Bottom Sheet */}
      <Drawer
        anchor="bottom"
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              p: 2,
              pb: "calc(24px + env(safe-area-inset-bottom, 0px))",
            },
          },
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 4,
            bgcolor: "divider",
            borderRadius: 2,
            mx: "auto",
            mb: 2,
          }}
        />
        <Stack spacing={1.25}>
          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<AutoAwesomeIcon />}
            onClick={() => {
              setAddSheetOpen(false);
              setImportPrefill({});
              setImportOpen(true);
            }}
          >
            {t("mobile.tracker.quickCapture")} — {t("cv.tracker.importFromSource")}
          </Button>
          <Button
            variant="outlined"
            size="large"
            fullWidth
            startIcon={<AddIcon />}
            onClick={() => {
              setAddSheetOpen(false);
              setEditingApp(null);
              setScaffoldedData(null);
              setFormOpen(true);
            }}
          >
            {t("cv.tracker.addApplication")}
          </Button>
        </Stack>
      </Drawer>

      {/* Quick Status Switcher Bottom Sheet */}
      <Drawer
        anchor="bottom"
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              pb: "calc(16px + env(safe-area-inset-bottom, 0px))",
            },
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {t("mobile.tracker.changeStatus")}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {statusTarget?.employerName} — {statusTarget?.jobTitle}
          </Typography>
        </Box>
        <List dense>
          {CV_STATUSES.map((st) => {
            const selected = (statusTarget?.status ?? "Draft") === st;
            return (
              <ListItemButton
                key={st}
                selected={selected}
                onClick={() =>
                  statusTarget && void handleStatusChange(statusTarget, st)
                }
              >
                <ListItemText
                  primary={t(APP_STATUS_I18N_KEY[st])}
                />
                {selected && <CheckIcon color="primary" fontSize="small" />}
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>

      {/* Quick Capture / AI Listing Import */}
      <ListingImportDialog
        open={importOpen}
        spaceId={activeSpaceId}
        initialUrl={importPrefill.url}
        initialText={importPrefill.text}
        isFromShareSheet={importPrefill.fromShare}
        onClose={() => setImportOpen(false)}
        onExtracted={(result) => {
          setImportOpen(false);
          setEditingApp(null);
          setScaffoldedData(result);
          setFormOpen(true);
        }}
      />

      {/* Add / Edit Application Form */}
      <ApplicationFormDialog
        open={formOpen}
        spaceId={activeSpaceId}
        editing={editingApp}
        scaffolded={scaffoldedData}
        onClose={() => {
          setFormOpen(false);
          setScaffoldedData(null);
        }}
        onOpenQuickImport={() => {
          setFormOpen(false);
          setImportPrefill({});
          setImportOpen(true);
        }}
        onSaved={(saved) => {
          setFormOpen(false);
          setScaffoldedData(null);
          setApplications((prev) => {
            const exists = prev.some((item) => item.id === saved.id);
            return exists
              ? prev.map((item) => (item.id === saved.id ? saved : item))
              : [saved, ...prev];
          });
          setDetailApp(saved);
        }}
      />

      {/* Application Detail & Generated CVs */}
      <ApplicationDetailDialog
        open={Boolean(detailApp)}
        spaceId={activeSpaceId}
        application={detailApp}
        onClose={() => setDetailApp(null)}
        onEdit={(app) => {
          setEditingApp(app);
          setScaffoldedData(null);
          setFormOpen(true);
        }}
        onRequestStatusChange={(app) => setStatusTarget(app)}
        onDeleted={(id) => {
          setDetailApp(null);
          setApplications((prev) => prev.filter((a) => a.id !== id));
        }}
      />
    </Stack>
  );
};

export default TrackerPage;
