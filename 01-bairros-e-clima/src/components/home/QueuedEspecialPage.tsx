import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Bus, Landmark, Store, Trees } from "lucide-react";
import { PonteEstaiadaBg } from "@/components/home/PonteEstaiadaBg";
import { Header } from "@/components/layout/Header";
import { CornerCard } from "@/components/ui/CornerCard";
import { ESPECIAIS, type Especial } from "@/lib/especiais";

const ICONS = {
  "03": Bus,
  "04": Trees,
  "05": Store,
  "06": Landmark,
} as const;

export function getQueuedEspecial(codigo: "03" | "04" | "05" | "06"): Especial {
  const found = ESPECIAIS.find((item) => item.codigo === codigo);
  if (!found) {
    throw new Error(`Especial ${codigo} não encontrado no catálogo.`);
  }
  return found;
}

export function QueuedEspecialPage({
  codigo,
  path,
  pasta,
  detalhesModulos,
}: {
  codigo: "03" | "04" | "05" | "06";
  path: `/${string}`;
  pasta: string;
  detalhesModulos: readonly { titulo: string; resumo: string }[];
}) {
  const especial = getQueuedEspecial(codigo);
  const Icon = ICONS[codigo];

  return (
    <div className="atlas-mesh-bg relative min-h-screen">
      <PonteEstaiadaBg />
      <div className="relative z-10">
        <Header />
        <main
          id="conteudo"
          tabIndex={-1}
          className="mx-auto max-w-[920px] scroll-mt-28 px-4 py-10 pb-24 sm:px-6 lg:py-14"
        >
          <Link href="/#projetos" className="portal-text-link mb-6 inline-flex">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar para todos os projetos
          </Link>

          <CornerCard largeCorner className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="font-mono-hud text-xs text-[var(--ink-muted)]">
                ESPECIAL #{especial.codigo} · {pasta}
              </span>
              <span className="portal-status" data-status="planejado">
                <span aria-hidden="true" />
                Na fila · Rota reservada
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                {especial.perguntaCentral}
              </h1>
              <p className="font-display text-base font-semibold text-[var(--ink)]">
                {especial.titulo}
              </p>
              <p className="max-w-[66ch] text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                {especial.descricao}
              </p>
            </div>

            <section aria-labelledby="modulos-previstos" className="space-y-3">
              <h2
                id="modulos-previstos"
                className="font-mono-hud text-xs uppercase tracking-wider text-[var(--ink-muted)]"
              >
                Módulos planejados no roadmap
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {detalhesModulos.map(({ titulo, resumo }) => (
                  <div
                    key={titulo}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <h3 className="font-display text-sm font-semibold text-[var(--ink)]">
                      {titulo}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {resumo}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
              <p>
                <strong className="text-[var(--ink)]">Fontes previstas:</strong>{" "}
                {especial.fontesOficiais.join(" · ")}
              </p>
              <p className="mt-1.5">
                <strong className="text-[var(--ink)]">Endereço oficial:</strong>{" "}
                <code className="font-mono-hud text-xs text-[var(--accent-ink)]">
                  teresinapedia.online{path}
                </code>{" "}
                — zero dados fictícios; será publicado assim que os pipelines oficiais
                forem concluídos.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/#projetos" className="portal-cta">
                Explorar Especiais já no ar
              </Link>
              <a
                href="https://github.com/eitotavs/teresinapedia/blob/main/ROADMAP.md"
                target="_blank"
                rel="noopener noreferrer"
                className="portal-text-link"
              >
                Ver roadmap no GitHub
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </CornerCard>
        </main>
      </div>
    </div>
  );
}
