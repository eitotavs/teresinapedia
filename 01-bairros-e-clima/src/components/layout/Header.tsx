"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { TeresinaEmblem } from "@/components/ui/TeresinaEmblem";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { ProjectNavigation } from "@/lib/catalog";
import { ProjectNav } from "./ProjectNav";

export function Header({ project }: { project?: ProjectNavigation }) {
  const pathname = usePathname();
  const onCentral = pathname === "/";
  const onStatus = pathname === "/status";
  const { theme, toggleTheme } = useTheme();
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const themeLabel = theme === "dark" ? "Claro" : "Escuro";

  return (
    <>
      <header className="relative z-20 border-b border-[var(--border)] bg-[var(--surface)] pt-[env(safe-area-inset-top,0px)] shadow-[var(--glass-highlight)] backdrop-blur-md">
        <div className="mx-auto grid min-h-16 max-w-[1320px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
          <Link href="/" className="inline-flex min-h-16 w-fit items-center gap-2.5 whitespace-nowrap" aria-label="Central da Rede Teresinapédia">
            <TeresinaEmblem variant="mark" className="size-8 shrink-0" />
            <span className="font-display text-[15px] font-bold tracking-tight text-[var(--ink)]">
              Rede Teresinapédia
            </span>
          </Link>

          <nav
            aria-label="Navegação da rede"
            className="col-span-2 row-start-2 flex max-w-full items-center gap-0.5 overflow-x-auto pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:gap-1 sm:pb-0"
          >
            <Link
              href="/"
              aria-current={onCentral ? "page" : undefined}
              className={`inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold transition-colors sm:px-3.5 sm:text-sm ${onCentral
                ? "site-accent-action"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"}`}
            >
              Central
            </Link>
            <Link
              href="/#projetos"
              className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)] sm:px-3.5 sm:text-sm"
            >
              Projetos
            </Link>
            <Link
              href="/01"
              className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)] sm:px-3.5 sm:text-sm"
            >
              Bairros e clima
            </Link>
            <Link
              href="/status"
              aria-current={onStatus ? "page" : undefined}
              className={`inline-flex min-h-9 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold transition-colors sm:px-3.5 sm:text-sm ${onStatus
                ? "site-accent-action"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"}`}
            >
              Status
            </Link>
          </nav>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
            title={theme === "dark" ? "Tema claro" : "Tema escuro"}
            className="col-start-2 row-start-1 inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 justify-self-end rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)] sm:col-start-3 sm:px-3"
          >
            <ThemeIcon className="size-3.5 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
            <span className="hidden sm:inline">{themeLabel}</span>
          </button>
        </div>

        {project && (
          <div className="hidden border-t border-[var(--border)] md:block">
            <ProjectNav project={project} />
          </div>
        )}
      </header>
      {project && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-3 md:hidden">
          <ProjectNav project={project} mobile />
        </div>
      )}
    </>
  );
}
