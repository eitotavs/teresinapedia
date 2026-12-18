import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { BairroQuickSearch } from "@/components/home/BairroQuickSearch";
import { HomeInteractiveMap } from "@/components/home/HomeInteractiveMap";
import { PonteEstaiadaBg } from "@/components/home/PonteEstaiadaBg";
import { Header } from "@/components/layout/Header";
import { CornerCard } from "@/components/ui/CornerCard";
import { geo, ibge } from "@/lib/atlas-data";
import { PROJECT_01_NAV } from "@/lib/catalog";
import { ESPECIAIS } from "@/lib/especiais";
import { formatDateBR } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const [projeto] = ESPECIAIS;

export const metadata = pageMetadata(
  PROJECT_01_NAV.href,
  `${projeto.titulo} | Projeto 01 · Teresinapédia`,
  "Explore a malha de bairros de Teresina, compare indicadores do IBGE e acesse dados de clima e dengue no Projeto 01 da Teresinapédia.",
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
    <div className="atlas-mesh-bg relative min-h-screen">
      <PonteEstaiadaBg />
      <div className="relative z-10">
        <Header project={PROJECT_01_NAV} />
        <main id="conteudo" tabIndex={-1} className="mx-auto grid max-w-[1280px] scroll-mt-28 items-start gap-6 px-4 py-8 pb-24 sm:px-6 lg:grid-cols-12 lg:py-12">
          <CornerCard largeCorner className="z-10 space-y-5 p-6 lg:col-span-5">
            <p className="font-mono-hud text-xs text-[var(--ink-secondary)]">
              Projeto 01 · Teresina, PI · IBGE {municipio.ibge}
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight">
              Como é viver nos {bairros.length} bairros de Teresina?
            </h1>
            <p className="font-display text-base font-semibold">{projeto.titulo}</p>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              Consulte sombra, asfalto, drenagem, qualidade de vida e o calor do B-R-O Bró
              com dados do IBGE Censo 2022, Landsat 9, Open-Meteo e InfoDengue.
            </p>
            <BairroQuickSearch bairros={searchItems} />
            <Link href="#modulos" className="portal-text-link">
              Explorar módulos <ArrowDown className="size-4" aria-hidden="true" />
            </Link>
            <p className="font-mono-hud text-xs text-[var(--ink-secondary)]">
              Base de bairros atualizada em <time dateTime={updated_at}>{formatDateBR(updated_at)}</time>
            </p>
          </CornerCard>

          <div className="editorial-corner min-w-0 lg:col-span-7">
            <HomeInteractiveMap geo={geo} bairros={bairros} municipio={municipio} />
          </div>

          <section id="modulos" className="scroll-mt-32 lg:col-span-12" aria-labelledby="modulos-title">
            <h2 id="modulos-title" className="font-display border-b border-[var(--border-strong)] pb-3 text-2xl font-bold tracking-tight">
              Módulos do Projeto 01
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
    </div>
  );
}
