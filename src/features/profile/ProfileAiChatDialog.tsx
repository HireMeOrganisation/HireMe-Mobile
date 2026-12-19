import { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import UndoIcon from "@mui/icons-material/Undo";
import SaveIcon from "@mui/icons-material/Save";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import { useTranslation } from "react-i18next";
import {
  postSpacesBySpaceIdAiChatEditProfile,
  type AiChatEditProfileResponse,
  type AiSlot,
  type ProfileChatTurnDto,
  type SpaceProfileData,
} from "../../api";
import { ChatMarkdown } from "../../components/ChatMarkdown";
import { extractErrorMessage } from "../../helpers/apiHelpers";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  didModifyData?: boolean;
  changesSummary?: string[];
  modelUsed?: string | null;
}

export interface LiveProfileSnapshot {
  name: string;
  fullName: string;
  description: string;
  contactEmail: string;
  profileData: SpaceProfileData;
  aiStyleGuidance: string;
}

interface ProfileAiChatDialogProps {
  open: boolean;
  spaceId: string;
  currentSnapshot: LiveProfileSnapshot;
  canUndo: boolean;
  hasUnsavedChanges: boolean;
  savingProfile: boolean;
  onClose: () => void;
  onApplyAiEdit: (response: AiChatEditProfileResponse) => void;
  onUndo: () => void;
  onSaveProfile: () => void;
}

