import Link from "next/link";
import type { AnswerBlock } from "@/lib/ask-types";
import { formatDecimal } from "@/lib/format";

function faixa(value: number) {
  if (value >= 65) return { label: "Alto", color: "bg-emerald-600 dark:bg-emerald-400" };
  if (value >= 55) return { label: "Médio-Alto", color: "bg-blue-600 dark:bg-blue-400" };
  if (value >= 45) return { label: "Médio-Baixo", color: "bg-amber-600 dark:bg-amber-400" };
  return { label: "Crítico", color: "bg-rose-600 dark:bg-rose-400" };
}

function BlockTitle({ title }: { title?: string }) {
  return title ? <h3 className="mb-3 font-display text-sm font-bold text-ink">{title}</h3> : null;
}

export function AskAnswerBlocks({ blocks }: { blocks?: AnswerBlock[] }) {
  if (!blocks?.length) return null;
  return <div className="mt-4 min-w-0 space-y-4">{blocks.map((block, index) => {
    if (block.type === "stat_grid") return <section key={index} aria-label={block.title || "Indicadores principais"}><BlockTitle title={block.title} /><dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">{block.items.map((item, n) => <div key={n} className="min-w-0 rounded-lg border border-border-subtle bg-surface-elevated p-3"><dt className="text-xs leading-snug text-ink-muted">{item.label}</dt><dd className="mt-1 break-words font-mono text-base font-semibold tabular-nums text-ink">{item.value}</dd></div>)}</dl></section>;
    if (block.type === "pillar_bars") return <section key={index} aria-label={block.title || "Pilares do IQV"} className="rounded-xl border border-border-subtle bg-surface p-3 sm:p-4"><BlockTitle title={block.title || "Pilares do IQV"} /><ul className="space-y-3">{block.items.map((item, n) => {
      const band = item.value == null ? null : faixa(item.value);
      const width = item.value == null ? 0 : Math.max(0, Math.min(100, item.value));
      return <li key={n}><div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs"><span className="font-medium text-ink">{item.label} <span className="font-normal text-ink-muted">({item.weight}%)</span></span><span className="font-mono tabular-nums text-ink-secondary">{item.value == null ? "Sem dado" : `${formatDecimal(item.value)} / 100 · ${band?.label}`}</span></div><div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-elevated"><div className={`h-full rounded-full ${band?.color ?? ""}`} style={{ width: `${width}%` }} /></div></li>;
    })}</ul></section>;
    if (block.type === "ranking_list") {
      const maximum = Math.max(0, ...block.items.map((item) => Math.abs(item.value)));
      return <section key={index} aria-label={block.title || "Ranking de bairros"} className="rounded-xl border border-border-subtle bg-surface p-3 sm:p-4"><BlockTitle title={block.title || "Ranking de bairros"} /><ol className="space-y-3">{block.items.map((item, n) => <li key={`${item.id}-${n}`}><Link href={`/bairros?ficha=${encodeURIComponent(item.id)}`} className="group block rounded-sm"><div className="flex items-baseline justify-between gap-2 text-xs"><span className="min-w-0 text-ink"><span className="mr-2 font-mono text-ink-muted">{n + 1}.</span><span className="font-medium group-hover:text-accent-ink group-hover:underline">{item.name}</span></span><span className="shrink-0 font-mono tabular-nums text-ink-secondary">{item.formatted}</span></div><div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-elevated"><div className="h-full rounded-full bg-accent" style={{ width: `${maximum ? Math.abs(item.value) / maximum * 100 : 0}%` }} /></div></Link></li>)}</ol></section>;
    }
    if (block.type === "comparison_table") return <section key={index} className="min-w-0"><BlockTitle title={block.title || "Comparação"} /><div className="max-w-full overflow-x-auto rounded-xl border border-border-subtle"><table className="w-full min-w-max border-collapse text-left text-xs sm:text-sm"><thead className="bg-surface-elevated"><tr><th scope="col" className="px-3 py-2 font-semibold">Indicador</th>{block.columns.map((column, n) => <th scope="col" key={n} className="px-3 py-2 font-semibold text-ink">{column}</th>)}</tr></thead><tbody>{block.rows.map((row, n) => <tr key={n} className="border-t border-border-subtle"><th scope="row" className="px-3 py-2 font-medium text-ink-secondary">{row.label}</th>{block.columns.map((_, c) => <td key={c} className="px-3 py-2 font-mono tabular-nums text-ink">{row.values[c] ?? "—"}</td>)}</tr>)}</tbody></table></div></section>;
    return null;
  })}</div>;
}
