"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Calendar,
  ChevronRight,
  Download,
  Fuel,
  Globe2,
  ImageDown,
  MapPin,
  Plane,
  RefreshCw,
  Search,
  SunMedium,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { download, image, type Row } from "@/lib/export";
import { Active, useQuery } from "@/components/shared";
import {
  InflacaoItemIcon,
  InflacaoPanel,
  InflacaoTimeSeriesChart,
  LocalSeriesChart,
  SectorGrid,
  SubitemHistoryChart,
  type LineSeries,
} from "@/components/InflacaoCharts";
import {
  LEVEL_LABELS,
  LONGO_SERIES_LABELS,
  METRICA_LABELS,
  METRICA_LONG_LABELS,
  buildHierarchyCsvRows,
  buildHierarchyIndex,
  buildRegionalSeriesCsvRows,
  buildSubitemCsvRows,
  clearSubitensCache,
  fetchHierarquia,
  fetchResumo,
  fetchSubitensAno,
  fetchTeresina,
  findGroupNodeByParam,
  findGrupoByParam,
  formatDateBR,
  formatHorasTrabalho,
  formatMonthLong,
  formatMonthShort,
  formatNumberBR,
  formatPct,
  formatPeso,
  formatReais,
  getAncestorGroupCode,
  getBreadcrumb,
  getChildren,
  getLatestAnpByProduct,
  getLatestValid,
  getMetricValue,
  isFiniteNumber,
  rankMovers,
  searchNodes,
  type CsvRow,
  type HierarquiaData,
  type HierarquiaNode,
  type MetricaKey,
  type RegiaoId,
  type ResumoData,
  type SubitensAnoData,
  type TeresinaData,
} from "@/lib/inflacao";

const METRICAS: MetricaKey[] = ["m", "ano", "a12"];
const QUICK_SEARCH_CHIPS = [
  "Tomate",
  "Energia elétrica",
  "Gasolina",
  "Aluguel",
] as const;

type SortMode = "alta" | "queda" | "peso" | "nome";

function toneForVar(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return "";
  if (value > 0.005) return " is-up";
  if (value < -0.005) return " is-down";
  return "";
}

function formatGenericValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") {
    return Number.isFinite(value) ? formatNumberBR(value, 2) : "—";
  }
  return String(value);
}

function UnavailableLocalBody({
  fonte,
  motivo,
}: {
  fonte: string;
  motivo: string | null;
}) {
  return (
    <div className="infl-unavail">
      <div className="infl-unavail-head">
        <span className="infl-status-pill is-off">Indisponível no recorte</span>
        <span className="infl-unavail-source">{fonte}</span>
      </div>
      <p className="infl-unavail-reason">
        {motivo ||
          "Série oficial temporariamente indisponível na última execução do pipeline."}
      </p>
    </div>
  );
}