export const ProfileAiChatDialog = ({
  open,
  spaceId,
  currentSnapshot,
  canUndo,
  hasUnsavedChanges,
  savingProfile,
  onClose,
  onApplyAiEdit,
  onUndo,
  onSaveProfile,
}: ProfileAiChatDialogProps) => {
  const { t } = useTranslation();

  const [modelSlot, setModelSlot] = useState<AiSlot>("Heavy");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const modelLabel =
    modelSlot === "Heavy"
      ? t("profile.aiChat.heavyModel")
      : t("profile.aiChat.workhorse");

  const quickPrompts = [
    t("profile.aiChat.quickPrompts.tightenSummary"),
    t("profile.aiChat.quickPrompts.reviewProfile"),
    t("profile.aiChat.quickPrompts.dedupeSkills"),
    t("profile.aiChat.quickPrompts.draftStyleGuidance"),
  ];

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    setInput("");
    setError(null);

    const userMsg: ChatMessage = {
      id: `u-${++seqRef.current}`,
      role: "user",
      content: text,
    };

    const history: ProfileChatTurnDto[] = messages.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      const { data, error: apiErr } =
        await postSpacesBySpaceIdAiChatEditProfile({
          path: { spaceId },
          body: {
            modelSlot,
            message: text,
            history,
            name: currentSnapshot.name,
            fullName: currentSnapshot.fullName,
            description: currentSnapshot.description,
            contactEmail: currentSnapshot.contactEmail,
            profileData: currentSnapshot.profileData,
            aiStyleGuidance: currentSnapshot.aiStyleGuidance,
          },
        });

      setSending(false);
      if (apiErr || !data) {
        setError(
          extractErrorMessage(
            apiErr,
            t("profile.aiChat.requestFailed", { model: modelLabel }),
          ),
        );
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a-${++seqRef.current}`,
        role: "assistant",
        content: data.reply || t("profile.aiChat.defaultReply"),
        didModifyData: Boolean(data.didModifyData),
        changesSummary: data.changesSummary ?? undefined,
        modelUsed: data.modelUsed,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (data.didModifyData) {
        onApplyAiEdit(data);
      }
    } catch (err) {
      setSending(false);
      setError(
        extractErrorMessage(
          err,
          t("profile.aiChat.requestFailed", { model: modelLabel }),
        ),
      );
    }
  };

  return (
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
        <Toolbar sx={{ gap: 0.75 }}>
          <IconButton edge="start" onClick={onClose}>
            <CloseIcon />
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
              {t("profile.aiChat.title")}
            </Typography>
          </Box>
          {canUndo && (
            <IconButton
              size="small"
              onClick={onUndo}
              aria-label={t("profile.aiChat.undoLastEdit")}
            >
              <UndoIcon fontSize="small" />
            </IconButton>
          )}
          {hasUnsavedChanges && (
            <Button
              size="small"
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={savingProfile}
              onClick={onSaveProfile}
              sx={{ minHeight: 34 }}
            >
              {t("common.actions.save")}
            </Button>
          )}
          {messages.length > 0 && (
            <IconButton
              size="small"
              onClick={() => setMessages([])}
              aria-label={t("profile.aiChat.clearChat")}
            >
              <DeleteSweepIcon fontSize="small" />
            </IconButton>
          )}
        </Toolbar>
        <Box sx={{ px: 2, pb: 1.25 }}>
          <ToggleButtonGroup
            value={modelSlot}
            exclusive
            fullWidth
            size="small"
            onChange={(_, v: AiSlot | null) => {
              if (v) setModelSlot(v);
            }}
            disabled={sending}
          >
            <ToggleButton value="Heavy">
              {t("profile.aiChat.heavyModel")}
            </ToggleButton>
            <ToggleButton value="Workhorse">
              {t("profile.aiChat.workhorse")}
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </AppBar>

      {/* Messages area */}
      <Box
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 2,
          bgcolor: "background.default",
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
        }}
      >
        {messages.length === 0 ? (
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {t("profile.aiChat.subtitle")}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>
              {t("profile.aiChat.suggestedPrompts")}
            </Typography>
            <Stack spacing={1}>
              {quickPrompts.map((prompt) => (
                <Paper
                  key={prompt}
                  variant="outlined"
                  onClick={() => void handleSend(prompt)}
                  sx={{
                    p: 1.5,
                    cursor: "pointer",
                    "&:active": { opacity: 0.7 },
                  }}
                >
                  <Typography variant="body2">{prompt}</Typography>
                </Paper>
              ))}
            </Stack>
          </Stack>
        ) : (
          messages.map((msg) => (
            <Paper
              key={msg.id}
              variant="outlined"
              sx={{
                p: 1.5,
                alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                maxWidth: msg.role === "user" ? "85%" : "96%",
                bgcolor:
                  msg.role === "user" ? "primary.main" : "background.paper",
                color:
                  msg.role === "user" ? "primary.contrastText" : "text.primary",
              }}
            >
              {msg.role === "user" ? (
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                  {msg.content}
                </Typography>
              ) : (
                <Stack spacing={1}>
                  <ChatMarkdown content={msg.content} />
                  {msg.didModifyData && (
                    <Box>
                      <Divider sx={{ my: 0.75 }} />
                      <Chip
                        size="small"
                        color="success"
                        label={t("profile.aiChat.changesApplied")}
                        sx={{ mb: msg.changesSummary?.length ? 0.75 : 0 }}
                      />
                      {msg.changesSummary?.map((item, idx) => (
                        <Typography
                          key={idx}
                          variant="caption"
                          sx={{ display: "block", color: "text.secondary" }}
                        >
                          • {item}
                        </Typography>
                      ))}
                    </Box>
                  )}
                </Stack>
              )}
            </Paper>
          ))
        )}

        {sending && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", py: 1 }}
          >
            <CircularProgress size={16} />
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              {t("profile.aiChat.analyzing", { model: modelLabel })}
            </Typography>
          </Stack>
        )}

        {error && <Alert severity="error">{error}</Alert>}

        <div ref={bottomRef} />
      </Box>

      {/* Composer */}
      <Paper
        elevation={4}
        className="safe-bottom"
        sx={{
          p: 1.5,
          borderTop: 1,
          borderColor: "divider",
          borderRadius: 0,
          bgcolor: "background.paper",
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-end" }}>
          <TextField
            placeholder={t("profile.aiChat.inputPlaceholder", {
              model: modelLabel,
            })}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            multiline
            maxRows={4}
            fullWidth
            disabled={sending}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
          />
          <IconButton
            color="primary"
            disabled={sending || !input.trim()}
            onClick={() => void handleSend()}
          >
            <SendIcon />
          </IconButton>
        </Stack>
      </Paper>
    </Dialog>
  );
};

export default ProfileAiChatDialog;
