"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownUp,
  ArrowUpRight,
  Download,
  MapPin,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import type {
  BairroRecord,
  IbgeCensoDataset,
  TeresinaGeoDataset,
} from "@/lib/types";
import {
  formatDecimal,
  formatDeltaPct,
  formatInt,
  formatPct,
} from "@/lib/format";
import { exportElementAsPng } from "@/lib/export";
import { landsatById } from "@/lib/atlas-data";
import { ModuleTabs } from "@/components/layout/ModuleTabs";
import { CornerCard } from "@/components/ui/CornerCard";
import { KpiCard } from "@/components/ui/KpiCard";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { ShareToolbar } from "@/components/ui/ShareToolbar";
import { ActiveFilterBar } from "@/components/ui/ActiveFilterBar";
import { InsightsBox } from "@/components/ui/InsightsBox";
import { MethodologyBox } from "@/components/ui/MethodologyBox";
import { ExportActions } from "@/components/ui/ExportActions";
import { DetailDrawer } from "@/components/ui/DetailDrawer";
import { LoadingState } from "@/components/ui/LoadingState";
import { MetricIcon } from "@/components/ui/MetricIcons";
import { MetricExplainTrigger } from "@/components/ui/MetricExplainModal";
import { BairrosArt } from "@/components/ui/HeroArts";
import {
  TeresinaChoropleth,
  type BairroMetricKey,
} from "@/components/viz/TeresinaChoropleth";
import { BairroZoomMap } from "@/components/viz/BairroZoomMap";
import { HorizontalBarChart } from "@/components/viz/HorizontalBarChart";

type DisplayMode = "pct" | "abs" | "vs_media";
type MetricGroupId = "essenciais" | "sombra_calor" | "mobilidade";

interface MetricConfig {
  key: BairroMetricKey;
  group: MetricGroupId;
  absKey?: keyof BairroRecord;
  label: string;
  shortLabel: string;
  munKey?: keyof IbgeCensoDataset["municipio"];
  isScore?: boolean;
  isTemp?: boolean;
}

const METRIC_GROUPS: {
  id: MetricGroupId;
  label: string;
  icon: string;
  activeClass: string;
  idleDotClass: string;
  idleIconClass: string;
}[] = [
  {
    id: "essenciais",
    label: "Qualidade & Base",
    icon: "indice_urbano",
    activeClass:
      "bg-blue-600 text-white shadow-[0_0_18px_-4px_rgba(37,99,235,0.75)] dark:bg-blue-500",
    idleDotClass: "bg-blue-500",
    idleIconClass: "text-blue-600 dark:text-blue-400",
  },
  {
    id: "sombra_calor",
    label: "Sombra & Calor",
    icon: "calor",
    activeClass:
      "bg-amber-500 text-zinc-950 shadow-[0_0_18px_-4px_rgba(245,158,11,0.75)]",
    idleDotClass: "bg-amber-500",
    idleIconClass: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "mobilidade",
    label: "Mobilidade",
    icon: "ponto_onibus_pct",
    activeClass:
      "bg-emerald-500 text-zinc-950 shadow-[0_0_18px_-4px_rgba(16,185,129,0.7)]",
    idleDotClass: "bg-emerald-500",
    idleIconClass: "text-emerald-600 dark:text-emerald-400",
  },
];

const METRICS: MetricConfig[] = [
  {
    key: "indice_urbano",
    group: "essenciais",
    label: "Qualidade de Vida (0–100)",
    shortLabel: "Qualidade de Vida",
    munKey: "indice_urbano",
    isScore: true,
  },
  {
    key: "esgoto_rede_pct",
    group: "essenciais",
    absKey: "esgoto_rede_abs",
    label: "Esgoto na rede",
    shortLabel: "Esgoto",
    munKey: "esgoto_rede_pct",
  },
  {
    key: "agua_rede_pct",
    group: "essenciais",
    absKey: "agua_rede_abs",
    label: "Água encanada",
    shortLabel: "Água",
    munKey: "agua_rede_pct",
  },
  {
    key: "lixo_coletado_pct",
    group: "essenciais",
    absKey: "lixo_coletado_abs",
    label: "Coleta de lixo",
    shortLabel: "Lixo",
    munKey: "lixo_coletado_pct",
  },
  {
    key: "alfabetizacao_pct",
    group: "essenciais",
    label: "Alfabetização (15+)",
    shortLabel: "Alfabetização",
    munKey: "alfabetizacao_pct",
  },
  {
    key: "populacao",
    group: "essenciais",
    label: "População 2022",
    shortLabel: "População",
  },
  {
    key: "temp_superficie_c",
    group: "sombra_calor",
    label: "Calor de superfície (Landsat 9)",
    shortLabel: "Calor (Satélite)",
    munKey: "temp_superficie_c",
    isTemp: true,
  },
  {
    key: "arborizacao_pct",
    group: "sombra_calor",
    absKey: "arborizacao_abs",
    label: "Arborização",
    shortLabel: "Árvores",
    munKey: "arborizacao_pct",
  },
  {
    key: "arborizacao_5plus_pct",
    group: "sombra_calor",
    absKey: "arborizacao_5plus_abs",
    label: "Arborização densa (5+)",
    shortLabel: "5+ Árvores",
    munKey: "arborizacao_5plus_pct",
  },
  {
    key: "bueiro_pct",
    group: "sombra_calor",
    absKey: "bueiro_abs",
    label: "Bueiro / drenagem",
    shortLabel: "Bueiros",
    munKey: "bueiro_pct",
  },
  {
    key: "asfalto_pct",
    group: "mobilidade",
    absKey: "asfalto_abs",
    label: "Via pavimentada",
    shortLabel: "Asfalto",
    munKey: "asfalto_pct",
  },
  {
    key: "iluminacao_pct",
    group: "mobilidade",
    absKey: "iluminacao_abs",
    label: "Iluminação pública",
    shortLabel: "Iluminação",
    munKey: "iluminacao_pct",
  },
  {
    key: "calcada_pct",
    group: "mobilidade",
    absKey: "calcada_abs",
    label: "Calçada / passeio",
    shortLabel: "Calçada",
    munKey: "calcada_pct",
  },
  {
    key: "calcada_livre_pct",
    group: "mobilidade",
    label: "Calçada livre",
    shortLabel: "Calçada livre",
    munKey: "calcada_livre_pct",
  },
  {
    key: "obstaculo_calcada_pct",
    group: "mobilidade",
    absKey: "obstaculo_calcada_abs",
    label: "Obstáculo na calçada",
    shortLabel: "Obstáculo",
    munKey: "obstaculo_calcada_pct",
  },
  {
    key: "rampa_pct",
    group: "mobilidade",
    absKey: "rampa_abs",
    label: "Rampa cadeirante",
    shortLabel: "Rampa",
    munKey: "rampa_pct",
  },
  {
    key: "ponto_onibus_pct",
    group: "mobilidade",
    absKey: "ponto_onibus_abs",
    label: "Ponto de ônibus",
    shortLabel: "Ônibus",
    munKey: "ponto_onibus_pct",
  },
  {
    key: "ciclovia_pct",
    group: "mobilidade",
    absKey: "ciclovia_abs",
    label: "Via p/ bicicleta",
    shortLabel: "Ciclovia",
    munKey: "ciclovia_pct",
  },
];

const ZONAS = ["Todas", "Centro", "Norte", "Sul", "Leste", "Sudeste"];
const POPULAR_BAIRROS = [
  "Jóquei",
  "Iningá",
  "Angelim",
  "Itararé",
  "Centro",
  "Mocambinho",
];

function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const VALID_TABS = new Set([
  "mapa",
  "zonas",
  "analises",
  "comparador",
  "wrapped",
  "tabela",
]);

const CORE_VERDICT_METRICS: {
  key:
    | "esgoto_rede_pct"
    | "agua_rede_pct"
    | "alfabetizacao_pct"
    | "arborizacao_pct"
    | "iluminacao_pct"
    | "asfalto_pct"
    | "calcada_pct"
    | "rampa_pct"
    | "bueiro_pct";
  label: string;
}[] = [
  { key: "esgoto_rede_pct", label: "Esgoto na rede" },
  { key: "agua_rede_pct", label: "Água encanada" },
  { key: "alfabetizacao_pct", label: "Alfabetização (15+)" },
  { key: "arborizacao_pct", label: "Arborização" },
  { key: "iluminacao_pct", label: "Iluminação pública" },
  { key: "asfalto_pct", label: "Via pavimentada" },
  { key: "calcada_pct", label: "Calçada" },
  { key: "rampa_pct", label: "Rampa p/ cadeirante" },
  { key: "bueiro_pct", label: "Bueiro / drenagem" },
];

interface VerdictEntry {
  key: (typeof CORE_VERDICT_METRICS)[number]["key"];
  label: string;
  value: number;
  avg: number;
  delta: number;
}

interface BairroVerdict {
  pontoForte: VerdictEntry;
  maiorGargalo: VerdictEntry;
  gargaloLabel: string;
  allBelowAvg: boolean;
  allAboveAvg: boolean;
}

function computeBairroVerdict(
  bairro: BairroRecord,
  municipio: IbgeCensoDataset["municipio"]
): BairroVerdict | null {
  const entries: VerdictEntry[] = [];
  for (const item of CORE_VERDICT_METRICS) {
    const value = bairro[item.key];
    const avg = municipio[item.key];
    if (typeof value === "number" && typeof avg === "number") {
      entries.push({
        key: item.key,
        label: item.label,
        value,
        avg,
        delta: value - avg,
      });
    }
  }
  if (entries.length < 2) return null;

  const positives = entries.filter((e) => e.delta > 0);
  const allBelowAvg = positives.length === 0;

  const pontoForte = allBelowAvg
    ? [...entries].sort((a, b) => b.value - a.value || b.delta - a.delta)[0]
    : [...positives].sort((a, b) => b.delta - a.delta || b.value - a.value)[0];

  const remaining = entries.filter((e) => e.key !== pontoForte.key);
  // Nunca marcar um indicador quase completo (>= 98%) como gargalo se houver outros menores
  const realDeficits = remaining.filter((e) => e.delta < 0 && e.value < 98);
  const allAboveAvg = realDeficits.length === 0;

  let maiorGargalo: VerdictEntry;
  if (realDeficits.length > 0) {
    // Tem déficit real abaixo da média da capital: prioriza maior queda vs. Teresina
    maiorGargalo = [...realDeficits].sort(
      (a, b) => a.delta - b.delta || a.value - b.value
    )[0];
  } else {
    // Bairro supera a média de Teresina nos 6 pilares: mostra o de menor cobertura absoluta real
    const nonSaturated = remaining.filter((e) => e.value < 98);
    const pool = nonSaturated.length > 0 ? nonSaturated : remaining;
    maiorGargalo = [...pool].sort(
      (a, b) => a.value - b.value || a.delta - b.delta
    )[0];
  }

  const gargaloLabel = allAboveAvg ? "Menor cobertura" : "Maior gargalo";

  return {
    pontoForte,
    maiorGargalo,
    gargaloLabel,
    allBelowAvg,
    allAboveAvg,
  };
}

