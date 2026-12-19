import { create } from "zustand";
import { getSpacesAll, getSpacesMy, type SpaceSummaryDto } from "../api";

const ACTIVE_SPACE_STORAGE_PREFIX = "hireme.mobile.space.";

const readStoredSpaceId = (instanceId: string): string | null => {
  try {
    return window.localStorage.getItem(
      `${ACTIVE_SPACE_STORAGE_PREFIX}${instanceId}`,
    );
  } catch {
    return null;
  }
};

const writeStoredSpaceId = (instanceId: string, spaceId: string | null) => {
  try {
    const key = `${ACTIVE_SPACE_STORAGE_PREFIX}${instanceId}`;
    if (spaceId) {
      window.localStorage.setItem(key, spaceId);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
};

interface SpaceState {
  mySpaces: SpaceSummaryDto[];
  allSpaces: SpaceSummaryDto[];
  activeSpaceId: string | null;
  unreadMailboxCount: number;
  loading: boolean;
  loadedForInstanceId: string | null;

  getActiveSpace: () => SpaceSummaryDto | null;
  loadSpaces: (instanceId: string, isOp: boolean) => Promise<void>;
  setActiveSpaceId: (instanceId: string, spaceId: string | null) => void;
  setUnreadMailboxCount: (count: number) => void;
  clearSpaces: () => void;
}

export const useSpaceStore = create<SpaceState>((set, get) => ({
  mySpaces: [],
  allSpaces: [],
  activeSpaceId: null,
  unreadMailboxCount: 0,
  loading: false,
  loadedForInstanceId: null,

  getActiveSpace: () => {
    const { mySpaces, allSpaces, activeSpaceId } = get();
    if (!activeSpaceId) return null;
    return (
      mySpaces.find((s) => s.id === activeSpaceId) ??
      allSpaces.find((s) => s.id === activeSpaceId) ??
      null
    );
  },

  loadSpaces: async (instanceId: string, isOp: boolean) => {
    set({ loading: true });
    try {
      const [myRes, allRes] = await Promise.all([
        getSpacesMy(),
        isOp ? getSpacesAll() : Promise.resolve({ data: undefined }),
      ]);

      const mySpaces = myRes.data ?? [];
      const allSpaces = allRes.data ?? [];
      const combined = [...mySpaces, ...allSpaces];

      const stored = readStoredSpaceId(instanceId);
      const current = get().activeSpaceId;

      let nextId: string | null = null;
      if (current && combined.some((s) => s.id === current)) {
        nextId = current;
      } else if (stored && combined.some((s) => s.id === stored)) {
        nextId = stored;
      } else {
        nextId = mySpaces[0]?.id ?? allSpaces[0]?.id ?? null;
      }

      writeStoredSpaceId(instanceId, nextId);
      set({
        mySpaces,
        allSpaces,
        activeSpaceId: nextId,
        loading: false,
        loadedForInstanceId: instanceId,
      });
    } catch {
      set({ loading: false });
    }
  },

  setActiveSpaceId: (instanceId: string, spaceId: string | null) => {
    writeStoredSpaceId(instanceId, spaceId);
    set({ activeSpaceId: spaceId, unreadMailboxCount: 0 });
  },

  setUnreadMailboxCount: (count: number) => set({ unreadMailboxCount: count }),

  clearSpaces: () =>
    set({
      mySpaces: [],
      allSpaces: [],
      activeSpaceId: null,
      unreadMailboxCount: 0,
      loading: false,
      loadedForInstanceId: null,
    }),
}));
