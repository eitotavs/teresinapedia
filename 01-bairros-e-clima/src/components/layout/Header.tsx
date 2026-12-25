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
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)] backdrop-blur-md">
        <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
          <Link href="/" className="flex min-h-16 w-fit items-center gap-2.5" aria-label="Central da Rede Teresinapédia">
            <TeresinaEmblem variant="mark" className="size-8 shrink-0" />
            <span className="font-display text-[15px] font-bold tracking-tight text-[var(--ink)]">
              Rede Teresinapédia
            </span>
          </Link>

          <nav
            aria-label="Navegação da rede"
            className="col-span-2 row-start-2 flex w-fit items-center gap-1 pb-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:pb-0"
          >
            <Link
              href="/"
              aria-current={onCentral ? "page" : undefined}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ${onCentral
                ? "site-accent-action"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"}`}
            >
              Central
            </Link>
            <Link
              href="/#projetos"
              className="rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
            >
              Projetos
            </Link>
            <Link
              href="/01"
              className="rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
            >
              Bairros e clima
            </Link>
            <Link
              href="/status"
              aria-current={onStatus ? "page" : undefined}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold ${onStatus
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
            className="col-start-2 row-start-1 inline-flex min-h-10 cursor-pointer items-center gap-1.5 justify-self-end rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)] sm:col-start-3"
          >
            <ThemeIcon className="size-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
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
