"use client";

import { createContext, use, useEffect, useSyncExternalStore } from "react";

type Theme = "dark" | "light";

const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void }>({
  theme: "dark",
  toggleTheme: () => {},
});

function subscribe(listener: () => void) {
  window.addEventListener("themechange", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("themechange", listener);
    window.removeEventListener("storage", listener);
  };
}

function readTheme(): Theme {
  try {
    if (localStorage.getItem("teresinapedia-theme") === "light") return "light";
  } catch {
    /* Navegação privada */
  }
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "dark");

  useEffect(() => {
    let shouldBeDark = true;
    try {
      shouldBeDark = localStorage.getItem("teresinapedia-theme") !== "light";
    } catch {
      shouldBeDark = document.documentElement.classList.contains("dark");
    }
    document.documentElement.classList.toggle("dark", shouldBeDark);
    window.dispatchEvent(new Event("themechange"));
  }, []);

  function toggleTheme() {
    const isCurrentlyDark = document.documentElement.classList.contains("dark");
    const next: Theme = isCurrentlyDark ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("teresinapedia-theme", next);
    } catch {
      /* Navegação privada */
    }
    window.dispatchEvent(new Event("themechange"));
  }

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>;
}

export function useTheme() {
  return use(ThemeContext);
}
