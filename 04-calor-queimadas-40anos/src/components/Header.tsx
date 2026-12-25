"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Layers, Moon, Sun, Wind } from "lucide-react";
import { TeresinaEmblem } from "./ui/TeresinaEmblem";
import { useTheme } from "./theme/ThemeProvider";

const ROUTES = [
  { href: "/", label: "Ilhas de Calor", shortLabel: "Calor", Icon: Flame },
  {
    href: "/queimadas",
    label: "Queimadas & Vento",
    shortLabel: "Queimadas",
    Icon: Wind,
  },
  { href: "/40-anos", label: "40 Anos", shortLabel: "40 Anos", Icon: Layers },
] as const;

const NETWORK_LINKS = [
  { href: "/", label: "Central" },
  { href: "/#projetos", label: "Projetos" },
  { href: "/status", label: "Status" },
  { href: "/perguntar", label: "Perguntar" },
] as const;

export function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const themeLabel = theme === "dark" ? "Claro" : "Escuro";
  const nextLabel = theme === "dark" ? "claro" : "escuro";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
        <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="inline-flex min-h-16 w-fit items-center gap-2.5 whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-[var(--ink)]"
            aria-label="Central da Rede Teresinapédia"
          >
            <TeresinaEmblem className="size-8 shrink-0" />
            <span>Rede Teresinapédia</span>
          </a>

          <nav
            aria-label="Navegação da rede"
            className="col-span-2 row-start-2 flex max-w-full items-center gap-1 overflow-x-auto pb-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:pb-0"
          >
            {NETWORK_LINKS.map((item) => (
              /* eslint-disable-next-line @next/next/no-html-link-for-pages */
              <a
                key={item.href}
                href={item.href}
                className="hover-surface inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold text-[var(--ink-secondary)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={toggleTheme}
            data-testid="theme-toggle"
            aria-label={`Mudar para tema ${nextLabel}`}
            title={`Tema ${nextLabel}`}
            className="btn-press hover-surface col-start-2 row-start-1 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 justify-self-end rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] sm:col-start-3 sm:min-h-10"
          >
            <ThemeIcon
              className="size-4 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{themeLabel}</span>
          </button>
        </div>

        <div className="hidden border-t border-[var(--border)] bg-[var(--surface)] md:block">
          <nav
            aria-label="Módulos de Teresina em 40 Verões"
            className="mx-auto flex max-w-[1320px] items-center gap-1 px-6 py-1.5"
          >
            <Link
              href="/"
              prefetch={false}
              className="hover-surface inline-flex min-h-8 items-center whitespace-nowrap rounded-md px-3 text-xs font-semibold text-[var(--ink)]"
            >
              Teresina em 40 Verões
            </Link>
            <span
              className="mx-1 h-4 w-px bg-[var(--border-strong)]"
              aria-hidden="true"
            />
            {ROUTES.map(({ href, label, Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  className={`btn-press inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold ${
                    active
                      ? "bg-[var(--accent)] text-white"
                      : "hover-surface text-[var(--ink-secondary)]"
                  }`}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] z-50 flex justify-center px-3 md:hidden">
        <nav
          aria-label="Módulos de Teresina em 40 Verões"
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)]/95 p-1 shadow-xl backdrop-blur-md"
        >
          {ROUTES.map(({ href, shortLabel, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`btn-press inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold ${
                  active
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
