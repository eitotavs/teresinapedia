"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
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
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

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

  const expanded = open && matches.length > 0;
  const activeOption = expanded ? matches[activeIndex] : undefined;
  const optionId = (id: string) => `${listId}-${id}`;

  const goToBairro = (bairro: BairroSearchItem) => {
    setQuery(bairro.nome);
    setOpen(false);
    router.push(`/bairros?ficha=${bairro.id}`);
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
        <input
          type="text"
          name="bairro"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={activeOption ? optionId(activeOption.id) : undefined}
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            setActiveIndex(-1);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
              setActiveIndex(-1);
            } else if (matches.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((index) =>
                e.key === "ArrowDown"
                  ? (index + 1) % matches.length
                  : index <= 0 ? matches.length - 1 : index - 1
              );
            } else if (e.key === "Enter" && expanded) {
              e.preventDefault();
              goToBairro(activeOption ?? matches[0]);
            }
          }}
          placeholder="Buscar bairro (ex.: Iningá, Angelim, Jóquei, Mocambinho)…"
          aria-label="Buscar bairro de Teresina"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-3 pr-4 pl-11 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {/* Sugestões instantâneas */}
      {expanded && (
        <div id={listId} role="listbox" aria-label="Bairros encontrados" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-xl backdrop-blur-xl">
          {matches.map((b) => (
            <button
              key={b.id}
              id={optionId(b.id)}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={activeOption?.id === b.id}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => goToBairro(b)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-2.5 text-left transition-colors last:border-b-0 hover:bg-[var(--accent-soft)] aria-selected:bg-[var(--accent-soft)]"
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

      {open && query.trim() && !matches.length && (
        <p role="status" className="mt-2 text-xs text-[var(--ink-secondary)]">
          Nenhum bairro encontrado.
        </p>
      )}

      {/* Atalhos rápidos */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--ink-muted)]">Populares:</span>
        {featured.map((b) => (
          <Link
            key={b.id}
            href={`/bairros?ficha=${b.id}`}
            className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            {b.nome}
          </Link>
        ))}
      </div>
    </div>
  );
}
