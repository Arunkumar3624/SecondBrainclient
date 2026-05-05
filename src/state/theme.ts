import { create } from "zustand";

type Theme = "light" | "dark";
type ThemeState = {
  theme: Theme;
  init: () => void;
  toggle: () => void;
};

const apply = (theme: Theme) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem("theme", theme);
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "light",
  init: () => {
    const saved = (localStorage.getItem("theme") as Theme | null) ?? "light";
    set({ theme: saved });
    apply(saved);
  },
  toggle: () => {
    const next: Theme = get().theme === "light" ? "dark" : "light";
    set({ theme: next });
    apply(next);
  }
}));
