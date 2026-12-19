import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  Divider,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import SyncIcon from "@mui/icons-material/Sync";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CloseIcon from "@mui/icons-material/Close";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import MarkEmailUnreadIcon from "@mui/icons-material/MarkEmailUnread";
import DeleteIcon from "@mui/icons-material/Delete";
import LinkIcon from "@mui/icons-material/Link";
import { useTranslation } from "react-i18next";
import {
  deleteSpacesBySpaceIdMailboxByEmailId,
  getSpacesBySpaceIdCvTracker,
  getSpacesBySpaceIdMailbox,
  getSpacesBySpaceIdMailboxByEmailId,
  patchSpacesBySpaceIdMailboxByEmailIdLinkApplication,
  patchSpacesBySpaceIdMailboxByEmailIdRead,
  postSpacesBySpaceIdMailboxSync,
  type CvApplicationDto,
  type SpaceEmailDetailDto,
  type SpaceEmailSummaryDto,
} from "../../api";
import { useSpaceStore } from "../../stores/spaceStore";
import { useUiStore } from "../../stores/uiStore";
import { extractErrorMessage } from "../../helpers/apiHelpers";
import { EmptySpaceState } from "../spaces/EmptySpaceState";

export const MailboxPage = () => {
  const { t } = useTranslation();
  const activeSpaceId = useSpaceStore((s) => s.activeSpaceId);
  const loadingSpaces = useSpaceStore((s) => s.loading);
  const setUnreadMailboxCount = useSpaceStore((s) => s.setUnreadMailboxCount);
  const showToast = useUiStore((s) => s.showToast);

  const [emails, setEmails] = useState<SpaceEmailSummaryDto[]>([]);
  const [applications, setApplications] = useState<CvApplicationDto[]>([]);
  const [forwardingAddress, setForwardingAddress] = useState<string | null>(
    null,
  );
  const [imapEnabled, setImapEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);

  // Reader dialog
  const [readerOpen, setReaderOpen] = useState(false);
  const [readerLoading, setReaderLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] =
    useState<SpaceEmailDetailDto | null>(null);
  const [showPlainText, setShowPlainText] = useState(false);

  const loadMailbox = useCallback(async () => {
    if (!activeSpaceId) return;
    setLoading(true);
    setError(null);
    try {
      const [mailRes, appsRes] = await Promise.all([
        getSpacesBySpaceIdMailbox({ path: { spaceId: activeSpaceId } }),
        getSpacesBySpaceIdCvTracker({ path: { spaceId: activeSpaceId } }),
      ]);
      if (mailRes.error) {
        setError(
          extractErrorMessage(mailRes.error, t("mailbox.errors.loadMailbox")),
        );
        return;
      }
      const list = mailRes.data?.emails ?? [];
      setEmails(list);
      setForwardingAddress(mailRes.data?.forwardingAddress ?? null);
      setImapEnabled(Boolean(mailRes.data?.imapEnabled));
      setUnreadMailboxCount(mailRes.data?.unreadCount ?? 0);
      if (appsRes.data) setApplications(appsRes.data);
    } catch (err) {
      setError(extractErrorMessage(err, t("mailbox.errors.loadMailbox")));
    } finally {
      setLoading(false);
    }
  }, [activeSpaceId, setUnreadMailboxCount, t]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (!cancelled) await loadMailbox();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadMailbox]);

  const handleSync = async () => {
    if (!activeSpaceId) return;
    setSyncing(true);
    try {
      const { data, error: apiErr } = await postSpacesBySpaceIdMailboxSync({
        path: { spaceId: activeSpaceId },
      });
      setSyncing(false);
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("mailbox.errors.sync")),
          "error",
        );
        return;
      }
      showToast(data?.message || t("mailbox.syncFinished"), "success");
      void loadMailbox();
    } catch (err) {
      setSyncing(false);
      showToast(extractErrorMessage(err, t("mailbox.errors.sync")), "error");
    }
  };

  const handleCopyAlias = async () => {
    if (!forwardingAddress) return;
    try {
      await navigator.clipboard.writeText(forwardingAddress);
      showToast(t("common.feedback.copiedToClipboard"), "success");
    } catch {
      showToast(t("common.feedback.copyFailed"), "error");
    }
  };

  const handleOpenEmail = async (summary: SpaceEmailSummaryDto) => {
    if (!activeSpaceId || !summary.id) return;
    setReaderOpen(true);
    setReaderLoading(true);
    setSelectedEmail(null);
    setShowPlainText(false);
    try {
      const { data, error: apiErr } = await getSpacesBySpaceIdMailboxByEmailId({
        path: { spaceId: activeSpaceId, emailId: summary.id },
      });
      if (apiErr || !data) {
        showToast(
          extractErrorMessage(apiErr, t("mailbox.errors.loadEmail")),
          "error",
        );
        setReaderOpen(false);
        return;
      }
      setSelectedEmail(data);

      // Auto-mark as read on open
      if (!data.isRead && data.id) {
        await patchSpacesBySpaceIdMailboxByEmailIdRead({
          path: { spaceId: activeSpaceId, emailId: data.id },
          body: { isRead: true },
        });
        setSelectedEmail((prev) => (prev ? { ...prev, isRead: true } : prev));
        setEmails((prev) => {
          const next = prev.map((e) =>
            e.id === data.id ? { ...e, isRead: true } : e,
          );
          setUnreadMailboxCount(next.filter((e) => !e.isRead).length);
          return next;
        });
      }
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("mailbox.errors.loadEmail")),
        "error",
      );
      setReaderOpen(false);
    } finally {
      setReaderLoading(false);
    }
  };

  const handleToggleRead = async () => {
    if (!activeSpaceId || !selectedEmail?.id) return;
    const nextRead = !selectedEmail.isRead;
    try {
      const { error: apiErr } = await patchSpacesBySpaceIdMailboxByEmailIdRead({
        path: { spaceId: activeSpaceId, emailId: selectedEmail.id },
        body: { isRead: nextRead },
      });
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("mailbox.errors.updateRead")),
          "error",
        );
        return;
      }
      setSelectedEmail((prev) => (prev ? { ...prev, isRead: nextRead } : prev));
      setEmails((prev) => {
        const next = prev.map((e) =>
          e.id === selectedEmail.id ? { ...e, isRead: nextRead } : e,
        );
        setUnreadMailboxCount(next.filter((e) => !e.isRead).length);
        return next;
      });
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("mailbox.errors.updateRead")),
        "error",
      );
    }
  };

  const handleLinkApplication = async (cvApplicationId: string) => {
    if (!activeSpaceId || !selectedEmail?.id) return;
    const targetId = cvApplicationId || null;
    try {
      const { data, error: apiErr } =
        await patchSpacesBySpaceIdMailboxByEmailIdLinkApplication({
          path: { spaceId: activeSpaceId, emailId: selectedEmail.id },
          body: { cvApplicationId: targetId },
        });
      if (apiErr || !data) {
        showToast(
          extractErrorMessage(apiErr, t("mailbox.errors.linkApplication")),
          "error",
        );
        return;
      }
      setSelectedEmail((prev) =>
        prev
          ? {
              ...prev,
              cvApplicationId: data.cvApplicationId,
              linkedEmployerName: data.linkedEmployerName,
              linkedJobTitle: data.linkedJobTitle,
            }
          : prev,
      );
      setEmails((prev) =>
        prev.map((e) => (e.id === data.id ? { ...e, ...data } : e)),
      );
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("mailbox.errors.linkApplication")),
        "error",
      );
    }
  };

  const handleDeleteEmail = async () => {
    if (!activeSpaceId || !selectedEmail?.id) return;
    const id = selectedEmail.id;
    try {
      const { error: apiErr } = await deleteSpacesBySpaceIdMailboxByEmailId({
        path: { spaceId: activeSpaceId, emailId: id },
      });
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("mailbox.errors.deleteEmail")),
          "error",
        );
        return;
      }
      setReaderOpen(false);
      setSelectedEmail(null);
      setEmails((prev) => {
        const next = prev.filter((e) => e.id !== id);
        setUnreadMailboxCount(next.filter((e) => !e.isRead).length);
        return next;
      });
    } catch (err) {
      showToast(
        extractErrorMessage(err, t("mailbox.errors.deleteEmail")),
        "error",
      );
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return emails.filter((mail) => {
      if (unreadOnly && mail.isRead) return false;
      if (!q) return true;
      return [
        mail.fromName,
        mail.fromAddress,
        mail.subject,
        mail.snippet,
        mail.linkedEmployerName,
      ]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [emails, search, unreadOnly]);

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
      {/* Forwarding Alias & IMAP Sync Card */}
      <Card variant="outlined">
        <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
          <Stack spacing={1}>
            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1,
              }}
            >
              <Chip
                size="small"
                color={imapEnabled ? "success" : "default"}
                label={
                  imapEnabled ? t("mailbox.imap.on") : t("mailbox.imap.disabled")
                }
              />
              <Button
                size="small"
                variant="outlined"
                startIcon={
                  syncing ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <SyncIcon />
                  )
                }
                disabled={syncing}
                onClick={() => void handleSync()}
                sx={{ minHeight: 32 }}
              >
                {t("mailbox.actions.syncNow")}
              </Button>
            </Stack>

            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {t("mailbox.forwarding.lead")}
                </Typography>
                <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                  {forwardingAddress || t("mailbox.forwarding.notConfigured")}
                </Typography>
              </Box>
              {forwardingAddress && (
                <IconButton
                  size="small"
                  onClick={() => void handleCopyAlias()}
                  aria-label={t("mailbox.actions.copyAlias")}
                >
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Search & Unread Filter */}
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <TextField
          placeholder={t("mailbox.search.placeholder")}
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
        <Chip
          label={t("mailbox.search.unread")}
          color={unreadOnly ? "primary" : "default"}
          variant={unreadOnly ? "filled" : "outlined"}
          onClick={() => setUnreadOnly((v) => !v)}
        />
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      {/* Emails List */}
      {loading && emails.length === 0 ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress />
        </Box>
      ) : filtered.length === 0 ? (
        <Card variant="outlined">
          <CardContent sx={{ p: 3, textAlign: "center" }}>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {unreadOnly
                ? t("mailbox.list.emptyUnread")
                : t("mailbox.list.empty")}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1}>
          {filtered.map((mail) => (
            <Card
              key={mail.id}
              variant="outlined"
              sx={{
                borderLeft: mail.isRead ? undefined : 4,
                borderLeftColor: mail.isRead ? undefined : "secondary.main",
              }}
            >
              <CardActionArea onClick={() => void handleOpenEmail(mail)}>
                <CardContent sx={{ p: 1.75 }}>
                  <Stack spacing={0.5}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        noWrap
                        sx={{ fontWeight: mail.isRead ? 500 : 700, flex: 1 }}
                      >
                        {mail.fromName || mail.fromAddress}
                      </Typography>
                      {mail.receivedAt && (
                        <Typography
                          variant="caption"
                          sx={{ color: "text.secondary", whiteSpace: "nowrap" }}
                        >
                          {new Date(mail.receivedAt).toLocaleDateString()}
                        </Typography>
                      )}
                    </Stack>

                    <Typography
                      variant="body2"
                      noWrap
                      sx={{ fontWeight: mail.isRead ? 400 : 700 }}
                    >
                      {mail.subject || "(No subject)"}
                    </Typography>

                    {mail.snippet && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "text.secondary",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {mail.snippet}
                      </Typography>
                    )}

                    {mail.linkedEmployerName && (
                      <Box sx={{ pt: 0.5 }}>
                        <Chip
                          size="small"
                          icon={<LinkIcon />}
                          label={mail.linkedEmployerName}
                          variant="outlined"
                        />
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Stack>
      )}

      {/* Fullscreen Email Reader Dialog */}
      <Dialog
        fullScreen
        open={readerOpen}
        onClose={() => setReaderOpen(false)}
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
            <IconButton edge="start" onClick={() => setReaderOpen(false)}>
              <CloseIcon />
            </IconButton>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ ml: 1, flex: 1, fontWeight: 700 }}
            >
              {selectedEmail?.subject || t("mailbox.reader.emailContentTitle")}
            </Typography>
            {selectedEmail && (
              <>
                <IconButton
                  onClick={() => void handleToggleRead()}
                  aria-label={
                    selectedEmail.isRead
                      ? t("mailbox.reader.markUnread")
                      : t("mailbox.reader.markRead")
                  }
                >
                  {selectedEmail.isRead ? (
                    <MarkEmailUnreadIcon fontSize="small" />
                  ) : (
                    <MarkEmailReadIcon fontSize="small" />
                  )}
                </IconButton>
                <IconButton
                  color="error"
                  onClick={() => void handleDeleteEmail()}
                  aria-label={t("mailbox.reader.delete")}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </>
            )}
          </Toolbar>
        </AppBar>

        {readerLoading || !selectedEmail ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box
            className="safe-bottom"
            sx={{ p: 2, maxWidth: 720, width: "100%", mx: "auto" }}
          >
            <Stack spacing={2}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.75 }}>
                  {selectedEmail.subject || "(No subject)"}
                </Typography>
                <Typography variant="body2">
                  <strong>{t("mailbox.reader.from")}:</strong>{" "}
                  {selectedEmail.fromName
                    ? `${selectedEmail.fromName} <${selectedEmail.fromAddress}>`
                    : selectedEmail.fromAddress}
                </Typography>
                {selectedEmail.toAddress && (
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    <strong>{t("mailbox.reader.to")}:</strong>{" "}
                    {selectedEmail.toAddress}
                  </Typography>
                )}
              </Box>

              {/* Link to CV Application */}
              <TextField
                select
                label={t("mailbox.reader.linkedApplication")}
                value={selectedEmail.cvApplicationId ?? ""}
                onChange={(e) => void handleLinkApplication(e.target.value)}
                fullWidth
              >
                <MenuItem value="">{t("mailbox.reader.noneUnlinked")}</MenuItem>
                {applications.map((app) => (
                  <MenuItem key={app.id} value={app.id ?? ""}>
                    {app.employerName} — {app.jobTitle}
                  </MenuItem>
                ))}
              </TextField>

              {selectedEmail.bodyHtml && selectedEmail.bodyText && (
                <Box>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => setShowPlainText((v) => !v)}
                  >
                    {showPlainText
                      ? t("mailbox.reader.emailContentTitle")
                      : t("mailbox.reader.plainText")}
                  </Button>
                </Box>
              )}

              <Divider />

              {selectedEmail.bodyHtml && !showPlainText ? (
                <Box
                  component="iframe"
                  title={t("mailbox.reader.emailContentTitle")}
                  srcDoc={selectedEmail.bodyHtml}
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                  sx={{
                    width: "100%",
                    minHeight: "60dvh",
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 2,
                    bgcolor: "#ffffff",
                  }}
                />
              ) : (
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                >
                  {selectedEmail.bodyText || t("mailbox.reader.emptyBody")}
                </Typography>
              )}
            </Stack>
          </Box>
        )}
      </Dialog>
    </Stack>
  );
};

export default MailboxPage;
