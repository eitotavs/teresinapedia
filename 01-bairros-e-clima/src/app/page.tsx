import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  Database,
  Download,
  Map, CloudSun, Sparkles, Wallet, Bus, Trees, Store, Landmark, TrendingUp,
} from "lucide-react";
import manifest from "../../public/data/manifest.json";
import redeResumoJson from "../../public/data/rede_resumo.json";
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
import type { RedeResumo } from "@/lib/rede-resumo";

const redeResumo = redeResumoJson as unknown as RedeResumo;

type LiveChip = { label: string; value: string };

function formatBRL(v: number | null | undefined, digits = 2): string {
  if (v == null) return "—";
  return `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

function formatRefMes(ref: string): string {
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const [y, m] = ref.split("-");
  const idx = Number(m) - 1;
  return meses[idx] ? `${meses[idx]}/${y.slice(2)}` : ref;
}

function getLiveChips(codigo: Especial["codigo"]): LiveChip[] {
  if (codigo === "01") {
    const topBairro = [...ibge.bairros]
      .filter((b) => b.iqv_elegivel !== false && b.indice_urbano != null)
      .sort((a, b) => (b.indice_urbano ?? 0) - (a.indice_urbano ?? 0))[0];
    const anoAtual = dengue.resumo_anual[0];
    return [
      topBairro ? { label: "Top IQV", value: `${topBairro.nome} · ${formatDecimal(topBairro.indice_urbano)}` } : null,
      anoAtual ? { label: `Dengue ${anoAtual.ano}`, value: `${formatInt(anoAtual.casos_notificados)} notif.` } : null,
    ].filter((c): c is LiveChip => Boolean(c));
  }
  if (codigo === "02") {
    const g = redeResumo.gasolina;
    const p = redeResumo.voos.piorHora;
    return [
      g.min != null && g.max != null ? { label: "Gasolina", value: `${formatBRL(g.min)}–${formatBRL(g.max)} (n=${g.n})` } : null,
      p ? { label: "Pior voo SBTE", value: `${p.hora} · ${formatDecimal(p.riscoPct)}% risco` } : null,
    ].filter((c): c is LiveChip => Boolean(c));
  }
  if (codigo === "03" && redeResumo.infra) {
    const ap = redeResumo.infra.apagoes;
    const on = redeResumo.infra.onibus;
    return [
      {
        label: `DEC ${ap.anoCompleto}`,
        value: `${formatDecimal(ap.decMedioExclusivos, 2)} h · ${ap.conjuntosAcimaLimite}/${ap.conjuntosAtivos} acima do teto`,
      },
      {
        label: "Ônibus no sol",
        value: `${on.bairrosCriticosSol} bairros críticos · ${formatInt(on.paradasOsm)} paradas`,
      },
    ];
  }
  if (codigo === "04" && redeResumo.ambiente) {
    const mb = redeResumo.ambiente.mapbiomas;
    const qm = redeResumo.ambiente.queimadas;
    return [
      {
        label: `Mancha ${mb.periodo[0]}–${mb.periodo[1]}`,
        value: `${formatDecimal(mb.urbanaFator, 2)}× (+${formatInt(mb.urbanaCamposFutebol)} campos)`,
      },
      {
        label: `Queimadas ${qm.anoMaisRecente.ano}`,
        value: `${formatInt(qm.anoMaisRecente.teresina)} focos THE · ${formatInt(qm.totalSerie)} série`,
      },
    ];
  }
  if (codigo === "07") {
    const c = redeResumo.inflacao.cestaBasica;
    const br = redeResumo.inflacao.br;
    const varStr = c.varMesPct != null ? ` (${c.varMesPct >= 0 ? "+" : ""}${formatDecimal(c.varMesPct)}%)` : "";
    return [
      { label: `Cesta ${formatRefMes(c.mes)}`, value: `${formatBRL(c.valor)}${varStr}` },
      br.a12 != null ? { label: "IPCA 12m", value: `${br.a12 >= 0 ? "+" : ""}${formatDecimal(br.a12)}%` } : null,
    ].filter((c): c is LiveChip => Boolean(c));
  }
  return [];
}

const editionIcons = { "01": Map, "02": Wallet, "03": Bus, "04": Trees, "05": Store, "06": Landmark, "07": TrendingUp };
const moduleIcons = { bairros: Map, clima: CloudSun, perguntar: Sparkles };

const STATUS_LABELS: Record<Especial["status"], string> = {
  "no-ar": "No ar",
  "em-construcao": "Em desenvolvimento",
  planejado: "Na fila",
};

function EspecialStatus({ especial }: { especial: Especial }) {
  const href = especialHref(especial);
  const status = especial.status === "no-ar" && !href ? "em-construcao" : especial.status;
  const progresso =
    status === "em-construcao" && typeof especial.progresso === "number"
      ? Math.max(0, Math.min(100, Math.round(especial.progresso)))
      : undefined;

  return (
    <span className="portal-status-group">
      <span className="portal-status" data-status={status}>
        <span aria-hidden="true" />
        {STATUS_LABELS[status]}
        {progresso != null && (
          <>
            <span className="portal-status-sep" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{progresso}%</span>
          </>
        )}
      </span>
      {progresso != null && (
        <span
          className="portal-progress"
          role="progressbar"
          aria-valuenow={progresso}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progresso de ${especial.titulo}: ${progresso}%`}
        >
          <span className="portal-progress-fill" style={{ width: `${progresso}%` }} />
        </span>
      )}
    </span>
  );
}

