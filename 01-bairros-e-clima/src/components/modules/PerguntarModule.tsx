"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, RotateCcw, Send, Sparkles } from "lucide-react";
import { CornerCard } from "@/components/ui/CornerCard";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { PerguntarArt } from "@/components/ui/HeroArts";
import { MarkdownLite } from "@/components/perguntar/MarkdownLite";
import { AskAnswerBlocks } from "@/components/perguntar/AskAnswerBlocks";
import type { AskResponse } from "@/lib/ask-types";

type Message = { role: "user" | "assistant"; content: string; error?: boolean } & Partial<Omit<AskResponse, "answer">>;

const SUGGESTIONS = [
  { category: "Energia · ANEEL", question: "Onde mais falta luz em Teresina e qual o pior mês?" },
  { category: "Ônibus · OSM + Calor", question: "Quais bairros são piores para esperar ônibus no sol?" },
  { category: "40 Anos · MapBiomas", question: "Como Teresina mudou em 40 anos de satélite?" },
  { category: "Queimadas · INPE + Vento", question: "Como estão as queimadas e para onde vai a fumaça?" },
  { category: "Ilhas de Calor · Landsat", question: "Quais bairros lideram o Índice de Forno e o risco para idosos?" },
  { category: "Gasolina · ANP", question: "Onde está a gasolina mais barata em Teresina?" },
  { category: "Inflação · DIEESE", question: "Quanto está a cesta básica e o IPCA em Teresina?" },
  { category: "Bairros · IBGE", question: "Como está o bairro Jóquei em qualidade de vida?" },
];

