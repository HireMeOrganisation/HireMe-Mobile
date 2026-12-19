import { useState } from "react";
import { Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import AddIcon from "@mui/icons-material/Add";
import { useTranslation } from "react-i18next";
import { CreateSpaceDialog } from "./CreateSpaceDialog";
import { useInstancesStore } from "../../stores/instancesStore";
import { useSpaceStore } from "../../stores/spaceStore";

export const EmptySpaceState = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const activeInstance = useInstancesStore((s) => s.getActiveInstance());
  const user = useInstancesStore((s) => s.user);
  const setActiveSpaceId = useSpaceStore((s) => s.setActiveSpaceId);
  const loadSpaces = useSpaceStore((s) => s.loadSpaces);

  return (
    <Box sx={{ py: 4 }}>
      <Card variant="outlined">
        <CardContent sx={{ p: 3, textAlign: "center" }}>
          <Stack spacing={1.5} sx={{ alignItems: "center" }}>
            <FolderOpenIcon sx={{ fontSize: 48, color: "text.secondary" }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {t("mobile.spaces.noSpacesTitle")}
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {t("mobile.spaces.noSpacesBody")}
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setOpen(true)}
            >
              {t("spaces.list.createSpace")}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <CreateSpaceDialog
        open={open}
        onClose={() => setOpen(false)}
        onCreated={(id) => {
          if (activeInstance && user) {
            setActiveSpaceId(activeInstance.id, id);
            void loadSpaces(activeInstance.id, Boolean(user.isOp));
          }
          setOpen(false);
        }}
      />
    </Box>
  );
};

export default EmptySpaceState;
