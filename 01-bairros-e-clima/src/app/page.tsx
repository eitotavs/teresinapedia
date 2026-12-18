import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Database,
  Download,
  Map, CloudSun, Sparkles, Wallet, Bus, Trees, Store, Landmark,
} from "lucide-react";
import manifest from "../../public/data/manifest.json";
import { AtlasCoverMap } from "@/components/home/AtlasCoverMap";
import { PonteEstaiadaBg } from "@/components/home/PonteEstaiadaBg";
import { Header } from "@/components/layout/Header";
import { CornerCard } from "@/components/ui/CornerCard";
import { LiveWeatherPill } from "@/components/ui/LiveWeatherPill";
import { MetricExplainTrigger } from "@/components/ui/MetricExplainModal";
import { TeresinaEmblem } from "@/components/ui/TeresinaEmblem";
import { dengue, geo, ibge } from "@/lib/atlas-data";
import { PROJECT_01_NAV } from "@/lib/catalog";
import { ESPECIAIS, especialHref, type Especial } from "@/lib/especiais";
import { formatDateBR, formatDecimal, formatInt } from "@/lib/format";

const [destaque, ...proximos] = ESPECIAIS;
const editionIcons = { "01": Map, "02": Wallet, "03": Bus, "04": Trees, "05": Store, "06": Landmark };
const moduleIcons = { bairros: Map, clima: CloudSun, perguntar: Sparkles };

const STATUS_LABELS: Record<Especial["status"], string> = {
  "no-ar": "No ar",
  "em-construcao": "Em breve",
  planejado: "Na fila",
};

