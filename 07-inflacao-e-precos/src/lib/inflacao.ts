export type RegiaoId = "BR" | "FOR" | "SLZ" | "REC";
export type MetricaKey = "m" | "ano" | "a12";
export type HierarquiaNivel = 0 | 1 | 2 | 3 | 4;
export type CsvRow = Record<string, number | string | null | undefined>;

export type ResumoMeta = {
  atualizadoEm: string;
  ultimaReferencia: string;
  bases: {
    ipcaAtual: string;
    ipcaAnterior: string;
  };
  anosDisponiveis: number[];
  notaMetodologica: string;
};

export type RegiaoMeta = {
  id: RegiaoId;
  nome: string;
  tipo: string;
};

export type SerieMetrica = {
  m: (number | null)[];
  ano: (number | null)[];
  a12: (number | null)[];
};

export type GrupoResumo = {
  codigo: string;
  nome: string;
  pesoAtual: number | null;
  m: (number | null)[];
  ano: (number | null)[];
  a12: (number | null)[];
};

export type BcbSerie = {
  id: string;
  nome: string;
  valor: number | null;
  a12: number | null;
};

export type ResumoData = {
  meta: ResumoMeta;
  regioes: RegiaoMeta[];
  mesesLongo: string[];
  serieGeralLongo: Record<string, (number | null)[]>;
  meses: string[];
  serieRegioes: Record<string, SerieMetrica>;
  grupos: GrupoResumo[];
  bcb: {
    ultimaRef: string | null;
    series: BcbSerie[];
  };
};

export type HierarquiaNode = {
  codigo: string;
  nivel: HierarquiaNivel;
  pai: string | null;
  nome: string;
  pesoAtual: number | null;
  ultVarMes: number | null;
  ultVarAno: number | null;
  ultVar12m: number | null;
};

export type HierarquiaData = {
  ultimaReferencia: string;
  base: string;
  nodes: HierarquiaNode[];
};

export type SubitemSerie = {
  m: (number | null)[];
  ano: (number | null)[];
  a12: (number | null)[];
  p: (number | null)[];
};

export type SubitensAnoData = {
  ano: number;
  base: string;
  meses: string[];
  series: Record<string, SubitemSerie>;
};

export type DieeseCestaPoint = {
  mes: string;
  valor: number | null;
  pctSalarioMin: number | null;
  horasTrabalho: number | string | null;
};

export type SinapiPiPoint = {
  mes: string;
  custoComDeson: number | null;
  varMesComDeson: number | null;
  custoSemDeson: number | null;
  varMesSemDeson: number | null;
};

export type AnpCombustivelPoint = {
  inicio: string;
  fim: string;
  produto: string;
  unidade: string;
  precoMedio: number | null;
  n: number;
};

export type LocalDataset<T> = {
  disponivel: boolean;
  fonte: string;
  motivo: string | null;
  series: T[];
};

export type TeresinaData = {
  meta: {
    atualizadoEm: string;
  };
  dieeseCesta: LocalDataset<DieeseCestaPoint>;
  sinapiPi: LocalDataset<SinapiPiPoint>;
  ceproIpc: LocalDataset<Record<string, unknown>>;
  combustiveisAnp: LocalDataset<AnpCombustivelPoint | Record<string, unknown>>;
};

export type HierarchyIndex = {
  byCode: Map<string, HierarquiaNode>;
  childrenByParent: Map<string | null, HierarquiaNode[]>;
  root: HierarquiaNode | null;
};

export const METRICA_LABELS: Record<MetricaKey, string> = {
  m: "Mensal",
  ano: "No ano",
  a12: "12 meses",
};

export const METRICA_LONG_LABELS: Record<MetricaKey, string> = {
  m: "Variação mensal (%)",
  ano: "Acumulado no ano (%)",
  a12: "Acumulado em 12 meses (%)",
};

export const LEVEL_LABELS: Record<HierarquiaNivel, string> = {
  0: "Índice geral",
  1: "Setor",
  2: "Subgrupo",
  3: "Item",
  4: "Subitem",
};

export const LONGO_SERIES_LABELS: Record<string, string> = {
  BR: "IPCA Brasil",
  INPC_BR: "INPC Brasil",
  IGPM: "IGP-M (FGV)",
};

const MONTHS_SHORT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const MONTHS_LONG = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function formatMonthShort(ym: string | null | undefined): string {
  if (!ym) return "—";
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return ym;
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return ym;
  return `${MONTHS_SHORT[monthIdx]}/${match[1].slice(2)}`;
}

export function formatMonthLong(ym: string | null | undefined): string {
  if (!ym) return "—";
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return ym;
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return ym;
  return `${MONTHS_LONG[monthIdx]} de ${match[1]}`;
}