export function PerguntarModule({ initialQuestion = "" }: { initialQuestion?: string }) {
  const [question, setQuestion] = useState(initialQuestion);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [copied, setCopied] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (messages.length) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, loading]);

  const ask = async (qText: string, retry = false) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;
    const previous = retry ? messages.slice(0, -2) : messages;
    const history = previous.filter((m) => !m.error).slice(-8).map(({ role, content }) => ({ role, content }));
    setQuestion("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setMessages([...previous, { role: "user", content: trimmed }]);
    setLoading(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const res = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, history }), signal: controller.signal,
      });
      if (!res.ok) throw new Error("Falha na consulta");
      const data: AskResponse = await res.json();
      if (!data.answer) throw new Error("Resposta vazia");
      setMessages((prev) => [...prev, { role: "assistant", content: data.answer, mode: data.mode, links: data.links, sources: data.sources, blocks: data.blocks, followUps: data.followUps }]);
    } catch {
      if (!controller.signal.aborted) setMessages((prev) => [...prev, { role: "assistant", content: "Não foi possível consultar os dados agora. Tente novamente.", error: true }]);
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setLoading(false);
      }
    }
  };

  const reset = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLoading(false);
    setMessages([]);
    setQuestion("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setCopied(null);
    inputRef.current?.focus();
  };

  const copy = async (content: string, index: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(index);
      window.setTimeout(() => setCopied((current) => current === index ? null : current), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-2.5">
          <SourceBadge source="Copiloto da rede · 01 Bairros · 02 Bolso · 03 Infra · 04 Ambiente · 07 Inflação" status="real" />
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">Pergunte a Teresina</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">Consulte os 123 bairros, apagões da Equatorial, ônibus no sol, ilhas de calor, queimadas e vento, 40 anos de satélite, gasolina, voos, solar, cesta básica e IPCA num só lugar.</p>
        </div>
        <PerguntarArt className="hidden h-auto w-[36%] max-w-[330px] shrink-0 md:block" />
      </div>

      <CornerCard className="overflow-hidden">
        {messages.length === 0 ? (
          <div className="space-y-5 p-5 sm:p-7">
            <div><h2 className="font-display text-xl font-semibold text-[var(--ink)]">O que você quer descobrir?</h2><p className="mt-1 text-sm text-[var(--ink-secondary)]">Escolha uma pergunta ou escreva a sua própria.</p></div>
            <div className="grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map(({ category, question: suggestion }) => (
                <button key={category} type="button" onClick={() => void ask(suggestion)} className="group min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]">
                  <span className="block text-xs font-semibold text-[var(--accent-ink)]">{category}</span><span className="mt-1.5 block text-sm leading-relaxed text-[var(--ink)]">{suggestion}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3 sm:px-6"><span className="text-sm font-semibold text-[var(--ink)]">Sua conversa</span><button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-soft)]"><RotateCcw className="h-3.5 w-3.5" />Nova conversa</button></div>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-4 sm:p-6" aria-live="polite">
              {messages.map((m, idx) => m.role === "user" ? (
                <div key={idx} className="ml-auto w-fit max-w-[82%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-blue-700 px-4 py-3 text-sm leading-relaxed text-white sm:max-w-lg">{m.content}</div>
              ) : (
                <div key={idx} className="min-w-0 rounded-2xl rounded-bl-sm border border-[var(--border)] bg-[var(--surface-elevated)] p-4 text-sm leading-relaxed text-[var(--ink)] sm:p-5">
                  <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ink)]"><Sparkles className="h-3.5 w-3.5" />{m.mode === "gemini" ? "Teresinapédia IA" : "Base oficial · Consulta direta"}</div>
                  <MarkdownLite content={m.content} />
                  {m.blocks && <AskAnswerBlocks blocks={m.blocks} />}
                  {!!m.sources?.length && <p className="mt-4 text-xs text-[var(--ink-muted)]">Fontes: {m.sources.join(" · ")}</p>}
                  {!!m.links?.length && <div className="mt-3 flex flex-wrap gap-2">{m.links.map((link) => <Link key={`${link.href}-${link.label}`} href={link.href} className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)] hover:text-[var(--accent-ink)]">{link.label}<ArrowUpRight className="h-3 w-3" /></Link>)}</div>}
                  {m.error ? idx === messages.length - 1 && <button type="button" onClick={() => void ask(messages[idx - 1]?.content ?? "", true)} disabled={loading} className="mt-3 text-xs font-semibold text-[var(--accent-ink)] underline underline-offset-4 disabled:opacity-50">Tentar novamente</button> : <button type="button" onClick={() => void copy(m.content, idx)} className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--accent-ink)]">{copied === idx ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copied === idx ? "Copiado" : "Copiar resposta"}</button>}
                  {!!m.followUps?.length && <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">{m.followUps.map((followUp) => <button key={followUp} type="button" disabled={loading} onClick={() => void ask(followUp)} className="rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-left text-xs text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] disabled:opacity-50">{followUp}</button>)}</div>}
                </div>
              ))}
              {loading && <div role="status" className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]"><span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)] motion-reduce:animate-none" />Cruzando dados dos Especiais 01, 02, 03, 04 e 07…</div>}
              <div ref={endRef} />
            </div>
          </>
        )}
        <form onSubmit={(event) => { event.preventDefault(); void ask(question); }} className="flex items-end gap-2 border-t border-[var(--border)] bg-[var(--surface-elevated)] p-4 sm:px-6">
          <textarea ref={inputRef} rows={1} value={question} onChange={(event) => { setQuestion(event.target.value); event.currentTarget.style.height = "auto"; event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 112)}px`; }} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void ask(question); } }} placeholder="Pergunte sobre bairros, apagões, ônibus, queimadas, 40 anos, gasolina ou cesta básica…" aria-label="Pergunta sobre Teresina" className="max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-base leading-6 text-[var(--ink)] placeholder:text-[var(--ink-muted)] sm:text-sm" />
          <button type="submit" disabled={loading || !question.trim()} className="site-accent-action inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold hover:opacity-90 disabled:opacity-45"><Send className="h-4 w-4" /><span className="hidden sm:inline">Enviar</span><span className="sr-only sm:hidden">Enviar pergunta</span></button>
        </form>
        <p className="px-4 pb-3 text-xs text-[var(--ink-muted)] sm:px-6">Enter envia · Shift + Enter adiciona uma linha</p>
      </CornerCard>
    </div>
  );
}
