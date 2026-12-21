export type Station = {
  cnpj: string;
  nome: string;
  bandeira: string | null;
  bairro: string | null;
  preco: number;
  coleta: string;
  endereco: string;
};
export type Week = { inicio: string; fim: string; postos: Station[] };
export const label = (value: string | null) =>
  value
    ?.toLowerCase()
    .replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase())
    .replace(/\b(Da|De|Do|Dos|E)\b/g, (c) => c.toLowerCase()) ??
  "Não informado";
const accents: Record<string, string> = {
  "Sao Cristovao": "São Cristóvão",
  "Sao Joao": "São João",
  "Sao Pedro": "São Pedro",
  "Sao Raimundo": "São Raimundo",
  "Sao Joaquim": "São Joaquim",
  "Santo Antonio": "Santo Antônio",
  "Vila Operaria": "Vila Operária",
  Satelite: "Satélite",
  Fatima: "Fátima",
  Picarra: "Piçarra",
};
export function neighborhood(value: string | null) {
  const key = label(value?.normalize("NFD").replace(/\p{M}/gu, "") ?? null);
  return accents[key] ?? key;
}
export const avg = (stations: Station[]) =>
  stations.length
    ? stations.reduce((s, p) => s + p.preco, 0) / stations.length
    : null;
export function changes(current: Week, prior?: Week) {
  const previous = new Map(prior?.postos.map((p) => [p.cnpj, p.preco]));
  return current.postos.flatMap((p) => {
    const before = previous.get(p.cnpj);
    return before === undefined
      ? []
      : [
          {
            ...p,
            antes: before,
            centavos: Math.round(p.preco * 100) - Math.round(before * 100),
          },
        ];
  });
}
export type Flight = {
  sentido: string;
  origem: string;
  empresa: string;
  destino: string;
  voo: string;
  prevista: string;
  situacao: string;
  minutos: number | null;
};
export function stats(all: Flight[]) {
  const known = all.filter(
    (f) => f.situacao === "REALIZADO" && f.minutos !== null,
  );
  const late = known.filter((f) => f.minutos! > 30).length;
  const onTime = known.filter((f) => f.minutos! <= 15).length;
  const cancelled = all.filter((f) => f.situacao === "CANCELADO").length;
  const n = known.length + cancelled;
  return {
    previstos: all.length,
    avaliados: n,
    medidos: known.length,
    pontuais: onTime,
    atrasos: late,
    cancelados: cancelled,
    risco: n ? (late + cancelled) / n : null,
  };
}
