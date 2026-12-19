export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "de", label: "German", nativeLabel: "Deutsch" },
  { code: "pl", label: "Polish", nativeLabel: "Polski" },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const FALLBACK_LANGUAGE: SupportedLanguage = "en";
export const LANGUAGE_STORAGE_KEY = "hireme.mobile.language";

export const isSupportedLanguage = (
  value: string | null | undefined,
): value is SupportedLanguage =>
  SUPPORTED_LANGUAGES.some((language) => language.code === value);

export const toSupportedLanguage = (
  value: string | null | undefined,
): SupportedLanguage | null => {
  if (!value?.trim()) return null;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return isSupportedLanguage(base) ? base : null;
};

export const normalizeLanguage = (
  value: string | null | undefined,
): SupportedLanguage => toSupportedLanguage(value) ?? FALLBACK_LANGUAGE;

export const getStoredLanguage = (): SupportedLanguage | null => {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isSupportedLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
};

export const setStoredLanguage = (language: SupportedLanguage): void => {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage errors in private mode.
  }
};

export const detectLanguage = (): SupportedLanguage => {
  const stored = getStoredLanguage();
  if (stored) return stored;

  if (typeof navigator !== "undefined") {
    const candidates = navigator.languages?.length
      ? navigator.languages
      : [navigator.language];
    for (const candidate of candidates) {
      const base = candidate?.toLowerCase().split(/[-_]/)[0];
      if (isSupportedLanguage(base)) return base;
    }
  }

  return FALLBACK_LANGUAGE;
};