function EspecialRow({ especial }: { especial: Especial }) {
  const href = especialHref(especial);
  const status = especial.status === "no-ar" && !href ? "em-construcao" : especial.status;
  const Icon = editionIcons[especial.codigo];
  const isLive = status === "no-ar" && Boolean(href);
  const isDev = status === "em-construcao" && Boolean(href);
  const isProject01 = especial.codigo === "01";
  const isExternal = Boolean(href && /^https?:\/\//.test(href));
  const liveChips = isLive || isDev ? getLiveChips(especial.codigo) : [];

  return (
    <article
      id={especial.slug}
      className="portal-row"
      data-status={status}
    >
      <div className="portal-row-lead">
        <span className="portal-row-icon" aria-hidden="true">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="portal-row-code">{especial.codigo}</span>
      </div>

      <div className="portal-row-main">
        <div className="portal-row-titleline">
          <h3>{especial.titulo}</h3>
          <EspecialStatus especial={especial} />
        </div>
        <p className="portal-row-question">{especial.perguntaCentral}</p>
        <p className="portal-row-description">{especial.descricao}</p>

        {liveChips.length > 0 && (
          <ul aria-label={`Destaques atuais de ${especial.titulo}`} className="mt-2.5 flex flex-wrap gap-2">
            {liveChips.map((chip) => (
              <li
                key={chip.label}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs"
              >
                <span className="text-[var(--ink-secondary)]">{chip.label}:</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--ink)]">{chip.value}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="portal-row-meta">
          <ul aria-label={`Módulos de ${especial.titulo}`} className="portal-row-tags">
            {isProject01
              ? PROJECT_01_NAV.modules.map(({ id, href: modHref, title }) => {
                  const ModIcon = moduleIcons[id];
                  return (
                    <li key={modHref}>
                      <Link href={modHref} className="portal-row-tag-link">
                        <ModIcon className="size-3.5" aria-hidden="true" />
                        {title}
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })
              : especial.modulos.map((modulo) => (
                  <li key={modulo} className="portal-row-tag">
                    {modulo}
                  </li>
                ))}
          </ul>

          <span className="portal-row-sources">
            <strong>{href ? "Fontes:" : "Fontes previstas:"}</strong>{" "}
            {especial.fontesOficiais.join(" · ")}
          </span>
        </div>
      </div>

      <div className="portal-row-action">
        {isLive && href ? (
          isExternal || !isProject01 ? (
            <a href={href} className="portal-cta portal-row-cta">
              Abrir projeto <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          ) : (
            <Link href={href} className="portal-cta portal-row-cta">
              Abrir projeto <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          )
        ) : isDev && href ? (
          isExternal || !isProject01 ? (
            <a href={href} className="portal-cta-dev portal-row-cta">
              Abrir prévia <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          ) : (
            <Link href={href} className="portal-cta-dev portal-row-cta">
              Abrir prévia <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          )
        ) : especial.href && /^\/(?![\/\\])/.test(especial.href) ? (
          <Link href={especial.href} className="portal-text-link">
            Ver na fila <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="portal-row-pending">No roadmap</span>
        )}
      </div>
    </article>
  );
}

export default function PortalPage() {
  const iqv = ibge.municipio.indice_urbano;
  const countNoAr = ESPECIAIS.filter((e) => e.status === "no-ar").length;
  const countDev = ESPECIAIS.filter((e) => e.status === "em-construcao").length;
  const countFila = ESPECIAIS.filter((e) => e.status === "planejado").length;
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
            <p>
              {countNoAr} no ar
              {countDev > 0 ? ` · ${countDev} em desenvolvimento` : ""}
              {countFila > 0 ? ` · ${countFila} na fila` : ""}
            </p>
          </div>
          <div className="portal-row-list">
            {ESPECIAIS.map((especial) => (
              <EspecialRow key={especial.codigo} especial={especial} />
            ))}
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
              <p>Usamos dados públicos oficiais e séries de pesquisa abertas. O painel de saúde registra a origem, a data e as ressalvas de cada base.</p>
              <Link href="/status" className="portal-text-link">
                Abrir painel de transparência (/status) <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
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
                Ver módulos de Teresina por Dentro <ArrowUpRight className="size-4" aria-hidden="true" />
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
            <p>Última atualização das bases <time dateTime={manifest.updated_at}>{formatDateBR(manifest.updated_at)}</time> · <Link href="/status" className="underline underline-offset-4 hover:text-[var(--accent-ink)]">Saúde da rede (/status)</Link></p>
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