function GenericLocalTable({
  series,
}: {
  series: Record<string, unknown>[];
}) {
  const recent = series.slice(-6).reverse();
  if (!recent.length) {
    return <p className="infl-muted-note">Nenhum registro publicado nesta série.</p>;
  }
  const cols = Object.keys(recent[0]).slice(0, 4);
  return (
    <div className="infl-mini-table-wrap">
      <table className="infl-mini-table">
        <thead>
          <tr>
            {cols.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {recent.map((row, idx) => (
            <tr key={idx}>
              {cols.map((col) => (
                <td key={col}>{formatGenericValue(row[col])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const BOLSO_URL = "https://teresinapedia-bolso.vercel.app";

function ModuleShortcuts() {
  return (
    <div className="infl-shortcuts" aria-label="Módulos de Quanto Custa, Teresina?">
      <a href={`${BOLSO_URL}/`} className="infl-shortcut-card">
        <Fuel aria-hidden="true" />
        <div>
          <strong>Gasolina em Teresina</strong>
          <span>Preços semanais por posto e bairro (ANP)</span>
        </div>
        <ArrowRight aria-hidden="true" />
      </a>
      <a href={`${BOLSO_URL}/voos`} className="infl-shortcut-card">
        <Plane aria-hidden="true" />
        <div>
          <strong>Voos em SBTE</strong>
          <span>Pontualidade, atrasos e cancelamentos (ANAC)</span>
        </div>
        <ArrowRight aria-hidden="true" />
      </a>
      <a href={`${BOLSO_URL}/solar`} className="infl-shortcut-card">
        <SunMedium aria-hidden="true" />
        <div>
          <strong>Energia solar</strong>
          <span>Simulador residencial B1 Equatorial PI (INPE/ANEEL)</span>
        </div>
        <ArrowRight aria-hidden="true" />
      </a>
    </div>
  );
}

export default function InflacaoPage() {
  const { query, change } = useQuery();

  const [loading, setLoading] = useState(true);
  const [reloadToken, setReloadToken] = useState(0);
  const [resumo, setResumo] = useState<ResumoData | null>(null);
  const [hierarquia, setHierarquia] = useState<HierarquiaData | null>(null);
  const [teresina, setTeresina] = useState<TeresinaData | null>(null);

  const [searchText, setSearchText] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("alta");
  const [showLongo, setShowLongo] = useState(false);
  const [chartWindow, setChartWindow] = useState<"24" | "60" | "all">("60");
  const [longoSince, setLongoSince] = useState<"1995" | "all">("1995");
  const [sinapiMode, setSinapiMode] = useState<"com" | "sem">("com");

  const [subitemFetch, setSubitemFetch] = useState<{
    ano: number;
    data: SubitensAnoData | null;
  } | null>(null);
  const [detailEl, setDetailEl] = useState<HTMLDivElement | null>(null);
  const [detailPngStatus, setDetailPngStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    void Promise.all([fetchResumo(), fetchHierarquia(), fetchTeresina()]).then(
      ([resData, hierData, theData]) => {
        if (cancelled) return;
        setResumo(resData);
        setHierarquia(hierData);
        setTeresina(theData);
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const handleRetryBaseData = useCallback(() => {
    clearSubitensCache();
    setSubitemFetch(null);
    setLoading(true);
    setReloadToken((n) => n + 1);
  }, []);

  // Parâmetros sincronizados na URL
  const metricaParam = query.get("metrica");
  const metrica: MetricaKey =
    metricaParam === "m" || metricaParam === "ano" || metricaParam === "a12"
      ? metricaParam
      : "a12";

  const neRegions = useMemo(
    () =>
      (resumo?.regioes ?? []).filter((r) => r.id !== "BR") as {
        id: RegiaoId;
        nome: string;
        tipo: string;
      }[],
    [resumo],
  );

  const regiaoParam = query.get("regiao") as RegiaoId | null;
  const regiao: RegiaoId =
    neRegions.find((r) => r.id === regiaoParam)?.id ??
    neRegions[0]?.id ??
    "FOR";
  const regiaoNome =
    neRegions.find((r) => r.id === regiao)?.nome ?? "Fortaleza";

  const visaoParam = query.get("visao");
  const visao: "geral" | "setores" =
    visaoParam === "setores" ? "setores" : "geral";

  const anosDisponiveis = useMemo(
    () =>
      [...(resumo?.meta.anosDisponiveis ?? [])].sort((a, b) => b - a),
    [resumo],
  );
  const anoParam = Number(query.get("ano"));
  const selectedAno =
    anosDisponiveis.includes(anoParam)
      ? anoParam
      : (anosDisponiveis[0] ?? new Date().getFullYear());

  // Índice da árvore hierárquica
  const tree = useMemo(
    () => buildHierarchyIndex(hierarquia?.nodes ?? []),
    [hierarquia],
  );

  const grupoParam = query.get("grupo") ?? "";
  const activeGrupo = useMemo(
    () => findGrupoByParam(resumo?.grupos ?? [], tree.byCode, grupoParam),
    [resumo, tree.byCode, grupoParam],
  );

  const itemParam = query.get("item") ?? "";
  const selectedNode: HierarquiaNode | null = useMemo(() => {
    if (itemParam && tree.byCode.has(itemParam)) {
      return tree.byCode.get(itemParam) ?? null;
    }
    if (grupoParam && hierarquia) {
      return findGroupNodeByParam(
        resumo?.grupos ?? [],
        hierarquia.nodes,
        tree.byCode,
        grupoParam,
      );
    }
    return null;
  }, [itemParam, grupoParam, hierarquia, resumo, tree.byCode]);

  // Nível pai exibido na lista de drill-down (se o nó selecionado for folha, mantém os irmãos visíveis)
  const browseBranch: HierarquiaNode | null = useMemo(() => {
    if (!selectedNode) return tree.root;
    const kids = getChildren(tree.childrenByParent, selectedNode.codigo);
    if (kids.length > 0) return selectedNode;
    return selectedNode.pai
      ? (tree.byCode.get(selectedNode.pai) ?? tree.root)
      : tree.root;
  }, [selectedNode, tree]);

  const breadcrumb = useMemo(() => {
    if (selectedNode) return getBreadcrumb(tree.byCode, selectedNode.codigo);
    return tree.root ? [tree.root] : [];
  }, [selectedNode, tree]);

  const branchChildren = useMemo(() => {
    const parentCode = browseBranch?.codigo ?? null;
    const list = getChildren(tree.childrenByParent, parentCode);
    const copy = [...list];
    copy.sort((a, b) => {
      if (sortMode === "nome") {
        return a.nome.localeCompare(b.nome, "pt-BR");
      }
      if (sortMode === "peso") {
        return (
          (b.pesoAtual ?? -Infinity) - (a.pesoAtual ?? -Infinity) ||
          a.nome.localeCompare(b.nome, "pt-BR")
        );
      }
      const va = getMetricValue(a, metrica);
      const vb = getMetricValue(b, metrica);
      if (va === null && vb === null) return a.nome.localeCompare(b.nome, "pt-BR");
      if (va === null) return 1;
      if (vb === null) return -1;
      return sortMode === "alta" ? vb - va : va - vb;
    });
    return copy;
  }, [browseBranch, tree, sortMode, metrica]);

  const movers = useMemo(
    () => rankMovers(branchChildren, metrica, 5),
    [branchChildren, metrica],
  );

  const searchResults = useMemo(() => {
    if (!hierarquia?.nodes.length || !searchText.trim()) return [];
    return searchNodes(hierarquia.nodes, searchText, 24);
  }, [hierarquia, searchText]);

  // Carregamento sob demanda de subitens-YYYY.json quando um nó é selecionado
  const detailNodeCode = selectedNode?.codigo ?? null;
  const shouldLoadSubitems = Boolean(detailNodeCode && anosDisponiveis.length);

  useEffect(() => {
    if (!shouldLoadSubitems) return;
    let cancelled = false;
    void fetchSubitensAno(selectedAno).then((data) => {
      if (cancelled) return;
      setSubitemFetch({ ano: selectedAno, data });
    });
    return () => {
      cancelled = true;
    };
  }, [shouldLoadSubitems, selectedAno]);

  const subitemLoading =
    shouldLoadSubitems && subitemFetch?.ano !== selectedAno;
  const subitemYearData =
    shouldLoadSubitems && subitemFetch?.ano === selectedAno
      ? subitemFetch.data
      : null;
  const subitemError =
    shouldLoadSubitems &&
    subitemFetch?.ano === selectedAno &&
    subitemFetch.data === null;

  const selectHierarchyNode = useCallback(
    (node: HierarquiaNode | null) => {
      if (!node || node.nivel === 0) {
        change({ grupo: "", item: "" });
        return;
      }
      const ancestorGroup = getAncestorGroupCode(tree.byCode, node.codigo);
      if (node.nivel === 1) {
        change({ grupo: node.codigo, item: "" });
      } else {
        change({ grupo: ancestorGroup, item: node.codigo });
      }
    },
    [change, tree.byCode],
  );

  // Estado de carregamento inicial (esqueleto estrutural)
  if (loading) {
    return (
      <>
        <div className="intro">
          <div>
            <div className="edition">
              Especial 07 <span>/</span> Termômetro da Inflação
            </div>
            <h1>Quanto a inflação está pesando no bolso em Teresina?</h1>
            <div className="infl-skeleton-line w-64" />
          </div>
        </div>
        <div className="columns">
          <div className="infl-skeleton-card" />
          <div className="infl-skeleton-card" />
        </div>
        <div className="infl-skeleton-card mt-5" />
      </>
    );
  }

  // Estado vazio honesto quando os JSONs do pipeline ainda não foram sincronizados
  if (!resumo || !hierarquia) {
    return (
      <>
        <div className="intro">
          <div>
            <div className="edition">
              Especial 07 <span>/</span> Termômetro da Inflação
            </div>
            <h1>Quanto a inflação está pesando no bolso em Teresina?</h1>
            <div className="source">
              <span className="infl-status-pill is-off">
                Aguardando sincronização
              </span>
              <span className="source-date">
                IBGE · BCB · DIEESE · SINAPI-PI
              </span>
            </div>
          </div>
        </div>

        <section className="infl-empty" role="status">
          <div className="infl-empty-icon" aria-hidden="true">
            <AlertCircle />
          </div>
          <h2>Dados de inflação ainda não sincronizados — execute o pipeline</h2>
          <p>
            Os arquivos estáticos em <code>public/data/inflacao/</code> ainda não
            foram gerados. Esta página não usa números fictícios nem amostras de
            demonstração — ela só exibe indicadores após a coleta oficial.
          </p>
          <div className="infl-empty-cmd">
            <code>python pipelines/inflacao.py</code>
          </div>
          <div className="infl-empty-actions">
            <button
              type="button"
              className="infl-btn-primary"
              onClick={handleRetryBaseData}
            >
              <RefreshCw />
              Tentar novamente
            </button>
          </div>
        </section>

        <div className="infl-local-section">
          <h2>Enquanto isso, explore os módulos já sincronizados</h2>
          <ModuleShortcuts />
        </div>
      </>
    );
  }

  // Cálculos de KPIs a partir dos dados reais
  const brSeries = resumo.serieRegioes.BR;
  const neSeries = resumo.serieRegioes[regiao];
  const brM = getLatestValid(brSeries?.m);
  const brAno = getLatestValid(brSeries?.ano);
  const br12 = getLatestValid(brSeries?.a12);
  const neM = getLatestValid(neSeries?.m);
  const neAno = getLatestValid(neSeries?.ano);
  const ne12 = getLatestValid(neSeries?.a12);

  const refLabelLong = formatMonthLong(resumo.meta.ultimaReferencia);
  const refLabelShort = formatMonthShort(resumo.meta.ultimaReferencia);

  const dieeseLatest =
    teresina?.dieeseCesta.disponivel && teresina.dieeseCesta.series.length > 0
      ? [...teresina.dieeseCesta.series]
          .reverse()
          .find((p) => isFiniteNumber(p.valor)) ?? null
      : null;

  const sinapiLatest =
    teresina?.sinapiPi.disponivel && teresina.sinapiPi.series.length > 0
      ? [...teresina.sinapiPi.series]
          .reverse()
          .find((p) =>
            isFiniteNumber(
              sinapiMode === "com" ? p.custoComDeson : p.custoSemDeson,
            ),
          ) ?? null
      : null;

  // Séries do gráfico histórico principal
  const hasLongo =
    resumo.mesesLongo.length > 0 &&
    Object.keys(resumo.serieGeralLongo ?? {}).length > 0;
  const usingLongo = visao === "geral" && showLongo && hasLongo;

  let mainChartMeses = resumo.meses;
  let mainChartSeries: LineSeries[] = [];
  let mainChartRows: CsvRow[] = [];
  let mainChartTitle = `IPCA · Brasil vs. ${regiaoNome} (${METRICA_LABELS[metrica]})`;
  let mainChartSource =
    chartWindow === "all" && visao === "geral"
      ? `IBGE SIDRA · ${resumo.meta.bases.ipcaAnterior} + ${resumo.meta.bases.ipcaAtual} · Ref. ${refLabelShort}`
      : `IBGE SIDRA · ${resumo.meta.bases.ipcaAtual} · Ref. ${refLabelShort}`;

  if (usingLongo) {
    const startIdx =
      longoSince === "1995"
        ? Math.max(
            0,
            resumo.mesesLongo.findIndex((m) => m >= "1995-01"),
          )
        : 0;
    mainChartMeses = resumo.mesesLongo.slice(startIdx);
    const keys = Object.keys(resumo.serieGeralLongo);
    const palette: Record<string, { color: string; dashed?: boolean }> = {
      BR: { color: "#3b82f6" },
      INPC_BR: { color: "#f59e0b", dashed: true },
      IGPM: { color: "#10b981", dashed: true },
    };
    mainChartSeries = keys.map((key, idx) => ({
      id: key,
      label: LONGO_SERIES_LABELS[key] ?? key,
      color:
        palette[key]?.color ??
        ["#3b82f6", "#f59e0b", "#10b981", "#f43f5e"][idx % 4],
      dashed: palette[key]?.dashed ?? idx > 0,
      values: (resumo.serieGeralLongo[key] ?? []).slice(startIdx),
    }));
    mainChartRows = mainChartMeses.map((mes, idx) => {
      const row: CsvRow = { mes };
      for (const key of keys) {
        row[key] = resumo.serieGeralLongo[key]?.[startIdx + idx] ?? null;
      }
      return row;
    });
    mainChartTitle =
      longoSince === "1995"
        ? "Série longa mensal (Pós-Real, 1995+) · IPCA × INPC × IGP-M"
        : "Série longa mensal (Desde 1979) · IPCA × INPC × IGP-M";
    mainChartSource = `IBGE & Banco Central (SGS) · Série mensal longa até ${refLabelShort}`;
  } else {
    const sliceCount =
      chartWindow === "24" ? 24 : chartWindow === "60" ? 60 : resumo.meses.length;
    const startIdx = Math.max(0, resumo.meses.length - sliceCount);
    mainChartMeses = resumo.meses.slice(startIdx);

    if (visao === "setores" && activeGrupo) {
      mainChartSeries = [
        {
          id: activeGrupo.codigo,
          label: activeGrupo.nome,
          color: "#3b82f6",
          values: (activeGrupo[metrica] ?? []).slice(startIdx),
        },
        {
          id: "BR",
          label: "IPCA Geral Brasil",
          color: "#f59e0b",
          dashed: true,
          values: (brSeries?.[metrica] ?? []).slice(startIdx),
        },
      ];
      mainChartRows = mainChartMeses.map((mes, idx) => ({
        mes,
        metrica: METRICA_LABELS[metrica],
        grupo_codigo: activeGrupo.codigo,
        grupo_nome: activeGrupo.nome,
        grupo_pct: activeGrupo[metrica]?.[startIdx + idx] ?? null,
        ipca_brasil_pct: brSeries?.[metrica]?.[startIdx + idx] ?? null,
      }));
      mainChartTitle = `Setor ${activeGrupo.nome} vs. IPCA Brasil (${METRICA_LABELS[metrica]})`;
    } else {
      mainChartSeries = [
        {
          id: "BR",
          label: "Brasil",
          color: "#3b82f6",
          values: (brSeries?.[metrica] ?? []).slice(startIdx),
        },
        {
          id: regiao,
          label: regiaoNome,
          color: "#f59e0b",
          dashed: true,
          values: (neSeries?.[metrica] ?? []).slice(startIdx),
        },
      ];
      mainChartRows = buildRegionalSeriesCsvRows(resumo, regiao, metrica).slice(
        startIdx,
      );
    }
  }

  // CSV do resumo + BCB
  const kpiCsvRows: CsvRow[] = [
    {
      recorte: "IPCA Brasil",
      referencia: resumo.meta.ultimaReferencia,
      mes_pct: brM?.value ?? null,
      ano_pct: brAno?.value ?? null,
      acum_12m_pct: br12?.value ?? null,
    },
    {
      recorte: `IPCA ${regiaoNome}`,
      referencia: resumo.meta.ultimaReferencia,
      mes_pct: neM?.value ?? null,
      ano_pct: neAno?.value ?? null,
      acum_12m_pct: ne12?.value ?? null,
    },
  ];

  const bcbCsvRows: CsvRow[] = (resumo.bcb?.series ?? []).map((s) => ({
    referencia: resumo.bcb.ultimaRef,
    serie_sgs: s.id,
    indice: s.nome,
    mensal_pct: s.valor,
    acum_12m_pct: s.a12,
  }));

  const explorerCsvRows = buildHierarchyCsvRows(
    branchChildren,
    hierarquia.ultimaReferencia,
  );

  const selectedSubitemSerie =
    selectedNode && subitemYearData
      ? (subitemYearData.series[selectedNode.codigo] ?? null)
      : null;

  const subitemCsvRows =
    selectedNode && subitemYearData && selectedSubitemSerie
      ? buildSubitemCsvRows(selectedNode, subitemYearData, selectedSubitemSerie)
      : [];

  const scopeParts = [
    METRICA_LABELS[metrica],
    `Brasil vs. ${regiaoNome}`,
    visao === "setores" && activeGrupo ? activeGrupo.nome : "Índice Geral",
    selectedNode ? `${LEVEL_LABELS[selectedNode.nivel]}: ${selectedNode.nome}` : "",
    selectedNode ? `Ano ${selectedAno}` : "",
  ].filter(Boolean);

  return (
    <>
      <div className="intro">
        <div>
          <div className="edition">
            Especial 07 <span>/</span> Termômetro da Inflação
          </div>
          <h1>Quanto a inflação está pesando no bolso em Teresina?</h1>
          <div className="source">
            <a
              href="/inflacao/data/manifest.json"
              className="source-pill"
              title="Ver manifesto de fontes e hashes"
            >
              <BadgeCheck />
              IBGE · BCB · DIEESE · SINAPI-PI
            </a>
            <span className="source-date">
              Ref. {refLabelShort} · Atualizado em{" "}
              {formatDateBR(resumo.meta.atualizadoEm)}
            </span>
          </div>

          <div
            className="infl-scope-strip"
            aria-label="Transparência geográfica e temporal dos dados"
          >
            <div className="infl-scope-item">
              <Globe2 aria-hidden="true" />
              <div>
                <strong>IPCA · Brasil e Capitais NE (IBGE)</strong>
                <span>
                  Teresina não está nas 16 áreas do IPCA/IBGE; comparamos Brasil
                  com Fortaleza, São Luís e Recife.
                </span>
              </div>
            </div>
            <div className="infl-scope-item">
              <MapPin aria-hidden="true" />
              <div>
                <strong>Local · Teresina e Piauí</strong>
                <span>
                  Cesta Básica (DIEESE), Construção (SINAPI-PI), CEPRO-PI e ANP
                  separados abaixo.
                </span>
              </div>
            </div>
            <div className="infl-scope-item">
              <Calendar aria-hidden="true" />
              <div>
                <strong>Frequência oficial mensal</strong>
                <span>
                  Índices oficiais são divulgados mês a mês — não existe
                  inflação oficial diária.
                </span>
              </div>
            </div>
          </div>

          <details className="methodology">
            <summary>
              <BookOpen />
              Como ler esta página
            </summary>
            <div>
              <p>{resumo.meta.notaMetodologica}</p>
              <p>
                Bases oficiais utilizadas: <strong>{resumo.meta.bases.ipcaAtual}</strong>{" "}
                e <strong>{resumo.meta.bases.ipcaAnterior}</strong>. Valores ausentes
                ou indisponíveis aparecem explicitamente como <code>—</code>, sem
                estimativas artificiais.
              </p>
              <p>
                <strong>Próxima atualização do IBGE (jan/2027):</strong> segundo a
                Nota Técnica nº 02/2026 do IBGE, a partir do mês de referência{" "}
                <strong>janeiro de 2027</strong> (divulgado em fevereiro de 2027), o
                IPCA passa a usar os pesos da <strong>POF 2024–2025</strong> (353
                subitens) e amplia a cobertura de 16 para 17 áreas com Cuiabá (MT) —
                Teresina continua fora da amostra oficial. Até dez/2026, a base
                vigente permanece POF 2017–2018.
              </p>
            </div>
          </details>
        </div>
      </div>

      <div className="infl-topbar" role="region" aria-label="Filtros de inflação">
        <div className="infl-control-block">
          <span className="infl-control-label">Métrica</span>
          <div className="seg-group" role="group" aria-label="Métrica de inflação">
            {METRICAS.map((key) => (
              <button
                key={key}
                type="button"
                className="seg-btn"
                aria-pressed={metrica === key}
                onClick={() =>
                  change({ metrica: key === "a12" ? "" : key }, true)
                }
              >
                {METRICA_LABELS[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="infl-control-block">
          <span className="infl-control-label">Referência Nordeste (IBGE)</span>
          <div className="seg-group" role="group" aria-label="Capital do Nordeste para comparação">
            {neRegions.map((r) => (
              <button
                key={r.id}
                type="button"
                className="seg-btn"
                aria-pressed={regiao === r.id}
                onClick={() =>
                  change({ regiao: r.id === "FOR" ? "" : r.id }, true)
                }
              >
                {r.nome}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Active text={scopeParts.join(" · ")} />

      {/* Bloco 1 (Atrativo principal): Explorer Hierárquico (Setor -> Subgrupo -> Item -> Subitem) */}
      <div id="explorer">
        <InflacaoPanel
          title="Explorer de preços do IPCA Brasil (Setor → Subitem)"
          subtitle={`Recorte nacional do IBGE (não medido em Teresina). Pesquise qualquer produto ou serviço ou navegue pelos 4 níveis do orçamento familiar (Ref. ${formatMonthShort(hierarquia.ultimaReferencia)} · ${hierarquia.base}).`}
          source={`IBGE SIDRA · ${hierarquia.base} · Ref. ${formatMonthShort(hierarquia.ultimaReferencia)}`}
          docKey="explorer"
          rows={explorerCsvRows}
        >
          <div className="infl-search-bar" data-skip>
            <div className="infl-search-input-wrap">
              <Search className="infl-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Buscar item ou serviço (ex.: tomate, energia, gasolina, aluguel)..."
                aria-label="Buscar produto ou serviço no IPCA"
              />
              {searchText && (
                <button
                  type="button"
                  className="infl-search-clear"
                  aria-label="Limpar busca"
                  onClick={() => setSearchText("")}
                >
                  <X />
                </button>
              )}
            </div>
            <div className="infl-quick-chips" role="group" aria-label="Buscas frequentes">
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="infl-chip"
                  onClick={() => setSearchText(chip)}
                >
                  <InflacaoItemIcon name={chip} size="xs" />
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {searchText.trim() !== "" && (
            <div className="infl-search-results" data-skip>
              <div className="infl-search-results-head">
                <span>
                  {searchResults.length}{" "}
                  {searchResults.length === 1 ? "resultado" : "resultados"} para{" "}
                  <strong>&ldquo;{searchText.trim()}&rdquo;</strong>
                </span>
                <button type="button" onClick={() => setSearchText("")}>
                  Fechar busca
                </button>
              </div>
              {searchResults.length > 0 ? (
                <div className="infl-search-list">
                  {searchResults.map((node) => {
                    const crumb = getBreadcrumb(tree.byCode, node.codigo);
                    const groupCode = crumb.find((n) => n.nivel === 1)?.codigo;
                    const trail = crumb
                      .slice(1, -1)
                      .map((n) => n.nome)
                      .join(" › ");
                    const val = getMetricValue(node, metrica);
                    return (
                      <button
                        key={node.codigo}
                        type="button"
                        className="infl-search-item"
                        onClick={() => {
                          selectHierarchyNode(node);
                          setSearchText("");
                        }}
                      >
                        <div className="infl-search-item-main">
                          <InflacaoItemIcon
                            name={node.nome}
                            groupHint={groupCode}
                            size="sm"
                          />
                          <div>
                            <b>{node.nome}</b>
                            <small>
                              {LEVEL_LABELS[node.nivel]}
                              {trail ? ` · ${trail}` : ""} · Peso{" "}
                              {formatPeso(node.pesoAtual)}
                            </small>
                          </div>
                        </div>
                        <span className={`infl-mono-val${toneForVar(val)}`}>
                          {formatPct(val)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="infl-muted-note">
                  Nenhum item encontrado com &ldquo;{searchText.trim()}&rdquo;.
                  Tente termos mais curtos como &ldquo;arroz&rdquo;,
                  &ldquo;energia&rdquo; ou &ldquo;aluguel&rdquo;.
                </p>
              )}
            </div>
          )}

          {/* Breadcrumb clicável */}
          <nav
            className="infl-breadcrumb"
            aria-label="Caminho na hierarquia do IPCA"
          >
            {breadcrumb.map((node, idx) => {
              const isLast = idx === breadcrumb.length - 1;
              return (
                <span key={node.codigo} className="infl-crumb-wrap">
                  {idx > 0 && (
                    <ChevronRight className="infl-crumb-sep" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    className="infl-crumb-btn"
                    aria-current={isLast ? "location" : undefined}
                    onClick={() => selectHierarchyNode(node)}
                  >
                    {node.nivel === 0 ? "Índice Geral" : node.nome}
                  </button>
                </span>
              );
            })}
          </nav>

          <div className="infl-explorer-grid">
            {/* Esquerda: lista de filhos / irmãos no nível atual */}
            <div className="infl-explorer-col">
              <div className="infl-explorer-toolbar" data-skip>
                <span className="infl-level-caption">
                  {browseBranch && browseBranch.nivel > 0
                    ? `Dentro de ${browseBranch.nome}`
                    : "9 Setores do IPCA"}
                  {" · "}
                  {branchChildren.length}{" "}
                  {branchChildren.length === 1 ? "item" : "itens"}
                </span>
                <div className="seg-group" role="group" aria-label="Ordenação da lista">
                  {(
                    [
                      ["alta", "Alta"],
                      ["queda", "Queda"],
                      ["peso", "Peso"],
                      ["nome", "A–Z"],
                    ] as const
                  ).map(([mode, labelText]) => (
                    <button
                      key={mode}
                      type="button"
                      className="seg-btn"
                      aria-pressed={sortMode === mode}
                      onClick={() => setSortMode(mode)}
                    >
                      {labelText}
                    </button>
                  ))}
                </div>
              </div>

              {branchChildren.length > 0 ? (
                <div className="infl-node-list">
                  <div className="infl-node-row is-head">
                    <span>Item / Peso</span>
                    <span>{metrica === "m" ? "12 meses" : "Mês"}</span>
                    <span>{METRICA_LABELS[metrica]}</span>
                    <span aria-hidden="true" />
                  </div>
                  {branchChildren.map((node) => {
                    const kids = getChildren(tree.childrenByParent, node.codigo);
                    const hasKids = kids.length > 0;
                    const active = selectedNode?.codigo === node.codigo;
                    const val = getMetricValue(node, metrica);
                    const secondaryVal =
                      metrica === "m" ? node.ultVar12m : node.ultVarMes;
                    const maxPeso = Math.max(
                      1,
                      ...branchChildren.map((n) =>
                        isFiniteNumber(n.pesoAtual) ? n.pesoAtual : 0,
                      ),
                    );
                    const groupHint = getAncestorGroupCode(
                      tree.byCode,
                      node.codigo,
                    );
                    return (
                      <button
                        key={node.codigo}
                        type="button"
                        className="infl-node-row"
                        aria-pressed={active}
                        onClick={() => selectHierarchyNode(node)}
                      >
                        <span className="infl-node-main">
                          <InflacaoItemIcon
                            name={node.nome}
                            groupHint={groupHint}
                            size="sm"
                          />
                          <span className="infl-node-name">
                            <b>{node.nome}</b>
                            <span className="infl-node-meta">
                              <span>{LEVEL_LABELS[node.nivel]}</span>
                              <span>Peso {formatPeso(node.pesoAtual)}</span>
                              <span className="infl-weight-track" aria-hidden="true">
                                <span
                                  className="infl-weight-fill"
                                  style={{
                                    width: `${isFiniteNumber(node.pesoAtual) ? Math.max(3, (node.pesoAtual / maxPeso) * 100) : 0}%`,
                                  }}
                                />
                              </span>
                            </span>
                          </span>
                        </span>
                        <span
                          className={`infl-mono-val is-secondary${toneForVar(secondaryVal)}`}
                        >
                          {formatPct(secondaryVal)}
                        </span>
                        <span className={`infl-mono-val${toneForVar(val)}`}>
                          {formatPct(val)}
                        </span>
                        <span className="infl-node-arrow" aria-hidden="true">
                          {hasKids ? <ChevronRight /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="infl-muted-note">
                  Nenhum subitem listado neste nível.
                </p>
              )}
            </div>

            {/* Direita: Maiores altas/quedas + Gráfico sob demanda do item selecionado */}
            <div className="infl-explorer-col infl-explorer-side">
              <div className="infl-movers-grid">
                <div className="infl-mover-box">
                  <div className="infl-mover-head is-up">
                    <TrendingUp aria-hidden="true" />
                    <strong>
                      Maiores altas ({METRICA_LABELS[metrica]})
                    </strong>
                  </div>
                  {movers.altas.length > 0 ? (
                    <ul className="infl-mover-list">
                      {movers.altas.map((node) => (
                        <li key={node.codigo}>
                          <button
                            type="button"
                            className="infl-mover-btn"
                            aria-pressed={selectedNode?.codigo === node.codigo}
                            onClick={() => selectHierarchyNode(node)}
                          >
                            <span className="infl-mover-label">
                              <InflacaoItemIcon
                                name={node.nome}
                                groupHint={getAncestorGroupCode(
                                  tree.byCode,
                                  node.codigo,
                                )}
                                size="xs"
                              />
                              <span>{node.nome}</span>
                            </span>
                            <strong className="infl-var is-up">
                              {formatPct(getMetricValue(node, metrica))}
                            </strong>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="infl-muted-note">Sem altas neste nível.</p>
                  )}
                </div>

                <div className="infl-mover-box">
                  <div className="infl-mover-head is-down">
                    <TrendingDown aria-hidden="true" />
                    <strong>
                      Maiores quedas ({METRICA_LABELS[metrica]})
                    </strong>
                  </div>
                  {movers.quedas.length > 0 ? (
                    <ul className="infl-mover-list">
                      {movers.quedas.map((node) => (
                        <li key={node.codigo}>
                          <button
                            type="button"
                            className="infl-mover-btn"
                            aria-pressed={selectedNode?.codigo === node.codigo}
                            onClick={() => selectHierarchyNode(node)}
                          >
                            <span className="infl-mover-label">
                              <InflacaoItemIcon
                                name={node.nome}
                                groupHint={getAncestorGroupCode(
                                  tree.byCode,
                                  node.codigo,
                                )}
                                size="xs"
                              />
                              <span>{node.nome}</span>
                            </span>
                            <strong className="infl-var is-down">
                              {formatPct(getMetricValue(node, metrica))}
                            </strong>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="infl-muted-note">Sem quedas neste nível.</p>
                  )}
                </div>
              </div>

              {/* Ficha individual sob demanda (subitens-YYYY.json) */}
              <div className="infl-detail-box" ref={setDetailEl}>
                {selectedNode ? (
                  <>
                    <div className="infl-detail-head">
                      <div className="infl-detail-title-wrap">
                        <InflacaoItemIcon
                          name={selectedNode.nome}
                          groupHint={getAncestorGroupCode(
                            tree.byCode,
                            selectedNode.codigo,
                          )}
                          size="lg"
                        />
                        <div>
                          <span className="infl-detail-tag">
                            {LEVEL_LABELS[selectedNode.nivel]} · Cód.{" "}
                            {selectedNode.codigo}
                          </span>
                          <h3>{selectedNode.nome}</h3>
                        </div>
                      </div>
                      <div className="infl-detail-controls" data-skip>
                        {anosDisponiveis.length > 0 && (
                          <label className="infl-year-select">
                            <span>Ano</span>
                            <select
                              value={selectedAno}
                              onChange={(e) =>
                                change({ ano: e.target.value }, true)
                              }
                            >
                              {anosDisponiveis.map((ano) => (
                                <option key={ano} value={ano}>
                                  {ano}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="infl-detail-stats">
                      <div>
                        <span>Peso no orçamento</span>
                        <strong>{formatPeso(selectedNode.pesoAtual)}</strong>
                      </div>
                      <div>
                        <span>Último mês</span>
                        <strong
                          className={`infl-var${toneForVar(selectedNode.ultVarMes)}`}
                        >
                          {formatPct(selectedNode.ultVarMes)}
                        </strong>
                      </div>
                      <div>
                        <span>No ano</span>
                        <strong
                          className={`infl-var${toneForVar(selectedNode.ultVarAno)}`}
                        >
                          {formatPct(selectedNode.ultVarAno)}
                        </strong>
                      </div>
                      <div>
                        <span>12 meses</span>
                        <strong
                          className={`infl-var${toneForVar(selectedNode.ultVar12m)}`}
                        >
                          {formatPct(selectedNode.ultVar12m)}
                        </strong>
                      </div>
                    </div>

                    {subitemLoading ? (
                      <div className="infl-skeleton-chart" />
                    ) : subitemError || !subitemYearData ? (
                      <p className="infl-muted-note">
                        Arquivo anual <code>subitens-{selectedAno}.json</code>{" "}
                        não encontrado. Tente selecionar outro ano disponível.
                      </p>
                    ) : !selectedSubitemSerie ? (
                      <p className="infl-muted-note">
                        O código <code>{selectedNode.codigo}</code> ({selectedNode.nome})
                        não possui série em <strong>{selectedAno}</strong> (
                        {subitemYearData.base}). Na troca entre POF 2008–2009 e
                        POF 2017–2018 alguns códigos mudam ou entram na cesta.
                      </p>
                    ) : (
                      <>
                        <SubitemHistoryChart
                          ano={selectedAno}
                          base={subitemYearData.base}
                          meses={subitemYearData.meses}
                          serie={selectedSubitemSerie}
                          metrica={metrica}
                          itemName={selectedNode.nome}
                        />
                        <div className="credit">
                          Teresinapédia · IBGE SIDRA · {subitemYearData.base} ·{" "}
                          {selectedNode.nome} ({selectedNode.codigo}) ·{" "}
                          {selectedAno}
                        </div>
                        <div className="infl-detail-export" data-skip>
                          <button
                            type="button"
                            className="infl-mini-btn is-primary"
                            onClick={async () => {
                              if (!detailEl) return;
                              setDetailPngStatus("Gerando…");
                              try {
                                await image(
                                  detailEl,
                                  `teresina-ipca-${selectedNode.codigo}-${selectedAno}`,
                                );
                                setDetailPngStatus("");
                              } catch {
                                setDetailPngStatus("Erro PNG");
                                setTimeout(() => setDetailPngStatus(""), 2500);
                              }
                            }}
                          >
                            {detailPngStatus || (
                              <>
                                <ImageDown />
                                PNG 2×
                              </>
                            )}
                          </button>
                          {subitemCsvRows.length > 0 && (
                            <button
                              type="button"
                              className="infl-mini-btn"
                              onClick={() =>
                                download(
                                  subitemCsvRows.map((row) => {
                                    const clean: Row = {};
                                    for (const [k, v] of Object.entries(row)) {
                                      clean[k] = v === undefined ? null : v;
                                    }
                                    return clean;
                                  }),
                                  `teresina-ipca-${selectedNode.codigo}-${selectedAno}`,
                                )
                              }
                            >
                              <Download />
                              CSV do item
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="infl-detail-placeholder">
                    <h3>Histórico individual por ano</h3>
                    <p>
                      Clique em qualquer setor, subgrupo, item ou subitem ao lado
                      (ou use a busca acima) para carregar sob demanda o
                      histórico anual de <code>subitens-YYYY.json</code>.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </InflacaoPanel>
      </div>

      {/* Bloco 2: Série Histórica Interativa */}
      <div id="serie" className="mt-5">
        <InflacaoPanel
          title={mainChartTitle}
          subtitle={
            usingLongo
              ? "Comparativo histórico mensal amplo entre os principais índices de preços do país."
              : visao === "setores"
                ? "Clique em qualquer um dos 9 setores oficiais do IBGE para comparar com o IPCA Geral."
                : `${METRICA_LONG_LABELS[metrica]} — Brasil vs. ${regiaoNome} (IBGE).`
          }
          source={mainChartSource}
          docKey="serie"
          rows={mainChartRows}
          headerRight={
            <div className="infl-chart-switches">
              <div className="seg-group" role="group" aria-label="Modo do gráfico">
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={visao === "geral"}
                  onClick={() => change({ visao: "" }, true)}
                >
                  Geral vs. NE
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  aria-pressed={visao === "setores"}
                  onClick={() => {
                    setShowLongo(false);
                    change({ visao: "setores" }, true);
                  }}
                >
                  9 Setores
                </button>
              </div>
              {visao === "geral" && hasLongo && (
                <button
                  type="button"
                  className="compare-pill"
                  aria-pressed={showLongo}
                  onClick={() => setShowLongo((v) => !v)}
                >
                  <i aria-hidden="true" />
                  Série longa
                </button>
              )}
              {usingLongo ? (
                <div className="seg-group" role="group" aria-label="Início da série longa">
                  <button
                    type="button"
                    className="seg-btn"
                    aria-pressed={longoSince === "1995"}
                    onClick={() => setLongoSince("1995")}
                  >
                    Pós-Real (1995+)
                  </button>
                  <button
                    type="button"
                    className="seg-btn"
                    aria-pressed={longoSince === "all"}
                    onClick={() => setLongoSince("all")}
                  >
                    Desde 1979
                  </button>
                </div>
              ) : (
                <div className="seg-group" role="group" aria-label="Janela do gráfico">
                  {(
                    [
                      ["24", "2 anos"],
                      ["60", "5 anos"],
                      ["all", "2012+"],
                    ] as const
                  ).map(([win, labelText]) => (
                    <button
                      key={win}
                      type="button"
                      className="seg-btn"
                      aria-pressed={chartWindow === win}
                      onClick={() => setChartWindow(win)}
                    >
                      {labelText}
                    </button>
                  ))}
                </div>
              )}
            </div>
          }
        >
          <InflacaoTimeSeriesChart
            meses={mainChartMeses}
            series={mainChartSeries}
            ariaLabel={mainChartTitle}
          />

          {visao === "setores" && resumo.grupos.length > 0 && (
            <div className="infl-sector-section">
              <div className="infl-subhead">
                <strong>9 setores do IPCA Brasil ({METRICA_LABELS[metrica]})</strong>
                <span>Clique para trocar a série ativa e sincronizar o Explorer</span>
              </div>
              <SectorGrid
                grupos={resumo.grupos}
                metrica={metrica}
                activeCodigo={activeGrupo?.codigo ?? ""}
                onSelect={(codigo) => {
                  const matchedNode = findGroupNodeByParam(
                    resumo.grupos,
                    hierarquia.nodes,
                    tree.byCode,
                    codigo,
                  );
                  change(
                    { grupo: matchedNode?.codigo ?? codigo, item: "" },
                    true,
                  );
                }}
              />
            </div>
          )}
        </InflacaoPanel>
      </div>

      {/* Bloco 3: Teresina na Prática */}
      <div id="teresina" className="infl-local-section">
        <div className="infl-section-header">
          <h2>Teresina na Prática</h2>
          <p>
            Indicadores efetivamente coletados em Teresina e no Piauí. Quando
            alguma fonte oficial ainda não estiver disponível no pipeline,
            informamos o motivo exato sem substituir por estimativas.
          </p>
        </div>

        {!teresina ? (
          <section className="infl-empty">
            <h3>Indicadores locais (teresina.json) não sincronizados</h3>
            <p>
              Os dados nacionais e nordestinos do IPCA foram carregados, mas{" "}
              <code>public/data/inflacao/teresina.json</code> ainda não está
              disponível.
            </p>
          </section>
        ) : (
          <div className="voos-grid-2">
            {/* 1. Cesta Básica DIEESE */}
            <InflacaoPanel
              title="Cesta Básica · Teresina (DIEESE)"
              source={`${teresina.dieeseCesta.fonte || "DIEESE"} · Atualizado em ${formatDateBR(teresina.meta.atualizadoEm)}`}
              docKey="dieese"
              rows={
                teresina.dieeseCesta.disponivel
                  ? teresina.dieeseCesta.series.map((p) => ({
                      mes: p.mes,
                      valor_reais: p.valor,
                      pct_salario_minimo: p.pctSalarioMin,
                      horas_trabalho: p.horasTrabalho,
                    }))
                  : []
              }
            >
              {teresina.dieeseCesta.disponivel &&
              teresina.dieeseCesta.series.length > 0 ? (
                <>
                  {dieeseLatest && (
                    <div className="figures infl-local-figures">
                      <div>
                        <strong>{formatReais(dieeseLatest.valor)}</strong>
                        <small>Valor ({formatMonthShort(dieeseLatest.mes)})</small>
                      </div>
                      <div>
                        <strong>
                          {formatPct(dieeseLatest.pctSalarioMin, {
                            signed: false,
                          })}
                        </strong>
                        <small>Do salário mínimo</small>
                      </div>
                      <div>
                        <strong>
                          {formatHorasTrabalho(dieeseLatest.horasTrabalho)}
                        </strong>
                        <small>Horas de trabalho</small>
                      </div>
                    </div>
                  )}
                  <LocalSeriesChart
                    points={teresina.dieeseCesta.series.map((p) => ({
                      mes: p.mes,
                      valor: p.valor,
                    }))}
                    seriesLabel="Cesta básica"
                    ariaLabel="Evolução do valor da cesta básica em Teresina (DIEESE)"
                    formatMeta={(idx) => {
                      const pt = teresina.dieeseCesta.series[idx];
                      if (!pt) return "";
                      return `SM: ${formatPct(pt.pctSalarioMin, { signed: false })} · ${formatHorasTrabalho(pt.horasTrabalho)}`;
                    }}
                  />
                </>
              ) : (
                <UnavailableLocalBody
                  fonte={teresina.dieeseCesta.fonte || "DIEESE"}
                  motivo={teresina.dieeseCesta.motivo}
                />
              )}
            </InflacaoPanel>

            {/* 2. Construção Civil SINAPI-PI */}
            <InflacaoPanel
              title="Custo da Construção · Piauí (SINAPI)"
              source={`${teresina.sinapiPi.fonte || "IBGE / Caixa · SINAPI-PI"} · Atualizado em ${formatDateBR(teresina.meta.atualizadoEm)}`}
              docKey="sinapi"
              rows={
                teresina.sinapiPi.disponivel
                  ? teresina.sinapiPi.series.map((p) => ({
                      mes: p.mes,
                      custo_com_deson_m2: p.custoComDeson,
                      var_mes_com_deson_pct: p.varMesComDeson,
                      custo_sem_deson_m2: p.custoSemDeson,
                      var_mes_sem_deson_pct: p.varMesSemDeson,
                    }))
                  : []
              }
              headerRight={
                teresina.sinapiPi.disponivel &&
                teresina.sinapiPi.series.length > 0 ? (
                  <div className="seg-group" role="group" aria-label="Desoneração SINAPI">
                    <button
                      type="button"
                      className="seg-btn"
                      aria-pressed={sinapiMode === "com"}
                      onClick={() => setSinapiMode("com")}
                    >
                      Com deson.
                    </button>
                    <button
                      type="button"
                      className="seg-btn"
                      aria-pressed={sinapiMode === "sem"}
                      onClick={() => setSinapiMode("sem")}
                    >
                      Sem deson.
                    </button>
                  </div>
                ) : undefined
              }
            >
              {teresina.sinapiPi.disponivel &&
              teresina.sinapiPi.series.length > 0 ? (
                <>
                  {sinapiLatest && (
                    <div className="figures infl-local-figures infl-local-figures-2">
                      <div>
                        <strong>
                          {formatReais(
                            sinapiMode === "com"
                              ? sinapiLatest.custoComDeson
                              : sinapiLatest.custoSemDeson,
                          )}
                        </strong>
                        <small>
                          Custo por m² ({formatMonthShort(sinapiLatest.mes)})
                        </small>
                      </div>
                      <div>
                        <strong
                          className={`infl-var${toneForVar(
                            sinapiMode === "com"
                              ? sinapiLatest.varMesComDeson
                              : sinapiLatest.varMesSemDeson,
                          )}`}
                        >
                          {formatPct(
                            sinapiMode === "com"
                              ? sinapiLatest.varMesComDeson
                              : sinapiLatest.varMesSemDeson,
                          )}
                        </strong>
                        <small>Variação mensal (PI)</small>
                      </div>
                    </div>
                  )}
                  <LocalSeriesChart
                    points={teresina.sinapiPi.series.map((p) => ({
                      mes: p.mes,
                      valor:
                        sinapiMode === "com"
                          ? p.custoComDeson
                          : p.custoSemDeson,
                    }))}
                    seriesLabel="Custo/m²"
                    color="#f59e0b"
                    ariaLabel="Evolução do custo por metro quadrado no Piauí (SINAPI)"
                    formatMeta={(idx) => {
                      const pt = teresina.sinapiPi.series[idx];
                      if (!pt) return "";
                      const v =
                        sinapiMode === "com"
                          ? pt.varMesComDeson
                          : pt.varMesSemDeson;
                      return `Var. mês: ${formatPct(v)}`;
                    }}
                  />
                </>
              ) : (
                <UnavailableLocalBody
                  fonte={teresina.sinapiPi.fonte || "IBGE / Caixa · SINAPI-PI"}
                  motivo={teresina.sinapiPi.motivo}
                />
              )}
            </InflacaoPanel>

            {/* 3. IPC Teresina CEPRO */}
            <InflacaoPanel
              title="IPC Teresina (Fundação CEPRO-PI)"
              source={`${teresina.ceproIpc.fonte || "Fundação CEPRO-PI"} · Atualizado em ${formatDateBR(teresina.meta.atualizadoEm)}`}
              docKey="cepro"
              rows={
                teresina.ceproIpc.disponivel
                  ? (teresina.ceproIpc.series as CsvRow[])
                  : []
              }
            >
              {teresina.ceproIpc.disponivel &&
              teresina.ceproIpc.series.length > 0 ? (
                <GenericLocalTable series={teresina.ceproIpc.series} />
              ) : (
                <UnavailableLocalBody
                  fonte={teresina.ceproIpc.fonte || "Fundação CEPRO-PI"}
                  motivo={teresina.ceproIpc.motivo}
                />
              )}
            </InflacaoPanel>

            {/* 4. Combustíveis ANP */}
            <InflacaoPanel
              title="Combustíveis em Teresina (ANP)"
              source={`${teresina.combustiveisAnp.fonte || "ANP"} · Atualizado em ${formatDateBR(teresina.meta.atualizadoEm)}`}
              docKey="anp"
              rows={
                teresina.combustiveisAnp.disponivel
                  ? (teresina.combustiveisAnp.series as CsvRow[])
                  : []
              }
            >
              {teresina.combustiveisAnp.disponivel &&
              teresina.combustiveisAnp.series.length > 0 ? (
                <>
                  {(() => {
                    const anpLatest = getLatestAnpByProduct(
                      teresina.combustiveisAnp.series,
                    );
                    if (!anpLatest.length) {
                      return (
                        <GenericLocalTable
                          series={
                            teresina.combustiveisAnp.series as Record<
                              string,
                              unknown
                            >[]
                          }
                        />
                      );
                    }
                    return (
                      <div className="infl-anp-list">
                        {anpLatest.map((item) => (
                          <div className="infl-anp-row" key={item.produto}>
                            <div className="infl-anp-main">
                              <InflacaoItemIcon
                                name={item.produto}
                                groupHint={
                                  item.produto === "GLP" ? "7445" : "7625"
                                }
                                size="sm"
                              />
                              <div>
                                <b>{item.produto}</b>
                                <small>
                                  {item.unidade} · {formatDateBR(item.inicio)} a{" "}
                                  {formatDateBR(item.fim)} · n={item.n}
                                  {item.n <= 5 ? " (amostra reduzida)" : ""}
                                </small>
                              </div>
                            </div>
                            <strong>{formatReais(item.precoMedio)}</strong>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                  <p className="infl-inline-cta">
                    <a href={`${BOLSO_URL}/`}>
                      Abrir Radar da Gasolina por posto e bairro{" "}
                      <ArrowRight aria-hidden="true" />
                    </a>
                  </p>
                </>
              ) : (
                <>
                  <UnavailableLocalBody
                    fonte={teresina.combustiveisAnp.fonte || "ANP"}
                    motivo={teresina.combustiveisAnp.motivo}
                  />
                  <p className="infl-inline-cta">
                    <a href={`${BOLSO_URL}/`}>
                      Ver preços semanais da gasolina em Teresina{" "}
                      <ArrowRight aria-hidden="true" />
                    </a>
                  </p>
                </>
              )}
            </InflacaoPanel>
          </div>
        )}

        {/* Bloco 4 (Resumo macro ao final): KPIs + O que os dados mostram + Painel BCB SGS */}
        <div id="macro" className="columns mt-6">
          <InflacaoPanel
            title="O que os dados mostram"
            source={`IBGE SIDRA · IPCA · Ref. ${refLabelShort}`}
            docKey="resumo"
            rows={kpiCsvRows}
          >
            <p>
              Em {refLabelLong}, o IPCA nacional variou{" "}
              <mark>{formatPct(brM?.value ?? null)}</mark> no mês, acumula{" "}
              <mark>{formatPct(brAno?.value ?? null)}</mark> no ano e soma{" "}
              <mark>{formatPct(br12?.value ?? null)}</mark> em 12 meses. Na área de
              referência no Nordeste ({regiao === "SLZ" ? "município de " : "RM "}
              {regiaoNome}), o acumulado em 12 meses está em{" "}
              <mark>{formatPct(ne12?.value ?? null)}</mark>.
              {dieeseLatest && (
                <>
                  {" "}
                  Em Teresina, a cesta básica do DIEESE chegou a{" "}
                  <mark>{formatReais(dieeseLatest.valor)}</mark> em{" "}
                  {formatMonthShort(dieeseLatest.mes)}.
                </>
              )}
            </p>

            <div className="figures infl-kpi-figures">
              <div>
                <strong className={`infl-var${toneForVar(brM?.value)}`}>
                  {formatPct(brM?.value ?? null)}
                </strong>
                <small>IPCA Brasil · Mês ({refLabelShort})</small>
                <span className="infl-kpi-comp">
                  {regiaoNome}:{" "}
                  <b className={`infl-var${toneForVar(neM?.value)}`}>
                    {formatPct(neM?.value ?? null)}
                  </b>
                </span>
              </div>
              <div>
                <strong className={`infl-var${toneForVar(brAno?.value)}`}>
                  {formatPct(brAno?.value ?? null)}
                </strong>
                <small>IPCA Brasil · No ano</small>
                <span className="infl-kpi-comp">
                  {regiaoNome}:{" "}
                  <b className={`infl-var${toneForVar(neAno?.value)}`}>
                    {formatPct(neAno?.value ?? null)}
                  </b>
                </span>
              </div>
              <div>
                <strong className={`infl-var${toneForVar(br12?.value)}`}>
                  {formatPct(br12?.value ?? null)}
                </strong>
                <small>IPCA Brasil · 12 meses</small>
                <span className="infl-kpi-comp">
                  {regiaoNome}:{" "}
                  <b className={`infl-var${toneForVar(ne12?.value)}`}>
                    {formatPct(ne12?.value ?? null)}
                  </b>
                </span>
              </div>
            </div>

            {dieeseLatest ? (
              <div className="infl-cesta-strip">
                <div>
                  <span className="infl-cesta-label">
                    Cesta Básica · Teresina (DIEESE · {formatMonthShort(dieeseLatest.mes)})
                  </span>
                  <strong>{formatReais(dieeseLatest.valor)}</strong>
                </div>
                <div className="infl-cesta-meta">
                  <span>
                    Salário mínimo líquido:{" "}
                    <b>{formatPct(dieeseLatest.pctSalarioMin, { signed: false })}</b>
                  </span>
                  <span>
                    Jornada:{" "}
                    <b>{formatHorasTrabalho(dieeseLatest.horasTrabalho)}</b>
                  </span>
                </div>
              </div>
            ) : (
              <small>
                Indicadores locais de Teresina/Piauí (Cesta DIEESE, SINAPI-PI,
                CEPRO e ANP) estão detalhados na seção &ldquo;Teresina na Prática&rdquo;
                acima.
              </small>
            )}
          </InflacaoPanel>

          <InflacaoPanel
            title="Índices macro no Brasil"
            subtitle={
              resumo.bcb?.ultimaRef
                ? `Competência comum: ${formatMonthLong(resumo.bcb.ultimaRef)}`
                : "Séries mensais do Banco Central (SGS)"
            }
            source={`Banco Central · SGS · Ref. ${formatMonthShort(resumo.bcb?.ultimaRef)}`}
            docKey="bcb"
            rows={bcbCsvRows}
          >
            {resumo.bcb?.series?.length ? (
              <div className="infl-bcb-list">
                <div className="infl-bcb-row is-head">
                  <span>Índice (SGS)</span>
                  <span>Mês</span>
                  <span>12 meses</span>
                </div>
                {resumo.bcb.series.map((s) => (
                  <div className="infl-bcb-row" key={s.id}>
                    <span className="infl-bcb-name">
                      <b>{s.nome}</b>
                      <small>SGS {s.id}</small>
                    </span>
                    <span className={`infl-mono-val${toneForVar(s.valor)}`}>
                      {formatPct(s.valor)}
                    </span>
                    <span className={`infl-mono-val${toneForVar(s.a12)}`}>
                      {formatPct(s.a12)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="infl-muted-note">
                Séries do Banco Central (SGS) indisponíveis nesta sincronização.
              </p>
            )}
            <small>
              O IPCA mede o consumo amplo (1–40 SM); o INPC foca famílias de 1–5
              SM; o IGP-M (FGV) reflete atacado/aluguéis; administrados incluem
              energia, gasolina e planos.
            </small>
          </InflacaoPanel>
        </div>

        <div className="infl-shortcuts-wrap">
          <ModuleShortcuts />
        </div>
      </div>
    </>
  );
}
