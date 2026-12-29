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
  { href: "/01", label: "Bairros e clima" },
  { href: "/status", label: "Status" },
] as const;

export function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const themeLabel = theme === "dark" ? "Claro" : "Escuro";
  const nextLabel = theme === "dark" ? "claro" : "escuro";

  return (
    <>
      <header className="relative z-20 border-b border-[var(--border)] bg-[var(--surface)] pt-[env(safe-area-inset-top,0px)] shadow-[var(--glass-highlight)] backdrop-blur-md">
        <div className="mx-auto grid min-h-[64px] max-w-[1320px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[12px] px-[16px] sm:grid-cols-[1fr_auto_1fr] sm:px-[24px]">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="inline-flex min-h-[64px] w-fit items-center gap-[10px] whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-[var(--ink)]"
            aria-label="Central da Rede Teresinapédia"
          >
            <TeresinaEmblem className="size-[32px] shrink-0" />
            <span>Rede Teresinapédia</span>
          </a>

          <nav
            aria-label="Navegação da rede"
            className="col-span-2 row-start-2 flex max-w-full items-center gap-[2px] overflow-x-auto pb-[10px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:gap-[4px] sm:pb-0"
          >
            {NETWORK_LINKS.map((item) => (
              /* eslint-disable-next-line @next/next/no-html-link-for-pages */
              <a
                key={item.href}
                href={item.href}
                className="hover-surface inline-flex min-h-[36px] items-center whitespace-nowrap rounded-full px-[10px] text-[13px] font-semibold text-[var(--ink-secondary)] sm:px-[14px] sm:text-[14px]"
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
            className="btn-press hover-surface col-start-2 row-start-1 inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center gap-[6px] justify-self-end rounded-full border border-[var(--border)] bg-[var(--surface)] px-[10px] text-[12px] font-medium text-[var(--ink-secondary)] sm:col-start-3 sm:px-[12px]"
          >
            <ThemeIcon
              className="size-[14px] shrink-0 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{themeLabel}</span>
          </button>
        </div>

        <div className="hidden border-t border-[var(--border)] md:block">
          <nav
            aria-label="Módulos de Teresina em 40 Verões"
            className="mx-auto flex max-w-[1320px] items-center gap-[4px] px-[24px] py-[6px]"
          >
            <Link
              href="/"
              prefetch={false}
              className="hover-surface inline-flex min-h-[32px] items-center whitespace-nowrap rounded-[6px] px-[12px] text-[12px] font-semibold text-[var(--ink)]"
            >
              Teresina em 40 Verões
            </Link>
            <span
              className="mx-[4px] h-[16px] w-px bg-[var(--border-strong)]"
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
                  className={`btn-press inline-flex min-h-[32px] items-center gap-[6px] whitespace-nowrap rounded-[6px] px-[12px] text-[12px] font-semibold ${
                    active
                      ? "bg-[#2563eb] text-white"
                      : "hover-surface text-[var(--ink-secondary)]"
                  }`}
                >
                  <Icon className="size-[14px] shrink-0" aria-hidden="true" />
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
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-solid)] p-1 shadow-xl backdrop-blur-md"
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
                    ? "bg-[#2563eb] text-white"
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