function EspecialStatus({ especial }: { especial: Especial }) {
  const href = especialHref(especial);
  const status = especial.status === "no-ar" && !href ? "em-construcao" : especial.status;

  return (
    <span className="portal-status" data-status={status}>
      <span aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

function EspecialCard({ especial }: { especial: Especial }) {
  const href = especialHref(especial);
  const Icon = editionIcons[especial.codigo];

  return (
    <article id={especial.slug} className="portal-edition flex flex-col">
      <div className="portal-edition-heading">
        <span className="portal-edition-code" aria-label={`Projeto ${especial.codigo}`}>
          <Icon className="portal-edition-icon" aria-hidden="true" />
          {especial.codigo}
        </span>
        <EspecialStatus especial={especial} />
      </div>
      <h3>{especial.titulo}</h3>
      <p className="portal-question">{especial.perguntaCentral}</p>
      <p className="portal-description">{especial.descricao}</p>
      <ul aria-label="Módulos" className="portal-tags">
        {especial.modulos.map((modulo) => <li key={modulo}>{modulo}</li>)}
      </ul>
      <div className="portal-edition-sources">
        <span>{href ? "Fontes" : "Fontes previstas"}</span>
        <p>{especial.fontesOficiais.join(" · ")}</p>
      </div>
      {href && (
        <Link href={href} className="portal-text-link mt-4 self-start">
          Abrir projeto <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </article>
  );
}

export default function PortalPage() {
  const destaqueHref = especialHref(destaque);
  const iqv = ibge.municipio.indice_urbano;
  const indicadores = [
    { label: "Habitantes", value: formatInt(ibge.municipio.populacao), source: "Censo 2022" },
    { label: "Bairros", value: formatInt(ibge.bairros.length), source: "Malha do IBGE" },
    { label: "IQV-THE", value: formatDecimal(iqv), unit: iqv == null ? undefined : "/100", source: "Índice da rede" },
  ];

  return (
    <div className="portal atlas-mesh-bg relative min-h-screen">
      <PonteEstaiadaBg />
      <Header />
      <main id="conteudo" tabIndex={-1} className="relative z-10 scroll-mt-28">
        <section className="portal-wrap portal-hero" aria-labelledby="portal-title">
          <div className="portal-masthead">
            <p className="portal-meta">Teresina, PI <span aria-hidden="true">/</span> IBGE {ibge.municipio.ibge}</p>
            <h1 id="portal-title">Teresinapédia<span aria-hidden="true">.</span></h1>
            <p className="portal-subtitle">A central da Rede Teresinapédia</p>
            <p className="portal-intro">
              Um atlas cívico, independente e apartidário. Conheça os projetos que investigam
              Teresina com dados públicos abertos e imagens de satélite.
            </p>
            <div className="portal-actions">
              <Link href="#projetos" className="portal-cta">
                Explorar projetos <ArrowDown className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <CornerCard className="portal-telemetry min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
              <h2 className="font-display text-base font-bold">Teresina em dados</h2>
              <LiveWeatherPill />
            </div>
            <AtlasCoverMap geo={geo} />
            <dl className="portal-kpis">
              {indicadores.map(({ label, value, unit, source }) => (
                <div key={label} className="min-w-0">
                  <dt>{label}</dt>
                  <dd className="kpi-value">{value}<span>{unit}</span></dd>
                  <dd className="portal-kpi-source">{source}</dd>
                </div>
              ))}
            </dl>
            <div className="portal-dengue">
              <span>InfoDengue · {formatInt(dengue.semanas.length)} semanas na série</span>
              <span>{dengue.latest.label.replace(/^SE (\d+)\/(\d{2})$/, "Semana epid. $1/20$2")}</span>
            </div>
          </CornerCard>
        </section>

        <section id="projetos" className="portal-wrap portal-directory" aria-labelledby="projetos-title">
          <div className="portal-section-heading">
            <h2 id="projetos-title">Projetos da rede</h2>
          </div>
          <article id={destaque.slug} className="portal-feature">
            <div className="portal-feature-code">
              <span>Projeto</span>
              <span className="portal-edition-code">{destaque.codigo}</span>
            </div>
            <div className="portal-feature-body">
              <EspecialStatus especial={destaque} />
              <h3>{destaque.titulo}</h3>
              <p className="portal-question">{destaque.perguntaCentral}</p>
              <p className="portal-description">{destaque.descricao}</p>
              <p className="portal-feature-data">
                {formatInt(ibge.bairros.length)} bairros <span aria-hidden="true">/</span>{" "}
                {formatInt(ibge.zonas.length)} zonas <span aria-hidden="true">/</span>{" "}
                {formatInt(dengue.semanas.length)} semanas de InfoDengue
              </p>
              <div className="portal-edition-sources">
                <span>Fontes</span>
                <p>{destaque.fontesOficiais.join(" · ")}</p>
              </div>
            </div>
            <div className="portal-feature-links">
              {destaqueHref && (
                <Link href={destaqueHref} className="portal-cta">
                  Abrir Projeto 01 <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              )}
              <h4 className="mt-2 text-xs font-semibold text-[var(--ink-secondary)]">Módulos do Projeto 01</h4>
              <ul aria-label="Módulos do Projeto 01">
                {PROJECT_01_NAV.modules.map(({ id, href, title, description }) => {
                  const Icon = moduleIcons[id];
                  return (
                  <li key={href}>
                    <Link href={href}>
                      <Icon className="portal-module-icon" aria-hidden="true" />
                      <span className="portal-module-copy">{title}<small>{description}</small></span>
                      <ArrowUpRight className="ml-auto size-4" aria-hidden="true" />
                    </Link>
                  </li>
                ); })}
              </ul>
            </div>
          </article>

          <div className="portal-editions">
            {proximos.map((especial) => <EspecialCard key={especial.codigo} especial={especial} />)}
          </div>
        </section>

        <section className="portal-wrap portal-transparency" aria-labelledby="transparency-title">
          <div className="portal-section-heading">
            <h2 id="transparency-title">Como funciona a rede</h2>
            <p>Princípios de transparência da Teresinapédia</p>
          </div>
          <div className="portal-pillars">
            <div>
              <Database aria-hidden="true" />
              <h3>Dados oficiais e auditáveis</h3>
              <p>Usamos dados públicos oficiais e séries de pesquisa abertas. O catálogo registra a origem e a data de cada base.</p>
              <a href="/data/manifest.json" className="portal-text-link">
                Consultar catálogo de dados <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            </div>
            <div>
              <BookOpen aria-hidden="true" />
              <h3>Metodologia aberta por métrica</h3>
              <p>As fichas dos indicadores explicam a fórmula, o recorte e os limites de cada medida.</p>
              <MetricExplainTrigger metricId="indice_urbano" label="Como o IQV-THE é calculado?" compact />
            </div>
            <div>
              <Download aria-hidden="true" />
              <h3>Exportação livre em PNG e CSV</h3>
              <p>Baixe imagens e tabelas pelos módulos publicados para citar, compartilhar ou analisar os dados.</p>
              <Link href="/01#modulos" className="portal-text-link">
                Ver módulos do Projeto 01 <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="portal-footer">
        <div className="portal-wrap">
          <div className="portal-source-status">
            <h2>Status das fontes</h2>
            <ul>
              <li>IBGE · Censo 2022</li>
              <li>Open-Meteo · consulta em tempo real</li>
              <li>InfoDengue · última semana disponível: {dengue.latest.label}</li>
            </ul>
            <p>Última atualização das bases <time dateTime={manifest.updated_at}>{formatDateBR(manifest.updated_at)}</time></p>
          </div>
          <div className="portal-footer-brand">
            <Link href="/" className="flex items-center gap-2 font-display font-bold">
              <TeresinaEmblem variant="mark" className="size-7" />
              Rede Teresinapédia
            </Link>
            <p>Atlas cívico independente de Teresina, Piauí</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
