import { createTheme, type ThemeOptions } from "@mui/material/styles";
import type { Localization } from "@mui/material/locale";

const sharedComponents: ThemeOptions["components"] = {
  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: 12,
        textTransform: "none",
        fontWeight: 600,
        minHeight: 42,
      },
    },
  },
  MuiCard: {
    defaultProps: {
      elevation: 0,
    },
    styleOverrides: {
      root: {
        borderRadius: 16,
      },
    },
  },
  MuiPaper: {
    styleOverrides: {
      rounded: {
        borderRadius: 16,
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        borderRadius: 10,
        fontWeight: 500,
      },
    },
  },
  MuiTextField: {
    defaultProps: {
      size: "small",
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: 12,
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        borderRadius: 20,
      },
      paperFullScreen: {
        borderRadius: 0,
      },
    },
  },
  MuiBottomNavigationAction: {
    styleOverrides: {
      root: {
        minWidth: 64,
        paddingTop: 6,
      },
    },
  },
};

export const buildTheme = (mode: "light" | "dark", locale?: Localization) =>
  createTheme(
    mode === "dark"
      ? {
          palette: {
            mode: "dark",
            primary: {
              main: "#9AA3E6",
              light: "#C3C9F2",
              dark: "#6C76C4",
              contrastText: "#0E1120",
            },
            secondary: {
              main: "#AD9B54",
              light: "#D2C8A1",
              dark: "#7E6C26",
              contrastText: "#FAFAFA",
            },
            background: {
              default: "#0E1120",
              paper: "#1A1D2B",
            },
            text: {
              primary: "#EBEBEF",
              secondary: "#8F909F",
            },
            divider: "#252735",
          },
          shape: { borderRadius: 14 },
          components: sharedComponents,
        }
      : {
          palette: {
            mode: "light",
            primary: {
              main: "#1E275C",
              light: "#717698",
              dark: "#13193A",
              contrastText: "#FAFAFA",
            },
            secondary: {
              main: "#9B842E",
              light: "#C0B17B",
              dark: "#62531D",
              contrastText: "#FAFAFA",
            },
            background: {
              default: "#EDEEF2",
              paper: "#FFFFFF",
            },
            text: {
              primary: "#0B0C13",
              secondary: "#676876",
            },
            divider: "#D5D8E4",
          },
          shape: { borderRadius: 14 },
          components: sharedComponents,
        },
    ...(locale ? [locale] : []),
  );
