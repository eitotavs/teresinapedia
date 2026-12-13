import React from "react";

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = "Carregando os 123 bairros de Teresina no Censo 2022…",
}: LoadingStateProps) {
  return (
    <div className="atlas-card flex flex-col items-center justify-center gap-3 p-10 text-center">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]/70 [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]/40 [animation-delay:300ms]" />
      </div>
      <p className="text-xs font-medium text-[var(--ink-secondary)]">
        {message}
      </p>
    </div>
  );
}