export function formatDateBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const clean = iso.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatNumberBR(value: number | null | undefined, decimals = 2): string {
  if (!isFiniteNumber(value)) return "—";
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPct(
  value: number | null | undefined,
  options?: { signed?: boolean; decimals?: number },
): string {
  if (!isFiniteNumber(value)) return "—";
  const signed = options?.signed ?? true;
  const decimals = options?.decimals ?? 2;
  const threshold = 0.5 * Math.pow(10, -decimals);
  if (Math.abs(value) < threshold) {
    return `${formatNumberBR(0, decimals)}%`;
  }
  const absFormatted = formatNumberBR(Math.abs(value), decimals);
  if (value < 0) return `−${absFormatted}%`;
  return signed ? `+${absFormatted}%` : `${absFormatted}%`;
}

export function formatPeso(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return "—";
  return `${formatNumberBR(value, 2)}%`;
}

export function formatReais(value: number | null | undefined): string {
  if (!isFiniteNumber(value)) return "—";
  return `R$ ${formatNumberBR(value, 2)}`;
}

export function formatHorasTrabalho(
  value: number | string | null | undefined,
): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") {
    return Number.isFinite(value) ? `${formatNumberBR(value, 1)} h` : "—";
  }
  const clean = value.trim();
  const hhmm = /^(\d+):(\d{2})$/.exec(clean);
  if (hhmm) return `${hhmm[1]}h${hhmm[2]}`;
  return clean;
}

export function findGrupoByParam(
  grupos: GrupoResumo[],
  nodesByCode: Map<string, HierarquiaNode>,
  param: string | null | undefined,
): GrupoResumo | null {
  if (!grupos.length) return null;
  if (!param) return grupos[0];
  const direct = grupos.find((g) => g.codigo === param);
  if (direct) return direct;
  const node = nodesByCode.get(param);
  if (node) {
    const norm = normalizeSearch(node.nome);
    const byName = grupos.find((g) => normalizeSearch(g.nome) === norm);
    if (byName) return byName;
  }
  return grupos[0];
}

export function findGroupNodeByParam(
  grupos: GrupoResumo[],
  nodes: HierarquiaNode[],
  nodesByCode: Map<string, HierarquiaNode>,
  param: string | null | undefined,
): HierarquiaNode | null {
  if (!param) return null;
  const direct = nodesByCode.get(param);
  if (direct) return direct;
  const grupo = grupos.find((g) => g.codigo === param);
  if (!grupo) return null;
  const norm = normalizeSearch(grupo.nome);
  return (
    nodes.find((n) => n.nivel === 1 && normalizeSearch(n.nome) === norm) ?? null
  );
}

export function isAnpPoint(value: unknown): value is AnpCombustivelPoint {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.produto === "string" &&
    typeof rec.inicio === "string" &&
    typeof rec.unidade === "string"
  );
}

export function getLatestAnpByProduct(
  series: (AnpCombustivelPoint | Record<string, unknown>)[],
): AnpCombustivelPoint[] {
  const byProd = new Map<string, AnpCombustivelPoint>();
  for (const row of series) {
    if (!isAnpPoint(row) || !isFiniteNumber(row.precoMedio)) continue;
    const current = byProd.get(row.produto);
    if (!current || row.inicio >= current.inicio) {
      byProd.set(row.produto, row);
    }
  }
  return Array.from(byProd.values()).sort((a, b) =>
    a.produto.localeCompare(b.produto, "pt-BR"),
  );
}

export function getMetricValue(
  node: Pick<HierarquiaNode, "ultVarMes" | "ultVarAno" | "ultVar12m">,
  metrica: MetricaKey,
): number | null {
  const raw =
    metrica === "m"
      ? node.ultVarMes
      : metrica === "ano"
        ? node.ultVarAno
        : node.ultVar12m;
  return isFiniteNumber(raw) ? raw : null;
}

export function getLatestValid(
  values: (number | null)[] | null | undefined,
): { index: number; value: number } | null {
  if (!values || !values.length) return null;
  for (let i = values.length - 1; i >= 0; i -= 1) {
    const val = values[i];
    if (isFiniteNumber(val)) return { index: i, value: val };
  }
  return null;
}

export function buildHierarchyIndex(nodes: HierarquiaNode[]): HierarchyIndex {
  const byCode = new Map<string, HierarquiaNode>();
  const childrenByParent = new Map<string | null, HierarquiaNode[]>();
  let root: HierarquiaNode | null = null;

  for (const node of nodes) {
    byCode.set(node.codigo, node);
    const parentKey = node.pai ?? null;
    const siblings = childrenByParent.get(parentKey);
    if (siblings) siblings.push(node);
    else childrenByParent.set(parentKey, [node]);
    if (root === null && (node.nivel === 0 || node.pai === null)) {
      root = node;
    }
  }

  return { byCode, childrenByParent, root };
}

