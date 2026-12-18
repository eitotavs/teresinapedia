import Link from "next/link";
import { PROJECT_01_NAV } from "@/lib/catalog";
import { dengue } from "@/lib/atlas-data";
import { Header } from "./Header";

interface ModuleShellProps {
  children: React.ReactNode;
}

export function ModuleShell({ children }: ModuleShellProps) {
  return (
    <div className="atlas-mesh-bg flex min-h-screen flex-col text-[var(--ink)]">
      <Header project={PROJECT_01_NAV} />

      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1320px] flex-1 scroll-mt-28 px-4 pt-7 pb-24 sm:px-6 sm:pt-9 md:pb-14">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-5 pb-20 sm:px-6 md:pb-5">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3">
          {/* Status das Fontes */}
          <div
            aria-label="Status das Fontes"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-b border-[var(--border)] pb-3 font-mono-hud text-[11px] text-[var(--ink-secondary)] md:justify-between"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
              Status das Fontes
            </span>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                <span>Clima: ao vivo (10 min)</span>
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                  aria-hidden="true"
                />
                <span>InfoDengue · última semana disponível: {dengue.latest.label}</span>
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <span>IBGE: Censo 2022</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center text-xs text-[var(--ink-muted)] md:justify-between">
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
              <Link href="/" className="font-medium text-[var(--ink)]">Rede Teresinapédia</Link>
              <span aria-hidden="true">/</span>
              <Link href={PROJECT_01_NAV.href}>Projeto 01 · Bairros &amp; Clima</Link>
            </div>
            <span>Projeto cívico apartidário</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
