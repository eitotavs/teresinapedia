"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { formatDecimal, formatInt } from "@/lib/format";

export interface BairroSearchItem {
  id: string;
  nome: string;
  zona: string;
  populacao: number;
  indice_urbano: number | null;
}

interface BairroQuickSearchProps {
  bairros: BairroSearchItem[];
}

function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const FEATURED_SLUGS = [
  "Jóquei",
  "Iningá",
  "Angelim",
  "Itararé",
  "Centro",
  "Mocambinho",
];

export function BairroQuickSearch({ bairros }: BairroQuickSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const matches = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return [];
    return bairros
      .filter(
        (b) =>
          normalizeText(b.nome).includes(q) || normalizeText(b.zona).includes(q)
      )
      .slice(0, 6);
  }, [bairros, query]);

  const featured = useMemo(() => {
    return FEATURED_SLUGS.map((name) =>
      bairros.find((b) => normalizeText(b.nome) === normalizeText(name))
    ).filter((b): b is BairroSearchItem => Boolean(b));
  }, [bairros]);

  const goToBairro = (id: string) => {
    router.push(`/bairros?ficha=${id}`);
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
        <input
          type="text"
          value={query}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 160)}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[0]) {
              goToBairro(matches[0].id);
            }
          }}
          placeholder="Buscar bairro (ex.: Iningá, Angelim, Jóquei, Mocambinho)…"
          aria-label="Buscar bairro de Teresina"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-3 pr-4 pl-11 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {/* Sugestões instantâneas */}
      {focused && matches.length > 0 && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-xl backdrop-blur-xl">
          {matches.map((b) => (
            <button
              key={b.id}
              type="button"
              onMouseDown={() => goToBairro(b.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-2.5 text-left transition-colors last:border-b-0 hover:bg-[var(--accent-soft)]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-[var(--ink)]">
                    {b.nome}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Zona {b.zona} · {formatInt(b.populacao)} hab.
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="tabular-nums rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-ink)]">
                  {formatDecimal(b.indice_urbano, 1)}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Atalhos rápidos */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--ink-muted)]">Populares:</span>
        {featured.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => goToBairro(b.id)}
            className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            {b.nome}
          </button>
        ))}
      </div>
    </div>
  );
}
