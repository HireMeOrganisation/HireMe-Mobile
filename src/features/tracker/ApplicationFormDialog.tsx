import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { useTranslation } from "react-i18next";
import {
  postSpacesBySpaceIdCvTracker,
  postSpacesBySpaceIdCvTrackerAiExtractListing,
  putSpacesBySpaceIdCvTrackerByApplicationId,
  type AiExtractListingResponse,
  type CvApplicationDto,
  type CvApplicationStatus,
} from "../../api";
import { extractErrorMessage } from "../../helpers/apiHelpers";
import { useUiStore } from "../../stores/uiStore";
import { APP_STATUS_I18N_KEY, CV_STATUSES } from "./statusColors";

interface ApplicationFormDialogProps {
  open: boolean;
  spaceId: string;
  editing: CvApplicationDto | null;
  scaffolded?: AiExtractListingResponse | null;
  onClose: () => void;
  onOpenQuickImport: () => void;
  onSaved: (app: CvApplicationDto) => void;
}

export const ApplicationFormDialog = ({
  open,
  spaceId,
  editing,
  scaffolded,
  onClose,
  onOpenQuickImport,
  onSaved,
}: ApplicationFormDialogProps) => {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);

  const [employerName, setEmployerName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [status, setStatus] = useState<CvApplicationStatus>("Draft");
  const [location, setLocation] = useState("");
  const [salaryRange, setSalaryRange] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [employerNotes, setEmployerNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [fillingUrl, setFillingUrl] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setError(null);
      if (scaffolded) {
        setEmployerName(scaffolded.employerName ?? "");
        setJobTitle(scaffolded.jobTitle ?? "");
        setJobUrl(scaffolded.jobUrl ?? "");
        setLocation(scaffolded.location ?? "");
        setSalaryRange(scaffolded.salaryRange ?? "");
        setContactPerson(scaffolded.contactPerson ?? "");
        setContactEmail(scaffolded.contactEmail ?? "");
        setJobDescription(scaffolded.jobDescription ?? "");
        setEmployerNotes(scaffolded.employerNotes ?? "");
        setStatus("Draft");
        setNotice(
          scaffolded.scrapeMethod
            ? t("cv.tracker.scaffoldedNoticeVia", {
                model: scaffolded.modelUsed || t("cv.tracker.aiFallback"),
                method: scaffolded.scrapeMethod,
              })
            : t("cv.tracker.scaffoldedNotice", {
                model: scaffolded.modelUsed || t("cv.tracker.aiFallback"),
              }),
        );
      } else if (editing) {
        setEmployerName(editing.employerName ?? "");
        setJobTitle(editing.jobTitle ?? "");
        setJobUrl(editing.jobUrl ?? "");
        setStatus(editing.status ?? "Draft");
        setLocation(editing.location ?? "");
        setSalaryRange(editing.salaryRange ?? "");
        setContactPerson(editing.contactPerson ?? "");
        setContactEmail(editing.contactEmail ?? "");
        setJobDescription(editing.jobDescription ?? "");
        setEmployerNotes(editing.employerNotes ?? "");
        setNotice(null);
      } else {
        setEmployerName("");
        setJobTitle("");
        setJobUrl("");
        setStatus("Draft");
        setLocation("");
        setSalaryRange("");
        setContactPerson("");
        setContactEmail("");
        setJobDescription("");
        setEmployerNotes("");
        setNotice(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, editing, scaffolded, t]);

  const handleFillFromUrl = async () => {
    if (!jobUrl.trim()) return;
    setFillingUrl(true);
    setError(null);
    try {
      const { data, error: apiErr } =
        await postSpacesBySpaceIdCvTrackerAiExtractListing({
          path: { spaceId },
          body: { url: jobUrl.trim(), modelSlot: "Heavy" },
        });
      setFillingUrl(false);
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("cv.tracker.extractUrlFailed")));
        return;
      }
      if (data.employerName) setEmployerName(data.employerName);
      if (data.jobTitle) setJobTitle(data.jobTitle);
      if (data.location) setLocation(data.location);
      if (data.salaryRange) setSalaryRange(data.salaryRange);
      if (data.contactPerson) setContactPerson(data.contactPerson);
      if (data.contactEmail) setContactEmail(data.contactEmail);
      if (data.jobDescription) setJobDescription(data.jobDescription);
      if (data.employerNotes) setEmployerNotes(data.employerNotes);
      setNotice(
        t("cv.tracker.scaffoldedNotice", {
          model: data.modelUsed || t("cv.tracker.aiFallback"),
        }),
      );
    } catch (err) {
      setFillingUrl(false);
      setError(extractErrorMessage(err, t("cv.tracker.extractUrlFailed")));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      employerName: employerName.trim(),
      jobTitle: jobTitle.trim(),
      jobUrl: jobUrl.trim() || null,
      status,
      location: location.trim() || null,
      salaryRange: salaryRange.trim() || null,
      contactPerson: contactPerson.trim() || null,
      contactEmail: contactEmail.trim() || null,
      jobDescription: jobDescription.trim() || null,
      employerNotes: employerNotes.trim() || null,
    };

    try {
      if (editing?.id) {
        const { data, error: apiErr } =
          await putSpacesBySpaceIdCvTrackerByApplicationId({
            path: { spaceId, applicationId: editing.id },
            body: payload,
          });
        setSaving(false);
        if (apiErr || !data) {
          setError(extractErrorMessage(apiErr, t("cv.tracker.updateFailed")));
          return;
        }
        showToast(
          t("cv.tracker.updated", {
            employer: data.employerName ?? "",
            jobTitle: data.jobTitle ?? "",
          }),
          "success",
        );
        onSaved(data);
      } else {
        const { data, error: apiErr } = await postSpacesBySpaceIdCvTracker({
          path: { spaceId },
          body: payload,
        });
        setSaving(false);
        if (apiErr || !data) {
          setError(extractErrorMessage(apiErr, t("cv.tracker.createFailed")));
          return;
        }
        showToast(
          t("cv.tracker.added", {
            employer: data.employerName ?? "",
            jobTitle: data.jobTitle ?? "",
          }),
          "success",
        );
        onSaved(data);
      }
    } catch (err) {
      setSaving(false);
      setError(
        extractErrorMessage(
          err,
          editing ? t("cv.tracker.updateFailed") : t("cv.tracker.createFailed"),
        ),
      );
    }
  };

  return (
    <Dialog fullScreen open={open} onClose={() => !saving && onClose()}>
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
          <IconButton edge="start" onClick={onClose} disabled={saving}>
            <CloseIcon />
          </IconButton>
          <Typography variant="h6" sx={{ ml: 1, flex: 1, fontWeight: 700 }}>
            {editing ? t("cv.tracker.form.editTitle") : t("cv.tracker.form.addTitle")}
          </Typography>
          {!editing && (
            <Button
              size="small"
              startIcon={<AutoAwesomeIcon />}
              onClick={onOpenQuickImport}
            >
              {t("cv.tracker.importListing")}
            </Button>
          )}
        </Toolbar>
      </AppBar>

      <Box
        component="form"
        onSubmit={handleSubmit}
        className="safe-bottom"
        sx={{ p: 2, maxWidth: 640, width: "100%", mx: "auto" }}
      >
        <Stack spacing={2}>
          {notice && (
            <Alert severity="info" onClose={() => setNotice(null)}>
              {notice}
            </Alert>
          )}
          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label={t("cv.tracker.form.employerName")}
            placeholder={t("cv.tracker.form.employerNamePlaceholder")}
            value={employerName}
            onChange={(e) => setEmployerName(e.target.value)}
            required
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("cv.tracker.form.jobTitle")}
            placeholder={t("cv.tracker.form.jobTitlePlaceholder")}
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            required
            fullWidth
            disabled={saving}
          />

          <Stack direction="row" spacing={1}>
            <TextField
              label={t("cv.tracker.form.jobUrl")}
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              type="url"
              fullWidth
              disabled={saving || fillingUrl}
            />
            <Button
              variant="outlined"
              disabled={!jobUrl.trim() || fillingUrl || saving}
              onClick={() => void handleFillFromUrl()}
              sx={{ whiteSpace: "nowrap" }}
            >
              {fillingUrl
                ? t("cv.tracker.form.filling")
                : t("cv.tracker.form.fill")}
            </Button>
          </Stack>

          <TextField
            select
            label={t("cv.tracker.form.status")}
            value={status}
            onChange={(e) => setStatus(e.target.value as CvApplicationStatus)}
            fullWidth
            disabled={saving}
          >
            {CV_STATUSES.map((st) => (
              <MenuItem key={st} value={st}>
                {t(APP_STATUS_I18N_KEY[st])}
              </MenuItem>
            ))}
          </TextField>

          <Stack direction="row" spacing={1.25}>
            <TextField
              label={t("cv.tracker.form.location")}
              placeholder={t("cv.tracker.form.locationPlaceholder")}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              fullWidth
              disabled={saving}
            />
            <TextField
              label={t("cv.tracker.form.salaryRange")}
              placeholder={t("cv.tracker.form.salaryRangePlaceholder")}
              value={salaryRange}
              onChange={(e) => setSalaryRange(e.target.value)}
              fullWidth
              disabled={saving}
            />
          </Stack>

          <Stack direction="row" spacing={1.25}>
            <TextField
              label={t("cv.tracker.form.contactPerson")}
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              fullWidth
              disabled={saving}
            />
            <TextField
              label={t("cv.tracker.form.contactEmail")}
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              fullWidth
              disabled={saving}
            />
          </Stack>

          <TextField
            label={t("cv.tracker.form.jobDescription")}
            placeholder={t("cv.tracker.form.jobDescriptionPlaceholder")}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            multiline
            minRows={4}
            fullWidth
            disabled={saving}
          />

          <TextField
            label={t("cv.tracker.form.notes")}
            placeholder={t("cv.tracker.form.notesPlaceholder")}
            value={employerNotes}
            onChange={(e) => setEmployerNotes(e.target.value)}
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
            ) : editing ? (
              t("cv.tracker.form.saveChanges")
            ) : (
              t("cv.tracker.addApplication")
            )}
          </Button>
        </Stack>
      </Box>
    </Dialog>
  );
};

export default ApplicationFormDialog;
