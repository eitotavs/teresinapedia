"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  BadgeCheck,
  BookOpen,
  CircleHelp,
  Download,
  ExternalLink,
  FlaskConical,
  ImageDown,
  Link2,
  RotateCcw,
  X,
} from "lucide-react";
import { download, image, type Row } from "@/lib/export";
import { METRICS_DOCS, type MetricDocKey } from "@/lib/metrics-docs";

function subscribeQuery(listener: () => void) {
  window.addEventListener("popstate", listener);
  window.addEventListener("recorte", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener("recorte", listener);
  };
}

export function useQuery() {
  const search = useSyncExternalStore(
    subscribeQuery,
    () => window.location.search,
    () => "",
  );
  const query = new URLSearchParams(search);

  function change(values: Record<string, string | null>, replace = false) {
    const params = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(values)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    const qs = params.toString();
    window.history[replace ? "replaceState" : "pushState"](
      null,
      "",
      window.location.pathname + (qs ? `?${qs}` : ""),
    );
    window.dispatchEvent(new Event("recorte"));
  }

  function clear(preserveKeys: string[] = []) {
    const cur = new URLSearchParams(window.location.search);
    const next = new URLSearchParams();
    for (const k of preserveKeys) {
      const val = cur.get(k);
      if (val) next.set(k, val);
    }
    const qs = next.toString();
    window.history.pushState(
      null,
      "",
      window.location.pathname + (qs ? `?${qs}` : ""),
    );
    window.dispatchEvent(new Event("recorte"));
  }

  return { query, change, clear };
}

export function CopyLinkButton({
  label = "Copiar link",
  className = "btn-ghost",
}: {
  label?: string;
  className?: string;
}) {
  const [status, setStatus] = useState("");
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setStatus("Link copiado");
        } catch {
          setStatus("Copie da barra");
        }
        window.setTimeout(() => setStatus(""), 2400);
      }}
    >
      <Link2 className="size-3.5 shrink-0" aria-hidden="true" />
      <span aria-live="polite">{status || label}</span>
    </button>
  );
}

export function StressBanner({ onDisable }: { onDisable: () => void }) {
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
      style={{
        borderColor: "var(--amber-border)",
        backgroundColor: "var(--amber-bg)",
        color: "var(--amber-ink)",
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <FlaskConical className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0">
          <strong>Modo stress de UI ativo (?stress=1)</strong> — 1 registro
          sintético extremo injetado no topo da lista para validar truncamento,
          pluralização e campos nulos (não entra nas médias oficiais).
        </span>
      </div>
      <button type="button" className="btn-ghost text-xs" onClick={onDisable}>
        Desativar stress
      </button>
    </div>
  );
}

export function PageIntro({
  editionLabel,
  title,
  subtitle,
  sourceLabel,
  sourceHref,
  updatedLabel,
  methodology,
  art,
}: {
  editionLabel: string;
  title: string;
  subtitle: string;
  sourceLabel: string;
  sourceHref: string;
  updatedLabel: string;
  methodology: ReactNode;
  art?: ReactNode;
}) {
  return (
    <section className="intro-hero mb-4 pt-2 sm:pt-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={sourceHref}
            target="_blank"
            rel="noreferrer"
            className="badge badge-emerald"
          >
            <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{sourceLabel}</span>
          </a>
          <span className="font-mono-num text-xs text-[var(--ink-muted)]">
            {editionLabel} · Atualizado em {updatedLabel}
          </span>
        </div>

        <h1 className="hero-title mt-1.5">{title}</h1>
        <p className="mt-1 hidden max-w-[74ch] text-xs leading-snug text-[var(--ink-secondary)] sm:block sm:text-sm">
          {subtitle}
        </p>

        <details className="methodology mt-2.5">
          <summary>
            <BookOpen
              className="size-4 shrink-0 text-[var(--accent-ink)]"
              aria-hidden="true"
            />
            <span>Como ler esta página</span>
          </summary>
          <div className="space-y-2">{methodology}</div>
        </details>
      </div>
      {art}
    </section>
  );
}

export function SummaryCard({
  title = "O que os dados mostram",
  exportName,
  sourceCredit,
  children,
}: {
  title?: string;
  exportName: string;
  sourceCredit: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section
      ref={ref}
      aria-label={title}
      className="panel-card mb-6"
    >
      <div className="panel-inner">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[var(--ink)] sm:text-xl">
              {title}
            </h2>
          </div>
          <button
            type="button"
            data-skip="1"
            className="btn-ghost text-xs"
            disabled={busy}
            onClick={async () => {
              if (!ref.current) return;
              setBusy(true);
              try {
                await image(ref.current, exportName);
              } finally {
                setBusy(false);
              }
            }}
          >
            <ImageDown className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{busy ? "Gerando PNG…" : "Baixar resumo (PNG)"}</span>
          </button>
        </div>

        <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
          {children}
        </div>

        <div className="mt-4 border-t border-[var(--border)] pt-2.5 font-mono-num text-[11px] text-[var(--ink-muted)]">
          Rede Teresinapédia · {sourceCredit}
        </div>
      </div>
    </section>
  );
}

export function ActiveFilterBar({
  summary,
  hasFilters,
  onClear,
}: {
  summary: string;
  hasFilters: boolean;
  onClear: () => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs shadow-[var(--glass-highlight)] backdrop-blur-md">
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[var(--ink-secondary)]">
        <span className="font-semibold text-[var(--ink)]">Recorte ativo:</span>
        <span className="min-w-0 break-words">{summary}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {hasFilters && (
          <button type="button" className="btn-ghost text-xs" onClick={onClear}>
            <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Limpar</span>
          </button>
        )}
        <CopyLinkButton />
      </div>
    </div>
  );
}

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="app-modal"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
        <h2 className="min-w-0 font-display text-base font-bold leading-snug text-[var(--ink)] sm:text-lg">
          {title}
        </h2>
        <button
          type="button"
          className="btn-ghost min-h-[44px] min-w-[44px] px-2 sm:min-h-[40px] sm:min-w-[40px]"
          aria-label="Fechar janela"
          onClick={close}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="dialog-scroll">{children}</div>
    </dialog>
  );
}

