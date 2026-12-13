import React from "react";
import { CheckCircle2, Clock, Database } from "lucide-react";
import type { DatasetStatus } from "@/lib/types";
import { formatDateBR } from "@/lib/format";

interface SourceBadgeProps {
  source: string;
  updatedAt?: string;
  status: DatasetStatus;
}

export function SourceBadge({ source, updatedAt, status }: SourceBadgeProps) {
  const isReal = status === "real";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]">
        <Database className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
        <span>{source}</span>
      </span>

      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
          isReal
            ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            : "border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
        }`}
      >
        {isReal ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : (
          <Clock className="h-3.5 w-3.5" />
        )}
        <span>{isReal ? "Dado oficial real" : "Em preparação"}</span>
      </span>

      {updatedAt && (
        <span className="font-mono text-xs text-[var(--ink-muted)]">
          Atualizado em {formatDateBR(updatedAt)}
        </span>
      )}
    </div>
  );
}