export function BairrosModule() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [censo, setCenso] = useState<IbgeCensoDataset | null>(null);
  const [geo, setGeo] = useState<TeresinaGeoDataset | null>(null);
  const [error, setError] = useState<string | null>(null);

  const zona = searchParams.get("zona") || "Todas";
  const metrica =
    (searchParams.get("metrica") as BairroMetricKey) || "indice_urbano";
  const modo = (searchParams.get("modo") as DisplayMode) || "pct";
  const rawAba = searchParams.get("aba") || "mapa";
  const aba = VALID_TABS.has(rawAba) ? rawAba : "mapa";
  const busca = searchParams.get("busca") || "";
  const ordem = searchParams.get("ordem") === "asc" ? "asc" : "desc";
  const fichaId = searchParams.get("ficha");
  const compA = searchParams.get("compA") || "";
  const compB = searchParams.get("compB") || "";
  const wrappedId = searchParams.get("wrapped") || "";

  const metricCfg = useMemo(
    () => METRICS.find((m) => m.key === metrica) ?? METRICS[0],
    [metrica]
  );

  const [selectedGroup, setSelectedGroup] = useState<MetricGroupId>(
    metricCfg.group
  );
  const [showAllAnalyses, setShowAllAnalyses] = useState(false);
  const [searchInput, setSearchInput] = useState(busca);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [exportingWrapped, setExportingWrapped] = useState(false);
  const [exportingRanking, setExportingRanking] = useState(false);

  const pageRef = useRef<HTMLDivElement>(null);
  const mapCardRef = useRef<HTMLDivElement>(null);
  const rankingCardRef = useRef<HTMLDivElement>(null);
  const zonasCardRef = useRef<HTMLDivElement>(null);
  const compCardRef = useRef<HTMLDivElement>(null);
  const wrappedCardRef = useRef<HTMLDivElement>(null);
  const tableCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchInput(busca);
  }, [busca]);

  useEffect(() => {
    setSelectedGroup(metricCfg.group);
  }, [metricCfg.group]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/data/ibge_censo_2022.json").then((r) => {
        if (!r.ok) throw new Error("ibge_censo_2022.json não encontrado");
        return r.json();
      }),
      fetch("/data/teresina_geo.json").then((r) => {
        if (!r.ok) throw new Error("teresina_geo.json não encontrado");
        return r.json();
      }),
    ])
      .then(([cData, gData]) => {
        if (!active) return;
        setCenso(cData);
        setGeo(gData);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, []);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "" || (k === "zona" && v === "Todas")) {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `/bairros?${qs}` : "/bairros", { scroll: false });
  };

  const municipioAvg = useMemo(() => {
    if (!censo || !metricCfg.munKey) return null;
    const v = censo.municipio[metricCfg.munKey];
    return typeof v === "number" ? v : null;
  }, [censo, metricCfg]);

  const filteredBairros = useMemo(() => {
    if (!censo) return [];
    const q = normalizeSearch(busca.trim());
    return censo.bairros.filter((b) => {
      if (zona !== "Todas" && b.zona !== zona) return false;
      if (
        q &&
        !normalizeSearch(b.nome).includes(q) &&
        !normalizeSearch(b.zona).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [censo, zona, busca]);

  const searchSuggestions = useMemo(() => {
    if (!censo) return [];
    const q = normalizeSearch(searchInput.trim());
    if (!q) {
      return POPULAR_BAIRROS.map((name) =>
        censo.bairros.find(
          (b) => normalizeSearch(b.nome) === normalizeSearch(name)
        )
      ).filter((b): b is BairroRecord => Boolean(b));
    }
    const matches = censo.bairros.filter(
      (b) =>
        normalizeSearch(b.nome).includes(q) ||
        normalizeSearch(b.zona).includes(q)
    );
    // Prioriza bairros cujo nome começa com o termo digitado
    matches.sort((a, b) => {
      const aStarts = normalizeSearch(a.nome).startsWith(q) ? 1 : 0;
      const bStarts = normalizeSearch(b.nome).startsWith(q) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      return b.populacao - a.populacao;
    });
    return matches.slice(0, 7);
  }, [censo, searchInput]);

  const sortedBairros = useMemo(() => {
    const list = [...filteredBairros];
    list.sort((a, b) => {
      const va = a[metricCfg.key];
      const vb = b[metricCfg.key];
      const aValid = typeof va === "number" && !Number.isNaN(va);
      const bValid = typeof vb === "number" && !Number.isNaN(vb);
      if (aValid && !bValid) return -1;
      if (!aValid && bValid) return 1;
      if (!aValid && !bValid) return b.populacao - a.populacao;
      return ordem === "desc"
        ? Number(vb) - Number(va)
        : Number(va) - Number(vb);
    });
    return list;
  }, [filteredBairros, metricCfg.key, ordem]);

  const bairrosWithMetric = useMemo(
    () =>
      filteredBairros.filter((b) => {
        const v = b[metricCfg.key];
        if (typeof v !== "number" || Number.isNaN(v)) return false;
        if (metricCfg.key === "indice_urbano") return b.iqv_elegivel !== false;
        return b.domicilios >= 50;
      }),
    [filteredBairros, metricCfg.key]
  );

  const topBairro = useMemo(() => {
    if (!bairrosWithMetric.length) return null;
    return [...bairrosWithMetric].sort(
      (a, b) => Number(b[metricCfg.key] ?? 0) - Number(a[metricCfg.key] ?? 0)
    )[0];
  }, [bairrosWithMetric, metricCfg.key]);

  const bottomBairro = useMemo(() => {
    if (!bairrosWithMetric.length) return null;
    return [...bairrosWithMetric].sort(
      (a, b) => Number(a[metricCfg.key] ?? 0) - Number(b[metricCfg.key] ?? 0)
    )[0];
  }, [bairrosWithMetric, metricCfg.key]);

  // 6 análises reais organizadas pelos 3 blocos (2 por bloco: Qualidade & Base, Sombra & Calor, Mobilidade)
  const analisesData = useMemo(() => {
    if (!censo) {
      return {
        abismoEsgoto: [] as BairroRecord[],
        abismoEsgotoPop: 0,
        iqvCritico: [] as BairroRecord[],
        iqvCriticoCount: 0,
        iqvCriticoPop: 0,
        deficitSombra: [] as BairroRecord[],
        deficitSombraCriticosPop: 0,
        asfaltoSemBueiro: [] as BairroRecord[],
        asfaltoSemBueiroPop: 0,
        calcadaIlusoria: [] as BairroRecord[],
        calcadaIlusoriaPop: 0,
        desertoMobilidade: [] as BairroRecord[],
        desertoMobilidadePop: 0,
        idososCalcada: [] as BairroRecord[],
      };
    }

    const base =
      zona === "Todas"
        ? censo.bairros
        : censo.bairros.filter((b) => b.zona === zona);

    // 1A. Qualidade & Base — Abismo do Esgoto na Rede (água >= 85% e esgoto rede < 20% em bairros >= 2.000 hab.)
    const abismoEsgoto = [...base]
      .filter(
        (b) =>
          b.populacao >= 2000 &&
          typeof b.agua_rede_pct === "number" &&
          typeof b.esgoto_rede_pct === "number" &&
          b.agua_rede_pct >= 85 &&
          b.esgoto_rede_pct < 20
      )
      .sort(
        (a, b) =>
          (a.esgoto_rede_pct ?? 100) - (b.esgoto_rede_pct ?? 100) ||
          b.populacao - a.populacao
      );
    const abismoEsgotoPop = abismoEsgoto.reduce(
      (acc, b) => acc + b.populacao,
      0
    );

    // 1B. Qualidade & Base — IQV-THE Crítico & Defasagem Educacional
    const iqvCritico = [...base]
      .filter(
        (b) => b.iqv_elegivel !== false && typeof b.indice_urbano === "number"
      )
      .sort(
        (a, b) =>
          (a.indice_urbano ?? 100) - (b.indice_urbano ?? 100) ||
          (a.pilar_educacao ?? 100) - (b.pilar_educacao ?? 100)
      );
    const criticosReais = iqvCritico.filter(
      (b) => (b.indice_urbano ?? 100) < 45
    );
    const iqvCriticoCount = criticosReais.length;
    const iqvCriticoPop = criticosReais.reduce(
      (acc, b) => acc + b.populacao,
      0
    );

    // 2A. Sombra & Calor — Déficit de Sombra & Calor no B-R-O Bró
    const deficitSombra = [...base]
      .filter(
        (b) => b.populacao >= 2000 && typeof b.arborizacao_pct === "number"
      )
      .sort(
        (a, b) =>
          (a.arborizacao_pct ?? 100) - (b.arborizacao_pct ?? 100) ||
          b.populacao - a.populacao
      );
    const deficitSombraCriticosPop = deficitSombra
      .filter((b) => (b.arborizacao_pct ?? 100) < 40)
      .reduce((acc, b) => acc + b.populacao, 0);

    // 2B. Sombra & Calor — Risco de Alagamento Urbano (Asfalto sem Bueiro)
    const asfaltoSemBueiro = [...base]
      .filter(
        (b) =>
          b.domicilios_entorno >= 50 &&
          (b.asfalto_pct ?? 0) >= 85 &&
          (b.bueiro_pct ?? 100) <= 10
      )
      .sort(
        (a, b) =>
          (b.asfalto_pct ?? 0) -
            (b.bueiro_pct ?? 0) -
            ((a.asfalto_pct ?? 0) - (a.bueiro_pct ?? 0)) ||
          b.populacao - a.populacao
      );
    const asfaltoSemBueiroPop = asfaltoSemBueiro.reduce(
      (acc, b) => acc + b.populacao,
      0
    );

    // 3A. Mobilidade — Calçada Ilusória (Acessibilidade)
    const calcadaIlusoria = [...base]
      .filter(
        (b) =>
          b.domicilios_entorno >= 50 &&
          (b.calcada_pct ?? 0) >= 85 &&
          (b.rampa_pct ?? 100) <= 5
      )
      .sort(
        (a, b) =>
          (b.obstaculo_calcada_pct ?? 0) - (a.obstaculo_calcada_pct ?? 0) ||
          b.populacao - a.populacao
      );
    const calcadaIlusoriaPop = calcadaIlusoria.reduce(
      (acc, b) => acc + b.populacao,
      0
    );

    // 3B. Mobilidade — Deserto de Transporte & Bicicleta (>= 2.000 hab.)
    const desertoMobilidade = [...base]
      .filter(
        (b) =>
          b.populacao >= 2000 &&
          typeof b.ponto_onibus_pct === "number" &&
          typeof b.ciclovia_pct === "number"
      )
      .sort(
        (a, b) =>
          (a.ponto_onibus_pct ?? 100) +
            (a.ciclovia_pct ?? 100) -
            ((b.ponto_onibus_pct ?? 100) + (b.ciclovia_pct ?? 100)) ||
          b.populacao - a.populacao
      );
    const desertoMobilidadePop = desertoMobilidade
      .filter((b) => (b.ponto_onibus_pct ?? 100) < 5)
      .reduce((acc, b) => acc + b.populacao, 0);

    // 4. Paradoxo 60+: bairros mais idosos (elegíveis) × calçada livre / rampa / calor
    const idososCalcada = [...base]
      .filter(
        (b) =>
          b.iqv_elegivel !== false &&
          typeof b.pct_idosos_60plus === "number"
      )
      .sort(
        (a, b) =>
          (b.pct_idosos_60plus ?? 0) - (a.pct_idosos_60plus ?? 0) ||
          b.populacao - a.populacao
      );

    return {
      abismoEsgoto,
      abismoEsgotoPop,
      iqvCritico,
      iqvCriticoCount,
      iqvCriticoPop,
      deficitSombra,
      deficitSombraCriticosPop,
      asfaltoSemBueiro,
      asfaltoSemBueiroPop,
      calcadaIlusoria,
      calcadaIlusoriaPop,
      desertoMobilidade,
      desertoMobilidadePop,
      idososCalcada,
    };
  }, [censo, zona]);

  const activeFicha = useMemo(() => {
    if (!censo || !fichaId) return null;
    return censo.bairros.find((b) => b.id === fichaId) ?? null;
  }, [censo, fichaId]);

  const activeFichaVerdict = useMemo(() => {
    if (!censo || !activeFicha) return null;
    return computeBairroVerdict(activeFicha, censo.municipio);
  }, [censo, activeFicha]);

  const bairroA = useMemo(() => {
    if (!censo) return null;
    return (
      censo.bairros.find((b) => b.id === compA) ??
      censo.bairros.find((b) => b.nome.toLowerCase() === "jóquei") ??
      censo.bairros[0]
    );
  }, [censo, compA]);

  const bairroB = useMemo(() => {
    if (!censo) return null;
    return (
      censo.bairros.find((b) => b.id === compB) ??
      censo.bairros.find((b) => b.nome.toLowerCase() === "angelim") ??
      censo.bairros[1]
    );
  }, [censo, compB]);

  const wrappedBairro = useMemo(() => {
    if (!censo) return null;
    return (
      censo.bairros.find((b) => b.id === wrappedId) ??
      censo.bairros.find((b) => b.nome.toLowerCase().startsWith("ining")) ??
      censo.bairros[0]
    );
  }, [censo, wrappedId]);

  const wrappedVerdict = useMemo(() => {
    if (!censo || !wrappedBairro) return null;
    return computeBairroVerdict(wrappedBairro, censo.municipio);
  }, [censo, wrappedBairro]);

  const formatMetricValue = (b: BairroRecord): string => {
    if (metricCfg.key === "populacao") return `${formatInt(b.populacao)} hab.`;
    const raw = b[metricCfg.key];
    if (raw === null || raw === undefined) return "—";
    if (metricCfg.isTemp) {
      if (modo === "vs_media" && municipioAvg !== null) {
        const diff = Number(raw) - municipioAvg;
        return `${diff > 0 ? "+" : ""}${formatDecimal(diff, 1)}°C`;
      }
      return `${formatDecimal(Number(raw), 1)}°C`;
    }
    if (metricCfg.isScore) {
      if (modo === "vs_media" && municipioAvg !== null) {
        const diff = Number(raw) - municipioAvg;
        return `${diff > 0 ? "+" : ""}${formatDecimal(diff, 1)} pts`;
      }
      return `${formatDecimal(Number(raw), 1)} pts`;
    }
    if (modo === "abs" && metricCfg.absKey) {
      return `${formatInt(Number(b[metricCfg.absKey] ?? 0))} dom.`;
    }
    if (modo === "vs_media" && municipioAvg !== null) {
      return formatDeltaPct(Number(raw) - municipioAvg, 1);
    }
    return formatPct(Number(raw), 1);
  };

  const formatRawStat = (val: number | null | undefined): string => {
    if (val === null || val === undefined) return "—";
    if (metricCfg.key === "populacao") return formatInt(val);
    if (metricCfg.isTemp) return `${formatDecimal(val, 1)}°C`;
    if (metricCfg.isScore) return `${formatDecimal(val, 1)} / 100`;
    return formatPct(val, 1);
  };

  const csvRows = useMemo(
    () =>
      sortedBairros.map((b) => ({
        codigo_ibge: b.id,
        rank_iqv: b.rank_indice_geral ?? "",
        bairro: b.nome,
        zona: b.zona,
        populacao_2022: b.populacao,
        domicilios: b.domicilios,
        iqv_the_v1: b.indice_urbano ?? "",
        iqv_elegivel: b.iqv_elegivel === false ? "nao" : "sim",
        iqv_cobertura_parcial: b.iqv_cobertura_parcial ? "sim" : "nao",
        p1_saneamento: b.pilar_saneamento ?? "",
        p2_clima_bro_bro: b.pilar_clima_verde ?? "",
        p3_acessibilidade: b.pilar_caminhabilidade ?? "",
        p4_infra_mobilidade: b.pilar_infra ?? "",
        p5_educacao: b.pilar_educacao ?? "",
        esgoto_rede_pct: b.esgoto_rede_pct ?? "",
        esgoto_adequado_pct: b.esgoto_adequado_pct ?? "",
        agua_rede_pct: b.agua_rede_pct ?? "",
        lixo_coletado_pct: b.lixo_coletado_pct ?? "",
        alfabetizacao_pct: b.alfabetizacao_pct ?? "",
        temp_superficie_c: b.temp_superficie_c ?? "",
        arborizacao_pct: b.arborizacao_pct,
        arborizacao_5plus_pct: b.arborizacao_5plus_pct ?? "",
        iluminacao_pct: b.iluminacao_pct,
        asfalto_pct: b.asfalto_pct,
        calcada_pct: b.calcada_pct,
        obstaculo_calcada_pct: b.obstaculo_calcada_pct ?? "",
        rampa_pct: b.rampa_pct,
        bueiro_pct: b.bueiro_pct,
        ponto_onibus_pct: b.ponto_onibus_pct,
        ciclovia_pct: b.ciclovia_pct,
      })),
    [sortedBairros]
  );

  if (error) {
    return (
      <CornerCard className="p-6 text-sm text-rose-500">
        Erro ao carregar dados do IBGE Censo 2022: {error}. Execute{" "}
        <code className="font-mono text-[var(--accent-ink)]">
          python pipelines/sync_all.py
        </code>
        .
      </CornerCard>
    );
  }

  if (!censo || !geo) {
    return (
      <LoadingState message="Carregando os 123 bairros e o Censo 2022 de Teresina…" />
    );
  }

  const totalPopRecorte = filteredBairros.reduce(
    (acc, b) => acc + b.populacao,
    0
  );
  const totalEntornoRecorte = filteredBairros.reduce(
    (acc, b) => acc + b.domicilios_entorno,
    0
  );
  const avgRecortePct =
    metricCfg.absKey && totalEntornoRecorte > 0
      ? (filteredBairros.reduce(
          (acc, b) => acc + Number(b[metricCfg.absKey!] ?? 0),
          0
        ) /
          totalEntornoRecorte) *
        100
      : metricCfg.isTemp
      ? (() => {
          const vals = filteredBairros
            .map((b) => b.temp_superficie_c)
            .filter((v): v is number => typeof v === "number");
          return vals.length
            ? vals.reduce((a, b) => a + b, 0) / vals.length
            : null;
        })()
      : metricCfg.isScore
      ? (() => {
          const eligible = filteredBairros.filter(
            (b) =>
              b.iqv_elegivel !== false &&
              typeof b.indice_urbano === "number" &&
              b.populacao > 0
          );
          if (!eligible.length) return null;
          const wSum = eligible.reduce(
            (acc, b) => acc + Number(b.indice_urbano) * b.populacao,
            0
          );
          const wTot = eligible.reduce((acc, b) => acc + b.populacao, 0);
          return wTot > 0 ? wSum / wTot : null;
        })()
      : null;

  const eligibleTotalCount = censo.municipio.bairros_elegiveis_count ?? 121;

  const hasCustomFilters =
    zona !== "Todas" ||
    busca !== "" ||
    metrica !== "indice_urbano" ||
    modo !== "pct";

  // 3 bullets concisos (zero muro de texto)
  const insightsBullets: React.ReactNode[] = [
    topBairro && bottomBairro ? (
      <>
        Em <strong>{metricCfg.label.toLowerCase()}</strong>{" "}
        {zona !== "Todas" ? `na Zona ${zona}` : "em Teresina"}, o líder é{" "}
        <span className="hl-mark">{topBairro.nome}</span> (
        <span className="tabular-nums font-mono">
          {formatRawStat(Number(topBairro[metricCfg.key]))}
        </span>
        ), frente a <span className="hl-mark">{bottomBairro.nome}</span> (
        <span className="tabular-nums font-mono">
          {formatRawStat(Number(bottomBairro[metricCfg.key]))}
        </span>
        ) na ponta oposta.
      </>
    ) : null,
    <>
      Contraste estrutural da capital:{" "}
      <span className="hl-mark">
        {formatPct(censo.municipio.asfalto_pct, 1)}
      </span>{" "}
      têm rua pavimentada, mas apenas{" "}
      <span className="hl-mark">
        {formatPct(censo.municipio.bueiro_pct, 1)}
      </span>{" "}
      contam com bueiro e{" "}
      <span className="hl-mark">
        {formatPct(censo.municipio.rampa_pct, 1)}
      </span>{" "}
      têm rampa para cadeirante.
    </>,
    <>
      No calor do B-R-O Bró,{" "}
      <span className="hl-mark">
        {formatPct(censo.municipio.arborizacao_pct, 1)}
      </span>{" "}
      dos domicílios têm ao menos 1 árvore na quadra, mas só{" "}
      <span className="hl-mark">
        {formatPct(censo.municipio.arborizacao_5plus_pct, 1)}
      </span>{" "}
      têm arborização densa (5+ árvores).
    </>,
  ].filter(Boolean);

  const visibleMetrics = METRICS.filter((m) => m.group === selectedGroup);

  return (
    <div ref={pageRef} className="space-y-4">
      {/* 1. Cabeçalho editorial com arte SVG temática à direita */}
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-2">
          <SourceBadge
            source="IBGE · Censo 2022 (Tabelas 9923, 9922 e 10171)"
            updatedAt={censo.updated_at}
            status={censo.status}
          />
          <h1 className="font-display text-xl font-bold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-3xl">
            Como é o seu bairro em Teresina?
          </h1>
          <p className="max-w-2xl text-xs leading-snug text-[var(--ink-secondary)] sm:text-sm">
            123 bairros e 5 zonas em 18 indicadores oficiais (IBGE Censo 2022 + Satélite Landsat 9).
          </p>
          <div className="pt-1">
            <ShareToolbar
              captureRef={pageRef}
              filename={`teresinapedia-bairros-${metrica}-${zona.toLowerCase()}.png`}
              watermarkSource="IBGE Censo 2022 (Tabelas 9923, 9922 e 10171)"
            />
          </div>
        </div>

        <BairrosArt
          idPrefix="bairros"
          className="hidden h-auto w-[34%] max-w-[400px] shrink-0 md:block"
        />
      </div>

      {/* 2. Barra compacta de filtros + seletor de métricas em 3 grupos */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-[var(--glass-highlight)] backdrop-blur-md sm:p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Busca compacta com autocomplete (balões de sugestão) */}
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              id="busca-bairro"
              type="text"
              autoComplete="off"
              role="combobox"
              aria-expanded={searchOpen && searchSuggestions.length > 0}
              aria-controls="bairros-autocomplete-list"
              aria-autocomplete="list"
              value={searchInput}
              onFocus={() => {
                setSearchOpen(true);
                setActiveSuggestionIdx(-1);
              }}
              onBlur={() => {
                setTimeout(() => setSearchOpen(false), 150);
              }}
              onChange={(e) => {
                const val = e.target.value;
                setSearchInput(val);
                setSearchOpen(true);
                setActiveSuggestionIdx(-1);
                updateParams({ busca: val });
              }}
              onKeyDown={(e) => {
                if (!searchSuggestions.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setSearchOpen(true);
                  setActiveSuggestionIdx((prev) =>
                    prev < searchSuggestions.length - 1 ? prev + 1 : 0
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveSuggestionIdx((prev) =>
                    prev > 0 ? prev - 1 : searchSuggestions.length - 1
                  );
                } else if (e.key === "Enter") {
                  const chosen =
                    activeSuggestionIdx >= 0
                      ? searchSuggestions[activeSuggestionIdx]
                      : searchInput.trim()
                      ? searchSuggestions[0]
                      : null;
                  if (chosen) {
                    e.preventDefault();
                    setSearchInput(chosen.nome);
                    setSearchOpen(false);
                    updateParams({ busca: chosen.nome, ficha: chosen.id });
                  }
                } else if (e.key === "Escape") {
                  setSearchOpen(false);
                }
              }}
              placeholder="Buscar bairro (ex.: Iningá, Vale, Jóquei…)"
              aria-label="Buscar bairro"
              className="w-full rounded-full border border-[var(--border)] bg-[var(--bg)] py-1.5 pr-8 pl-9 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />

            {searchInput && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => {
                  setSearchInput("");
                  setActiveSuggestionIdx(-1);
                  updateParams({ busca: null });
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {searchOpen && (
              <div
                id="bairros-autocomplete-list"
                role="listbox"
                className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-1.5 text-[10px] font-medium text-[var(--ink-muted)]">
                  <span>
                    {searchInput.trim()
                      ? `${searchSuggestions.length} sugestão${searchSuggestions.length === 1 ? "" : "ões"} encontrada${searchSuggestions.length === 1 ? "" : "s"}`
                      : "Bairros populares — clique para abrir"}
                  </span>
                  <span className="font-mono">Enter ↵</span>
                </div>

                {searchSuggestions.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-[var(--ink-muted)]">
                    Nenhum bairro encontrado para &ldquo;{searchInput}&rdquo;.
                  </div>
                ) : !searchInput.trim() ? (
                  <div className="flex flex-wrap gap-1.5 p-2.5">
                    {searchSuggestions.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSearchInput(b.nome);
                          setSearchOpen(false);
                          updateParams({ busca: b.nome, ficha: b.id });
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
                      >
                        <MapPin className="h-3 w-3 text-[var(--accent-ink)]" />
                        <span>{b.nome}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto py-1">
                    {searchSuggestions.map((b, idx) => {
                      const highlighted = idx === activeSuggestionIdx;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          role="option"
                          aria-selected={highlighted}
                          onMouseEnter={() => setActiveSuggestionIdx(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchInput(b.nome);
                            setSearchOpen(false);
                            updateParams({ busca: b.nome, ficha: b.id });
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left transition-colors ${
                            highlighted
                              ? "bg-[var(--accent-soft)]"
                              : "hover:bg-[var(--surface)]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[var(--ink)]">
                                {b.nome}
                              </div>
                              <div className="text-[10px] text-[var(--ink-muted)]">
                                Zona {b.zona} · {formatInt(b.populacao)} hab.
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="tabular-nums rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--accent-ink)]">
                              {formatMetricValue(b)}
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-[var(--ink-muted)]" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zonas */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtrar por zona">
            {ZONAS.map((z) => {
              const active = zona === z;
              return (
                <button
                  key={z}
                  type="button"
                  onClick={() => updateParams({ zona: z })}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  {z}
                </button>
              );
            })}
          </div>

          {/* Modo de leitura */}
          <div
            role="group"
            aria-label="Modo de leitura"
            className="inline-flex shrink-0 self-start rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px] lg:self-auto"
          >
            {(
              [
                ["pct", "% / Pts"],
                ["abs", "Abs."],
                ["vs_media", "vs. THE"],
              ] as [DisplayMode, string][]
            ).map(([mId, mLabel]) => (
              <button
                key={mId}
                type="button"
                onClick={() => updateParams({ modo: mId })}
                aria-pressed={modo === mId}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                  modo === mId
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {mLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Seletor de indicadores agrupado em 3 blocos principais vibrantes */}
        <div className="mt-2.5 flex flex-col gap-2.5 border-t border-[var(--border)] pt-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Blocos principais de indicadores"
            className="inline-flex shrink-0 flex-wrap items-center gap-1 self-start rounded-full border border-[var(--border-strong)] bg-[var(--bg)] p-1 text-xs"
          >
            {METRIC_GROUPS.map((g) => {
              const isOpen = selectedGroup === g.id;
              const containsActive = metricCfg.group === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setSelectedGroup(g.id);
                    setShowAllAnalyses(false);
                  }}
                  aria-pressed={isOpen}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold transition-all ${
                    isOpen
                      ? g.activeClass
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
                  }`}
                >
                  <MetricIcon
                    name={g.icon}
                    className={`h-3.5 w-3.5 ${isOpen ? "" : g.idleIconClass}`}
                  />
                  <span>{g.label}</span>
                  {containsActive && !isOpen && (
                    <span className={`h-1.5 w-1.5 rounded-full ${g.idleDotClass}`} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {visibleMetrics.map((m) => {
              const active = m.key === metricCfg.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => updateParams({ metrica: m.key })}
                  aria-pressed={active}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  <MetricIcon name={m.key} className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Recorte ativo */}
      <ActiveFilterBar
        hasCustomFilters={hasCustomFilters}
        onReset={() => router.replace("/bairros", { scroll: false })}
        items={[
          { label: "Zona", value: zona },
          { label: "Indicador", value: metricCfg.label },
          {
            label: "Bairros",
            value: `${filteredBairros.length} de ${censo.bairros.length}`,
          },
          ...(busca ? [{ label: "Busca", value: `"${busca}"` }] : []),
        ]}
      />

      {/* 4. Abas de visualização IMEDIATAMENTE ACIMA DA DOBRA */}
      <ModuleTabs
        activeTab={aba}
        onChange={(nextAba) => updateParams({ aba: nextAba })}
        tabs={[
          { id: "mapa", label: "Mapa" },
          { id: "zonas", label: "Zonas", count: censo.zonas.length },
          { id: "analises", label: "Análises", count: 6 },
          { id: "comparador", label: "Comparador" },
          { id: "wrapped", label: "Card Wrapped" },
          { id: "tabela", label: "Tabela", count: filteredBairros.length },
        ]}
      />

      {/* ABA 1: MAPA */}
      {aba === "mapa" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--glass-highlight)] backdrop-blur-md sm:p-5 lg:col-span-7">
            <div ref={mapCardRef}>
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MetricIcon
                    name={metricCfg.key}
                    className="h-4 w-4 text-[var(--accent)]"
                  />
                  <h2 className="font-display text-base font-bold text-[var(--ink)]">
                    {metricCfg.label} em Teresina
                  </h2>
                </div>
                <ExportActions
                  targetRef={mapCardRef}
                  pngFilename={`mapa-teresina-${metricCfg.key}.png`}
                  csvFilename={`teresina-bairros-${metricCfg.key}.csv`}
                  csvRows={csvRows}
                  watermarkSource="IBGE Censo 2022"
                />
              </div>

              <TeresinaChoropleth
                geo={geo}
                bairros={censo.bairros}
                metricKey={metricCfg.key}
                metricLabel={metricCfg.label}
                selectedZona={zona}
                selectedBairroId={fichaId}
                onSelectBairro={(b) => updateParams({ ficha: b.id })}
                onSelectZona={(z) => updateParams({ zona: z })}
              />
            </div>

            <MetricExplainTrigger
              metricId={metricCfg.key}
              label="Como essa métrica é feita?"
            />
          </div>

          <CornerCard className="flex flex-col justify-between p-4 sm:p-5 lg:col-span-5">
            <div ref={rankingCardRef} className="flex flex-1 flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-extrabold leading-tight tracking-[-0.025em] text-[var(--ink)] sm:text-xl">
                      {ordem === "desc"
                        ? `Quais bairros lideram em ${metricCfg.shortLabel.toLowerCase()}?`
                        : `Quais bairros têm menor ${metricCfg.shortLabel.toLowerCase()}?`}
                    </h2>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      {zona === "Todas" ? "Teresina" : `Zona ${zona}`} ·{" "}
                      {metricCfg.isScore
                        ? "IQV-THE v1.0 (0–100), bairros elegíveis"
                        : metricCfg.isTemp
                        ? "Satélite Landsat 9 (°C), 50+ dom."
                        : "IBGE Censo 2022, bairros com 50+ dom."}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateParams({ ordem: ordem === "desc" ? "asc" : "desc" })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
                    >
                      <ArrowDownUp className="h-3 w-3" />
                      <span>{ordem === "desc" ? "Menores" : "Maiores"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={exportingRanking}
                      onClick={async () => {
                        setExportingRanking(true);
                        await exportElementAsPng(
                          rankingCardRef.current,
                          `ranking-${metricCfg.key}-${ordem}.png`,
                          "IBGE Censo 2022 + Landsat 9 · Teresinapédia"
                        );
                        setExportingRanking(false);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] disabled:opacity-50"
                    >
                      <Download className="h-3 w-3" />
                      <span>{exportingRanking ? "…" : "Imagem"}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <HorizontalBarChart
                    items={[...bairrosWithMetric]
                      .sort((a, b) =>
                        ordem === "desc"
                          ? Number(b[metricCfg.key] ?? 0) - Number(a[metricCfg.key] ?? 0)
                          : Number(a[metricCfg.key] ?? 0) - Number(b[metricCfg.key] ?? 0)
                      )
                      .slice(0, 10)
                      .map((b) => ({
                        id: b.id,
                        label: b.nome,
                        sublabel:
                          b.zona === "Sudeste"
                            ? "SE"
                            : b.zona.slice(0, 1).toUpperCase(),
                        value: Number(b[metricCfg.key] ?? 0),
                        displayValue: formatMetricValue(b)
                          .replace(" pts", "")
                          .replace(" hab.", ""),
                        accent: metricCfg.isTemp ? "#F59E0B" : undefined,
                      }))}
                    maxValue={metricCfg.key === "populacao" ? undefined : 100}
                    onSelect={(id) => updateParams({ ficha: id })}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 font-mono text-[11px] text-[var(--ink-muted)]">
                <span>
                  <strong className="text-[var(--ink)]">Fonte:</strong>{" "}
                  {metricCfg.isTemp
                    ? "NASA/USGS Landsat 9"
                    : metricCfg.isScore
                    ? "IBGE 2022 + Landsat 9"
                    : "IBGE Censo 2022"}
                </span>
                {municipioAvg !== null ? (
                  <span>
                    <strong className="text-[var(--ink)]">Média THE:</strong>{" "}
                    {formatRawStat(municipioAvg)}
                  </span>
                ) : (
                  <span>Clique no bairro para abrir a ficha</span>
                )}
              </div>
            </div>
          </CornerCard>
        </div>
      )}

      {/* ABA 2: ZONAS (5 REGIÕES LADO A LADO) */}
      {aba === "zonas" && (
        <CornerCard className="p-5 sm:p-6">
          <div ref={zonasCardRef}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MetricIcon
                  name="zona"
                  className="h-4 w-4 text-[var(--accent)]"
                />
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  As 5 zonas de Teresina lado a lado
                </h2>
              </div>
              <ExportActions
                targetRef={zonasCardRef}
                pngFilename="teresina-5-zonas-censo2022.png"
                csvFilename="teresina-5-zonas-censo2022.csv"
                csvRows={censo.zonas.map((z) => ({
                  zona: z.zona,
                  bairros: z.bairros_count,
                  populacao: z.populacao,
                  indice_urbano: z.indice_urbano ?? "",
                  arborizacao_pct: z.arborizacao_pct,
                  iluminacao_pct: z.iluminacao_pct,
                  asfalto_pct: z.asfalto_pct,
                  calcada_pct: z.calcada_pct,
                  rampa_pct: z.rampa_pct,
                  bueiro_pct: z.bueiro_pct,
                }))}
                watermarkSource="IBGE Censo 2022"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              {censo.zonas.map((z) => (
                <button
                  key={z.zona}
                  type="button"
                  onClick={() => updateParams({ zona: z.zona, aba: "mapa" })}
                  className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                    zona === z.zona
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[var(--ink)]">
                        Zona {z.zona}
                      </span>
                      <span className="rounded-full bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                        {z.bairros_count}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between border-b border-[var(--border)] pb-3">
                      <div>
                        <div className="font-display tabular-nums text-2xl font-bold text-[var(--accent-ink)]">
                          {formatDecimal(z.indice_urbano, 1)}
                        </div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          IQV-THE v1.0 / 100
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="tabular-nums font-mono text-sm font-semibold text-[var(--ink)]">
                          {formatInt(z.populacao)}
                        </div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          moradores
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2 text-xs">
                      {(
                        [
                          ["arborizacao_pct", "Árvores", z.arborizacao_pct],
                          ["iluminacao_pct", "Iluminação", z.iluminacao_pct],
                          ["asfalto_pct", "Asfalto", z.asfalto_pct],
                          ["calcada_pct", "Calçada", z.calcada_pct],
                          ["bueiro_pct", "Bueiro", z.bueiro_pct],
                          ["rampa_pct", "Rampa", z.rampa_pct],
                        ] as [string, string, number | null][]
                      ).map(([iconKey, lbl, val]) => (
                        <div key={lbl}>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                              <MetricIcon
                                name={iconKey}
                                className="h-3 w-3 text-[var(--ink-muted)]"
                              />
                              <span>{lbl}</span>
                            </span>
                            <span className="tabular-nums font-mono font-semibold text-[var(--ink)]">
                              {formatPct(val, 1)}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                            <div
                              className="h-full rounded-full bg-[var(--accent)]"
                              style={{
                                width: `${Math.min(100, Number(val ?? 0))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-1 text-xs font-medium text-[var(--accent-ink)]">
                    <span>Ver no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </CornerCard>
      )}

      {/* ABA 3: ANÁLISES PROFUNDAS — SINCRONIZADAS COM OS 3 BLOCOS (6 LENTES REAIS) */}
      {aba === "analises" && (
        <div className="space-y-5">
          {/* Barra de controle das análises sincronizada com os 3 blocos principais */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {METRIC_GROUPS.map((g) => {
                const active = !showAllAnalyses && selectedGroup === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroup(g.id);
                      setShowAllAnalyses(false);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? `${g.activeClass} border-transparent`
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <MetricIcon
                      name={g.icon}
                      className={`h-3.5 w-3.5 ${active ? "" : g.idleIconClass}`}
                    />
                    <span>{g.label}</span>
                    <span className="font-mono text-[10px] opacity-80">2</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowAllAnalyses(true)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  showAllAnalyses
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                <span>Ver todas</span>
                <span className="font-mono text-[10px] opacity-80">6</span>
              </button>
            </div>

            <span className="text-[11px] text-[var(--ink-muted)]">
              {showAllAnalyses
                ? "Mostrando todas as 6 análises dos 3 blocos"
                : `Sincronizado com o bloco ${
                    METRIC_GROUPS.find((g) => g.id === selectedGroup)?.label ?? ""
                  }`}
            </span>
          </div>

          {/* BLOCO 1: QUALIDADE & BASE (2 lentes) */}
          {(showAllAnalyses || selectedGroup === "essenciais") && (
            <>
              {/* Lente 1A: Abismo do Esgoto na Rede */}
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                          <MetricIcon name="esgoto_rede_pct" className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                          Abismo do Esgoto na Rede (Água vs. Esgoto)
                        </h2>
                      </div>
                      <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
                        Bairros populosos (2.000+ moradores) onde a água encanada
                        já chega a quase todas as casas (85%+), mas menos de 20%
                        têm esgoto ligado à rede geral.
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-right">
                      <div className="tabular-nums font-mono text-lg font-bold text-blue-600 dark:text-blue-400">
                        {analisesData.abismoEsgoto.length} bairros
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {formatInt(analisesData.abismoEsgotoPop)} moradores
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                          <th className="py-2 pr-3 font-medium">Bairro</th>
                          <th className="px-3 py-2 font-medium">Zona</th>
                          <th className="px-3 py-2 text-right font-medium">
                            População
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Água rede
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Esgoto rede
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Adequado (c/ fossa)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analisesData.abismoEsgoto.slice(0, 8).map((b) => (
                          <tr
                            key={b.id}
                            onClick={() => updateParams({ ficha: b.id })}
                            className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                          >
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              {b.nome}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                              {b.zona}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatInt(b.populacao)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink)]">
                              {formatPct(b.agua_rede_pct ?? null, 1)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-blue-600 dark:text-blue-400">
                              {formatPct(b.esgoto_rede_pct ?? null, 1)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-[var(--ink-secondary)]">
                              {formatPct(b.esgoto_adequado_pct ?? null, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-2.5 sm:px-6">
                  <MetricExplainTrigger
                    metricId="abismo_esgoto"
                    label="Como essa métrica é feita?"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        aba: "mapa",
                        metrica: "esgoto_rede_pct",
                        ordem: "asc",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Ver esgoto no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>

              {/* Lente 1B: IQV-THE Crítico & Defasagem Educacional */}
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                          <MetricIcon name="alfabetizacao_pct" className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                          Menores Notas no IQV-THE &amp; Educação
                        </h2>
                      </div>
                      <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
                        Bairros elegíveis com as menores pontuações no IQV-THE
                        v1.0 (abaixo de 45 pts na escala 0–100), cruzando a nota
                        geral com o Pilar Educação e a alfabetização real.
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-right">
                      <div className="tabular-nums font-mono text-lg font-bold text-rose-600 dark:text-rose-400">
                        {analisesData.iqvCriticoCount} bairros
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {formatInt(analisesData.iqvCriticoPop)} moradores (&lt; 45 pts)
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                          <th className="py-2 pr-3 font-medium">Bairro</th>
                          <th className="px-3 py-2 font-medium">Zona</th>
                          <th className="px-3 py-2 text-right font-medium">
                            IQV-THE
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            P5 Educação
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Alfab. 15+
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Alfab. Resp.
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analisesData.iqvCritico.slice(0, 8).map((b) => (
                          <tr
                            key={b.id}
                            onClick={() => updateParams({ ficha: b.id })}
                            className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                          >
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              <span>{b.nome}</span>
                              {b.iqv_cobertura_parcial && (
                                <span className="ml-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-1 py-0.5 font-mono text-[9px] text-amber-700 dark:text-amber-400">
                                  parcial
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                              {b.zona}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                              {formatDecimal(b.indice_urbano, 1)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink)]">
                              {formatDecimal(b.pilar_educacao, 1)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatPct(b.alfabetizacao_pct ?? null, 1)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-[var(--ink-secondary)]">
                              {formatPct(b.alfabetizacao_resp_pct ?? null, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-2.5 sm:px-6">
                  <MetricExplainTrigger
                    metricId="desigualdade_iqv_educacao"
                    label="Como essa métrica é feita?"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        aba: "mapa",
                        metrica: "alfabetizacao_pct",
                        ordem: "asc",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Ver alfabetização no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>
            </>
          )}

          {/* BLOCO 2: SOMBRA & CALOR (2 lentes) */}
          {(showAllAnalyses || selectedGroup === "sombra_calor") && (
            <>
              {/* Lente 2A: Déficit de Sombra & Calor no B-R-O Bró */}
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          <MetricIcon name="sombra" className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                          Déficit de Sombra &amp; Calor no B-R-O Bró
                        </h2>
                      </div>
                      <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
                        Bairros populosos (2.000+ moradores) com menor cobertura
                        de árvores na face de quadra, cruzados com o calor real
                        de superfície medido pelo satélite Landsat 9.
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-right">
                      <div className="tabular-nums font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
                        {formatInt(analisesData.deficitSombraCriticosPop)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        moradores com &lt;40% arborização
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                          <th className="py-2 pr-3 font-medium">Bairro</th>
                          <th className="px-3 py-2 font-medium">Zona</th>
                          <th className="px-3 py-2 text-right font-medium">
                            População
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Arborização
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Densa (5+ árv.)
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Satélite (LST)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analisesData.deficitSombra.slice(0, 8).map((b) => (
                          <tr
                            key={b.id}
                            onClick={() => updateParams({ ficha: b.id })}
                            className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                          >
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              {b.nome}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                              {b.zona}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatInt(b.populacao)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                              {formatPct(b.arborizacao_pct, 1)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatPct(b.arborizacao_5plus_pct ?? null, 1)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-[var(--ink)]">
                              {b.temp_superficie_c != null
                                ? `${formatDecimal(b.temp_superficie_c, 1)}°C`
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-2.5 sm:px-6">
                  <MetricExplainTrigger
                    metricId="deficit_sombra"
                    label="Como essa métrica é feita?"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        aba: "mapa",
                        metrica: "temp_superficie_c",
                        ordem: "desc",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Ver mapa térmico no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>

              {/* Lente 2B: Risco de Alagamento Urbano (Asfalto sem Bueiro) */}
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                          <MetricIcon name="alagamento" className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                          Risco de Alagamento Urbano (Asfalto sem Bueiro)
                        </h2>
                      </div>
                      <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
                        Bairros com solo altamente impermeabilizado (85%+ de via
                        pavimentada) e drenagem quase inexistente (10% ou menos
                        de bueiros).
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-right">
                      <div className="tabular-nums font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
                        {analisesData.asfaltoSemBueiro.length} bairros
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {formatInt(analisesData.asfaltoSemBueiroPop)} moradores
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                          <th className="py-2 pr-3 font-medium">Bairro</th>
                          <th className="px-3 py-2 font-medium">Zona</th>
                          <th className="px-3 py-2 text-right font-medium">
                            População
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Asfalto
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Bueiros
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analisesData.asfaltoSemBueiro.slice(0, 8).map((b) => (
                          <tr
                            key={b.id}
                            onClick={() => updateParams({ ficha: b.id })}
                            className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                          >
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              {b.nome}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                              {b.zona}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatInt(b.populacao)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink)]">
                              {formatPct(b.asfalto_pct, 1)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono font-semibold text-amber-600 dark:text-amber-400">
                              {formatPct(b.bueiro_pct, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-2.5 sm:px-6">
                  <MetricExplainTrigger
                    metricId="asfalto_sem_bueiro"
                    label="Como essa métrica é feita?"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        aba: "mapa",
                        metrica: "bueiro_pct",
                        ordem: "asc",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Ver bueiros no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>
            </>
          )}

          {/* BLOCO 3: MOBILIDADE (2 lentes) */}
          {(showAllAnalyses || selectedGroup === "mobilidade") && (
            <>
              {/* Lente 3A: Calçada Ilusória (Acessibilidade) */}
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <MetricIcon name="acessibilidade" className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                          Calçada Ilusória (Acessibilidade)
                        </h2>
                      </div>
                      <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
                        Bairros onde quase toda rua tem calçada (85%+), mas com
                        alta presença de obstáculos e quase nenhuma rampa para
                        cadeirante (5% ou menos).
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-right">
                      <div className="tabular-nums font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {analisesData.calcadaIlusoria.length} bairros
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {formatInt(analisesData.calcadaIlusoriaPop)} moradores
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                          <th className="py-2 pr-3 font-medium">Bairro</th>
                          <th className="px-3 py-2 font-medium">Zona</th>
                          <th className="px-3 py-2 text-right font-medium">
                            Calçada
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Obstáculo
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Rampa
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analisesData.calcadaIlusoria.slice(0, 8).map((b) => (
                          <tr
                            key={b.id}
                            onClick={() => updateParams({ ficha: b.id })}
                            className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                          >
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              {b.nome}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                              {b.zona}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatPct(b.calcada_pct, 1)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatPct(b.obstaculo_calcada_pct ?? null, 1)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-[var(--ink)]">
                              {formatPct(b.rampa_pct, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-2.5 sm:px-6">
                  <MetricExplainTrigger
                    metricId="calcada_ilusoria"
                    label="Como essa métrica é feita?"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        aba: "mapa",
                        metrica: "rampa_pct",
                        ordem: "asc",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Ver rampas no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>

              {/* Lente 3B: Deserto de Transporte & Bicicleta */}
              <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <MetricIcon name="ponto_onibus_pct" className="h-4 w-4" />
                        </span>
                        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                          Deserto de Transporte &amp; Bicicleta
                        </h2>
                      </div>
                      <p className="max-w-2xl text-sm text-[var(--ink-secondary)]">
                        Bairros populosos (2.000+ moradores) com menor presença
                        simultânea de pontos de ônibus/van e ciclovias na face
                        de quadra — obrigando deslocamentos mais longos a pé.
                      </p>
                    </div>

                    <div className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-right">
                      <div className="tabular-nums font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {formatInt(analisesData.desertoMobilidadePop)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        moradores com &lt;5% ponto de ônibus
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                          <th className="py-2 pr-3 font-medium">Bairro</th>
                          <th className="px-3 py-2 font-medium">Zona</th>
                          <th className="px-3 py-2 text-right font-medium">
                            População
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Ônibus
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Ciclovia
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Calçada livre
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)] tabular-nums">
                        {analisesData.desertoMobilidade.slice(0, 8).map((b) => (
                          <tr
                            key={b.id}
                            onClick={() => updateParams({ ficha: b.id })}
                            className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                          >
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              {b.nome}
                            </td>
                            <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                              {b.zona}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                              {formatInt(b.populacao)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatPct(b.ponto_onibus_pct, 1)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-[var(--ink)]">
                              {formatPct(b.ciclovia_pct, 1)}
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-[var(--ink-secondary)]">
                              {formatPct(b.calcada_livre_pct ?? null, 1)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--bg)]/50 px-5 py-2.5 sm:px-6">
                  <MetricExplainTrigger
                    metricId="deserto_mobilidade"
                    label="Como essa métrica é feita?"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateParams({
                        aba: "mapa",
                        metrica: "ponto_onibus_pct",
                        ordem: "asc",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>Ver ônibus no mapa</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </section>

              {/* Card 4: Paradoxo 60+ (Mais idosos, menos calçada livre) */}
              {analisesData.idososCalcada.length > 0 && (
                <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-[10px] font-semibold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                          Demografia &amp; acessibilidade
                        </div>
                        <h3 className="font-display mt-1 text-base font-bold text-[var(--ink)] sm:text-lg">
                          Mais idosos, menos calçada livre
                        </h3>
                        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--ink-secondary)]">
                          Bairros elegíveis com maior parcela de moradores 60+ anos
                          cruzados com calçada livre de obstáculos, rampa e calor de
                          superfície (Landsat 9 · 10/09/2025).
                        </p>
                      </div>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                        Top {Math.min(8, analisesData.idososCalcada.length)} bairros 60+
                      </span>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                            <th className="py-2 pr-3 font-medium">Bairro</th>
                            <th className="px-3 py-2 text-right font-medium">60+ anos</th>
                            <th className="px-3 py-2 text-right font-medium">Calçada livre</th>
                            <th className="px-3 py-2 text-right font-medium">Rampa</th>
                            <th className="py-2 pl-3 text-right font-medium">Solo (LST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border)]/60">
                          {analisesData.idososCalcada.slice(0, 8).map((b) => (
                            <tr
                              key={b.id}
                              onClick={() => updateParams({ ficha: b.id })}
                              className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                            >
                              <td className="py-2.5 pr-3">
                                <div className="font-medium text-[var(--ink)]">{b.nome}</div>
                                <div className="text-[10px] text-[var(--ink-muted)]">
                                  Zona {b.zona} · {formatInt(b.populacao)} hab.
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono font-semibold text-[var(--ink)] tabular-nums">
                                {formatPct(b.pct_idosos_60plus ?? null, 1)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono text-amber-700 tabular-nums dark:text-amber-400">
                                {formatPct(b.calcada_livre_pct ?? null, 1)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                                {formatPct(b.rampa_pct ?? null, 1)}
                              </td>
                              <td className="py-2.5 pl-3 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                                {b.temp_superficie_c != null
                                  ? `${formatDecimal(b.temp_superficie_c, 1)}°C`
                                  : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* ABA 4: COMPARADOR A VS B */}
      {aba === "comparador" && bairroA && bairroB && (
        <CornerCard className="p-5 sm:p-6">
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="comp-a"
                className="block text-xs font-medium text-[var(--accent-ink)]"
              >
                Bairro A
              </label>
              <select
                id="comp-a"
                value={bairroA.id}
                onChange={(e) => updateParams({ compA: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                {censo.bairros.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nome} (Zona {b.zona})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="comp-b"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Bairro B
              </label>
              <select
                id="comp-b"
                value={bairroB.id}
                onChange={(e) => updateParams({ compB: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                {censo.bairros.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nome} (Zona {b.zona})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div ref={compCardRef} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                <span className="text-[var(--accent-ink)]">{bairroA.nome}</span>{" "}
                vs. <span>{bairroB.nome}</span>
              </h2>
              <ExportActions
                targetRef={compCardRef}
                pngFilename={`comparador-${bairroA.nome}-${bairroB.nome}.png`}
                csvFilename={`comparador-${bairroA.nome}-${bairroB.nome}.csv`}
                csvRows={[
                  {
                    bairro: bairroA.nome,
                    zona: bairroA.zona,
                    populacao: bairroA.populacao,
                    indice_urbano: bairroA.indice_urbano ?? "",
                    arborizacao_pct: bairroA.arborizacao_pct,
                    arborizacao_5plus_pct: bairroA.arborizacao_5plus_pct ?? "",
                    iluminacao_pct: bairroA.iluminacao_pct,
                    asfalto_pct: bairroA.asfalto_pct,
                    calcada_pct: bairroA.calcada_pct,
                    rampa_pct: bairroA.rampa_pct,
                    bueiro_pct: bairroA.bueiro_pct,
                  },
                  {
                    bairro: bairroB.nome,
                    zona: bairroB.zona,
                    populacao: bairroB.populacao,
                    indice_urbano: bairroB.indice_urbano ?? "",
                    arborizacao_pct: bairroB.arborizacao_pct,
                    arborizacao_5plus_pct: bairroB.arborizacao_5plus_pct ?? "",
                    iluminacao_pct: bairroB.iluminacao_pct,
                    asfalto_pct: bairroB.asfalto_pct,
                    calcada_pct: bairroB.calcada_pct,
                    rampa_pct: bairroB.rampa_pct,
                    bueiro_pct: bairroB.bueiro_pct,
                  },
                ]}
                watermarkSource="IBGE Censo 2022"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4">
                <div className="text-xs font-medium text-[var(--accent-ink)]">
                  Zona {bairroA.zona} · #{bairroA.rank_indice_geral} de 123
                </div>
                <div className="font-display mt-1 text-xl font-bold text-[var(--ink)]">
                  {bairroA.nome}
                </div>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-[var(--ink-secondary)]">
                  <span>
                    <strong className="tabular-nums font-mono text-[var(--ink)]">
                      {formatInt(bairroA.populacao)}
                    </strong>{" "}
                    hab.
                  </span>
                  <span>
                    Qualidade de Vida:{" "}
                    <strong className="tabular-nums font-mono text-[var(--accent-ink)]">
                      {formatDecimal(bairroA.indice_urbano, 1)}/100
                    </strong>
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="text-xs font-medium text-[var(--ink-muted)]">
                  Zona {bairroB.zona} · #{bairroB.rank_indice_geral} de 123
                </div>
                <div className="font-display mt-1 text-xl font-bold text-[var(--ink)]">
                  {bairroB.nome}
                </div>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-[var(--ink-secondary)]">
                  <span>
                    <strong className="tabular-nums font-mono text-[var(--ink)]">
                      {formatInt(bairroB.populacao)}
                    </strong>{" "}
                    hab.
                  </span>
                  <span>
                    Qualidade de Vida:{" "}
                    <strong className="tabular-nums font-mono text-[var(--ink)]">
                      {formatDecimal(bairroB.indice_urbano, 1)}/100
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {METRICS.filter((m) => m.key !== "populacao").map((m) => {
                const rawA = bairroA[m.key];
                const rawB = bairroB[m.key];
                const va = typeof rawA === "number" ? rawA : null;
                const vb = typeof rawB === "number" ? rawB : null;
                const displayValue = (value: number | null) =>
                  value === null ? "—" : m.isTemp ? `${formatDecimal(value, 1)}°C` : m.isScore ? formatDecimal(value, 1) : formatPct(value, 1);
                const barWidth = (value: number | null) =>
                  value === null ? 0 : Math.max(0, Math.min(100, m.isTemp ? (value / 60) * 100 : value));
                return (
                  <div
                    key={m.key}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[var(--ink)]">
                        <MetricIcon
                          name={m.key}
                          className="h-3.5 w-3.5 text-[var(--accent)]"
                        />
                        <span>{m.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        Diferença:{" "}
                        <strong className="text-[var(--ink)]">
                          {va === null || vb === null
                            ? "—"
                            : m.isTemp
                            ? `${va - vb > 0 ? "+" : ""}${formatDecimal(va - vb, 1)}°C`
                            : m.isScore
                            ? `${va - vb > 0 ? "+" : ""}${formatDecimal(
                                va - vb,
                                1
                              )} pts`
                            : formatDeltaPct(va - vb, 1)}
                        </strong>
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className="w-28 truncate text-xs text-[var(--accent-ink)]">
                          {bairroA.nome}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${barWidth(va)}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-14 text-right font-mono text-xs font-semibold text-[var(--accent-ink)]">
                          {displayValue(va)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="w-28 truncate text-xs text-[var(--ink-secondary)]">
                          {bairroB.nome}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                          <div
                            className="h-full rounded-full bg-[var(--ink-muted)]"
                            style={{ width: `${barWidth(vb)}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-14 text-right font-mono text-xs font-semibold text-[var(--ink-secondary)]">
                          {displayValue(vb)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CornerCard>
      )}

      {/* ABA 5: CARD WRAPPED */}
      {aba === "wrapped" && wrappedBairro && (
        <div className="grid gap-6 lg:grid-cols-12">
          <CornerCard className="flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--ink)]">
                Card Wrapped do bairro
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Gere um cartão pronto para compartilhar em PNG com a posição do
                bairro no ranking de Teresina e comparação direta com a média da
                capital.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="wrapped-select"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Selecione o bairro
                </label>
                <select
                  id="wrapped-select"
                  value={wrappedBairro.id}
                  onChange={(e) => updateParams({ wrapped: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {censo.bairros.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nome} — Zona {b.zona} ({formatInt(b.populacao)} hab.)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              disabled={exportingWrapped}
              onClick={async () => {
                setExportingWrapped(true);
                await exportElementAsPng(
                  wrappedCardRef.current,
                  `wrapped-${wrappedBairro.nome
                    .toLowerCase()
                    .replace(/\s+/g, "-")}.png`,
                  "IBGE Censo 2022 · NASA Landsat 9 (10/09/2025)"
                );
                setExportingWrapped(false);
              }}
              className="mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              <span>
                {exportingWrapped
                  ? "Renderizando PNG…"
                  : `Baixar Card de ${wrappedBairro.nome}`}
              </span>
            </button>
          </CornerCard>

          <div className="flex justify-center lg:col-span-7">
            <div ref={wrappedCardRef} className="w-full max-w-md">
              <CornerCard
                largeCorner
                className="overflow-hidden border-2 border-[var(--border-strong)] bg-[var(--surface)] shadow-sm"
              >
                {/* Faixa superior editorial de pôster */}
                <div className="h-1.5 w-full bg-[var(--accent)]" />

                <div className="p-6">
                  {/* Masthead + Rank Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ink-muted)] uppercase">
                      Teresinapédia · Censo 2022
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1 font-mono text-xs font-bold text-white tabular-nums">
                      <span>#{wrappedBairro.rank_indice_geral ?? "—"}</span>
                      <span className="text-white/75">/ 123</span>
                    </span>
                  </div>

                  {/* Identidade principal do bairro */}
                  <div className="mt-5 flex items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ink)]">
                          <MapPin className="h-3 w-3" />
                          <span>Zona {wrappedBairro.zona}</span>
                        </span>
                        {wrappedBairro.rank_indice_zona ? (
                          <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-secondary)] tabular-nums">
                            #{wrappedBairro.rank_indice_zona} na zona
                          </span>
                        ) : null}
                      </div>
                      <h3 className="font-display mt-2.5 text-3xl font-bold leading-[1.06] tracking-[-0.03em] text-[var(--ink)] sm:text-[2rem]">
                        {wrappedBairro.nome}
                      </h3>
                      <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                        <strong className="tabular-nums font-mono text-[var(--ink)]">
                          {formatInt(wrappedBairro.populacao)}
                        </strong>{" "}
                        moradores ·{" "}
                        <strong className="tabular-nums font-mono text-[var(--ink)]">
                          {formatInt(wrappedBairro.domicilios)}
                        </strong>{" "}
                        domicílios
                      </p>
                    </div>

                    <div className="shrink-0 rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-2.5 text-center">
                      <div className="font-mono text-[10px] font-semibold tracking-wider text-[var(--accent-ink)] uppercase">
                        IQV-THE v1.0
                      </div>
                      <div className="font-display tabular-nums mt-0.5 text-3xl font-bold leading-none text-[var(--accent-ink)]">
                        {wrappedBairro.iqv_elegivel === false
                          ? "—"
                          : formatDecimal(wrappedBairro.indice_urbano, 1)}
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-[var(--ink-muted)]">
                        {wrappedBairro.iqv_elegivel === false
                          ? "Amostra insuf."
                          : "de 100"}
                      </div>
                    </div>
                  </div>

                  {/* Mini veredito editorial no pôster */}
                  {wrappedVerdict && (
                    <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2">
                        <div className="flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                          <TrendingUp className="h-3 w-3" />
                          <span>Ponto forte</span>
                        </div>
                        <div className="mt-0.5 truncate font-semibold text-[var(--ink)]">
                          {wrappedVerdict.pontoForte.label}
                        </div>
                        <div className="tabular-nums font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                          {formatPct(wrappedVerdict.pontoForte.value, 1)} (
                          {formatDeltaPct(wrappedVerdict.pontoForte.delta, 1)})
                        </div>
                      </div>

                      <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 px-3 py-2">
                        <div className="flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">
                          <AlertTriangle className="h-3 w-3" />
                          <span>{wrappedVerdict.gargaloLabel}</span>
                        </div>
                        <div className="mt-0.5 truncate font-semibold text-[var(--ink)]">
                          {wrappedVerdict.maiorGargalo.label}
                        </div>
                        <div className="tabular-nums font-mono text-[10px] text-amber-700 dark:text-amber-400">
                          {formatPct(wrappedVerdict.maiorGargalo.value, 1)} (
                          {formatDeltaPct(wrappedVerdict.maiorGargalo.delta, 1)})
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Selo térmico Landsat 9 + Amplitude interna p90−p10 */}
                  {(() => {
                    const thermal = landsatById[wrappedBairro.id];
                    const hasLst = wrappedBairro.temp_superficie_c != null;
                    const p10 = thermal?.temp_superficie_p10_c ?? null;
                    const p90 = thermal?.temp_superficie_p90_c ?? null;
                    const amp =
                      p10 !== null && p90 !== null ? p90 - p10 : null;
                    const tag =
                      amp === null
                        ? null
                        : amp >= 8
                        ? "Dois Climas"
                        : amp <= 2.5 && (wrappedBairro.temp_superficie_c ?? 0) >= 45
                        ? "Chapa de Concreto"
                        : null;
                    return (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                          <span className="text-[var(--ink-secondary)]">
                            Solo (Landsat 9 · 10/09/2025):{" "}
                            <strong className="font-mono text-[var(--ink)] tabular-nums">
                              {hasLst
                                ? `${formatDecimal(wrappedBairro.temp_superficie_c, 1)}°C`
                                : "Sem leitura"}
                            </strong>
                          </span>
                        </div>
                        {amp !== null && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                            Δ {formatDecimal(amp, 1)}°C (p10–p90)
                            {tag && (
                              <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 font-sans font-semibold text-amber-700 dark:text-amber-400">
                                {tag}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {/* Grade dos 6 indicadores */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    {(
                      [
                        [
                          "arborizacao_pct",
                          "Arborização",
                          wrappedBairro.arborizacao_pct,
                          censo.municipio.arborizacao_pct,
                        ],
                        [
                          "iluminacao_pct",
                          "Iluminação",
                          wrappedBairro.iluminacao_pct,
                          censo.municipio.iluminacao_pct,
                        ],
                        [
                          "asfalto_pct",
                          "Asfalto",
                          wrappedBairro.asfalto_pct,
                          censo.municipio.asfalto_pct,
                        ],
                        [
                          "calcada_pct",
                          "Calçada",
                          wrappedBairro.calcada_pct,
                          censo.municipio.calcada_pct,
                        ],
                        [
                          "rampa_pct",
                          "Rampa",
                          wrappedBairro.rampa_pct,
                          censo.municipio.rampa_pct,
                        ],
                        [
                          "bueiro_pct",
                          "Bueiro",
                          wrappedBairro.bueiro_pct,
                          censo.municipio.bueiro_pct,
                        ],
                      ] as [string, string, number | null, number | null][]
                    ).map(([iconKey, lbl, val, avg]) => {
                      const diff =
                        val !== null && avg !== null ? val - avg : null;
                      return (
                        <div
                          key={lbl}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                            <MetricIcon
                              name={iconKey}
                              className="h-3.5 w-3.5 text-[var(--accent)]"
                            />
                            <span>{lbl}</span>
                          </div>
                          <div className="mt-1.5 flex items-baseline justify-between gap-1">
                            <span className="font-display tabular-nums text-xl font-bold text-[var(--ink)]">
                              {formatPct(val, 1)}
                            </span>
                            {diff !== null && (
                              <span
                                className={`tabular-nums font-mono text-[10px] font-semibold ${
                                  diff >= 0
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : "text-[var(--ink-muted)]"
                                }`}
                              >
                                {formatDeltaPct(diff, 1)}
                              </span>
                            )}
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                            <div
                              className="h-full rounded-full bg-[var(--accent)]"
                              style={{ width: `${Math.min(100, Number(val ?? 0))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Rodapé de assinatura do pôster */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-1 border-t border-[var(--border)] pt-3 font-mono text-[9.5px] text-[var(--ink-muted)]">
                    <span>IBGE Censo 2022 · Landsat 9 (solo, 10/09/2025 ~10h15)</span>
                    <span>teresinapedia.online</span>
                  </div>
                </div>
              </CornerCard>
            </div>
          </div>
        </div>
      )}

      {/* ABA 6: TABELA COMPLETA */}
      {aba === "tabela" && (
        <CornerCard className="p-4 sm:p-5">
          <div ref={tableCardRef}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  Todos os bairros de Teresina ({filteredBairros.length})
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Clique em qualquer linha para abrir a ficha completa do bairro
                </p>
              </div>
              <ExportActions
                targetRef={tableCardRef}
                pngFilename="tabela-bairros-teresina-censo2022.png"
                csvFilename="teresina-bairros-censo2022.csv"
                csvRows={csvRows}
                watermarkSource="IBGE Censo 2022"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] text-[var(--ink-muted)]">
                    <th className="px-3 py-2.5 font-medium">#</th>
                    <th className="px-3 py-2.5 font-medium">Bairro</th>
                    <th className="px-3 py-2.5 font-medium">Zona</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      População
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Qualidade
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Árvores
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      5+ Árv.
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Asfalto
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Calçada
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Rampa
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Bueiro
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] tabular-nums">
                  {sortedBairros.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => updateParams({ ficha: b.id })}
                      className="cursor-pointer transition-colors hover:bg-[var(--surface-elevated)]"
                    >
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--ink-muted)]">
                        {b.rank_indice_geral ?? "—"}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[var(--ink)]">
                        <span>{b.nome}</span>
                        {b.iqv_cobertura_parcial && (
                          <span
                            title="Cobertura parcial no Pilar Clima (sem pixel térmico Landsat)"
                            className="ml-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-1 py-0.5 font-mono text-[9px] text-amber-700 dark:text-amber-400"
                          >
                            parcial
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                        {b.zona}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink)]">
                        {formatInt(b.populacao)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold text-[var(--accent-ink)]">
                        {b.iqv_elegivel === false ? (
                          <span className="text-[10px] font-normal text-[var(--ink-muted)]">
                            Inelegível
                          </span>
                        ) : (
                          formatDecimal(b.indice_urbano, 1)
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                        {formatPct(b.arborizacao_pct, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                        {formatPct(b.arborizacao_5plus_pct ?? null, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                        {formatPct(b.asfalto_pct, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                        {formatPct(b.calcada_pct, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                        {formatPct(b.rampa_pct, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[var(--ink-secondary)]">
                        {formatPct(b.bueiro_pct, 1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CornerCard>
      )}

      {/* 6. ABAIXO DA VISUALIZAÇÃO PRINCIPAL: 3 KPIs + Síntese + Metodologia */}
      <div className="grid gap-4 pt-2 sm:grid-cols-3">
        {/* KPI 1: Indicador principal + rodapé "Como essa métrica é feita?" */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <MetricIcon
                name={metricCfg.key}
                className="h-4 w-4 text-[var(--accent)]"
              />
              <span>
                {zona === "Todas"
                  ? `Teresina · ${metricCfg.shortLabel}`
                  : `Zona ${zona} · ${metricCfg.shortLabel}`}
              </span>
            </div>
            <div className="kpi-value mt-2.5 text-[var(--accent-ink)]">
              {metricCfg.key === "populacao"
                ? formatInt(totalPopRecorte)
                : formatRawStat(avgRecortePct ?? municipioAvg)}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              {metricCfg.key === "populacao"
                ? `Em ${filteredBairros.length} bairros filtrados`
                : metricCfg.isScore
                ? `Média ponderada THE: ${formatRawStat(municipioAvg)} · ${eligibleTotalCount} elegíveis`
                : `Média de Teresina: ${formatRawStat(municipioAvg)}`}
            </p>
          </div>
          <MetricExplainTrigger
            metricId={metricCfg.key}
            label="Como essa métrica é feita?"
          />
        </div>

        {/* KPI 2: População */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <MetricIcon
                name="populacao"
                className="h-4 w-4 text-[var(--accent)]"
              />
              <span>População no recorte</span>
            </div>
            <div className="kpi-value mt-2.5 text-[var(--ink)]">
              {formatInt(totalPopRecorte)}
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            {filteredBairros.length} bairros · Município total:{" "}
            <span className="tabular-nums font-mono">
              {formatInt(censo.municipio.populacao)}
            </span>
          </p>
        </div>

        {/* KPI 3: Extremos (Maior & Menor clicáveis) */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="text-xs font-medium text-[var(--ink-secondary)]">
            Extremos no recorte (50+ dom.)
          </div>

          <div className="mt-2.5 space-y-2">
            {topBairro ? (
              <button
                type="button"
                onClick={() => updateParams({ ficha: topBairro.id })}
                className="flex w-full cursor-pointer items-baseline justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-left transition-colors hover:border-[var(--accent)]"
              >
                <span className="truncate text-xs text-[var(--ink)]">
                  <span className="mr-1.5 text-[var(--ink-muted)]">Maior</span>
                  <strong>{topBairro.nome}</strong>
                </span>
                <span className="tabular-nums shrink-0 font-mono text-xs font-semibold text-[var(--accent-ink)]">
                  {formatRawStat(Number(topBairro[metricCfg.key]))}
                </span>
              </button>
            ) : null}

            {bottomBairro ? (
              <button
                type="button"
                onClick={() => updateParams({ ficha: bottomBairro.id })}
                className="flex w-full cursor-pointer items-baseline justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-left transition-colors hover:border-[var(--accent)]"
              >
                <span className="truncate text-xs text-[var(--ink)]">
                  <span className="mr-1.5 text-[var(--ink-muted)]">Menor</span>
                  <strong>{bottomBairro.nome}</strong>
                </span>
                <span className="tabular-nums shrink-0 font-mono text-xs font-semibold text-[var(--ink-secondary)]">
                  {formatRawStat(Number(bottomBairro[metricCfg.key]))}
                </span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Síntese enxuta (3 bullets) */}
      <InsightsBox
        bullets={insightsBullets}
        subtitle={`Resumo para ${metricCfg.label} · Zona ${zona}`}
        exportFilename={`teresinapedia-resumo-bairros-${metricCfg.key}.png`}
        watermarkSource="IBGE Censo 2022"
      />

      {/* Metodologia */}
      <MethodologyBox
        points={[
          "Os dados censitários por bairro (Tabelas 9923, 9922 e 10171 somando variáveis 13544 + 13545, além dos Agregados por Bairro de Domicílios, Alfabetização e Demografia) vêm diretamente do IBGE (Censo 2022), cruzados com a temperatura real de superfície (LST) do satélite NASA/USGS Landsat 9 (10/09/2025, 0% nuvens).",
          "O IQV-THE v1.0 segue o protocolo OCDE/JRC (2008) com 16 indicadores não-redundantes em 5 pilares independentes: Saneamento & Saúde Ambiental (30%), Clima B-R-O Bró (25%), Acessibilidade (15%), Infra & Mobilidade (15%) e Educação (15%). A agregação usa média aritmética ponderada intra-pilar com balizas fixas (goalposts) e média geométrica ponderada inter-pilares (ε = 1,0).",
          "Elegibilidade: entram no ranking numérico (0 a 100) os 121 bairros com >= 50 domicílios e cobertura sem sigilo IBGE nos 5 pilares (Santa Rosa e Redonda aparecem no mapa como amostra insuficiente; Árvores Verdes tem selo de clima parcial).",
        ]}
        limitations="Os dados censitários retratam 2022 e a cena Landsat 9 é um instantâneo térmico limpo de manhã no B-R-O Bró. Equipamentos de saúde (CNES completo auditado), escolas/IDEB e renda domiciliar por bairro estão no roadmap do IQV-THE v2.0. A diferença entre a soma dos 123 bairros urbanos e os 866.300 habitantes do município corresponde à zona rural de Teresina."
        sourceLinks={[
          {
            label: "IBGE Tabela 10171 (Entorno)",
            url: "https://sidra.ibge.gov.br/tabela/10171",
          },
          {
            label: "IBGE Tabela 9923 (População)",
            url: "https://sidra.ibge.gov.br/tabela/9923",
          },
          {
            label: "Malha de Bairros CD2022 (GeoFTP)",
            url: "https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_de_setores_censitarios__divisoes_intramunicipais/censo_2022/bairros/",
          },
        ]}
      />

      {/* Ficha completa do Bairro (?ficha=...) */}
      <DetailDrawer
        open={Boolean(activeFicha)}
        onClose={() => updateParams({ ficha: null })}
        eyebrow={
          activeFicha
            ? `Zona ${activeFicha.zona} · IBGE ${activeFicha.id}`
            : ""
        }
        title={activeFicha?.nome ?? ""}
        subtitle={
          activeFicha
            ? `${formatInt(activeFicha.populacao)} moradores · ${formatInt(
                activeFicha.domicilios
              )} domicílios · ${
                activeFicha.area_km2
                  ? `${formatDecimal(activeFicha.area_km2, 2)} km²`
                  : "Malha IBGE"
              }`
            : undefined
        }
        exportFilename={
          activeFicha
            ? `ficha-bairro-${activeFicha.nome}.png`
            : "ficha-bairro.png"
        }
        watermarkSource="IBGE Censo 2022"
        leftPanel={
          activeFicha ? (
            <BairroZoomMap
              geo={geo}
              bairros={censo.bairros}
              selectedBairro={activeFicha}
              metricKey={metricCfg.key}
              metricLabel={metricCfg.label}
              onSelectBairro={(b) => updateParams({ ficha: b.id })}
            />
          ) : undefined
        }
      >
        {activeFicha && (
          <>
            {/* Versão compacta do zoom territorial no mobile/tablet */}
            <div className="lg:hidden">
              <BairroZoomMap
                geo={geo}
                bairros={censo.bairros}
                selectedBairro={activeFicha}
                metricKey={metricCfg.key}
                metricLabel={metricCfg.label}
                onSelectBairro={(b) => updateParams({ ficha: b.id })}
                compact
              />
            </div>

            {/* Avisos de elegibilidade ou cobertura parcial (honestidade epistêmica) */}
            {activeFicha.iqv_elegivel === false && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <strong className="font-semibold">
                    Fora do ranking competitivo IQV-THE v1.0
                  </strong>
                  <p className="mt-0.5 leading-relaxed opacity-90">
                    {activeFicha.iqv_motivo_inelegivel ??
                      "Bairro com menos de 50 domicílios ou sigilo estatístico IBGE."}
                  </p>
                </div>
              </div>
            )}

            {activeFicha.iqv_cobertura_parcial && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <strong className="font-semibold">
                    Cobertura parcial no Pilar Clima (B-R-O Bró)
                  </strong>
                  <p className="mt-0.5 leading-relaxed opacity-90">
                    Sem pixel térmico válido na cena Landsat 9 de 10/09/2025; o
                    Pilar 2 usa arborização densa (60%) e arborização básica
                    (40%).
                  </p>
                </div>
              </div>
            )}

            {/* Veredito automático do bairro (Ponto forte vs. Maior gargalo) */}
            {activeFichaVerdict && (
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--accent-ink)] uppercase">
                    Veredito do Bairro
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                    6 indicadores-base vs. média THE
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <TrendingUp className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <span className="truncate text-[var(--ink)]">
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          Ponto forte:
                        </strong>{" "}
                        {activeFichaVerdict.pontoForte.label}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
                      <span className="font-semibold text-[var(--ink)]">
                        {formatPct(activeFichaVerdict.pontoForte.value, 1)}
                      </span>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        ({formatDeltaPct(activeFichaVerdict.pontoForte.delta, 1)})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-amber-500/8 px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                      <span className="truncate text-[var(--ink)]">
                        <strong className="text-amber-700 dark:text-amber-400">
                          {activeFichaVerdict.gargaloLabel}:
                        </strong>{" "}
                        {activeFichaVerdict.maiorGargalo.label}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
                      <span className="font-semibold text-[var(--ink)]">
                        {formatPct(activeFichaVerdict.maiorGargalo.value, 1)}
                      </span>
                      <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                        ({formatDeltaPct(activeFichaVerdict.maiorGargalo.delta, 1)})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <KpiCard
                compact
                label="IQV-THE v1.0"
                value={
                  activeFicha.iqv_elegivel === false
                    ? "—"
                    : formatDecimal(activeFicha.indice_urbano, 1)
                }
                sublabel={
                  activeFicha.iqv_elegivel === false
                    ? "Inelegível"
                    : `#${activeFicha.rank_indice_geral ?? "—"} de ${eligibleTotalCount}`
                }
                accent="cobalt"
              />
              <KpiCard
                compact
                label="População"
                value={formatInt(activeFicha.populacao)}
                sublabel={
                  activeFicha.densidade_hab_km2
                    ? `${formatInt(activeFicha.densidade_hab_km2)} hab/km²`
                    : undefined
                }
              />
              <KpiCard
                compact
                label="Na Zona"
                value={
                  activeFicha.iqv_elegivel === false
                    ? "—"
                    : `#${activeFicha.rank_indice_zona ?? "—"}`
                }
                sublabel={`Zona ${activeFicha.zona}`}
                accent="emerald"
              />
            </div>

            {/* 5 Pilares Independentes do IQV-THE v1.0 (OCDE/JRC) */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink)]">
                  Os 5 pilares do IQV-THE v1.0
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                  IBGE · Landsat 9 · OCDE/JRC
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    lbl: "Saneamento & Saúde Amb. (30%)",
                    val: activeFicha.pilar_saneamento,
                    avg: censo.municipio.pilar_saneamento,
                    note:
                      activeFicha.esgoto_rede_pct != null
                        ? `Esgoto rede ${formatPct(activeFicha.esgoto_rede_pct, 1)}`
                        : undefined,
                  },
                  {
                    lbl: `Clima B-R-O Bró (25%)${activeFicha.iqv_cobertura_parcial ? "*" : ""}`,
                    val: activeFicha.pilar_clima_verde,
                    avg: censo.municipio.pilar_clima_verde,
                    note:
                      activeFicha.temp_superficie_c != null
                        ? `Satélite ${formatDecimal(activeFicha.temp_superficie_c, 1)}°C`
                        : "Apenas arborização",
                  },
                  {
                    lbl: "Acessibilidade (15%)",
                    val: activeFicha.pilar_caminhabilidade,
                    avg: censo.municipio.pilar_caminhabilidade,
                    note:
                      activeFicha.calcada_livre_pct != null
                        ? `Calçada livre ${formatPct(activeFicha.calcada_livre_pct, 1)}`
                        : undefined,
                  },
                  {
                    lbl: "Infra & Mobilidade (15%)",
                    val: activeFicha.pilar_infra,
                    avg: censo.municipio.pilar_infra,
                    note:
                      activeFicha.bueiro_pct != null
                        ? `Bueiro ${formatPct(activeFicha.bueiro_pct, 1)}`
                        : undefined,
                  },
                  {
                    lbl: "Educação & Cap. Humano (15%)",
                    val: activeFicha.pilar_educacao,
                    avg: censo.municipio.pilar_educacao,
                    note:
                      activeFicha.alfabetizacao_pct != null
                        ? `Alfab. 15+: ${formatPct(activeFicha.alfabetizacao_pct, 1)} (régua 75–100%)`
                        : "Sigilo estatístico IBGE",
                    wide: true,
                  },
                ].map((p) => (
                  <div
                    key={p.lbl}
                    className={`rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 ${
                      p.wide ? "col-span-2" : ""
                    }`}
                  >
                    <div className="text-[10px] text-[var(--ink-muted)]">
                      {p.lbl}
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-1">
                      <strong className="font-display tabular-nums text-base font-bold text-[var(--ink)]">
                        {formatDecimal(p.val, 1)}
                      </strong>
                      <span className="tabular-nums font-mono text-[10px] text-[var(--ink-muted)]">
                        THE {formatDecimal(p.avg, 1)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${Math.min(100, Number(p.val ?? 0))}%` }}
                      />
                    </div>
                    {p.note && (
                      <div className="mt-1 text-[10px] text-[var(--ink-muted)]">
                        {p.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Mini-faixa discreta: Chapa de Concreto (p10–p90) & Paradoxo 60+ */}
            {(() => {
              const thermal = landsatById[activeFicha.id];
              const p10 = thermal?.temp_superficie_p10_c ?? null;
              const p90 = thermal?.temp_superficie_p90_c ?? null;
              const mean = activeFicha.temp_superficie_c ?? null;
              const amp = p10 !== null && p90 !== null ? p90 - p10 : null;
              const scalePos = (v: number) =>
                Math.max(0, Math.min(100, ((v - 38) / (54 - 38)) * 100));
              const thermalTag =
                amp === null
                  ? null
                  : amp >= 8
                  ? "Dois Climas"
                  : amp <= 2.5 && (mean ?? 0) >= 45
                  ? "Chapa de Concreto"
                  : null;
              const idosos = activeFicha.pct_idosos_60plus ?? null;
              const livre = activeFicha.calcada_livre_pct ?? null;
              const riscoDuplo =
                idosos !== null && idosos >= 18 && livre !== null && livre < 10;

              if (amp === null && idosos === null) return null;

              return (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink)]">
                      Perfil térmico &amp; 60+
                    </span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      Landsat 9 (solo) · IBGE
                    </span>
                  </div>

                  {amp !== null && p10 !== null && p90 !== null && (
                    <div className="mb-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[var(--ink-secondary)]">
                          Amplitude interna (p10–p90)
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink)] tabular-nums">
                          Δ {formatDecimal(amp, 1)}°C
                          {thermalTag && (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-sans text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                              {thermalTag}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="relative mt-1.5 h-2 rounded-full bg-[var(--border)]">
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-blue-500 via-amber-500 to-rose-500"
                          style={{
                            left: `${scalePos(p10)}%`,
                            width: `${Math.max(3, scalePos(p90) - scalePos(p10))}%`,
                          }}
                        />
                        {mean !== null && (
                          <div
                            className="absolute top-1/2 h-3 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--ink)]"
                            style={{ left: `${scalePos(mean)}%` }}
                          />
                        )}
                      </div>
                      <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                        <span>p10: {formatDecimal(p10, 1)}°C</span>
                        <span>p90: {formatDecimal(p90, 1)}°C</span>
                      </div>
                    </div>
                  )}

                  {idosos !== null && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-2 text-[11px]">
                      <span className="text-[var(--ink-secondary)]">
                        60+:{" "}
                        <strong className="font-mono text-[var(--ink)] tabular-nums">
                          {formatPct(idosos, 1)}
                        </strong>{" "}
                        · Calçada livre:{" "}
                        <strong className="font-mono text-[var(--ink)] tabular-nums">
                          {formatPct(livre, 1)}
                        </strong>
                      </span>
                      {riscoDuplo && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
                          Risco duplo
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <div className="p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--ink)]">
                    Todos os 14 indicadores vs. média de Teresina
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    Censo 2022
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      key: "esgoto_rede_pct",
                      label: "Esgoto ligado à rede geral",
                      val: activeFicha.esgoto_rede_pct ?? null,
                      abs: activeFicha.esgoto_rede_abs ?? 0,
                      avg: censo.municipio.esgoto_rede_pct ?? null,
                    },
                    {
                      key: "agua_rede_pct",
                      label: "Água encanada (rede geral)",
                      val: activeFicha.agua_rede_pct ?? null,
                      abs: activeFicha.agua_rede_abs ?? 0,
                      avg: censo.municipio.agua_rede_pct ?? null,
                    },
                    {
                      key: "lixo_coletado_pct",
                      label: "Coleta regular de lixo",
                      val: activeFicha.lixo_coletado_pct ?? null,
                      abs: activeFicha.lixo_coletado_abs ?? 0,
                      avg: censo.municipio.lixo_coletado_pct ?? null,
                    },
                    {
                      key: "alfabetizacao_pct",
                      label: "Alfabetização (15 anos ou mais)",
                      val: activeFicha.alfabetizacao_pct ?? null,
                      abs: 0,
                      avg: censo.municipio.alfabetizacao_pct ?? null,
                    },
                    {
                      key: "arborizacao_pct",
                      label: "Arborização (com árvores)",
                      val: activeFicha.arborizacao_pct,
                      abs: activeFicha.arborizacao_abs,
                      avg: censo.municipio.arborizacao_pct,
                    },
                    {
                      key: "arborizacao_5plus_pct",
                      label: "Arborização densa (5+ árvores)",
                      val: activeFicha.arborizacao_5plus_pct ?? null,
                      abs: activeFicha.arborizacao_5plus_abs ?? 0,
                      avg: censo.municipio.arborizacao_5plus_pct ?? null,
                    },
                    {
                      key: "iluminacao_pct",
                      label: "Iluminação pública",
                      val: activeFicha.iluminacao_pct,
                      abs: activeFicha.iluminacao_abs,
                      avg: censo.municipio.iluminacao_pct,
                    },
                    {
                      key: "asfalto_pct",
                      label: "Via pavimentada (asfalto)",
                      val: activeFicha.asfalto_pct,
                      abs: activeFicha.asfalto_abs,
                      avg: censo.municipio.asfalto_pct,
                    },
                    {
                      key: "calcada_pct",
                      label: "Calçada / passeio",
                      val: activeFicha.calcada_pct,
                      abs: activeFicha.calcada_abs,
                      avg: censo.municipio.calcada_pct,
                    },
                    {
                      key: "obstaculo_calcada_pct",
                      label: "Obstáculo na calçada",
                      val: activeFicha.obstaculo_calcada_pct ?? null,
                      abs: activeFicha.obstaculo_calcada_abs ?? 0,
                      avg: censo.municipio.obstaculo_calcada_pct ?? null,
                    },
                    {
                      key: "rampa_pct",
                      label: "Rampa para cadeirante",
                      val: activeFicha.rampa_pct,
                      abs: activeFicha.rampa_abs,
                      avg: censo.municipio.rampa_pct,
                    },
                    {
                      key: "bueiro_pct",
                      label: "Bueiro / boca de lobo",
                      val: activeFicha.bueiro_pct,
                      abs: activeFicha.bueiro_abs,
                      avg: censo.municipio.bueiro_pct,
                    },
                    {
                      key: "ponto_onibus_pct",
                      label: "Ponto de ônibus / van",
                      val: activeFicha.ponto_onibus_pct,
                      abs: activeFicha.ponto_onibus_abs,
                      avg: censo.municipio.ponto_onibus_pct,
                    },
                    {
                      key: "ciclovia_pct",
                      label: "Via sinalizada p/ bicicleta",
                      val: activeFicha.ciclovia_pct,
                      abs: activeFicha.ciclovia_abs,
                      avg: censo.municipio.ciclovia_pct,
                    },
                  ].map((item) => {
                    const diff =
                      item.val !== null && item.avg !== null
                        ? item.val - item.avg
                        : null;
                    return (
                      <div key={item.key}>
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                            <MetricIcon
                              name={item.key}
                              className="h-3.5 w-3.5 text-[var(--accent)]"
                            />
                            <span>{item.label}</span>
                          </span>
                          <div className="flex items-baseline gap-2">
                            <span className="tabular-nums font-mono font-semibold text-[var(--ink)]">
                              {formatPct(item.val, 1)}
                            </span>
                            {diff !== null && (
                              <span
                                className={`tabular-nums font-mono text-[10px] ${
                                  diff >= 0
                                    ? "text-[var(--accent-ink)]"
                                    : "text-[var(--ink-muted)]"
                                }`}
                              >
                                ({formatDeltaPct(diff, 1)})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="relative mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${Math.min(100, item.val ?? 0)}%` }}
                          />
                          {item.avg !== null && (
                            <div
                              title={`Média Teresina: ${formatPct(item.avg, 1)}`}
                              className="absolute top-0 bottom-0 w-0.5 bg-[var(--ink)]/55"
                              style={{ left: `${Math.min(100, item.avg)}%` }}
                            />
                          )}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">
                          {item.key === "alfabetizacao_pct"
                            ? `População 15+ anos · Média THE: ${formatPct(item.avg, 1)}`
                            : `${formatInt(item.abs)} domicílios · Média THE: ${formatPct(item.avg, 1)}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 pb-3">
                <MetricExplainTrigger
                  metricId="indice_urbano"
                  label="Como essas métricas são feitas?"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  updateParams({
                    aba: "wrapped",
                    wrapped: activeFicha.id,
                    ficha: null,
                  })
                }
                className="cursor-pointer rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                Gerar Card Wrapped
              </button>
              <button
                type="button"
                onClick={() =>
                  updateParams({
                    aba: "comparador",
                    compA: activeFicha.id,
                    ficha: null,
                  })
                }
                className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                Comparar com outro bairro
              </button>
            </div>
          </>
        )}
      </DetailDrawer>
    </div>
  );
}
