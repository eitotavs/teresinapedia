"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Send, Sparkles } from "lucide-react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { CornerCard } from "@/components/ui/CornerCard";
import { SourceBadge } from "@/components/ui/SourceBadge";

interface Message {
  role: "user" | "assistant";
  content: string;
  mode?: string;
  links?: { label: string; href: string }[];
  sources?: string[];
}

const SUGGESTIONS = [
  "Quais bairros sofrem mais com déficit de sombra no B-R-O Bró?",
  "Onde há mais risco de alagamento (asfalto sem bueiro) em Teresina?",
  "Quais bairros têm calçada ilusória (obstáculos e pouca rampa)?",
  "Como está o bairro Jóquei em Qualidade de Vida, esgoto e arborização?",
  "Como está o B-R-O Bró e a dengue em Teresina?",
];

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function PerguntarPage() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Olá! Sou o copiloto **Pergunte a Teresina**. Consulto diretamente as bases oficiais do Especial #1 (123 bairros do IBGE Censo 2022, análises de déficit de sombra, alagamento e acessibilidade, climatologia B-R-O Bró Open-Meteo e InfoDengue 2211001) retornando números exatos e links para o painel.",
      sources: ["IBGE Censo 2022", "Open-Meteo", "InfoDengue 2211001"],
      links: [
        { label: "Abrir Mapa dos Bairros", href: "/bairros" },
        { label: "Abrir Análises Urbanas", href: "/bairros?aba=analises" },
        { label: "Abrir Clima & B-R-O Bró", href: "/clima" },
      ],
    },
  ]);

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 1) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages.length, loading]);

  const ask = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer || data.error || "Não foi possível responder.",
          mode: data.mode,
          links: data.links,
          sources: data.sources,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Ocorreu um erro ao consultar o motor local de dados. Tente enviar a pergunta novamente.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModuleShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2.5">
          <SourceBadge
            source="Copiloto sobre JSONs Reais · Plugável via .env (Gemini)"
            status="real"
          />
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
            Pergunte a Teresina
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
            Faça perguntas abertas sobre qualquer um dos 123 bairros, déficit de
            sombra, alagamentos, acessibilidade, B-R-O Bró ou dengue. Todas as
            respostas citam dados oficiais e levam ao recorte correspondente.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              disabled={loading}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>

        <CornerCard className="overflow-hidden">
          <div className="space-y-4 p-5 sm:p-6">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-4 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "ml-auto max-w-2xl bg-[var(--accent)] text-white"
                    : "border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink)]"
                }`}
              >
                <div
                  className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-medium ${
                    m.role === "user"
                      ? "text-white/80"
                      : "text-[var(--accent-ink)]"
                  }`}
                >
                  {m.role === "assistant" && (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {m.role === "user"
                      ? "Você"
                      : m.mode === "gemini"
                      ? "Teresinapédia IA · Gemini"
                      : "Teresinapédia · Dados Oficiais"}
                  </span>
                </div>

                <div className="whitespace-pre-line">
                  {renderInlineBold(m.content)}
                </div>

                {m.sources && m.sources.length > 0 && (
                  <div className="mt-3 text-[11px] text-[var(--ink-muted)]">
                    Fontes: {m.sources.join(" · ")}
                  </div>
                )}

                {m.links && m.links.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {m.links.map((lnk) => (
                      <Link
                        key={lnk.href}
                        href={lnk.href}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
                      >
                        <span>{lnk.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-1.5 text-xs text-[var(--ink-secondary)]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
                <span>Consultando bases oficiais de Teresina (2211001)…</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(question);
            }}
            className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:px-6"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Pergunte sobre qualquer bairro, sombra, alagamento, calçada ou dengue…"
              aria-label="Pergunta sobre Teresina"
              className="flex-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Enviar</span>
            </button>
          </form>
        </CornerCard>
      </div>
    </ModuleShell>
  );
}