export function Drawer({
  title,
  subtitle,
  close,
  headerActions,
  children,
}: {
  title: string;
  subtitle?: string;
  close: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="app-drawer"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="min-w-0">
          <h2 className="break-words font-display text-lg font-bold leading-tight text-[var(--ink)]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 break-words text-xs text-[var(--ink-secondary)]">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {headerActions}
          <button
            type="button"
            className="btn-ghost min-h-[44px] min-w-[44px] px-2 sm:min-h-[40px] sm:min-w-[40px]"
            aria-label="Fechar ficha"
            onClick={close}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="dialog-scroll">{children}</div>
    </dialog>
  );
}

export function Panel({
  title,
  subtitle,
  source,
  metric,
  rows,
  exportSlug,
  headerRight,
  children,
}: {
  title: string;
  subtitle?: string;
  source: string;
  metric: MetricDocKey;
  rows: Row[];
  exportSlug: string;
  headerRight?: ReactNode;
  children: ReactNode;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [imgStatus, setImgStatus] = useState("");
  const doc = METRICS_DOCS[metric];

  return (
    <section className="panel-card mb-6">
      <div ref={sheetRef} className="panel-inner sheet">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[var(--ink)] sm:text-xl">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>

        <div className="mt-4">{children}</div>

        <div className="mt-4 border-t border-[var(--border)] pt-2.5 font-mono-num text-[11px] text-[var(--ink-muted)]">
          Rede Teresinapédia · {source}
        </div>
      </div>

      <div className="panel-toolbar tools">
        <button
          type="button"
          className="btn-link"
          data-metric-trigger={metric}
          onClick={() => setExplainOpen(true)}
        >
          <CircleHelp className="size-4 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
          <span>Como essa métrica é feita?</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            data-export-png={exportSlug}
            onClick={async () => {
              if (!sheetRef.current) return;
              setImgStatus("Gerando…");
              try {
                await image(sheetRef.current, exportSlug);
                setImgStatus("");
              } catch {
                setImgStatus("Erro PNG");
                window.setTimeout(() => setImgStatus(""), 2500);
              }
            }}
          >
            <ImageDown className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{imgStatus || "Baixar imagem"}</span>
          </button>

          {rows.length > 0 && (
            <button
              type="button"
              className="btn-ghost"
              data-export-csv={exportSlug}
              onClick={() => download(rows, exportSlug)}
            >
              <Download className="size-3.5 shrink-0" aria-hidden="true" />
              <span>CSV</span>
            </button>
          )}

          <CopyLinkButton />
        </div>
      </div>

      {explainOpen && (
        <Modal title={doc.title} close={() => setExplainOpen(false)}>
          <div className="space-y-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Fórmula e critério
              </h3>
              <p className="mt-1">{doc.formula}</p>
            </div>
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                O que entra na conta
              </h3>
              <p className="mt-1">{doc.whatCounts}</p>
            </div>
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Limitações e ressalvas
              </h3>
              <p className="mt-1">{doc.limitations}</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <div className="font-semibold text-[var(--ink)]">Fonte oficial</div>
              <p className="mt-1 text-[var(--ink-secondary)]">{doc.source}</p>
              <a
                href={doc.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[var(--accent-ink)] underline underline-offset-2"
              >
                <span>Abrir portal de origem</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
