import { useState } from "react";
import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PaymentsIcon from "@mui/icons-material/Payments";
import PersonIcon from "@mui/icons-material/Person";
import { useTranslation } from "react-i18next";
import {
  deleteSpacesBySpaceIdCvTrackerByApplicationId,
  type CvApplicationDto,
} from "../../api";
import { extractErrorMessage } from "../../helpers/apiHelpers";
import { useUiStore } from "../../stores/uiStore";
import { APP_STATUS_COLOR, APP_STATUS_I18N_KEY } from "./statusColors";
import { GeneratedCvSection } from "./GeneratedCvSection";

interface ApplicationDetailDialogProps {
  open: boolean;
  spaceId: string;
  application: CvApplicationDto | null;
  onClose: () => void;
  onEdit: (app: CvApplicationDto) => void;
  onRequestStatusChange: (app: CvApplicationDto) => void;
  onDeleted: (applicationId: string) => void;
}

export const ApplicationDetailDialog = ({
  open,
  spaceId,
  application,
  onClose,
  onEdit,
  onRequestStatusChange,
  onDeleted,
}: ApplicationDetailDialogProps) => {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!application) return null;

  const status = application.status ?? "Draft";

  const handleDelete = async () => {
    if (!application.id) return;
    setDeleting(true);
    try {
      const { error: apiErr } =
        await deleteSpacesBySpaceIdCvTrackerByApplicationId({
          path: { spaceId, applicationId: application.id },
        });
      setDeleting(false);
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("cv.tracker.deleteFailed")),
          "error",
        );
        return;
      }
      setConfirmDelete(false);
      showToast(
        t("cv.tracker.deleted", {
          employer: application.employerName ?? "",
          jobTitle: application.jobTitle ?? "",
        }),
        "success",
      );
      onDeleted(application.id);
    } catch (err) {
      setDeleting(false);
      showToast(
        extractErrorMessage(err, t("cv.tracker.deleteFailed")),
        "error",
      );
    }
  };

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
            <Box sx={{ ml: 1, flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
                {application.employerName}
              </Typography>
              <Typography
                variant="caption"
                noWrap
                sx={{ display: "block", color: "text.secondary" }}
              >
                {application.jobTitle}
              </Typography>
            </Box>
            <IconButton onClick={() => onEdit(application)}>
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              color="error"
              onClick={() => setConfirmDelete(true)}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Toolbar>
        </AppBar>

        <Box
          className="safe-bottom"
          sx={{ p: 2, maxWidth: 720, width: "100%", mx: "auto" }}
        >
          <Stack spacing={2.5}>
            {/* Metadata summary */}
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
                  >
                    <Chip
                      label={t(APP_STATUS_I18N_KEY[status])}
                      color={APP_STATUS_COLOR[status]}
                      onClick={() => onRequestStatusChange(application)}
                    />
                    {application.jobUrl && (
                      <Button
                        size="small"
                        variant="outlined"
                        endIcon={<OpenInNewIcon />}
                        component="a"
                        href={application.jobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ minHeight: 32 }}
                      >
                        {t("cv.tracker.details.postingUrl")}
                      </Button>
                    )}
                  </Stack>

                  {application.location && (
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center" }}
                    >
                      <LocationOnIcon fontSize="small" color="action" />
                      <Typography variant="body2">
                        {application.location}
                      </Typography>
                    </Stack>
                  )}

                  {application.salaryRange && (
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center" }}
                    >
                      <PaymentsIcon fontSize="small" color="action" />
                      <Typography variant="body2">
                        {application.salaryRange}
                      </Typography>
                    </Stack>
                  )}

                  {(application.contactPerson || application.contactEmail) && (
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center" }}
                    >
                      <PersonIcon fontSize="small" color="action" />
                      <Typography variant="body2">
                        {[application.contactPerson, application.contactEmail]
                          .filter(Boolean)
                          .join(" · ")}
                      </Typography>
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>

            {/* Generated CVs Panel */}
            {application.id && (
              <GeneratedCvSection
                spaceId={spaceId}
                applicationId={application.id}
                employerName={
                  application.employerName || t("cv.tracker.employerFallback")
                }
              />
            )}

            {/* Notes & Job Description */}
            {application.employerNotes && (
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, mb: 0.75 }}
                  >
                    {t("cv.tracker.details.notes")}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: "pre-wrap", color: "text.secondary" }}
                  >
                    {application.employerNotes}
                  </Typography>
                </CardContent>
              </Card>
            )}

            {application.jobDescription && (
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, mb: 0.75 }}
                  >
                    {t("cv.tracker.details.jobDescription")}
                  </Typography>
                  <Divider sx={{ mb: 1 }} />
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: "pre-wrap", color: "text.secondary" }}
                  >
                    {application.jobDescription}
                  </Typography>
                </CardContent>
              </Card>
            )}
          </Stack>
        </Box>
      </Dialog>

      <Dialog
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
      >
        <DialogTitle>{t("cv.tracker.deleteDialog.title")}</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            {application.employerName} — {application.jobTitle}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmDelete(false)}
            disabled={deleting}
          >
            {t("common.actions.cancel")}
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => void handleDelete()}
            disabled={deleting}
          >
            {t("common.actions.delete")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ApplicationDetailDialog;
