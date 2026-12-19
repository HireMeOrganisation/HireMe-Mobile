import { Alert, Button, Snackbar } from "@mui/material";
import { useRegisterSW } from "virtual:pwa-register/react";
import { useTranslation } from "react-i18next";

export const PwaUpdatePrompt = () => {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  return (
    <Snackbar
      open={needRefresh}
      anchorOrigin={{ vertical: "top", horizontal: "center" }}
      sx={{ mt: "env(safe-area-inset-top, 0px)" }}
    >
      <Alert
        severity="info"
        variant="filled"
        onClose={() => setNeedRefresh(false)}
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => void updateServiceWorker(true)}
            sx={{ minHeight: 30 }}
          >
            {t("mobile.more.reloadNow")}
          </Button>
        }
      >
        {t("mobile.more.updateAvailable")}
      </Alert>
    </Snackbar>
  );
};

export default PwaUpdatePrompt;
