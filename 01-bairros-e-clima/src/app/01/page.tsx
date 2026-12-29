import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { BairroQuickSearch } from "@/components/home/BairroQuickSearch";
import { HomeInteractiveMap } from "@/components/home/HomeInteractiveMap";
import { Header } from "@/components/layout/Header";
import { CornerCard } from "@/components/ui/CornerCard";
import { BairrosArt } from "@/components/ui/HeroArts";
import { geo, ibge } from "@/lib/atlas-data";
import { PROJECT_01_NAV } from "@/lib/catalog";
import { ESPECIAIS } from "@/lib/especiais";
import { formatDateBR } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const [projeto] = ESPECIAIS;

export const metadata = pageMetadata(
  PROJECT_01_NAV.href,
  `${projeto.titulo} | Teresinapédia`,
  "Explore a malha de bairros de Teresina, compare indicadores do IBGE e acesse dados de clima e dengue em Teresina por Dentro.",
);

export default function ProjetoBairrosPage() {
  const { bairros, municipio, updated_at } = ibge;
  const searchItems = bairros.map(({ id, nome, zona, populacao, indice_urbano }) => ({
    id,
    nome,
    zona,
    populacao,
    indice_urbano: indice_urbano ?? null,
  }));

  return (
    <div className="atlas-mesh-bg min-h-screen">
      <Header project={PROJECT_01_NAV} />
      <main id="conteudo" tabIndex={-1} className="mx-auto grid max-w-[1280px] scroll-mt-28 items-start gap-6 px-4 py-8 pb-24 sm:px-6 lg:grid-cols-12 lg:py-10">
          <section className="flex items-center justify-between gap-6 lg:col-span-12">
            <div className="min-w-0 flex-1 space-y-2.5">
              <p className="font-mono-hud text-xs text-[var(--ink-secondary)]">
                Teresina por Dentro · Teresina, PI · IBGE {municipio.ibge}
              </p>
              <h1 className="font-display max-w-[24ch] text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Como é viver nos {bairros.length} bairros de Teresina?
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                {projeto.titulo} — consulte sombra, asfalto, drenagem, qualidade de vida e o calor do B-R-O Bró
                com dados do IBGE Censo 2022, Landsat 9, Open-Meteo e InfoDengue.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                <Link href="#modulos" className="portal-text-link">
                  Explorar módulos <ArrowDown className="size-4" aria-hidden="true" />
                </Link>
                <p className="font-mono-hud text-xs text-[var(--ink-secondary)]">
                  Base de bairros atualizada em <time dateTime={updated_at}>{formatDateBR(updated_at)}</time>
                </p>
              </div>
            </div>

            <BairrosArt
              idPrefix="portal01"
              className="hidden h-auto w-[34%] max-w-[430px] shrink-0 md:block"
            />
          </section>

          <CornerCard largeCorner className="z-10 space-y-5 p-6 lg:col-span-5">
            <div className="space-y-1.5">
              <p className="font-mono-hud text-xs font-semibold uppercase tracking-wider text-[var(--accent-ink)]">
                Consulta rápida
              </p>
              <h2 className="font-display text-xl font-bold tracking-tight text-[var(--ink)]">
                Encontre o seu bairro
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                Pesquise pelo nome para abrir a ficha completa com indicadores do Censo 2022 e calor por satélite.
              </p>
            </div>
            <BairroQuickSearch bairros={searchItems} />
            <div className="grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-4">
              <div>
                <p className="font-display text-xl font-bold text-[var(--ink)]">{bairros.length}</p>
                <p className="text-xs text-[var(--ink-secondary)]">Bairros</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[var(--ink)]">5</p>
                <p className="text-xs text-[var(--ink-secondary)]">Zonas</p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[var(--ink)]">18</p>
                <p className="text-xs text-[var(--ink-secondary)]">Indicadores</p>
              </div>
            </div>
          </CornerCard>

          <div className="editorial-corner min-w-0 lg:col-span-7">
            <HomeInteractiveMap geo={geo} bairros={bairros} municipio={municipio} />
          </div>

          <section id="modulos" className="scroll-mt-32 lg:col-span-12" aria-labelledby="modulos-title">
            <h2 id="modulos-title" className="font-display border-b border-[var(--border-strong)] pb-3 text-2xl font-bold tracking-tight">
              Módulos de Teresina por Dentro
            </h2>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {PROJECT_01_NAV.modules.map(({ href, title, description }) => (
                <Link key={href} href={href} className="atlas-card atlas-card-hover block p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display font-semibold">{title}</h3>
                    <ArrowUpRight className="size-4 shrink-0 text-[var(--accent-ink)]" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{description}</p>
                </Link>
              ))}
            </div>
        </section>
      </main>
    </div>
  );
}
