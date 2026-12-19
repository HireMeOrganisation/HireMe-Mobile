import { create } from "zustand";
import { client } from "../api/client.gen";
import {
  getAuthGetPublicSettings,
  getAuthInfo,
  type PublicSettingsResponse,
  type UserDto,
} from "../api";
import {
  getHostLabel,
  normalizeServerUrl,
  probeHireMeInstance,
  type ProbeResult,
} from "../helpers/apiHelpers";

export interface SavedInstance {
  id: string;
  url: string;
  label: string;
  token: string | null;
  username: string | null;
  email: string | null;
  userId: string | null;
  isOp: boolean;
  lastUsedAt: string;
}

const STORAGE_KEY = "hireme.mobile.instances.v1";

interface PersistedState {
  instances: SavedInstance[];
  activeInstanceId: string | null;
}

const buildDefaultPersisted = (): PersistedState => {
  const defaultUrl = normalizeServerUrl(
    import.meta.env.VITE_DEFAULT_SERVER_URL ?? "",
  );
  if (!defaultUrl) {
    return { instances: [], activeInstanceId: null };
  }
  const defaultLabel =
    (import.meta.env.VITE_DEFAULT_SERVER_LABEL ?? "").trim() ||
    getHostLabel(defaultUrl);
  const instance: SavedInstance = {
    id: "default-server",
    url: defaultUrl,
    label: defaultLabel,
    token: null,
    username: null,
    email: null,
    userId: null,
    isOp: false,
    lastUsedAt: new Date().toISOString(),
  };
  return { instances: [instance], activeInstanceId: instance.id };
};

const loadPersisted = (): PersistedState => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultPersisted();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const instances = Array.isArray(parsed.instances) ? parsed.instances : [];
    if (instances.length === 0) return buildDefaultPersisted();
    const activeInstanceId =
      typeof parsed.activeInstanceId === "string" &&
      instances.some((i) => i.id === parsed.activeInstanceId)
        ? parsed.activeInstanceId
        : (instances[0]?.id ?? null);
    return { instances, activeInstanceId };
  } catch {
    return buildDefaultPersisted();
  }
};

const savePersisted = (state: PersistedState) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private-mode storage errors
  }
};

export type SessionStatus =
  | "idle"
  | "checking"
  | "authenticated"
  | "unauthenticated";

interface InstancesState {
  instances: SavedInstance[];
  activeInstanceId: string | null;
  publicSettings: PublicSettingsResponse | null;
  user: UserDto | null;
  sessionStatus: SessionStatus;
  sessionNotice: string | null;
  avatarCacheBust: number;

  getActiveInstance: () => SavedInstance | null;
  connectInstance: (rawUrl: string, customLabel?: string) => Promise<ProbeResult>;
  selectInstance: (instanceId: string) => Promise<void>;
  removeInstance: (instanceId: string) => void;
  setTokenAndAuthenticate: (token: string) => Promise<boolean>;
  hydrateSession: () => Promise<void>;
  refreshPublicSettings: () => Promise<void>;
  bumpAvatarCacheBust: () => void;
  logout: (notice?: string) => void;
  clearSessionNotice: () => void;
}

const initial = loadPersisted();

const applyClientBaseUrl = (
  instances: SavedInstance[],
  activeInstanceId: string | null,
) => {
  const active = instances.find((i) => i.id === activeInstanceId) ?? null;
  client.setConfig({
    baseURL: active?.url ?? "",
  });
};

applyClientBaseUrl(initial.instances, initial.activeInstanceId);