export function getBreadcrumb(
  byCode: Map<string, HierarquiaNode>,
  code: string | null | undefined,
): HierarquiaNode[] {
  if (!code) return [];
  const trail: HierarquiaNode[] = [];
  const visited = new Set<string>();
  let current = byCode.get(code);

  while (current && !visited.has(current.codigo)) {
    visited.add(current.codigo);
    trail.push(current);
    current = current.pai ? byCode.get(current.pai) : undefined;
  }

  return trail.reverse();
}

export function getAncestorGroupCode(
  byCode: Map<string, HierarquiaNode>,
  code: string | null | undefined,
): string {
  const trail = getBreadcrumb(byCode, code);
  const groupNode = trail.find((n) => n.nivel === 1);
  return groupNode?.codigo ?? "";
}

export function getChildren(
  childrenByParent: Map<string | null, HierarquiaNode[]>,
  parentCode: string | null,
): HierarquiaNode[] {
  return childrenByParent.get(parentCode) ?? [];
}

export function getDescendants(
  childrenByParent: Map<string | null, HierarquiaNode[]>,
  parentCode: string | null,
  targetLevel?: HierarquiaNivel,
): HierarquiaNode[] {
  const out: HierarquiaNode[] = [];
  const queue = [...getChildren(childrenByParent, parentCode)];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const node = queue.shift()!;
    if (visited.has(node.codigo)) continue;
    visited.add(node.codigo);
    if (targetLevel === undefined || node.nivel === targetLevel) {
      out.push(node);
    }
    const children = childrenByParent.get(node.codigo);
    if (children) {
      for (const child of children) {
        if (!visited.has(child.codigo)) queue.push(child);
      }
    }
  }

  return out;
}

