import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ChatIcon from "@mui/icons-material/Chat";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import { useTranslation } from "react-i18next";
import {
  deleteSpacesBySpaceIdPhoto,
  getSpacesBySpaceId,
  postSpacesBySpaceIdPhoto,
  putSpacesBySpaceIdData,
  type AiAssistProfileResponse,
  type AiChatEditProfileResponse,
  type AiSlot,
  type CertificationItem,
  type EducationItem,
  type LanguageItem,
  type ProjectItem,
  type SpaceDetailDto,
  type SpaceProfileData,
  type WorkExperienceItem,
} from "../../api";
import { useSpaceStore } from "../../stores/spaceStore";
import { useInstancesStore } from "../../stores/instancesStore";
import { useUiStore } from "../../stores/uiStore";
import {
  extractErrorMessage,
  fetchAuthenticatedBlob,
} from "../../helpers/apiHelpers";
import { EmptySpaceState } from "../spaces/EmptySpaceState";
import { ProfileAiImportDialog } from "./ProfileAiImportDialog";
import {
  ProfileAiChatDialog,
  type LiveProfileSnapshot,
} from "./ProfileAiChatDialog";

const emptyProfile = (): SpaceProfileData => ({
  headline: "",
  phone: "",
  phones: [],
  location: "",
  website: "",
  linkedIn: "",
  gitHub: "",
  summary: "",
  experience: [],
  education: [],
  skills: [],
  projects: [],
  languages: [],
  certifications: [],
  additionalNotes: "",
});

const normalizeProfileData = (raw?: SpaceProfileData): SpaceProfileData => {
  const base = emptyProfile();
  if (!raw) return base;
  const phones =
    raw.phones && raw.phones.length > 0
      ? raw.phones
      : raw.phone
        ? [raw.phone]
        : [];
  return {
    ...base,
    ...raw,
    phones,
    experience: raw.experience ?? [],
    education: raw.education ?? [],
    skills: raw.skills ?? [],
    projects: raw.projects ?? [],
    languages: raw.languages ?? [],
    certifications: raw.certifications ?? [],
  };
};