let interceptorRegistered = false;
export const ensureAuthInterceptor = () => {
  if (interceptorRegistered) return;
  interceptorRegistered = true;

  client.instance.interceptors.request.use((config) => {
    const active = useInstancesStore.getState().getActiveInstance();
    if (active?.url && !config.baseURL) {
      config.baseURL = active.url;
    }
    if (active?.token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${active.token}`;
    }
    return config;
  });
};

export const useInstancesStore = create<InstancesState>((set, get) => ({
  instances: initial.instances,
  activeInstanceId: initial.activeInstanceId,
  publicSettings: null,
  user: null,
  sessionStatus: initial.activeInstanceId ? "checking" : "idle",
  sessionNotice: null,
  avatarCacheBust: Date.now(),

  getActiveInstance: () => {
    const { instances, activeInstanceId } = get();
    return instances.find((i) => i.id === activeInstanceId) ?? null;
  },

  connectInstance: async (rawUrl: string, customLabel?: string) => {
    const probe = await probeHireMeInstance(rawUrl);
    if (!probe.ok) return probe;

    const normalized = normalizeServerUrl(probe.normalizedUrl);
    const { instances } = get();
    const existing = instances.find(
      (i) => i.url.toLowerCase() === normalized.toLowerCase(),
    );

    const now = new Date().toISOString();
    let updatedInstances: SavedInstance[];
    let nextActiveId: string;

    if (existing) {
      nextActiveId = existing.id;
      updatedInstances = instances.map((i) =>
        i.id === existing.id
          ? {
              ...i,
              label: customLabel?.trim() || i.label,
              lastUsedAt: now,
            }
          : i,
      );
    } else {
      nextActiveId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const created: SavedInstance = {
        id: nextActiveId,
        url: normalized,
        label: customLabel?.trim() || getHostLabel(normalized),
        token: null,
        username: null,
        email: null,
        userId: null,
        isOp: false,
        lastUsedAt: now,
      };
      updatedInstances = [created, ...instances];
    }

    applyClientBaseUrl(updatedInstances, nextActiveId);
    savePersisted({ instances: updatedInstances, activeInstanceId: nextActiveId });

    set({
      instances: updatedInstances,
      activeInstanceId: nextActiveId,
      publicSettings: probe.publicSettings,
      user: null,
      sessionNotice: null,
    });

    await get().hydrateSession();
    return probe;
  },

  selectInstance: async (instanceId: string) => {
    const { instances } = get();
    const target = instances.find((i) => i.id === instanceId);
    if (!target) return;

    const now = new Date().toISOString();
    const updatedInstances = instances.map((i) =>
      i.id === instanceId ? { ...i, lastUsedAt: now } : i,
    );

    applyClientBaseUrl(updatedInstances, instanceId);
    savePersisted({ instances: updatedInstances, activeInstanceId: instanceId });

    set({
      instances: updatedInstances,
      activeInstanceId: instanceId,
      publicSettings: null,
      user: null,
      sessionStatus: "checking",
      sessionNotice: null,
    });

    await get().hydrateSession();
  },

  removeInstance: (instanceId: string) => {
    const { instances, activeInstanceId } = get();
    const filtered = instances.filter((i) => i.id !== instanceId);
    const nextActiveId =
      activeInstanceId === instanceId
        ? (filtered[0]?.id ?? null)
        : activeInstanceId;

    applyClientBaseUrl(filtered, nextActiveId);
    savePersisted({ instances: filtered, activeInstanceId: nextActiveId });

    set({
      instances: filtered,
      activeInstanceId: nextActiveId,
      ...(activeInstanceId === instanceId
        ? {
            publicSettings: null,
            user: null,
            sessionStatus: nextActiveId ? "checking" : "idle",
          }
        : {}),
    });

    if (activeInstanceId === instanceId && nextActiveId) {
      void get().hydrateSession();
    }
  },

  setTokenAndAuthenticate: async (token: string) => {
    const { instances, activeInstanceId } = get();
    if (!activeInstanceId) return false;

    const updatedInstances = instances.map((i) =>
      i.id === activeInstanceId
        ? { ...i, token, lastUsedAt: new Date().toISOString() }
        : i,
    );
    savePersisted({ instances: updatedInstances, activeInstanceId });
    set({
      instances: updatedInstances,
      sessionStatus: "checking",
      sessionNotice: null,
    });

    await get().hydrateSession();
    return get().sessionStatus === "authenticated";
  },

  refreshPublicSettings: async () => {
    const active = get().getActiveInstance();
    if (!active) return;
    applyClientBaseUrl(get().instances, active.id);
    const { data } = await getAuthGetPublicSettings();
    if (data) {
      set({ publicSettings: data });
    }
  },

  hydrateSession: async () => {
    const active = get().getActiveInstance();
    if (!active) {
      set({ sessionStatus: "idle", user: null, publicSettings: null });
      return;
    }

    applyClientBaseUrl(get().instances, active.id);
    set({ sessionStatus: "checking" });

    // Load public settings in parallel (don't fail hard if already loaded)
    try {
      const { data: settings } = await getAuthGetPublicSettings();
      if (settings) {
        set({ publicSettings: settings });
      }
    } catch {
      // Handled gracefully
    }

    if (!active.token) {
      set({ user: null, sessionStatus: "unauthenticated" });
      return;
    }

    try {
      const { data, error } = await getAuthInfo();
      if (data) {
        const updatedInstances = get().instances.map((i) =>
          i.id === active.id
            ? {
                ...i,
                username: data.username ?? null,
                email: data.email ?? null,
                userId: data.id ?? null,
                isOp: Boolean(data.isOp),
              }
            : i,
        );
        savePersisted({
          instances: updatedInstances,
          activeInstanceId: active.id,
        });
        set({
          instances: updatedInstances,
          user: data,
          sessionStatus: "authenticated",
        });
        return;
      }

      if (error) {
        // Clear expired/invalid token
        const updatedInstances = get().instances.map((i) =>
          i.id === active.id ? { ...i, token: null } : i,
        );
        savePersisted({
          instances: updatedInstances,
          activeInstanceId: active.id,
        });
        set({
          instances: updatedInstances,
          user: null,
          sessionStatus: "unauthenticated",
        });
      }
    } catch {
      set({ user: null, sessionStatus: "unauthenticated" });
    }
  },

  bumpAvatarCacheBust: () => set({ avatarCacheBust: Date.now() }),

  logout: (notice?: string) => {
    const { instances, activeInstanceId } = get();
    if (!activeInstanceId) return;
    const updatedInstances = instances.map((i) =>
      i.id === activeInstanceId
        ? {
            ...i,
            token: null,
            username: null,
            email: null,
            userId: null,
            isOp: false,
          }
        : i,
    );
    savePersisted({ instances: updatedInstances, activeInstanceId });
    set({
      instances: updatedInstances,
      user: null,
      sessionStatus: "unauthenticated",
      sessionNotice: notice ?? null,
    });
  },

  clearSessionNotice: () => set({ sessionNotice: null }),
}));
