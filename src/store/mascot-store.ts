import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type MascotColorTheme =
  | "classic-blue"
  | "electric-lime"
  | "emerald"
  | "sunset-peach"
  | "amethyst"
  | "solar-amber"
  | "hot-coral"
  | "titanium";

export type MascotExpression =
  | "joy"
  | "wink"
  | "shades"
  | "zen"
  | "fire"
  | "scholar";

export interface MascotThemeConfig {
  name: MascotColorTheme;
  label: string;
  previewColor: string;
  glowColor: string;
  stops: [string, string, string, string, string];
}

export const MASCOT_COLOR_THEMES: Record<MascotColorTheme, MascotThemeConfig> = {
  "classic-blue": {
    name: "classic-blue",
    label: "Sunlit Sky",
    previewColor: "#67C7E4",
    glowColor: "rgba(103, 199, 228, 0.35)",
    stops: ["#B8E6F4", "#8BD5EC", "#67C7E4", "#46AACA", "#2D7F9C"],
  },
  "electric-lime": {
    name: "electric-lime",
    label: "Pistachio",
    previewColor: "#C8DF83",
    glowColor: "rgba(200, 223, 131, 0.35)",
    stops: ["#EBF5C8", "#D9EA9F", "#C8DF83", "#A4BF57", "#748C32"],
  },
  emerald: {
    name: "emerald",
    label: "Soft Mint",
    previewColor: "#8FD1A2",
    glowColor: "rgba(143, 209, 162, 0.35)",
    stops: ["#CBEFD5", "#ADE0BB", "#8FD1A2", "#65AF7B", "#3F8254"],
  },
  "sunset-peach": {
    name: "sunset-peach",
    label: "Warm Butter",
    previewColor: "#F3D87B",
    glowColor: "rgba(243, 216, 123, 0.35)",
    stops: ["#FCF0C4", "#F7E49E", "#F3D87B", "#D9B94E", "#A68928"],
  },
  amethyst: {
    name: "amethyst",
    label: "Lavender",
    previewColor: "#C5B4E3",
    glowColor: "rgba(197, 180, 227, 0.35)",
    stops: ["#E8E0F5", "#D6C9EC", "#C5B4E3", "#9F88C7", "#755F9D"],
  },
  "solar-amber": {
    name: "solar-amber",
    label: "Marigold Gold",
    previewColor: "#E6BA62",
    glowColor: "rgba(230, 186, 98, 0.35)",
    stops: ["#F6E2B3", "#EECE88", "#E6BA62", "#C99636", "#966B1A"],
  },
  "hot-coral": {
    name: "hot-coral",
    label: "Warm Coral",
    previewColor: "#F2A79A",
    glowColor: "rgba(242, 167, 154, 0.35)",
    stops: ["#FAD9D3", "#F6C0B6", "#F2A79A", "#D97F70", "#AD5547"],
  },
  titanium: {
    name: "titanium",
    label: "Warm Stone",
    previewColor: "#D8D2C8",
    glowColor: "rgba(216, 210, 200, 0.35)",
    stops: ["#F5F2EC", "#E8E3DA", "#D8D2C8", "#B5AEA2", "#878074"],
  },
};

export interface MascotExpressionOption {
  id: MascotExpression;
  label: string;
  emoji: string;
  description: string;
}

export const MASCOT_EXPRESSIONS: MascotExpressionOption[] = [
  { id: "joy", label: "Joy", emoji: "😊", description: "Cheerful & energetic companion" },
  { id: "wink", label: "Wink", emoji: "😉", description: "Playful & witty co-pilot" },
  { id: "shades", label: "Shades", emoji: "😎", description: "Effortlessly cool hacker mode" },
  { id: "zen", label: "Zen", emoji: "😌", description: "Calm, grounded mindfulness" },
  { id: "fire", label: "Fire", emoji: "🔥", description: "Relentless discipline & streak power" },
  { id: "scholar", label: "Scholar", emoji: "🧐", description: "Deep work focus & sharp intellect" },
];

interface MascotState {
  colorTheme: MascotColorTheme;
  expression: MascotExpression;
  customName: string;
  setColorTheme: (colorTheme: MascotColorTheme) => void;
  setExpression: (expression: MascotExpression) => void;
  setCustomName: (customName: string) => void;
  resetMascot: () => void;
}

// One-time client-side migration ensuring existing users have classic-blue default
if (typeof window !== "undefined") {
  try {
    const migrated = localStorage.getItem("invictus_mascot_blue_v2");
    if (!migrated) {
      localStorage.setItem("invictus_mascot_blue_v2", "true");
      const raw = localStorage.getItem("invictus_mascot_config");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.state) {
          parsed.state.colorTheme = "classic-blue";
          localStorage.setItem("invictus_mascot_config", JSON.stringify(parsed));
        }
      }
    }
  } catch {}
}

export const useMascotStore = create<MascotState>()(
  persist(
    (set) => ({
      colorTheme: "classic-blue",
      expression: "joy",
      customName: "Strobi",
      setColorTheme: (colorTheme) => set({ colorTheme }),
      setExpression: (expression) => set({ expression }),
      setCustomName: (customName) => set({ customName }),
      resetMascot: () =>
        set({
          colorTheme: "classic-blue",
          expression: "joy",
          customName: "Strobi",
        }),
    }),
    {
      name: "invictus_mascot_config",
      version: 2,
      migrate: (persistedState: any, version: number) => {
        const state = (persistedState || {}) as Partial<MascotState>;
        // Migration to v2: enforce classic-blue as default for existing users
        if (!version || version < 2) {
          return {
            ...state,
            colorTheme: "classic-blue",
            expression: state.expression || "joy",
            customName: state.customName || "Strobi",
          };
        }
        return state as MascotState;
      },
      storage: createJSONStorage(() => {
        if (typeof window !== "undefined" && window.localStorage) {
          return window.localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
    }
  )
);