export const ProfilePage = () => {
  const { t } = useTranslation();
  const activeSpaceId = useSpaceStore((s) => s.activeSpaceId);
  const loadingSpaces = useSpaceStore((s) => s.loading);
  const activeInstance = useInstancesStore((s) => s.getActiveInstance());
  const user = useInstancesStore((s) => s.user);
  const loadSpaces = useSpaceStore((s) => s.loadSpaces);
  const enableDirectAiChat =
    useInstancesStore((s) => s.publicSettings?.enableDirectAiProfileChat) ??
    false;
  const showToast = useUiStore((s) => s.showToast);

  const [subTab, setSubTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<SpaceDetailDto | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [fullName, setFullName] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [aiStyleGuidance, setAiStyleGuidance] = useState("");
  const [profileData, setProfileData] = useState<SpaceProfileData>(emptyProfile);
  const [dirty, setDirty] = useState(false);

  // Inputs for chips
  const [phoneDraft, setPhoneDraft] = useState("");
  const [skillDraft, setSkillDraft] = useState("");

  // Candidate photo (Bearer-authenticated blob)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // AI Import & AI Chat dialogs
  const [importOpen, setImportOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<LiveProfileSnapshot | null>(
    null,
  );

  const loadPhotoBlob = useCallback(async (spaceId: string, hasPhoto: boolean) => {
    setPhotoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (!hasPhoto) return;
    try {
      const { blob } = await fetchAuthenticatedBlob(`/Spaces/${spaceId}/Photo`);
      setPhotoUrl(URL.createObjectURL(blob));
    } catch {
      // Photo missing or unreadable
    }
  }, []);

  const loadSpaceDetail = useCallback(async () => {
    if (!activeSpaceId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: apiErr } = await getSpacesBySpaceId({
        path: { spaceId: activeSpaceId },
      });
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("profile.feedback.loadError")));
        return;
      }
      setDetail(data);
      setName(data.name ?? "");
      setFullName(data.fullName ?? "");
      setDescription(data.description ?? "");
      setContactEmail(data.contactEmail ?? "");
      setAiStyleGuidance(data.aiStyleGuidance ?? "");
      setProfileData(normalizeProfileData(data.profileData));
      setDirty(false);
      setUndoSnapshot(null);
      void loadPhotoBlob(activeSpaceId, Boolean(data.hasPhoto));
    } catch (err) {
      setError(extractErrorMessage(err, t("profile.feedback.loadError")));
    } finally {
      setLoading(false);
    }
  }, [activeSpaceId, loadPhotoBlob, t]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (!cancelled) await loadSpaceDetail();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadSpaceDetail]);

  const updateProfileField = <K extends keyof SpaceProfileData>(
    key: K,
    value: SpaceProfileData[K],
  ) => {
    setProfileData((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!activeSpaceId) return;
    setSaving(true);
    setError(null);
    try {
      const phones = profileData.phones ?? [];
      const { data, error: apiErr } = await putSpacesBySpaceIdData({
        path: { spaceId: activeSpaceId },
        body: {
          name: name.trim(),
          fullName: fullName.trim(),
          description: description.trim() || null,
          contactEmail: contactEmail.trim() || null,
          aiStyleGuidance: aiStyleGuidance.trim() || null,
          profileData: {
            ...profileData,
            phone: phones[0] ?? null,
            phones,
          },
        },
      });
      setSaving(false);
      if (apiErr || !data) {
        setError(extractErrorMessage(apiErr, t("profile.feedback.saveError")));
        return;
      }
      setDetail(data);
      setDirty(false);
      showToast(t("profile.feedback.saved"), "success");
      if (activeInstance && user) {
        void loadSpaces(activeInstance.id, Boolean(user.isOp));
      }
    } catch (err) {
      setSaving(false);
      setError(extractErrorMessage(err, t("profile.feedback.saveError")));
    }
  };

  const handleUploadPhoto = async (file: File) => {
    if (!activeSpaceId) return;
    setUploadingPhoto(true);
    try {
      const { error: apiErr } = await postSpacesBySpaceIdPhoto({
        path: { spaceId: activeSpaceId },
        body: { file },
      });
      setUploadingPhoto(false);
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("profile.feedback.photoUploadFailed")),
          "error",
        );
        return;
      }
      showToast(t("profile.feedback.photoUploaded"), "success");
      void loadPhotoBlob(activeSpaceId, true);
    } catch (err) {
      setUploadingPhoto(false);
      showToast(
        extractErrorMessage(err, t("profile.feedback.photoUploadFailed")),
        "error",
      );
    }
  };

  const handleDeletePhoto = async () => {
    if (!activeSpaceId) return;
    setUploadingPhoto(true);
    try {
      const { error: apiErr } = await deleteSpacesBySpaceIdPhoto({
        path: { spaceId: activeSpaceId },
      });
      setUploadingPhoto(false);
      if (apiErr) {
        showToast(
          extractErrorMessage(apiErr, t("profile.feedback.photoRemoveFailed")),
          "error",
        );
        return;
      }
      void loadPhotoBlob(activeSpaceId, false);
      showToast(t("profile.feedback.photoRemoved"), "success");
    } catch (err) {
      setUploadingPhoto(false);
      showToast(
        extractErrorMessage(err, t("profile.feedback.photoRemoveFailed")),
        "error",
      );
    }
  };

  const handleAiImported = (
    res: AiAssistProfileResponse,
    fileCount: number,
    model: AiSlot,
  ) => {
    setImportOpen(false);
    if (res.profileData) {
      setProfileData(normalizeProfileData(res.profileData));
      setDirty(true);
    }
    if (res.aiStyleGuidance) {
      setAiStyleGuidance(res.aiStyleGuidance);
      setDirty(true);
    }
    const modelName =
      model === "Heavy"
        ? t("profile.aiChat.heavyModel")
        : t("profile.aiChat.workhorse");
    showToast(
      fileCount > 0
        ? t("profile.feedback.aiSuccessWithFiles", {
            count: fileCount,
            model: modelName,
            save: t("common.actions.save"),
          })
        : t("profile.feedback.aiSuccess", {
            model: modelName,
            save: t("common.actions.save"),
          }),
      "success",
    );
  };

  const handleApplyAiChatEdit = (res: AiChatEditProfileResponse) => {
    setUndoSnapshot({
      name,
      fullName,
      description,
      contactEmail,
      profileData: structuredClone(profileData),
      aiStyleGuidance,
    });
    if (typeof res.name === "string") setName(res.name);
    if (typeof res.fullName === "string") setFullName(res.fullName);
    if (typeof res.description === "string") setDescription(res.description);
    if (typeof res.contactEmail === "string") setContactEmail(res.contactEmail);
    if (typeof res.aiStyleGuidance === "string")
      setAiStyleGuidance(res.aiStyleGuidance);
    if (res.profileData) setProfileData(normalizeProfileData(res.profileData));
    setDirty(true);
  };

  const handleUndoAiEdit = () => {
    if (!undoSnapshot) return;
    setName(undoSnapshot.name);
    setFullName(undoSnapshot.fullName);
    setDescription(undoSnapshot.description);
    setContactEmail(undoSnapshot.contactEmail);
    setProfileData(undoSnapshot.profileData);
    setAiStyleGuidance(undoSnapshot.aiStyleGuidance);
    setUndoSnapshot(null);
    showToast(t("profile.aiChat.reverted"), "info");
  };

  const addSkillsFromDraft = () => {
    const incoming = skillDraft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!incoming.length) return;
    const existing = profileData.skills ?? [];
    const merged = Array.from(new Set([...existing, ...incoming]));
    updateProfileField("skills", merged);
    setSkillDraft("");
  };

  const addPhoneFromDraft = () => {
    const p = phoneDraft.trim();
    if (!p) return;
    const existing = profileData.phones ?? [];
    if (!existing.includes(p)) {
      updateProfileField("phones", [...existing, p]);
    }
    setPhoneDraft("");
  };

  if (loadingSpaces || (loading && !detail)) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!activeSpaceId) {
    return <EmptySpaceState />;
  }

  const experience = profileData.experience ?? [];
  const education = profileData.education ?? [];
  const certifications = profileData.certifications ?? [];
  const skills = profileData.skills ?? [];
  const projects = profileData.projects ?? [];
  const languages = profileData.languages ?? [];
  const phones = profileData.phones ?? [];

  return (
    <Stack spacing={1.75}>
      {/* Action Header */}
      <Stack direction="row" spacing={1}>
        <Button
          variant="outlined"
          fullWidth
          startIcon={<AutoAwesomeIcon />}
          onClick={() => setImportOpen(true)}
        >
          {t("mobile.profile.aiImport")}
        </Button>
        {enableDirectAiChat && (
          <Button
            variant="contained"
            color="secondary"
            fullWidth
            startIcon={<ChatIcon />}
            onClick={() => setChatOpen(true)}
          >
            {t("mobile.profile.aiChat")}
          </Button>
        )}
      </Stack>

      {/* Unsaved Changes Sticky Bar */}
      {dirty && (
        <Paper
          variant="outlined"
          sx={{
            p: 1.25,
            borderColor: "warning.main",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {t("mobile.profile.unsavedChanges")}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              onClick={() => void loadSpaceDetail()}
              disabled={saving}
              sx={{ minHeight: 32 }}
            >
              {t("mobile.profile.discard")}
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={
                saving ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <SaveIcon />
                )
              }
              disabled={saving}
              onClick={() => void handleSave()}
              sx={{ minHeight: 32 }}
            >
              {t("mobile.profile.saveProfile")}
            </Button>
          </Stack>
        </Paper>
      )}

      {error && <Alert severity="error">{error}</Alert>}

      {/* Section Tabs */}
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Tabs
          value={subTab}
          onChange={(_, v: number) => setSubTab(v)}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label={t("profile.tabs.basics")} />
          <Tab
            label={t("profile.tabs.experience", { count: experience.length })}
          />
          <Tab
            label={t("profile.tabs.education", {
              count: education.length + certifications.length,
            })}
          />
          <Tab
            label={t("profile.tabs.skills", {
              count: skills.length + projects.length + languages.length,
            })}
          />
          <Tab label={t("profile.tabs.aiStyle")} />
        </Tabs>
      </Paper>

      {/* TAB 0: BASICS */}
      {subTab === 0 && (
        <Stack spacing={2}>
          {/* Candidate Photo */}
          <Card variant="outlined">
            <CardContent sx={{ p: 2 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
                <Avatar
                  src={photoUrl ?? undefined}
                  sx={{ width: 64, height: 64 }}
                >
                  {(fullName[0] || "C").toUpperCase()}
                </Avatar>
                <Stack spacing={0.75} sx={{ flex: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {t("mobile.profile.candidatePhoto")}
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={
                        uploadingPhoto ? (
                          <CircularProgress size={14} />
                        ) : (
                          <PhotoCameraIcon />
                        )
                      }
                      disabled={uploadingPhoto}
                      onClick={() => photoInputRef.current?.click()}
                      sx={{ minHeight: 34 }}
                    >
                      {t("mobile.profile.uploadPhoto")}
                    </Button>
                    {photoUrl && (
                      <Button
                        size="small"
                        color="error"
                        disabled={uploadingPhoto}
                        onClick={() => void handleDeletePhoto()}
                        sx={{ minHeight: 34 }}
                      >
                        {t("common.actions.remove")}
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Stack>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadPhoto(file);
                  e.target.value = "";
                }}
              />
            </CardContent>
          </Card>

          <Card variant="outlined">
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={1.75}>
                <TextField
                  label={t("profile.basics.identity.spaceName")}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setDirty(true);
                  }}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.identity.fullName")}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setDirty(true);
                  }}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.contact.headline")}
                  value={profileData.headline ?? ""}
                  onChange={(e) => updateProfileField("headline", e.target.value)}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.identity.contactEmail")}
                  type="email"
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    setDirty(true);
                  }}
                  fullWidth
                />

                {detail?.forwardingAddress && (
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between",
                      p: 1.25,
                      borderRadius: 2,
                      bgcolor: "action.hover",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        sx={{ color: "text.secondary" }}
                      >
                        {t("profile.basics.identity.forwardingAddress")}
                      </Typography>
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{ fontWeight: 600 }}
                      >
                        {detail.forwardingAddress}
                      </Typography>
                    </Box>
                    <IconButton
                      size="small"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            detail.forwardingAddress!,
                          );
                          showToast(
                            t("common.feedback.copiedToClipboard"),
                            "success",
                          );
                        } catch {
                          showToast(t("common.feedback.copyFailed"), "error");
                        }
                      }}
                    >
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                )}

                {/* Multiple Phone Numbers */}
                <Box>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label={t("profile.basics.contact.phoneLabel")}
                      placeholder={t("profile.basics.contact.phonePlaceholder")}
                      value={phoneDraft}
                      onChange={(e) => setPhoneDraft(e.target.value)}
                      fullWidth
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addPhoneFromDraft();
                        }
                      }}
                    />
                    <Button variant="outlined" onClick={addPhoneFromDraft}>
                      {t("common.actions.add")}
                    </Button>
                  </Stack>
                  {phones.length > 0 && (
                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{ flexWrap: "wrap", gap: 0.75, mt: 1 }}
                    >
                      {phones.map((ph, idx) => (
                        <Chip
                          key={`${ph}-${idx}`}
                          label={ph}
                          onDelete={() =>
                            updateProfileField(
                              "phones",
                              phones.filter((_, i) => i !== idx),
                            )
                          }
                        />
                      ))}
                    </Stack>
                  )}
                </Box>

                <TextField
                  label={t("profile.basics.contact.location")}
                  value={profileData.location ?? ""}
                  onChange={(e) => updateProfileField("location", e.target.value)}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.contact.website")}
                  value={profileData.website ?? ""}
                  onChange={(e) => updateProfileField("website", e.target.value)}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.contact.linkedIn")}
                  value={profileData.linkedIn ?? ""}
                  onChange={(e) => updateProfileField("linkedIn", e.target.value)}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.contact.gitHub")}
                  value={profileData.gitHub ?? ""}
                  onChange={(e) => updateProfileField("gitHub", e.target.value)}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.contact.summary")}
                  value={profileData.summary ?? ""}
                  onChange={(e) => updateProfileField("summary", e.target.value)}
                  multiline
                  minRows={4}
                  fullWidth
                />
                <TextField
                  label={t("profile.basics.identity.description")}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setDirty(true);
                  }}
                  multiline
                  minRows={2}
                  fullWidth
                />
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* TAB 1: WORK EXPERIENCE */}
      {subTab === 1 && (
        <Stack spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => {
              const next: WorkExperienceItem[] = [
                {
                  company: "",
                  role: "",
                  location: "",
                  startDate: "",
                  endDate: "",
                  isCurrent: false,
                  description: "",
                  highlights: [],
                },
                ...experience,
              ];
              updateProfileField("experience", next);
            }}
          >
            {t("profile.experience.add")}
          </Button>

          {experience.map((item, idx) => (
            <Card key={idx} variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {item.role || item.company
                        ? t("profile.experience.itemTitle", {
                            role:
                              item.role || t("profile.experience.roleFallback"),
                            company:
                              item.company ||
                              t("profile.experience.companyFallback"),
                          })
                        : t("profile.experience.positionItem", {
                            index: idx + 1,
                          })}
                    </Typography>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() =>
                        updateProfileField(
                          "experience",
                          experience.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>

                  <TextField
                    label={t("profile.experience.fields.company")}
                    value={item.company ?? ""}
                    onChange={(e) => {
                      const next = experience.map((it, i) =>
                        i === idx ? { ...it, company: e.target.value } : it,
                      );
                      updateProfileField("experience", next);
                    }}
                    fullWidth
                  />
                  <TextField
                    label={t("profile.experience.fields.role")}
                    value={item.role ?? ""}
                    onChange={(e) => {
                      const next = experience.map((it, i) =>
                        i === idx ? { ...it, role: e.target.value } : it,
                      );
                      updateProfileField("experience", next);
                    }}
                    fullWidth
                  />
                  <TextField
                    label={t("profile.experience.fields.location")}
                    value={item.location ?? ""}
                    onChange={(e) => {
                      const next = experience.map((it, i) =>
                        i === idx ? { ...it, location: e.target.value } : it,
                      );
                      updateProfileField("experience", next);
                    }}
                    fullWidth
                  />
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label={t("profile.experience.fields.startDate")}
                      value={item.startDate ?? ""}
                      onChange={(e) => {
                        const next = experience.map((it, i) =>
                          i === idx ? { ...it, startDate: e.target.value } : it,
                        );
                        updateProfileField("experience", next);
                      }}
                      fullWidth
                    />
                    <TextField
                      label={t("profile.experience.fields.endDate")}
                      value={item.endDate ?? ""}
                      disabled={Boolean(item.isCurrent)}
                      onChange={(e) => {
                        const next = experience.map((it, i) =>
                          i === idx ? { ...it, endDate: e.target.value } : it,
                        );
                        updateProfileField("experience", next);
                      }}
                      fullWidth
                    />
                  </Stack>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={Boolean(item.isCurrent)}
                        onChange={(e) => {
                          const next = experience.map((it, i) =>
                            i === idx
                              ? { ...it, isCurrent: e.target.checked }
                              : it,
                          );
                          updateProfileField("experience", next);
                        }}
                      />
                    }
                    label={t("profile.experience.fields.currentRole")}
                  />
                  <TextField
                    label={t("profile.experience.fields.overview")}
                    value={item.description ?? ""}
                    onChange={(e) => {
                      const next = experience.map((it, i) =>
                        i === idx ? { ...it, description: e.target.value } : it,
                      );
                      updateProfileField("experience", next);
                    }}
                    multiline
                    minRows={2}
                    fullWidth
                  />
                  <TextField
                    label={t("profile.experience.fields.highlights")}
                    value={(item.highlights ?? []).join("\n")}
                    onChange={(e) => {
                      const bullets = e.target.value
                        .split("\n")
                        .map((l) => l.trimEnd());
                      const next = experience.map((it, i) =>
                        i === idx ? { ...it, highlights: bullets } : it,
                      );
                      updateProfileField("experience", next);
                    }}
                    multiline
                    minRows={3}
                    fullWidth
                  />
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* TAB 2: EDUCATION & CERTIFICATIONS */}
      {subTab === 2 && (
        <Stack spacing={2}>
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {t("profile.education.title")}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => {
                const next: EducationItem[] = [
                  ...education,
                  {
                    institution: "",
                    degree: "",
                    fieldOfStudy: "",
                    startDate: "",
                    endDate: "",
                    details: "",
                  },
                ];
                updateProfileField("education", next);
              }}
            >
              {t("profile.education.add")}
            </Button>
          </Stack>

          {education.map((edu, idx) => (
            <Card key={idx} variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.25}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {edu.institution ||
                        t("profile.education.item", { index: idx + 1 })}
                    </Typography>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() =>
                        updateProfileField(
                          "education",
                          education.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                  <TextField
                    label={t("profile.education.fields.institution")}
                    value={edu.institution ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "education",
                        education.map((it, i) =>
                          i === idx
                            ? { ...it, institution: e.target.value }
                            : it,
                        ),
                      )
                    }
                    fullWidth
                  />
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label={t("profile.education.fields.degree")}
                      value={edu.degree ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "education",
                          education.map((it, i) =>
                            i === idx ? { ...it, degree: e.target.value } : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                    <TextField
                      label={t("profile.education.fields.fieldOfStudy")}
                      value={edu.fieldOfStudy ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "education",
                          education.map((it, i) =>
                            i === idx
                              ? { ...it, fieldOfStudy: e.target.value }
                              : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label={t("profile.education.fields.startDate")}
                      value={edu.startDate ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "education",
                          education.map((it, i) =>
                            i === idx
                              ? { ...it, startDate: e.target.value }
                              : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                    <TextField
                      label={t("profile.education.fields.endDate")}
                      value={edu.endDate ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "education",
                          education.map((it, i) =>
                            i === idx ? { ...it, endDate: e.target.value } : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                  </Stack>
                  <TextField
                    label={t("profile.education.fields.details")}
                    value={edu.details ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "education",
                        education.map((it, i) =>
                          i === idx ? { ...it, details: e.target.value } : it,
                        ),
                      )
                    }
                    multiline
                    minRows={2}
                    fullWidth
                  />
                </Stack>
              </CardContent>
            </Card>
          ))}

          <Divider />

          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {t("profile.certifications.title")}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => {
                const next: CertificationItem[] = [
                  ...certifications,
                  { name: "", issuer: "", date: "" },
                ];
                updateProfileField("certifications", next);
              }}
            >
              {t("profile.certifications.add")}
            </Button>
          </Stack>

          {certifications.map((cert, idx) => (
            <Card key={idx} variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.25}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center" }}
                  >
                    <TextField
                      label={t("profile.certifications.fields.name")}
                      value={cert.name ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "certifications",
                          certifications.map((it, i) =>
                            i === idx ? { ...it, name: e.target.value } : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() =>
                        updateProfileField(
                          "certifications",
                          certifications.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      label={t("profile.certifications.fields.issuer")}
                      value={cert.issuer ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "certifications",
                          certifications.map((it, i) =>
                            i === idx ? { ...it, issuer: e.target.value } : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                    <TextField
                      label={t("profile.certifications.fields.date")}
                      value={cert.date ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "certifications",
                          certifications.map((it, i) =>
                            i === idx ? { ...it, date: e.target.value } : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* TAB 3: SKILLS, PROJECTS & LANGUAGES */}
      {subTab === 3 && (
        <Stack spacing={2}>
          {/* Skills */}
          <Card variant="outlined">
            <CardContent sx={{ p: 2 }}>
              <Stack spacing={1.25}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {t("profile.skills.title")}
                </Typography>
                <Stack direction="row" spacing={1}>
                  <TextField
                    placeholder={t("profile.skills.placeholder")}
                    value={skillDraft}
                    onChange={(e) => setSkillDraft(e.target.value)}
                    fullWidth
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkillsFromDraft();
                      }
                    }}
                  />
                  <Button variant="outlined" onClick={addSkillsFromDraft}>
                    {t("common.actions.add")}
                  </Button>
                </Stack>
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ flexWrap: "wrap", gap: 0.75 }}
                >
                  {skills.map((skill, idx) => (
                    <Chip
                      key={`${skill}-${idx}`}
                      label={skill}
                      onDelete={() =>
                        updateProfileField(
                          "skills",
                          skills.filter((_, i) => i !== idx),
                        )
                      }
                    />
                  ))}
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          {/* Projects */}
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {t("profile.projects.title")}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => {
                const next: ProjectItem[] = [
                  ...projects,
                  { name: "", url: "", technologies: "", description: "" },
                ];
                updateProfileField("projects", next);
              }}
            >
              {t("profile.projects.add")}
            </Button>
          </Stack>

          {projects.map((proj, idx) => (
            <Card key={idx} variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.25}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center" }}
                  >
                    <TextField
                      label={t("profile.projects.fields.name")}
                      value={proj.name ?? ""}
                      onChange={(e) =>
                        updateProfileField(
                          "projects",
                          projects.map((it, i) =>
                            i === idx ? { ...it, name: e.target.value } : it,
                          ),
                        )
                      }
                      fullWidth
                    />
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() =>
                        updateProfileField(
                          "projects",
                          projects.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                  <TextField
                    label={t("profile.projects.fields.url")}
                    value={proj.url ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "projects",
                        projects.map((it, i) =>
                          i === idx ? { ...it, url: e.target.value } : it,
                        ),
                      )
                    }
                    fullWidth
                  />
                  <TextField
                    label={t("profile.projects.fields.technologies")}
                    value={proj.technologies ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "projects",
                        projects.map((it, i) =>
                          i === idx
                            ? { ...it, technologies: e.target.value }
                            : it,
                        ),
                      )
                    }
                    fullWidth
                  />
                  <TextField
                    label={t("profile.projects.fields.description")}
                    value={proj.description ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "projects",
                        projects.map((it, i) =>
                          i === idx
                            ? { ...it, description: e.target.value }
                            : it,
                        ),
                      )
                    }
                    multiline
                    minRows={2}
                    fullWidth
                  />
                </Stack>
              </CardContent>
            </Card>
          ))}

          {/* Languages */}
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {t("profile.languages.title")}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => {
                const next: LanguageItem[] = [
                  ...languages,
                  { name: "", proficiency: "" },
                ];
                updateProfileField("languages", next);
              }}
            >
              {t("profile.languages.add")}
            </Button>
          </Stack>

          {languages.map((lang, idx) => (
            <Card key={idx} variant="outlined">
              <CardContent sx={{ p: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <TextField
                    label={t("common.language")}
                    value={lang.name ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "languages",
                        languages.map((it, i) =>
                          i === idx ? { ...it, name: e.target.value } : it,
                        ),
                      )
                    }
                    fullWidth
                  />
                  <TextField
                    label={t("profile.languages.proficiency")}
                    value={lang.proficiency ?? ""}
                    onChange={(e) =>
                      updateProfileField(
                        "languages",
                        languages.map((it, i) =>
                          i === idx
                            ? { ...it, proficiency: e.target.value }
                            : it,
                        ),
                      )
                    }
                    fullWidth
                  />
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() =>
                      updateProfileField(
                        "languages",
                        languages.filter((_, i) => i !== idx),
                      )
                    }
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* TAB 4: AI STYLE & NOTES */}
      {subTab === 4 && (
        <Card variant="outlined">
          <CardContent sx={{ p: 2 }}>
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {t("profile.aiStyle.description")}
              </Typography>
              <TextField
                label={t("profile.aiStyle.guidance")}
                placeholder={t("profile.aiStyle.guidancePlaceholder")}
                value={aiStyleGuidance}
                onChange={(e) => {
                  setAiStyleGuidance(e.target.value);
                  setDirty(true);
                }}
                multiline
                minRows={4}
                fullWidth
              />
              <TextField
                label={t("profile.aiStyle.notes")}
                placeholder={t("profile.aiStyle.notesPlaceholder")}
                value={profileData.additionalNotes ?? ""}
                onChange={(e) =>
                  updateProfileField("additionalNotes", e.target.value)
                }
                multiline
                minRows={5}
                fullWidth
              />
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Bottom Save Button */}
      <Button
        variant="contained"
        size="large"
        fullWidth
        startIcon={
          saving ? (
            <CircularProgress size={18} color="inherit" />
          ) : (
            <SaveIcon />
          )
        }
        disabled={saving || !dirty}
        onClick={() => void handleSave()}
      >
        {t("profile.actions.saveProfileData")}
      </Button>

      {/* AI Import Dialog */}
      <ProfileAiImportDialog
        open={importOpen}
        spaceId={activeSpaceId}
        onClose={() => setImportOpen(false)}
        onParsed={handleAiImported}
      />

      {/* AI Chat Dialog */}
      <ProfileAiChatDialog
        open={chatOpen}
        spaceId={activeSpaceId}
        currentSnapshot={{
          name,
          fullName,
          description,
          contactEmail,
          profileData,
          aiStyleGuidance,
        }}
        canUndo={Boolean(undoSnapshot)}
        hasUnsavedChanges={dirty}
        savingProfile={saving}
        onClose={() => setChatOpen(false)}
        onApplyAiEdit={handleApplyAiChatEdit}
        onUndo={handleUndoAiEdit}
        onSaveProfile={() => void handleSave()}
      />
    </Stack>
  );
};

export default ProfilePage;
