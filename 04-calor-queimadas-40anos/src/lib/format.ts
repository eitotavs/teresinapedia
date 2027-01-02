export function formatInt(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return Math.round(v).toLocaleString("pt-BR");
}

export function formatDec(
  v: number | null | undefined,
  digits = 1,
): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPct(
  v: number | null | undefined,
  digits = 1,
): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return `${formatDec(v, digits)}%`;
}

export function formatTemp(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "Sem medição";
  return `${formatDec(v, 1)}°C`;
}

export function formatSigned(
  v: number | null | undefined,
  unit = "",
  digits = 1,
): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const sign = v > 0 ? "+" : "";
  return `${sign}${formatDec(v, digits)}${unit}`;
}

export function formatHa(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return `${formatDec(v, 1)} ha`;
}

export function formatDateBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const day = iso.slice(0, 10);
  const parts = day.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function plural(
  n: number,
  singular: string,
  pluralForm: string,
): string {
  return `${formatInt(n)} ${Math.abs(n) === 1 ? singular : pluralForm}`;
}

const COMPASS_PT: Record<string, string> = {
  N: "N",
  NNE: "NNE",
  NE: "NE",
  ENE: "LNE",
  E: "L",
  ESE: "LSE",
  SE: "SE",
  SSE: "SSE",
  S: "S",
  SSW: "SSO",
  SW: "SO",
  WSW: "OSO",
  W: "O",
  WNW: "ONO",
  NW: "NO",
  NNW: "NNO",
};

export function formatSetorPT(setor: string | null | undefined): string {
  if (!setor) return "—";
  const key = setor.trim().toUpperCase();
  return COMPASS_PT[key] ?? key;
}

const SECTORS_16_PT = [
  "N",
  "NNE",
  "NE",
  "LNE",
  "L",
  "LSE",
  "SE",
  "SSE",
  "S",
  "SSO",
  "SO",
  "OSO",
  "O",
  "ONO",
  "NO",
  "NNO",
] as const;

const SECTOR_DEG: Record<string, number> = {
  N: 0,
  NNE: 22.5,
  NE: 45,
  ENE: 67.5,
  E: 90,
  ESE: 112.5,
  SE: 135,
  SSE: 157.5,
  S: 180,
  SSW: 202.5,
  SW: 225,
  WSW: 247.5,
  W: 270,
  WNW: 292.5,
  NW: 315,
  NNW: 337.5,
};

export function degToSetorPT(deg: number): string {
  const idx = Math.floor((((deg % 360) + 360) % 360 + 11.25) / 22.5) % 16;
  return SECTORS_16_PT[idx];
}

export function resolveWindOriginPT(
  modalSetor: string,
  meanOriginDeg: number,
): string {
  const modalDeg = SECTOR_DEG[modalSetor.trim().toUpperCase()];
  if (modalDeg !== undefined) {
    const diff = Math.abs(((modalDeg - meanOriginDeg + 180) % 360) - 180);
    if (diff <= 25) return formatSetorPT(modalSetor);
  }
  return degToSetorPT(meanOriginDeg);
}

export function formatDirecaoSimples(nome: string): string {
  const map: Record<string, string> = {
    "Oés-Sudoeste": "Sudoeste / Oeste",
    "Lés-Nordeste": "Nordeste / Leste",
    "Lés-Sudeste": "Leste / Sudeste",
    "Oés-Noroeste": "Oeste / Noroeste",
    "Nor-Nordeste": "Norte / Nordeste",
    "Sul-Sudeste": "Sul / Sudeste",
    "Sul-Sudoeste": "Sul / Sudoeste",
    "Nor-Noroeste": "Norte / Noroeste",
  };
  return map[nome] ?? nome;
}

const SUBCLASSE_PT_SIMPLES: Record<string, string> = {
  "Formação Florestal": "Mata fechada (floresta nativa)",
  "Área Urbanizada": "Cidade construída (bairros e ruas)",
  Pastagem: "Pasto para gado",
  "Formação Savânica (Cerrado/Transição)": "Cerrado e vegetação nativa baixa",
  "Lavoura Temporária": "Plantações e roças",
  "Mosaico de Usos": "Sítios, chácaras e áreas mistas",
  "Rio, Lago e Lagoa": "Rios e lagoas",
  "Grassland Formation": "Campos naturais",
  "Formação Campestre": "Campos naturais",
  Mineração: "Extração de areia e mineração",
  "Other non Vegetated Areas": "Terrenos vazios / solo exposto",
  "Outras Áreas Não Vegetadas": "Terrenos vazios / solo exposto",
  Silvicultura: "Madeira plantada (reflorestamento)",
  "Campo Alagado e Área Pantanosa": "Áreas alagadas e brejos",
};

const MACRO_PT_SIMPLES: Record<string, string> = {
  "Área Urbanizada": "Cidade construída",
  "Vegetação Nativa": "Mata nativa e cerrado",
  "Agropecuária e Pastagem": "Pasto e roças",
  "Rios e Corpos d'Água": "Rios e lagoas",
  "Outras Áreas Não Vegetadas": "Solo exposto e outros",
};

export function formatSubclasseSimples(classe: string): string {
  return SUBCLASSE_PT_SIMPLES[classe.trim()] ?? classe;
}

export function formatMacroSimples(macroLabel: string): string {
  return MACRO_PT_SIMPLES[macroLabel.trim()] ?? macroLabel;
}
