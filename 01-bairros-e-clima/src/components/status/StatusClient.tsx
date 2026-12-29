"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  Download,
  FileJson,
  RotateCcw,
  Search,
} from "lucide-react";
import type { DatasetStatusEntry, RedeStatus, StatusNivel } from "@/lib/rede-status";
import { formatInt } from "@/lib/format";
import { StatusArt } from "@/components/ui/HeroArts";

function formatUpdated(iso: string | null): string {
  if (!iso) return "—";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function StatusPill({ status }: { status: StatusNivel }) {
  if (status === "real") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
        Real
      </span>
    );
  }
  if (status === "parcial") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
        <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
        Parcial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
      <Clock className="size-3.5 shrink-0" aria-hidden="true" />
      Demo
    </span>
  );
}

function exportStatusCsv(status: RedeStatus) {
  const headers = [
    "Especial",
    "Dataset",
    "Status",
    "Registros",
    "Periodo",
    "Atualizado",
    "Fonte",
    "Pipeline",
    "Limitacoes",
  ];
  const cell = (v: string | number | null) => {
    if (typeof v === "number") return String(v);
    const s = (v ?? "").replace(/^(\s*[=+@-])/, "'$1");
    return `"${s.replaceAll('"', '""')}"`;
  };
  const rows: string[] = [headers.join(";")];
  for (const esp of status.especiais) {
    for (const ds of esp.datasets) {
      rows.push(
        [
          `${esp.codigo} - ${esp.titulo}`,
          ds.title,
          ds.status,
          ds.records ?? "",
          ds.period ? ds.period.join(" a ") : "",
          ds.updatedAt ?? "",
          ds.source,
          ds.pipelinePath,
          ds.limitations,
        ]
          .map(cell)
          .join(";"),
      );
    }
  }
  const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "teresinapedia-status-fontes.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function StatusClient({ data }: { data: RedeStatus }) {
  const [especialFilter, setEspecialFilter] = useState<string>("todos");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [query, setQuery] = useState<string>("");

  const normalizedQuery = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  const filteredEspeciais = useMemo(() => {
    return data.especiais
      .filter((e) => especialFilter === "todos" || e.codigo === especialFilter)
      .map((e) => {
        const datasets = e.datasets.filter((d: DatasetStatusEntry) => {
          if (statusFilter !== "todos" && d.status !== statusFilter) return false;
          if (!normalizedQuery) return true;
          const haystack = `${e.titulo} ${d.title} ${d.source} ${d.notes} ${d.limitations} ${d.pipelinePath}`
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
          return haystack.includes(normalizedQuery);
        });
        return { ...e, datasets };
      })
      .filter((e) => e.datasets.length > 0);
  }, [data.especiais, especialFilter, statusFilter, normalizedQuery]);

  const visibleCount = filteredEspeciais.reduce((acc, e) => acc + e.datasets.length, 0);
  const hasFilter = especialFilter !== "todos" || statusFilter !== "todos" || Boolean(normalizedQuery);

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-400">
              <Database className="size-3.5" aria-hidden="true" />
              Auditoria automática de manifestos (01, 02, 03, 04 e 07)
            </span>
            <span className="font-mono text-[var(--ink-muted)]">
              Consolidado em {formatUpdated(data.geradoEm)}
            </span>
          </div>

          <h1 className="font-display max-w-3xl text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
            Quais bases oficiais alimentam a Teresinapédia e qual a saúde de cada pipeline?
          </h1>

          <p className="max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
            Este painel lê diretamente os arquivos <code className="font-mono text-xs">manifest.json</code> de cada Especial
            publicado. Nenhum dado fictício é disfarçado de oficial: quando uma base pública não existe ou tem acesso restrito,
            a limitação aparece registrada aqui e no código do pipeline.
          </p>
        </div>

        <StatusArt className="hidden h-auto w-[34%] max-w-[420px] shrink-0 md:block" />
      </header>

      <section aria-label="Resumo geral de saúde das bases" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="atlas-card p-4">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Especiais publicados</p>
          <p className="kpi-value mt-1 text-[var(--ink)]">{data.resumo.especiaisNoAr}</p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">01 · 02 · 03 · 04 · 07 no ar</p>
        </div>
        <div className="atlas-card p-4">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Datasets oficiais reais</p>
          <p className="kpi-value mt-1 text-emerald-600 dark:text-emerald-400">
            {data.resumo.datasetsReais}
            <span className="text-base font-normal text-[var(--ink-muted)]">/{data.resumo.totalDatasets}</span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {data.resumo.datasetsParciais} parcial · {data.resumo.datasetsDemo} demo
          </p>
        </div>
        <div className="atlas-card p-4">
          <p className="text-xs font-medium text-[var(--ink-muted)]">Registros auditados</p>
          <p className="kpi-value mt-1 text-[var(--ink)]">{formatInt(data.resumo.totalRegistros)}</p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">Somando séries, pontos e nós oficiais</p>
        </div>
        <div className="atlas-card flex flex-col justify-between p-4">
          <div>
            <p className="text-xs font-medium text-[var(--ink-muted)]">Exportação &amp; JSON</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Baixe o catálogo completo ou consulte o JSON consolidado.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportStatusCsv(data)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Exportar CSV
            </button>
            <a
              href="/data/rede_status.json"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 text-xs font-semibold text-[var(--accent-ink)] hover:border-[var(--accent)]"
            >
              <FileJson className="size-3.5" aria-hidden="true" />
              JSON
            </a>
          </div>
        </div>
      </section>

      <section aria-label="Filtros do catálogo" className="atlas-card p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            Especial
            <select
              value={especialFilter}
              onChange={(e) => setEspecialFilter(e.target.value)}
              className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-base text-[var(--ink)] sm:text-sm"
            >
              <option value="todos">Todos os Especiais ({data.especiais.length})</option>
              {data.especiais.map((e) => (
                <option key={e.codigo} value={e.codigo}>
                  #{e.codigo} — {e.titulo}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            Status da base
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-base text-[var(--ink)] sm:text-sm"
            >
              <option value="todos">Todos os status ({data.resumo.totalDatasets})</option>
              <option value="real">Real ({data.resumo.datasetsReais})</option>
              <option value="parcial">Parcial ({data.resumo.datasetsParciais})</option>
              <option value="demo">Demo ({data.resumo.datasetsDemo})</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            Buscar fonte, órgão ou ressalva
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex.: ANEEL, INPE, MapBiomas, CEPRO…"
                className="min-h-11 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] py-2 pr-3 pl-9 text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] sm:text-sm"
              />
            </div>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
          <span>
            Exibindo <strong className="font-mono text-[var(--ink)]">{visibleCount}</strong> de{" "}
            <strong className="font-mono text-[var(--ink)]">{data.resumo.totalDatasets}</strong> datasets
          </span>
          {hasFilter && (
            <button
              type="button"
              onClick={() => {
                setEspecialFilter("todos");
                setStatusFilter("todos");
                setQuery("");
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--accent-ink)] hover:underline"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      {filteredEspeciais.length === 0 ? (
        <div className="atlas-card p-8 text-center">
          <p className="font-display text-base font-semibold text-[var(--ink)]">
            Nenhum dataset corresponde aos filtros atuais.
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Limpe a busca ou troque o status selecionado para ver todas as bases da rede.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredEspeciais.map((esp) => (
            <section
              key={esp.codigo}
              aria-labelledby={`especial-status-${esp.codigo}`}
              className="atlas-card overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-elevated)] px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono rounded-md border border-[var(--border-strong)] px-2 py-0.5 text-xs font-bold text-[var(--accent-ink)]">
                      #{esp.codigo}
                    </span>
                    <h2
                      id={`especial-status-${esp.codigo}`}
                      className="font-display text-lg font-bold tracking-tight text-[var(--ink)]"
                    >
                      {esp.titulo}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Cadência: {esp.cadencia} · Última atualização:{" "}
                    <span className="font-mono text-[var(--ink-secondary)]">{formatUpdated(esp.updatedAt)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={esp.manifestUrl}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <FileJson className="size-3.5" aria-hidden="true" />
                    manifest.json
                  </a>
                  {esp.codigo === "01" ? (
                    <Link
                      href={esp.rota}
                      className="site-accent-action inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold hover:opacity-90"
                    >
                      Abrir Especial
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <a
                      href={esp.rota}
                      className="site-accent-action inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold hover:opacity-90"
                    >
                      Abrir Especial
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>

              <ul className="divide-y divide-[var(--border)]">
                {esp.datasets.map((ds) => (
                  <li key={ds.id} className="space-y-2.5 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                            {ds.title}
                          </h3>
                          <StatusPill status={ds.status} />
                        </div>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          <strong>Fonte:</strong> {ds.source}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-secondary)]">
                        {ds.records != null && (
                          <span className="rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1">
                            {formatInt(ds.records)} reg.
                          </span>
                        )}
                        {ds.period && ds.period.length >= 2 && (
                          <span className="rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1">
                            {ds.period[0]} → {ds.period[ds.period.length - 1]}
                          </span>
                        )}
                        <span className="text-[var(--ink-muted)]">
                          Coleta: {formatUpdated(ds.updatedAt)}
                        </span>
                      </div>
                    </div>

                    {ds.notes && (
                      <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {ds.notes}
                      </p>
                    )}

                    {ds.limitations && (
                      <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        <strong className="text-[var(--ink)]">Ressalvas e limites:</strong> {ds.limitations}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs">
                      <a
                        href={ds.pipelineUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono font-medium text-[var(--accent-ink)] hover:underline"
                      >
                        <Code2 className="size-3.5" aria-hidden="true" />
                        {ds.pipelinePath}
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
