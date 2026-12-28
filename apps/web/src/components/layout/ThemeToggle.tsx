"use client";

import { Moon, Sun } from "lucide-react";
import { useLayoutEffect, useSyncExternalStore } from "react";

const THEME_STORAGE_KEY = "femxo-theme";
const THEME_CHANGE_EVENT = "femxo-theme-change";

/** The saved choice, or null when there is none or storage is blocked (then the OS setting decides). */
function savedTheme() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function applyTheme(isDark: boolean) {
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

function subscribeToTheme(onStoreChange: () => void) {
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemThemeChange = (event: MediaQueryListEvent) => {
    if (savedTheme() !== null) return;

    applyTheme(event.matches);
    onStoreChange();
  };
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;

    const isDark =
      event.key === THEME_STORAGE_KEY && event.newValue !== null
        ? event.newValue === "dark"
        : systemTheme.matches;
    applyTheme(isDark);
    onStoreChange();
  };

  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorageChange);
  systemTheme.addEventListener("change", handleSystemThemeChange);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorageChange);
    systemTheme.removeEventListener("change", handleSystemThemeChange);
  };
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerThemeSnapshot() {
  return false;
}

/** Whether dark mode is on; follows the toggle, other tabs and the OS setting. */
export function useIsDarkTheme() {
  return useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
}

/** Flips light/dark and remembers the choice (shared by the site and the admin panel). */
export function toggleTheme() {
  const nextIsDark = !document.documentElement.classList.contains("dark");
  applyTheme(nextIsDark);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextIsDark ? "dark" : "light");
  } catch {
    // Storage is blocked: the choice lasts for this visit.
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/**
 * Sets the theme before first paint. The server's HTML carries a runnable script; in the browser React can't run
 * scripts (and warns about them), so there it is inert text and the effect restores the theme instead, for when
 * React rebuilds <html> and drops the class (a missing product, for example).
 */
export function ThemeScript({ nonce, script }: { nonce?: string; script: string }) {
  useLayoutEffect(() => {
    const saved = savedTheme();
    applyTheme(saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);

  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}

export function ThemeToggle() {
  const isDark = useIsDarkTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-pressed={isDark}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="flex size-10 shrink-0 items-center justify-center cursor-pointer rounded-lg text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {/* The theme class picks the icon, so it is right from the first paint, before React knows the theme. */}
      <Sun aria-hidden="true" className="hidden size-[18px] dark:block" />
      <Moon aria-hidden="true" className="size-[18px] dark:hidden" />
    </button>
  );
}
