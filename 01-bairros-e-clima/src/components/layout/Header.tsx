"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { TeresinaEmblem } from "@/components/ui/TeresinaEmblem";
import { LiveWeatherPill } from "@/components/ui/LiveWeatherPill";
import { useTheme } from "@/components/theme/ThemeProvider";

const NAV_ITEMS = [
  { label: "Início", href: "/", match: (p: string) => p === "/" },
  {
    label: "Bairros",
    href: "/bairros",
    match: (p: string) => p.startsWith("/bairros") || p.startsWith("/cidade"),
  },
  {
    label: "Clima",
    href: "/clima",
    match: (p: string) => p.startsWith("/clima"),
  },
  {
    label: "IA",
    href: "/perguntar",
    match: (p: string) => p.startsWith("/perguntar"),
  },
];

export function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
        {/* Marca */}
        <Link href="/" className="group flex items-center gap-2.5 focus:outline-none">
          <TeresinaEmblem
            variant="mark"
            className="h-8 w-8 shrink-0 transition-transform duration-150 group-hover:scale-[1.03]"
          />
          <div className="leading-tight">
            <div className="font-display text-[15px] font-bold tracking-tight text-[var(--ink)]">
              Teresinapédia
            </div>
            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
              Bairros &amp; Clima
            </div>
          </div>
        </Link>

        {/* Navegação principal enxuta (4 links) */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--accent)] font-semibold text-white"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Ações: Clima ao vivo + Toggle Light/Dark */}
        <div className="flex items-center gap-2">
          <LiveWeatherPill className="hidden sm:inline-flex" />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"
            }
            title={theme === "dark" ? "Tema claro" : "Tema escuro"}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                <span className="hidden sm:inline">Claro</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                <span className="hidden sm:inline">Escuro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
