import { useEffect, useState } from "react";
import {
  Alert,
  AppBar,
  Avatar,
  Badge,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import WorkIcon from "@mui/icons-material/Work";
import MailIcon from "@mui/icons-material/Mail";
import PersonIcon from "@mui/icons-material/Person";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import GroupIcon from "@mui/icons-material/Group";
import CheckIcon from "@mui/icons-material/Check";
import FolderSharedIcon from "@mui/icons-material/FolderShared";
import WifiOffIcon from "@mui/icons-material/WifiOff";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import logoUrl from "../assets/logo.png";
import { useInstancesStore } from "../stores/instancesStore";
import { useSpaceStore } from "../stores/spaceStore";
import { useUiStore } from "../stores/uiStore";
import { getSpacesBySpaceIdMailbox } from "../api";
import { CreateSpaceDialog } from "../features/spaces/CreateSpaceDialog";
import { SpaceAccessSheet } from "../features/spaces/SpaceAccessSheet";

const TAB_ROUTES = ["/tracker", "/mailbox", "/profile", "/more"] as const;

export const MobileShell = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  const activeInstance = useInstancesStore((s) => s.getActiveInstance());
  const user = useInstancesStore((s) => s.user);
  const avatarCacheBust = useInstancesStore((s) => s.avatarCacheBust);
  const isOnline = useUiStore((s) => s.isOnline);
  const pendingShare = useUiStore((s) => s.pendingShare);

  const mySpaces = useSpaceStore((s) => s.mySpaces);
  const allSpaces = useSpaceStore((s) => s.allSpaces);
  const activeSpaceId = useSpaceStore((s) => s.activeSpaceId);
  const activeSpace = useSpaceStore((s) => s.getActiveSpace());
  const unreadMailboxCount = useSpaceStore((s) => s.unreadMailboxCount);
  const loadedForInstanceId = useSpaceStore((s) => s.loadedForInstanceId);
  const loadSpaces = useSpaceStore((s) => s.loadSpaces);
  const setActiveSpaceId = useSpaceStore((s) => s.setActiveSpaceId);
  const setUnreadMailboxCount = useSpaceStore((s) => s.setUnreadMailboxCount);

  const [spaceSheetOpen, setSpaceSheetOpen] = useState(false);
  const [createSpaceOpen, setCreateSpaceOpen] = useState(false);
  const [accessSheetOpen, setAccessSheetOpen] = useState(false);

  // Load spaces whenever instance/user changes
  useEffect(() => {
    if (!activeInstance || !user) return;
    if (loadedForInstanceId !== activeInstance.id) {
      void loadSpaces(activeInstance.id, Boolean(user.isOp));
    }
  }, [activeInstance, user, loadedForInstanceId, loadSpaces]);

  // Fetch unread mailbox badge for active space
  useEffect(() => {
    if (!activeSpaceId) return;
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await getSpacesBySpaceIdMailbox({
          path: { spaceId: activeSpaceId },
        });
        if (!cancelled && data && typeof data.unreadCount === "number") {
          setUnreadMailboxCount(data.unreadCount);
        }
      } catch {
        // Ignore badge error
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeSpaceId, setUnreadMailboxCount]);

  // Route incoming Android Web Share Target directly to Tracker
  useEffect(() => {
    if (pendingShare && !location.pathname.startsWith("/tracker")) {
      navigate("/tracker", { replace: true });
    }
  }, [pendingShare, location.pathname, navigate]);

  const currentTab = Math.max(
    0,
    TAB_ROUTES.findIndex((route) => location.pathname.startsWith(route)),
  );

  const avatarUrl =
    activeInstance && user?.id
      ? `${activeInstance.url}/Avatar/${user.id}?v=${avatarCacheBust}`
      : undefined;

  const extraOpSpaces = allSpaces.filter(
    (sp) => !mySpaces.some((mine) => mine.id === sp.id),
  );

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100dvh",
        bgcolor: "background.default",
      }}
    >
      {/* Top App Bar */}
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
        <Toolbar sx={{ minHeight: 58, px: 1.5, gap: 1 }}>
          <Avatar
            src={logoUrl}
            alt="HireMe!"
            variant="rounded"
            sx={{ width: 32, height: 32, borderRadius: 1.5 }}
          />

          <Button
            color="inherit"
            onClick={() => setSpaceSheetOpen(true)}
            endIcon={<KeyboardArrowDownIcon />}
            sx={{
              justifyContent: "flex-start",
              textAlign: "left",
              minWidth: 0,
              flex: 1,
              px: 1,
              py: 0.5,
              borderRadius: 2,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="subtitle2"
                noWrap
                sx={{ fontWeight: 700, lineHeight: 1.2 }}
              >
                {activeSpace?.name || t("mobile.spaces.selectSpace")}
              </Typography>
              <Typography
                variant="caption"
                noWrap
                sx={{
                  display: "block",
                  color: "text.secondary",
                  lineHeight: 1.15,
                }}
              >
                {activeInstance?.label}
              </Typography>
            </Box>
          </Button>

          {activeSpace && (
            <IconButton
              size="small"
              aria-label={t("mobile.spaces.manageAccess")}
              onClick={() => setAccessSheetOpen(true)}
            >
              <GroupIcon fontSize="small" />
            </IconButton>
          )}

          <IconButton
            size="small"
            onClick={() => navigate("/more")}
            aria-label={t("mobile.more.account")}
          >
            <Avatar
              src={avatarUrl}
              sx={{ width: 30, height: 30, fontSize: "0.85rem" }}
            >
              {(user?.username?.[0] ?? "U").toUpperCase()}
            </Avatar>
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Offline Banner */}
      {!isOnline && (
        <Alert
          severity="warning"
          icon={<WifiOffIcon fontSize="small" />}
          sx={{ borderRadius: 0, py: 0.25 }}
        >
          {t("mobile.more.offlineBanner")}
        </Alert>
      )}

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flex: 1,
          width: "100%",
          maxWidth: 720,
          mx: "auto",
          px: 1.75,
          pt: 1.75,
          pb: "calc(78px + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <Outlet />
      </Box>

      {/* Bottom Tab Navigation */}
      <Paper
        elevation={8}
        className="safe-bottom"
        sx={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: (theme) => theme.zIndex.appBar,
          borderTop: 1,
          borderColor: "divider",
          borderRadius: 0,
        }}
      >
        <BottomNavigation
          showLabels
          value={currentTab}
          onChange={(_, newIndex: number) => {
            navigate(TAB_ROUTES[newIndex]);
          }}
          sx={{ height: 62, bgcolor: "background.paper" }}
        >
          <BottomNavigationAction
            label={t("mobile.tabs.tracker")}
            icon={<WorkIcon />}
          />
          <BottomNavigationAction
            label={t("mobile.tabs.mailbox")}
            icon={
              <Badge
                badgeContent={unreadMailboxCount}
                color="secondary"
                max={99}
              >
                <MailIcon />
              </Badge>
            }
          />
          <BottomNavigationAction
            label={t("mobile.tabs.profile")}
            icon={<PersonIcon />}
          />
          <BottomNavigationAction
            label={t("mobile.tabs.more")}
            icon={<MoreHorizIcon />}
          />
        </BottomNavigation>
      </Paper>

      {/* Space Switcher Bottom Sheet */}
      <Drawer
        anchor="bottom"
        open={spaceSheetOpen}
        onClose={() => setSpaceSheetOpen(false)}
        slotProps={{
          paper: {
            sx: {
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              maxHeight: "80dvh",
              pb: "calc(16px + env(safe-area-inset-bottom, 0px))",
            },
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Box
            sx={{
              width: 36,
              height: 4,
              bgcolor: "divider",
              borderRadius: 2,
              mx: "auto",
              mb: 1.5,
            }}
          />
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {t("mobile.spaces.selectSpace")}
            </Typography>
            <Button
              size="small"
              variant="contained"
              startIcon={<AddCircleIcon />}
              onClick={() => {
                setSpaceSheetOpen(false);
                setCreateSpaceOpen(true);
              }}
            >
              {t("mobile.spaces.createSpace")}
            </Button>
          </Stack>
        </Box>

        <Divider />

        <List sx={{ overflowY: "auto", px: 1 }}>
          <Typography
            variant="caption"
            sx={{
              px: 1.5,
              py: 1,
              display: "block",
              color: "text.secondary",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            {t("mobile.spaces.mySpaces")} ({mySpaces.length})
          </Typography>
          {mySpaces.map((sp) => {
            const selected = sp.id === activeSpaceId;
            return (
              <ListItemButton
                key={sp.id}
                selected={selected}
                sx={{ borderRadius: 2, mb: 0.5 }}
                onClick={() => {
                  if (activeInstance && sp.id) {
                    setActiveSpaceId(activeInstance.id, sp.id);
                  }
                  setSpaceSheetOpen(false);
                }}
              >
                <ListItemIcon sx={{ minWidth: 38 }}>
                  <FolderSharedIcon
                    color={selected ? "primary" : "action"}
                    fontSize="small"
                  />
                </ListItemIcon>
                <ListItemText
                  primary={sp.name}
                  secondary={sp.fullName || sp.contactEmail || sp.ownerUsername}
                  slotProps={{
                    primary: { sx: { fontWeight: selected ? 700 : 500 } },
                  }}
                />
                {sp.currentUserRole && (
                  <Chip
                    size="small"
                    label={sp.currentUserRole}
                    variant="outlined"
                    sx={{ mr: 1 }}
                  />
                )}
                {selected && <CheckIcon color="primary" fontSize="small" />}
              </ListItemButton>
            );
          })}

          {user?.isOp && extraOpSpaces.length > 0 && (
            <>
              <Divider sx={{ my: 1 }} />
              <Typography
                variant="caption"
                sx={{
                  px: 1.5,
                  py: 1,
                  display: "block",
                  color: "text.secondary",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                {t("mobile.spaces.allSpaces")} ({extraOpSpaces.length})
              </Typography>
              {extraOpSpaces.map((sp) => {
                const selected = sp.id === activeSpaceId;
                return (
                  <ListItemButton
                    key={sp.id}
                    selected={selected}
                    sx={{ borderRadius: 2, mb: 0.5 }}
                    onClick={() => {
                      if (activeInstance && sp.id) {
                        setActiveSpaceId(activeInstance.id, sp.id);
                      }
                      setSpaceSheetOpen(false);
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 38 }}>
                      <FolderSharedIcon
                        color={selected ? "primary" : "action"}
                        fontSize="small"
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={sp.name}
                      secondary={sp.ownerUsername || sp.fullName}
                    />
                    {selected && <CheckIcon color="primary" fontSize="small" />}
                  </ListItemButton>
                );
              })}
            </>
          )}
        </List>
      </Drawer>

      {/* Create Space Dialog */}
      <CreateSpaceDialog
        open={createSpaceOpen}
        onClose={() => setCreateSpaceOpen(false)}
        onCreated={(newSpaceId) => {
          if (activeInstance && user) {
            setActiveSpaceId(activeInstance.id, newSpaceId);
            void loadSpaces(activeInstance.id, Boolean(user.isOp));
          }
          setCreateSpaceOpen(false);
        }}
      />

      {/* Space Access & Mods Sheet */}
      {activeSpace?.id && (
        <SpaceAccessSheet
          open={accessSheetOpen}
          spaceId={activeSpace.id}
          canDelete={Boolean(activeSpace.canDelete)}
          onClose={() => setAccessSheetOpen(false)}
          onSpaceDeleted={() => {
            setAccessSheetOpen(false);
            if (activeInstance && user) {
              setActiveSpaceId(activeInstance.id, null);
              void loadSpaces(activeInstance.id, Boolean(user.isOp));
            }
          }}
        />
      )}
    </Box>
  );
};

export default MobileShell;
