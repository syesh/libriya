"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY = "color-scheme";
const listeners = new Set();

function emitThemeChange() {
  for (const listener of listeners) {
    listener();
  }
}

function readStoredPreference() {
  if (typeof window === "undefined") return "system";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
    // ignore storage errors
  }
  return "system";
}

function applyMetaColorScheme(preference) {
  if (typeof document === "undefined") return;
  let meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  meta.content = preference === "system" ? "light dark" : preference;
}

function subscribePreference(callback) {
  listeners.add(callback);
  const onStorage = (e) => {
    if (e.key === STORAGE_KEY) {
      applyMetaColorScheme(readStoredPreference());
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function subscribeSystemDark(callback) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemDarkSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const preference = useSyncExternalStore(
    subscribePreference,
    readStoredPreference,
    () => "system"
  );

  const systemIsDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    () => false
  );

  const resolvedTheme =
    preference === "system" ? (systemIsDark ? "dark" : "light") : preference;

  useEffect(() => {
    applyMetaColorScheme(preference);
  }, [preference]);

  const setPreference = useCallback((nextPref) => {
    try {
      if (nextPref === "system") {
        localStorage.removeItem(STORAGE_KEY);
      } else if (nextPref === "light" || nextPref === "dark") {
        localStorage.setItem(STORAGE_KEY, nextPref);
      }
    } catch {
      // ignore storage errors
    }
    applyMetaColorScheme(nextPref);
    emitThemeChange();
  }, []);

  /**
   * Smart two-state toggle per Modern Web Guidance:
   * flips the currently rendered scheme, and removes the override when returning to OS preference.
   */
  const toggleTheme = useCallback(() => {
    const target = resolvedTheme === "dark" ? "light" : "dark";
    const systemPref = systemIsDark ? "dark" : "light";
    if (target === systemPref) {
      setPreference("system");
    } else {
      setPreference(target);
    }
  }, [resolvedTheme, systemIsDark, setPreference]);

  const value = useMemo(
    () => ({
      preference,
      resolvedTheme,
      systemIsDark,
      setPreference,
      toggleTheme,
    }),
    [preference, resolvedTheme, systemIsDark, setPreference, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
