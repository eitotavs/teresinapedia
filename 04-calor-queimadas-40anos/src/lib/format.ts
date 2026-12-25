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