export function searchNodes(
  nodes: HierarquiaNode[],
  query: string,
  limit = 25,
): HierarquiaNode[] {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return [];
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  if (!tokens.length) return [];

  const scored: { node: HierarquiaNode; score: number }[] = [];

  for (const node of nodes) {
    const normName = normalizeSearch(node.nome);
    const normCode = normalizeSearch(node.codigo);
    const haystack = `${normName} ${normCode}`;

    if (!tokens.every((token) => haystack.includes(token))) continue;

    let score = 0;
    if (normName === normalizedQuery) score += 100;
    else if (normName.startsWith(normalizedQuery)) score += 60;
    else if (normName.includes(normalizedQuery)) score += 35;

    for (const token of tokens) {
      if (normName.split(" ").some((word) => word.startsWith(token))) {
        score += 18;
      } else if (normName.includes(token)) {
        score += 8;
      }
    }

    if (node.nivel === 0) score -= 40;
    if (isFiniteNumber(node.pesoAtual)) score += Math.min(10, node.pesoAtual);

    scored.push({ node, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const pesoDiff = (b.node.pesoAtual ?? -1) - (a.node.pesoAtual ?? -1);
    if (pesoDiff !== 0) return pesoDiff;
    return a.node.nome.localeCompare(b.node.nome, "pt-BR");
  });

  return scored.slice(0, limit).map((entry) => entry.node);
}

export function rankMovers(
  nodes: HierarquiaNode[],
  metrica: MetricaKey,
  limit = 5,
): { altas: HierarquiaNode[]; quedas: HierarquiaNode[] } {
  const withValue: { node: HierarquiaNode; value: number }[] = [];
  for (const node of nodes) {
    const value = getMetricValue(node, metrica);
    if (value !== null) {
      withValue.push({ node, value });
    }
  }

  const altas = withValue
    .filter((entry) => entry.value > 0)
    .sort(
      (a, b) =>
        b.value - a.value || a.node.nome.localeCompare(b.node.nome, "pt-BR"),
    )
    .slice(0, limit)
    .map((entry) => entry.node);

  const quedas = withValue
    .filter((entry) => entry.value < 0)
    .sort(
      (a, b) =>
        a.value - b.value || a.node.nome.localeCompare(b.node.nome, "pt-BR"),
    )
    .slice(0, limit)
    .map((entry) => entry.node);

  return { altas, quedas };
}

export function formatInflacaoCsv(rows: CsvRow[]): string {
  if (!rows.length) return "";
  const fields = Object.keys(rows[0]);

  function cell(value: string | number | null | undefined): string {
    if (isFiniteNumber(value)) return String(value).replace(".", ",");
    if (value === null || value === undefined) return '""';
    const safe = String(value).replace(/^(\s*[=+@-])/, "'$1");
    return '"' + safe.replaceAll('"', '""') + '"';
  }

  return (
    "\uFEFF" +
    [
      fields.join(";"),
      ...rows.map((row) => fields.map((key) => cell(row[key])).join(";")),
    ].join("\r\n")
  );
}

export function buildRegionalSeriesCsvRows(
  resumo: ResumoData,
  regiaoId: RegiaoId,
  metrica: MetricaKey,
): CsvRow[] {
  const br = resumo.serieRegioes.BR?.[metrica] ?? [];
  const ne = resumo.serieRegioes[regiaoId]?.[metrica] ?? [];
  const regiaoNome =
    resumo.regioes.find((r) => r.id === regiaoId)?.nome ?? regiaoId;

  return resumo.meses.map((mes, idx) => ({
    mes,
    metrica: METRICA_LABELS[metrica],
    brasil_pct: isFiniteNumber(br[idx]) ? br[idx] : null,
    [`${normalizeSearch(regiaoNome).replace(/\s+/g, "_")}_pct`]: isFiniteNumber(
      ne[idx],
    )
      ? ne[idx]
      : null,
  }));
}

export function buildSubitemCsvRows(
  node: HierarquiaNode,
  anoData: SubitensAnoData,
  serie: SubitemSerie,
): CsvRow[] {
  return anoData.meses.map((mes, idx) => ({
    mes,
    codigo: node.codigo,
    item: node.nome,
    base: anoData.base,
    var_mensal_pct: isFiniteNumber(serie.m[idx]) ? serie.m[idx] : null,
    var_ano_pct: isFiniteNumber(serie.ano[idx]) ? serie.ano[idx] : null,
    var_12m_pct: isFiniteNumber(serie.a12[idx]) ? serie.a12[idx] : null,
    peso_pct: isFiniteNumber(serie.p[idx]) ? serie.p[idx] : null,
  }));
}

export function buildHierarchyCsvRows(
  nodes: HierarquiaNode[],
  ultimaReferencia: string,
): CsvRow[] {
  return nodes.map((node) => ({
    referencia: ultimaReferencia,
    codigo: node.codigo,
    nivel: LEVEL_LABELS[node.nivel],
    nome: node.nome,
    peso_pct: isFiniteNumber(node.pesoAtual) ? node.pesoAtual : null,
    var_mensal_pct: isFiniteNumber(node.ultVarMes) ? node.ultVarMes : null,
    var_ano_pct: isFiniteNumber(node.ultVarAno) ? node.ultVarAno : null,
    var_12m_pct: isFiniteNumber(node.ultVar12m) ? node.ultVar12m : null,
  }));
}

const subitensCache = new Map<number, SubitensAnoData | null>();

export function clearSubitensCache(): void {
  subitensCache.clear();
}

async function fetchJsonSafe<T>(
  url: string,
  fetchFn: typeof fetch = fetch,
): Promise<T | null> {
  try {
    const response = await fetchFn(url, { cache: "no-store" });
    if (!response.ok) return null;
    const data = (await response.json()) as T;
    return data ?? null;
  } catch {
    return null;
  }
}

export async function fetchResumo(
  fetchFn: typeof fetch = fetch,
): Promise<ResumoData | null> {
  const data = await fetchJsonSafe<ResumoData>(
    "/inflacao/data/inflacao/resumo.json",
    fetchFn,
  );
  if (!data || !data.meta || !Array.isArray(data.meses)) return null;
  return data;
}

export async function fetchHierarquia(
  fetchFn: typeof fetch = fetch,
): Promise<HierarquiaData | null> {
  const data = await fetchJsonSafe<HierarquiaData>(
    "/inflacao/data/inflacao/hierarquia.json",
    fetchFn,
  );
  if (!data || !Array.isArray(data.nodes)) return null;
  return data;
}

export async function fetchTeresina(
  fetchFn: typeof fetch = fetch,
): Promise<TeresinaData | null> {
  const data = await fetchJsonSafe<TeresinaData>(
    "/inflacao/data/inflacao/teresina.json",
    fetchFn,
  );
  if (!data || !data.meta) return null;
  return data;
}

export async function fetchSubitensAno(
  ano: number,
  fetchFn: typeof fetch = fetch,
): Promise<SubitensAnoData | null> {
  if (!Number.isInteger(ano)) return null;
  if (subitensCache.has(ano)) {
    return subitensCache.get(ano) ?? null;
  }
  const data = await fetchJsonSafe<SubitensAnoData>(
    `/inflacao/data/inflacao/subitens-${ano}.json`,
    fetchFn,
  );
  const valid =
    data && Array.isArray(data.meses) && data.series && typeof data.series === "object"
      ? data
      : null;
  subitensCache.set(ano, valid);
  return valid;
}
