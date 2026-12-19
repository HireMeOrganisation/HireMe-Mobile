import axios from "axios";
import { client } from "../api/client.gen";
import type { ProblemDetails, PublicSettingsResponse } from "../api";

export const normalizeServerUrl = (raw: string): string => {
  let trimmed = raw.trim();
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  return trimmed.replace(/\/+$/, "");
};

export const isValidHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const isMixedContentBlocked = (serverUrl: string): boolean => {
  if (typeof window === "undefined") return false;
  return (
    window.location.protocol === "https:" &&
    serverUrl.toLowerCase().startsWith("http://")
  );
};

export const getHostLabel = (serverUrl: string): string => {
  try {
    return new URL(serverUrl).host;
  } catch {
    return serverUrl;
  }
};

export type ProbeErrorKind =
  | "invalidUrl"
  | "mixedContent"
  | "corsOrUnreachable"
  | "notHireMe"
  | "unhealthy";

export type ProbeResult =
  | {
      ok: true;
      normalizedUrl: string;
      publicSettings: PublicSettingsResponse;
    }
  | {
      ok: false;
      normalizedUrl: string;
      errorKind: ProbeErrorKind;
    };

/**
 * Probes any existing HireMe-Backend instance via anonymous /healthz and
 * /Auth/GetPublicSettings endpoints without requiring any backend changes.
 */
export const probeHireMeInstance = async (
  rawUrl: string,
): Promise<ProbeResult> => {
  const normalizedUrl = normalizeServerUrl(rawUrl);

  if (!normalizedUrl || !isValidHttpUrl(normalizedUrl)) {
    return { ok: false, normalizedUrl, errorKind: "invalidUrl" };
  }

  if (isMixedContentBlocked(normalizedUrl)) {
    return { ok: false, normalizedUrl, errorKind: "mixedContent" };
  }

  try {
    // 1. Check /Auth/GetPublicSettings (works on every HireMe-Backend version)
    const settingsRes = await axios.get<PublicSettingsResponse>(
      `${normalizedUrl}/Auth/GetPublicSettings`,
      { timeout: 10000 },
    );

    const data = settingsRes.data;
    if (
      !data ||
      typeof data !== "object" ||
      typeof data.enableUserLogin !== "boolean"
    ) {
      return { ok: false, normalizedUrl, errorKind: "notHireMe" };
    }

    // 2. Best-effort check /healthz (optional on older dev builds, enforced if 503)
    try {
      const healthRes = await axios.get<{ status?: string }>(
        `${normalizedUrl}/healthz`,
        {
          timeout: 6000,
          validateStatus: () => true,
        },
      );
      if (healthRes.status === 503) {
        return { ok: false, normalizedUrl, errorKind: "unhealthy" };
      }
    } catch {
      // Ignore if /healthz isn't exposed on an older backend
    }

    return {
      ok: true,
      normalizedUrl,
      publicSettings: data,
    };
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      return { ok: false, normalizedUrl, errorKind: "notHireMe" };
    }
    return { ok: false, normalizedUrl, errorKind: "corsOrUnreachable" };
  }
};

export const extractErrorMessage = (
  error: unknown,
  fallback = "An unexpected error occurred.",
): string => {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const obj = error as Record<string, unknown>;
    if (obj.errors && typeof obj.errors === "object") {
      const messages = Object.values(obj.errors as Record<string, unknown>)
        .flatMap((v) => (Array.isArray(v) ? v : [v]))
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0);
      if (messages.length > 0) return messages.join(" ");
    }
    if (typeof obj.detail === "string" && obj.detail.trim()) return obj.detail;
    if (typeof obj.message === "string" && obj.message.trim())
      return obj.message;
    if (typeof obj.title === "string" && obj.title.trim()) return obj.title;
    if (obj.response && typeof obj.response === "object") {
      const resp = obj.response as { data?: ProblemDetails | string };
      if (typeof resp.data === "string" && resp.data.trim()) return resp.data;
      if (resp.data && typeof resp.data === "object") {
        if (resp.data.detail) return resp.data.detail;
        if (resp.data.title) return resp.data.title;
      }
    }
  }
  return fallback;
};

/**
 * Fetches binary endpoints that require Bearer authentication
 * (e.g. /Spaces/{id}/Photo, /Spaces/{id}/CvTracker/{appId}/Cvs/{cvId}/Download).
 */
export const fetchAuthenticatedBlob = async (
  path: string,
): Promise<{ blob: Blob; contentDisposition?: string }> => {
  const response = await client.instance.get<Blob>(path, {
    responseType: "blob",
  });
  return {
    blob: response.data,
    contentDisposition: response.headers["content-disposition"] as
      | string
      | undefined,
  };
};

export const parseFilenameFromHeader = (
  header: string | undefined,
  fallback: string,
): string => {
  if (!header) return fallback;
  const utf8Match = /filename\*=UTF-8''([^;\n]+)/i.exec(header);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const plainMatch = /filename="?([^";\n]+)"?/i.exec(header);
  return plainMatch?.[1] || fallback;
};

/**
 * Triggers native mobile Share Sheet for PDFs when available (iOS Safari / Android Chrome),
 * otherwise falls back to standard blob download.
 */
export const shareOrDownloadPdf = async (
  blob: Blob,
  fileName: string,
  preferShare = true,
): Promise<"shared" | "downloaded"> => {
  const safeName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
  const pdfFile = new File([blob], safeName, { type: "application/pdf" });

  if (
    preferShare &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [pdfFile] })
  ) {
    try {
      await navigator.share({
        title: safeName,
        files: [pdfFile],
      });
      return "shared";
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") {
        return "shared";
      }
      // Fall through to direct download on unsupported share error
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  return "downloaded";
};

export type IncomingSharePayload = {
  title?: string;
  text?: string;
  url?: string;
};

/**
 * Reads and clears Web Share Target parameters from window.location.search.
 */
export const consumeIncomingShareParams = (): IncomingSharePayload | null => {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const title = params.get("share_title")?.trim() || undefined;
  const text = params.get("share_text")?.trim() || undefined;
  let url = params.get("share_url")?.trim() || undefined;

  // Android often puts the shared URL inside share_text instead of share_url
  if (!url && text) {
    const match = /https?:\/\/[^\s]+/i.exec(text);
    if (match) {
      url = match[0];
    }
  }

  if (!title && !text && !url) return null;

  params.delete("share_title");
  params.delete("share_text");
  params.delete("share_url");
  const nextSearch = params.toString();
  const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
  window.history.replaceState({}, "", nextUrl);

  return { title, text, url };
};

export const isSameOriginAsInstance = (instanceUrl: string): boolean => {
  if (typeof window === "undefined") return false;
  try {
    return new URL(instanceUrl).origin === window.location.origin;
  } catch {
    return false;
  }
};
