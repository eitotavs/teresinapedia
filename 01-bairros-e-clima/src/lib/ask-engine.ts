import type { AskMessage, AskResponse, AnswerBlock } from "./ask-types";
import type { BairroRecord, IbgeCensoDataset, InfoDengueDataset } from "./types";
import type { RedeResumo } from "./rede-resumo";
import { METRIC_DOCS } from "./metrics-docs";

const fmtBRL = (n: number | null | undefined, digits = 2) =>
  n == null ? "Não disponível" : `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const fmtPctSigned = (n: number | null | undefined) =>
  n == null ? "—" : `${n >= 0 ? "+" : ""}${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const fmtRef = (ref: string) => {
  const m = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const [y, mm] = ref.split("-");
  return m[Number(mm) - 1] ? `${m[Number(mm) - 1]}/${y}` : ref;
};
const fmtDateBR = (iso: string) => iso.split("-").reverse().join("/");

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const fmt = (n: number | null | undefined, suffix = "") => n == null ? "Não disponível" : `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}${suffix}`;
const fmt2 = (n: number | null | undefined, suffix = "") => n == null ? "Não disponível" : `${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${suffix}`;
const distance = (a: string, b: string) => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + Number(a[i - 1] !== b[j - 1])); prev = cur; }
  return prev[b.length];
};
function matches(text: string, bairros: BairroRecord[]) {
  const q = ` ${norm(text)} `;
  const found = bairros.filter(b => q.includes(` ${norm(b.nome)} `) && !(norm(b.nome) === "centro" && /\bzona centro\b/.test(q)));
  if (/\bdirceu\b/.test(q)) { const b = bairros.find(x => norm(x.nome) === "itarare"); if (b && !found.includes(b)) found.push(b); }
  if (/\bjoqui\b/.test(q)) { const b = bairros.find(x => norm(x.nome) === "joquei"); if (b && !found.includes(b)) found.push(b); }
  const words = norm(text).split(" ");
  for (const word of words.filter(w => w.length >= 5)) {
    if (found.some(b => norm(b.nome).split(" ").includes(word))) continue;
    const candidates = bairros.map(b => ({ b, d: distance(word, norm(b.nome)) })).filter(x => x.d > 0 && x.d <= (word.length >= 8 ? 2 : 1)).sort((a,b) => a.d-b.d);
    if (candidates.length && (!candidates[1] || candidates[1].d > candidates[0].d) && !found.includes(candidates[0].b)) found.push(candidates[0].b);
  }
  return found.slice(0, 3);
}
type Metric = { key: keyof BairroRecord; label: string; unit: string; negative?: boolean; pattern: RegExp };
const metrics: Metric[] = [
  {key:"temp_superficie_c",label:"temperatura de superfície",unit:"°C",negative:true,pattern:/calor|temperatura|ilha termica|ilha de calor/},
  {key:"arborizacao_5plus_pct",label:"arborização densa (5+ árvores)",unit:"%",pattern:/sombra densa|arborizacao densa|5\+|cinco arvores/},
  {key:"arborizacao_pct",label:"arborização",unit:"%",pattern:/arboriz|arvore|sombra/},
  {key:"calcada_livre_pct",label:"calçada livre",unit:"%",pattern:/calcada livre/},
  {key:"obstaculo_calcada_pct",label:"obstáculos na calçada",unit:"%",negative:true,pattern:/obstaculo|barreiras? na calcada/},
  {key:"ponto_onibus_pct",label:"ponto de ônibus",unit:"%",pattern:/ponto de onibus/}, {key:"ciclovia_pct",label:"ciclovia",unit:"%",pattern:/ciclovia/},
  {key:"lixo_coletado_pct",label:"coleta de lixo",unit:"%",pattern:/lixo|coleta/}, {key:"esgoto_rede_pct",label:"esgoto em rede",unit:"%",pattern:/esgoto|saneamento/},
  {key:"agua_rede_pct",label:"água em rede",unit:"%",pattern:/agua/}, {key:"alfabetizacao_pct",label:"alfabetização",unit:"%",pattern:/alfabetiz/},
  {key:"iluminacao_pct",label:"iluminação",unit:"%",pattern:/ilumin/}, {key:"asfalto_pct",label:"pavimentação",unit:"%",pattern:/asfalt|paviment/},
  {key:"calcada_pct",label:"calçada",unit:"%",pattern:/calcada/}, {key:"rampa_pct",label:"rampa",unit:"%",pattern:/rampa/}, {key:"bueiro_pct",label:"bueiro",unit:"%",pattern:/bueiro|drenagem/},
  {key:"populacao",label:"população",unit:" hab.",pattern:/populacao|habitantes|moradores/}, {key:"indice_urbano",label:"IQV-THE v1.0",unit:"/100",pattern:/iqv|qiv|qualidade de vida|indice/},
];
const pillars = (b: BairroRecord) => ([{label:"Saneamento",value:b.pilar_saneamento ?? null,weight:30},{label:"Clima B-R-O Bró",value:b.pilar_clima_verde ?? null,weight:25},{label:"Acessibilidade",value:b.pilar_caminhabilidade ?? null,weight:15},{label:"Infra & Mobilidade",value:b.pilar_infra ?? null,weight:15},{label:"Educação",value:b.pilar_educacao ?? null,weight:15}]);
const sources = ["IBGE Censo 2022", "NASA/USGS Landsat 9"];
const ficha = (b: BairroRecord) => ({label:`Abrir ficha de ${b.nome}`,href:`/bairros?ficha=${encodeURIComponent(b.id)}`});

export function buildAnswer(question: string, history: AskMessage[], ibge: IbgeCensoDataset, dengue: InfoDengueDataset | null, rede?: RedeResumo | null): AskResponse {
  const q = norm(question); let selected = matches(question, ibge.bairros);
  const zones = ibge.zonas.filter(z => new RegExp(`\\b${norm(z.zona)}\\b`).test(q));
  if (zones.length && /\bzona\b/.test(q)) selected = selected.filter(b => norm(b.nome) !== "centro");
  const previous = [...history].reverse().filter(x => x.role === "user").flatMap(x => matches(x.content, ibge.bairros));
  if (!selected.length && /\b(la|dele|dela|desse|deste|nesse|nele|e o|e a|e as|e os)\b/.test(q) && previous.length) selected = [previous[0]];
  if (selected.length === 1 && /compar|\bvs\b|\bversus\b/.test(q) && /\bcom\b/.test(q) && previous.length && previous[0].id !== selected[0].id) selected = [previous[0],selected[0]];
  const metric = metrics.find(m => m.pattern.test(q));
  const base: AskResponse = {answer:"",mode:"local",blocks:[],links:[],sources,followUps:[]};

  if (/homicid|violencia|criminalidade|assalto|\brenda\b|\bideb\b/.test(q)) {
    return {
      ...base,
      answer: "Esta consulta não dispõe de dados auditados por bairro para violência, homicídios, renda ou IDEB. A ausência nesta base não significa que não existam outras fontes. Você pode consultar saneamento, arborização, temperatura de superfície, IQV-THE, apagões ANEEL, paradas de ônibus, queimadas, 40 anos de Teresina, gasolina, voos, energia solar, cesta básica e IPCA aqui.",
      links: [{ label: "Explorar bairros", href: "/bairros" }, { label: "Ver status das bases", href: "/status" }],
      followUps: ["Onde mais falta luz em Teresina?", "Como Teresina mudou em 40 anos?"],
    };
  }

  // --- Especial #03: Apagões (ANEEL DEC/FEC Equatorial PI) ---
  if (
    rede?.infra &&
    (/apaga|falta\s+(?:de\s+)?luz|faltou\s+luz|faltando\s+luz|acaba\s+a?\s*luz|sem\s+luz|queda\s+de\s+energia|quedas\s+de\s+energia|\bdec\b|\bfec\b|compensac|interrupc|conjunto\s+eletric|aneel.*luz|equatorial.*luz|equatorial.*apag/.test(q) ||
      (/equatorial/.test(q) && !/solar|placa|fotovolt|fio b|kwh/.test(q)))
  ) {
    const ap = rede.infra.apagoes;
    const compMi = ap.compensacaoAcumuladaTodosRs / 1_000_000;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: `DEC ${ap.anoCompleto} (excl.)`, value: `${fmt2(ap.decMedioExclusivos, " h")}` },
          { label: "Acima do teto", value: `${ap.conjuntosAcimaLimite}/${ap.conjuntosAtivos} conj.` },
          { label: "Pior exclusivo", value: `${ap.piorExclusivo.nome} · ${fmt2(ap.piorExclusivo.dec, " h")}` },
          { label: "Compensações", value: `R$ ${compMi.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi` },
        ],
      },
      {
        type: "ranking_list",
        title: `Conjuntos exclusivos de Teresina com maior DEC (${ap.anoCompleto})`,
        items: ap.topExclusivos.map((c) => ({
          id: c.id,
          name: `${c.nome}${c.limiteDec != null ? ` (teto ${fmt(c.limiteDec, " h")})` : ""}`,
          value: c.dec,
          formatted: fmt2(c.dec, " h"),
        })),
      },
    ];
    return {
      ...base,
      answer: `### Mapa dos Apagões em Teresina · ANEEL (${ap.anoCompleto}, apurado até ${fmtRef(ap.ultimoMes)})\n- **Média ponderada dos ${ap.conjuntosExclusivos} conjuntos exclusivos:** **${fmt2(ap.decMedioExclusivos, " h")}** sem luz no ano (teto médio ${fmt2(ap.limiteDecExclusivos, " h")}) e **${fmt2(ap.fecMedioExclusivos)}×** interrupções.\n- **${ap.conjuntosAcimaLimite} de ${ap.conjuntosAtivos} conjuntos** que atendem Teresina estouraram o limite regulatório: entre os exclusivos, **${ap.piorExclusivo.nome} (${fmt2(ap.piorExclusivo.dec, " h")})** teve quase o dobro de **${ap.melhorExclusivo.nome} (${fmt2(ap.melhorExclusivo.dec, " h")})**. Entre os compartilhados com municípios vizinhos, **${ap.piorGeral.nome}** chegou a **${fmt2(ap.piorGeral.dec, " h")}** (teto ${fmt(ap.piorGeral.limite_dec, " h")}).\n- **Apagão × Clima:** o pico real ocorre no **período chuvoso** (**${fmt2(ap.decChuvosoMes, " h/mês")}**, pior mês em **${ap.piorMes.label}**, correlação \`r = +${fmt2(ap.correlacaoChuva)}\` com chuva), com segunda alta no **B-R-O Bró (${fmt2(ap.decBroBroMes, " h/mês")})**.\n- **Compensações REN 1000/2021:** R$ ${compMi.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} milhões creditados nas faturas entre 2024 e ${fmtRef(ap.ultimoMes)}.\n\nConjuntos elétricos da ANEEL seguem subestações e não coincidem 1:1 com os 123 bairros do IBGE.`,
      blocks,
      sources: ["ANEEL Dados Abertos (DEC/FEC & IndQual 2211001)", "Open-Meteo"],
      links: [{ label: "Abrir Mapa dos Apagões (/infra)", href: "/infra" }],
      followUps: ["Quais bairros são piores para esperar ônibus no sol?", "Onde estão os maiores índices de forno em Teresina?"],
    };
  }

  // --- Especial #03: Ônibus & Esperar Ônibus no Sol ---
  if (
    rede?.infra &&
    (/onibus|paradas? de onibus|esperar.*sol|abrigo.*onibus|inthegra|strans|transporte coletivo|mobilidade/.test(q)) &&
    selected.length === 0
  ) {
    const on = rede.infra.onibus;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: "Paradas OSM", value: `${on.paradasOsm.toLocaleString("pt-BR")}` },
          { label: "Bairros sem parada OSM", value: `${on.bairrosSemParadaOsm}/123` },
          { label: "Ponto na quadra (IBGE)", value: `${fmt2(on.pontoOnibusIbgePct, "%")}` },
          { label: "Exposição solar crítica", value: `${on.bairrosCriticosSol} bairros` },
        ],
      },
      {
        type: "ranking_list",
        title: "Bairros mais críticos para esperar ônibus no sol (0–100)",
        items: on.topEsperaSol.map((b) => ({
          id: b.id,
          name: `${b.nome} · ${b.zona} (${b.tempC != null ? `${fmt(b.tempC, "°C")}` : "—"})`,
          value: b.score,
          formatted: `${fmt(b.score)}/100`,
        })),
      },
    ];
    return {
      ...base,
      answer: `### Cadê o Ônibus? & Esperar Ônibus no Sol\n- **Infraestrutura mapeada (OSM):** **${on.paradasOsm} paradas** e **${on.terminaisOsm} terminais/estações** nos polígonos urbanos de Teresina; **${on.bairrosSemParadaOsm} bairros** não possuem parada registrada no OpenStreetMap e apenas **${fmt(on.abrigoSimPct, "%")}** têm abrigo (\`shelter=yes\`) mapeado.\n- **Censo 2022 (IBGE):** somente **${fmt2(on.pontoOnibusIbgePct, "%")}** dos domicílios têm ponto de ônibus na face da quadra.\n- **Esperar no sol:** **${on.bairrosCriticosSol} bairros** estão em faixa crítica (score ≥ 70/100), somando **${on.populacaoCriticaSol.toLocaleString("pt-BR")} moradores** — liderados por **${on.piorBairroSol} (${fmt(on.piorScoreSol)}/100)**.\n\n**Transparência:** não existe API aberta de GPS em tempo real do Inthegra/STRANS; por isso o painel exibe infraestrutura física real + exposição térmica, sem estimar horários fictícios.`,
      blocks,
      sources: ["OpenStreetMap (Overpass)", "IBGE Censo 2022", "NASA/USGS Landsat 9"],
      links: [{ label: "Abrir Ônibus & Calor (/infra/onibus)", href: "/infra/onibus" }],
      followUps: ["Onde mais falta luz em Teresina?", "Como estão as queimadas e o vento em Teresina?"],
    };
  }

  // --- Especial #04: Queimadas & Vento (INPE + Open-Meteo) ---
  if (rede?.ambiente && /queimad|incendio|\bfogo\b|fumaca|\bvento\b|rosa dos ventos|bdqueimadas|\binpe\b.*foco|timon/.test(q)) {
    const qm = rede.ambiente.queimadas;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: `Focos (${qm.periodo[0]}–${qm.periodo[1]})`, value: qm.totalSerie.toLocaleString("pt-BR") },
          { label: `Teresina ${qm.anoMaisRecente.ano}`, value: `${qm.anoMaisRecente.teresina} focos` },
          { label: "Fora de Teresina", value: fmt(qm.pctForaTeresina, "%") },
          { label: "Vento no B-R-O Bró", value: `${qm.ventoBroOrigem} → ${qm.ventoBroEmpurraPara}` },
        ],
      },
      {
        type: "comparison_table",
        title: `Focos do satélite de referência INPE (${qm.periodo[0]}–${qm.periodo[1]})`,
        columns: ["Série completa", String(qm.ultimoAnoCompleto.ano), `${qm.anoMaisRecente.ano}${qm.anoMaisRecente.parcial ? "*" : ""}`],
        rows: [
          { label: "Teresina (PI)", values: [qm.teresinaSerie.toLocaleString("pt-BR"), String(qm.ultimoAnoCompleto.teresina), String(qm.anoMaisRecente.teresina)] },
          { label: "Timon (MA)", values: [qm.timonSerie.toLocaleString("pt-BR"), String(qm.ultimoAnoCompleto.timon), String(qm.anoMaisRecente.timon)] },
          { label: "Entorno imediato", values: [qm.entornoSerie.toLocaleString("pt-BR"), String(qm.ultimoAnoCompleto.entorno), String(qm.anoMaisRecente.entorno)] },
        ],
      },
    ];
    return {
      ...base,
      answer: `### Radar de Queimadas & Vento · INPE + Open-Meteo\nSérie do satélite de referência (\`AQUA_M-T\`) de **${qm.periodo[0]} a ${qm.periodo[1]}** (último foco em ${fmtDateBR(qm.ultimaData)}):\n\n- **${qm.totalSerie.toLocaleString("pt-BR")} focos no cinturão metropolitano:** **${fmt(qm.pctForaTeresina, "%")}** ocorrem fora dos limites da capital (**Timon-MA soma ${qm.timonSerie.toLocaleString("pt-BR")} focos**, quase o dobro dos **${qm.teresinaSerie}** de Teresina).\n- **Sazonalidade:** **${fmt(qm.pctBroBro, "%")}** dos focos se concentram no B-R-O Bró, com pico em **${qm.picoMes.label} (${fmt(qm.picoMes.pct_do_ano, "%")} do ano)**.\n- **Vento real no B-R-O Bró:** sopra predominantemente de **${qm.ventoBroOrigem}** (${fmt(qm.ventoBroVelMediaKmh, " km/h")}) empurrando a pluma para **${qm.ventoBroEmpurraPara}**, deixando a **Zona ${qm.zonaMaisExposta.zona}** com maior exposição direcional estimada (${qm.zonaMaisExposta.focos_barlavento_bro} focos a barlavento).\n\nA exposição por zona é uma estimativa geométrica de vento de superfície (10m), não um modelo químico de dispersão de PM2,5.`,
      blocks,
      sources: ["INPE BDQueimadas (AQUA_M-T)", "Open-Meteo Archive (Vento 10m)"],
      links: [{ label: "Abrir Radar de Queimadas (/ambiente/queimadas)", href: "/ambiente/queimadas" }],
      followUps: ["Como Teresina mudou em 40 anos no MapBiomas?", "Quais bairros têm o maior Índice de Forno?"],
    };
  }

  // --- Especial #04: Teresina em 40 Anos (MapBiomas) ---
  if (rede?.ambiente && /40 anos|quarenta anos|41 anos|mapbiomas|mancha urbana|expansao urbana|crescimento urbano|vegetacao nativa|desmatament|1985|poti.*parnaiba|lagoas?/.test(q)) {
    const mb = rede.ambiente.mapbiomas;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: `Mancha urbana`, value: `${fmt2(mb.urbanaFator, "×")}` },
          { label: "Ganho urbano", value: `+${Math.round(mb.urbanaDeltaHa).toLocaleString("pt-BR")} ha` },
          { label: "Vegetação nativa", value: `${fmt(mb.vegetacaoDeltaPct, "%")}` },
          { label: "Lâmina d'água", value: `${Math.round(mb.aguaDeltaHa).toLocaleString("pt-BR")} ha` },
        ],
      },
      {
        type: "comparison_table",
        title: `Teresina (${mb.periodo[0]} → ${mb.periodo[1]}) · MapBiomas ${mb.colecao}`,
        columns: [String(mb.periodo[0]), String(mb.periodo[1]), "Variação"],
        rows: [
          { label: "Área urbanizada", values: [`${fmt(mb.urbanaInicioHa, " ha")}`, `${fmt(mb.urbanaFimHa, " ha")}`, `+${fmt(mb.urbanaDeltaHa, " ha")} (${fmt2(mb.urbanaFator, "×")})`] },
          { label: "Vegetação nativa", values: [`${fmt(mb.vegetacaoInicioHa, " ha")}`, `${fmt(mb.vegetacaoFimHa, " ha")}`, `${fmt(mb.vegetacaoDeltaHa, " ha")} (${fmt(mb.vegetacaoDeltaPct, "%")})`] },
          { label: "Agropecuária / pasto", values: [`${fmt(mb.agroInicioHa, " ha")}`, `${fmt(mb.agroFimHa, " ha")}`, `+${fmt(mb.agroFimHa - mb.agroInicioHa, " ha")}`] },
          { label: "Rios e lagoas", values: [`${fmt(mb.aguaInicioHa, " ha")}`, `${fmt(mb.aguaFimHa, " ha")}`, `${fmt(mb.aguaDeltaHa, " ha")}`] },
        ],
      },
    ];
    return {
      ...base,
      answer: `### Teresina em 40 Anos · MapBiomas ${mb.colecao} (${mb.periodo[0]}–${mb.periodo[1]})\nEm **${mb.anosTotal} anos** de mapeamento por satélite (30m) sobre o território municipal completo:\n\n- **Área urbanizada cresceu ${fmt2(mb.urbanaFator, "×")}:** de **${fmt(mb.urbanaInicioHa, " ha")} (${fmt2(mb.urbanaInicioPct, "%")})** para **${fmt(mb.urbanaFimHa, " ha")} (${fmt2(mb.urbanaFimPct, "%")})** — o equivalente a **+${mb.urbanaCamposFutebol.toLocaleString("pt-BR")} campos de futebol**, com maior salto anual em **${mb.picoExpansaoUrbana.ano} (+${fmt(mb.picoExpansaoUrbana.delta_ha, " ha")})**.\n- **Vegetação nativa recuou ${fmt(mb.vegetacaoDeltaPct, "%")}:** perda líquida de **${Math.abs(Math.round(mb.vegetacaoDeltaHa)).toLocaleString("pt-BR")} ha** (**${mb.vegetacaoCamposPerdidos.toLocaleString("pt-BR")} campos de futebol**).\n- **Água (rios Poti, Parnaíba e lagoas):** recuo de **${Math.abs(Math.round(mb.aguaDeltaHa)).toLocaleString("pt-BR")} ha** no período.\n\nO MapBiomas mede todo o território municipal (zona urbana + rural, ~139,1 mil ha).`,
      blocks,
      sources: [`MapBiomas Brasil — ${mb.colecao} (1985–2025)`],
      links: [{ label: "Abrir Slider de 40 Anos (/ambiente/40-anos)", href: "/ambiente/40-anos" }],
      followUps: ["Como estão as queimadas e o vento em Teresina?", "Quais bairros têm o maior Índice de Forno?"],
    };
  }

  // --- Especial #04: Índice de Forno & Risco Térmico Duplo 60+ ---
  if (rede?.ambiente && /indice de forno|\bforno\b|ilhas? de calor|risco.*duplo|idosos.*calor|calor.*idosos/.test(q) && selected.length === 0) {
    const ic = rede.ambiente.ilhasCalor;
    const isDuplo = /idoso|60\+|risco.*duplo/.test(q);
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: "Mediana superfície", value: `${fmt(ic.medianaC, "°C")}` },
          { label: "Amplitude elegível", value: `${fmt(ic.amplitudeElegivelC, "°C")}` },
          { label: "Maior Índice de Forno", value: `${ic.maisCriticoForno.nome} · ${fmt(ic.maisCriticoForno.indice_forno)}` },
          { label: "Maior Risco Duplo 60+", value: `${ic.maiorRiscoDuplo.nome} · ${fmt(ic.maiorRiscoDuplo.risco_duplo_60plus)}` },
        ],
      },
      {
        type: "ranking_list",
        title: isDuplo ? "Top 5 bairros em Risco Térmico Duplo (Calor × Idosos 60+)" : "Top 5 bairros no Índice de Forno (0–100)",
        items: (isDuplo ? ic.topRiscoDuplo : ic.topForno).map((b) => ({
          id: b.id,
          name: `${b.nome} · ${b.zona} (${b.tempC != null ? fmt(b.tempC, "°C") : "—"})`,
          value: isDuplo ? Number(b.riscoDuplo60 ?? 0) : b.indiceForno,
          formatted: `${fmt(isDuplo ? b.riscoDuplo60 : b.indiceForno)}/100`,
        })),
      },
    ];
    return {
      ...base,
      answer: `### Ilhas de Calor & Índice de Forno · Landsat 9 + IBGE\n- **Amplitude térmica real (10/09/2025, 0% nuvens):** **${fmt(ic.amplitudeTotalC, "°C")}** no total (**${fmt(ic.amplitudeElegivelC, "°C")}** entre os ${ic.bairrosElegiveis} elegíveis: de **${ic.maisAmenoElegivel.nome} ${fmt(ic.maisAmenoElegivel.temp_superficie_c, "°C")}** a **${ic.maisQuenteElegivel.nome} ${fmt(ic.maisQuenteElegivel.temp_superficie_c, "°C")}**).\n- **Índice de Forno (45% LST mediana + 20% pico p90 + 35% déficit de sombra):** liderado por **${ic.maisCriticoForno.nome} (${fmt(ic.maisCriticoForno.indice_forno)}/100**, ${fmt(ic.maisCriticoForno.temp_superficie_c, "°C")} e só ${fmt(ic.maisCriticoForno.arborizacao_pct, "%")} de árvores); o mais ameno é **${ic.maisAmenoForno.nome} (${fmt(ic.maisAmenoForno.indice_forno)}/100)**.\n- **Risco Térmico Duplo (Calor × Idosos 60+):** **${ic.maiorRiscoDuplo.nome}** lidera (**${fmt(ic.maiorRiscoDuplo.risco_duplo_60plus)}/100**, com **${fmt(ic.maiorRiscoDuplo.pct_idosos_60plus, "%")}** de idosos).\n\nLandsat 9 mede temperatura de superfície (~10h15), não a temperatura do ar.`,
      blocks,
      sources: ["NASA/USGS Landsat 9 C2L2", "IBGE Censo 2022", "Open-Meteo"],
      links: [{ label: "Abrir Ilhas de Calor (/ambiente)", href: "/ambiente" }],
      followUps: ["Como estão as queimadas e o vento em Teresina?", "Como Teresina mudou em 40 anos?"],
    };
  }

  if (rede && /gasolin|combustiv|etanol|diesel|glp|botijao|abastec|postos?(?!\s+de\s+saude)/.test(q)) {
    const g = rede.gasolina;
    const etanol = rede.combustiveis.itens.find((i) => i.produto.toLowerCase().includes("etanol"));
    const ratio = etanol && g.media ? (etanol.precoMedio / g.media) * 100 : null;
    const extras = rede.combustiveis.itens
      .filter((i) => i.n > 0)
      .map((i) => `- **${i.produto}:** ${fmtBRL(i.precoMedio, 2)} (n=${i.n}${i.n <= 5 ? " · amostra reduzida" : ""})`)
      .join("\n");
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: "Mais barata", value: fmtBRL(g.min) },
          { label: `Média (n=${g.n})`, value: fmtBRL(g.media) },
          { label: "Mais cara", value: fmtBRL(g.max) },
          { label: "Etanol / gas.", value: ratio != null ? `${ratio.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` : "—" },
        ],
      },
      {
        type: "ranking_list",
        title: "Postos mais baratos na semana",
        items: g.baratos.map((p, i) => ({
          id: `posto-${i}`,
          name: `${p.nome}${p.bairro ? ` · ${p.bairro}` : ""}`,
          value: p.preco,
          formatted: fmtBRL(p.preco),
        })),
      },
    ];
    return {
      ...base,
      answer: `### Combustíveis em Teresina · ANP\nRecorte semanal de **${fmtDateBR(g.inicio)} a ${fmtDateBR(g.fim)}** (${g.n} postos de gasolina comum coletados).\n\n${ratio != null ? `O etanol está em **${ratio.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%** da média da gasolina (${ratio <= 70 ? "na faixa favorável de referência de 70%" : "acima da referência prática de 70%"}).\n\n` : ""}${extras ? `**Outros combustíveis (${fmtDateBR(rede.combustiveis.fim)}):**\n${extras}\n\n` : ""}Preços cadastrais da ANP; não substituem o valor no painel hoje e não inferem conduta comercial.`,
      blocks,
      sources: ["ANP LPC"],
      links: [{ label: "Abrir Radar da Gasolina", href: "/bolso" }, { label: "Ver inflação e ANP", href: "/inflacao" }],
      followUps: ["Qual horário mais atrasa voo em Teresina?", "Onde mais falta luz em Teresina?"],
    };
  }
  if (rede && /voo|aviao|aeroport|atras|cancelament|sbte|petronio|azul|latam|\btam\b|\bgol\b|\bglo\b/.test(q)) {
    const v = rede.voos;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: "Movimentos", value: v.totalMovimentos.toLocaleString("pt-BR") },
          { label: "Pior faixa", value: v.piorHora ? `${v.piorHora.hora} · ${fmt(v.piorHora.riscoPct, "%")}` : "—" },
          { label: "Melhor faixa", value: v.melhorHora ? `${v.melhorHora.hora} · ${fmt(v.melhorHora.riscoPct, "%")}` : "—" },
        ],
      },
      {
        type: "ranking_list",
        title: "Risco histórico por companhia (atraso >30 min ou cancel.)",
        items: v.companhias.map((c) => ({
          id: c.codigo,
          name: `${c.nome} (n=${c.n.toLocaleString("pt-BR")})`,
          value: c.riscoPct,
          formatted: fmt(c.riscoPct, "%"),
        })),
      },
    ];
    return {
      ...base,
      answer: `### Voos no Petrônio Portella (SBTE)\nSérie ANAC VRA de **${fmtRef(v.periodo[0])} a ${fmtRef(v.periodo[1])}** (${v.totalMovimentos.toLocaleString("pt-BR")} partidas e chegadas previstas, Linha N).\n\n- **Faixas mais críticas (n≥50):** ${v.pioresHoras.map((h) => `${h.hora} (${fmt(h.riscoPct, "%")}, n=${h.n})`).join(" · ")}.\n- **Faixa mais pontual:** ${v.melhorHora ? `${v.melhorHora.hora} (${fmt(v.melhorHora.riscoPct, "%")}, n=${v.melhorHora.n})` : "—"}.\n\nRisco histórico não é previsão individual; exclui outliers com amostra mínima.`,
      blocks,
      sources: ["ANAC VRA (SBTE)"],
      links: [{ label: "Abrir Voos em /bolso", href: "/bolso/voos" }],
      followUps: ["Energia solar compensa em Teresina?", "Onde está a gasolina mais barata?"],
    };
  }
  if (rede && /\bsolar\b|placa solar|fotovolt|fio b|conta de luz|kwh/.test(q)) {
    const s = rede.solar;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: `Pico (${s.picoMes})`, value: `${s.picoWhDia.toLocaleString("pt-BR")} Wh/m²` },
          { label: "Média anual", value: `${s.mediaWhDia.toLocaleString("pt-BR")} Wh/m²` },
          { label: "Tarifa B1", value: `${fmtBRL(s.tarifaKwh, 3)}/kWh` },
          { label: "Fio B", value: `${fmtBRL(s.fioB / 1000, 3)}/kWh` },
        ],
      },
    ];
    return {
      ...base,
      answer: `### Energia Solar em Teresina · B1 Convencional\nIrradiação média anual de **${s.mediaWhDia.toLocaleString("pt-BR")} Wh/m²·dia**, com pico em **${s.picoMes}** (${s.picoWhDia.toLocaleString("pt-BR")} Wh/m²·dia) e mínimo em **${s.minMes}** (${s.minWhDia.toLocaleString("pt-BR")} Wh/m²·dia).\n\n- **Tarifa Equatorial PI (${s.resolucao}):** TE ${fmtBRL(s.te)}/MWh + TUSD ${fmtBRL(s.tusd)}/MWh (**${fmtBRL(s.tarifaKwh, 3)}/kWh**).\n- **Fio B:** ${fmtBRL(s.fioB)}/MWh na vigência ${fmtDateBR(s.inicio)} a ${fmtDateBR(s.fim)}.\n\nA simulação GD II usa cobrança escalonada do Fio B (60% em 2026, 75% em 2027) e não inclui tributos ou bandeiras.`,
      blocks,
      sources: ["INPE Atlas Solar 2017", "ANEEL Tarifas Homologadas"],
      links: [{ label: "Abrir Simulador Solar", href: "/bolso/solar" }, { label: "Ver Mapa dos Apagões", href: "/infra" }],
      followUps: ["Onde mais falta luz em Teresina?", "Quanto está a cesta básica?"],
    };
  }
  if (rede && /cesta basic|ipca|inflac|dieese|sinapi|custo de vida|salario minim|mais subiu/.test(q)) {
    const inf = rede.inflacao;
    const c = inf.cestaBasica;
    const si = inf.sinapiPi;
    const blocks: AnswerBlock[] = [
      {
        type: "stat_grid",
        items: [
          { label: `Cesta ${fmtRef(c.mes)}`, value: fmtBRL(c.valor) },
          { label: "Do salário mín.", value: `${c.pctSalarioMin.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%` },
          { label: `IPCA BR (${fmtRef(inf.ultimaRef)})`, value: fmtPctSigned(inf.br.a12) },
          { label: "SINAPI-PI", value: `${fmtBRL(si.custoComDeson)}/m²` },
        ],
      },
      {
        type: "comparison_table",
        title: `IPCA ${fmtRef(inf.ultimaRef)} — Brasil e capitais próximas`,
        columns: ["Brasil", "Fortaleza", "São Luís", "Recife"],
        rows: [
          { label: "No mês", values: ["BR", "FOR", "SLZ", "REC"].map((k) => fmtPctSigned(inf.regioes[k]?.m)) },
          { label: "No ano", values: ["BR", "FOR", "SLZ", "REC"].map((k) => fmtPctSigned(inf.regioes[k]?.ano)) },
          { label: "12 meses", values: ["BR", "FOR", "SLZ", "REC"].map((k) => fmtPctSigned(inf.regioes[k]?.a12)) },
        ],
      },
    ];
    return {
      ...base,
      answer: `### Inflação & Custo de Vida · ${fmtRef(inf.ultimaRef)}\n- **Cesta básica em Teresina (DIEESE, ${fmtRef(c.mes)}):** **${fmtBRL(c.valor)}**${c.varMesPct != null ? ` (**${fmtPctSigned(c.varMesPct)}** no mês)` : ""} — equivalente a **${c.horasTrabalho}h** de trabalho.\n- **Maiores altas do IPCA no mês:** ${inf.gruposAlta.map((g) => `${g.nome} (${fmtPctSigned(g.m)})`).join(" · ")}.\n- **Quedas no mês:** ${inf.gruposQueda.map((g) => `${g.nome} (${fmtPctSigned(g.m)})`).join(" · ")}.\n- **SINAPI-PI (${fmtRef(si.mes)}):** ${fmtBRL(si.custoComDeson)}/m² (com desoneração).\n\nTeresina não integra as 16 áreas de pesquisa do IPCA do IBGE; por isso comparamos com Fortaleza, São Luís e Recife.`,
      blocks,
      sources: ["IBGE SIDRA (7060/2296/6586)", "DIEESE/Conab"],
      links: [{ label: "Abrir Termômetro da Inflação", href: "/inflacao" }],
      followUps: ["Onde está a gasolina mais barata?", "Como está a dengue em Teresina?"],
    };
  }
  if (/metodolog|como funciona|como calcul|formula|pilares|pesos/.test(q) && (!metric || metric.key === "indice_urbano" || /iqv|qiv|qualidade de vida/.test(q))) {
    const d=METRIC_DOCS.indice_urbano;
    return {...base,answer:`### Como funciona o IQV-THE v1.0\n${d.shortDefinition}\n\n- Saneamento & Saúde Ambiental: **30%**\n- Clima B-R-O Bró: **25%**\n- Acessibilidade: **15%**\n- Infra & Mobilidade: **15%**\n- Educação: **15%**\n\nDentro de cada pilar, os indicadores usam média aritmética ponderada e balizas fixas. Entre pilares, usa-se **média geométrica ponderada**, que penaliza desequilíbrios, com piso 1. ${d.formula}\n\n**Elegibilidade:** 121 bairros têm ao menos 50 domicílios e os cinco pilares. Santa Rosa tem 2 domicílios e sigilo; Redonda tem 22. Árvores Verdes é elegível com clima parcial, pois não há pixel Landsat válido.\n\n${d.limitations}`,links:[{label:"Explorar bairros",href:"/bairros"}],followUps:["Qual o melhor bairro em IQV?","Como está o Jóquei?"]};
  }
  if (/metodolog|como funciona|como calcul|formula/.test(q) && metric && METRIC_DOCS[String(metric.key)]) {const d=METRIC_DOCS[String(metric.key)];return {...base,answer:`### ${d.title}\n${d.shortDefinition}\n\n**Cálculo:** ${d.formula}\n\n${d.whatCounts}\n\n**Limitações:** ${d.limitations}`,sources:[d.source],links:[{label:"Ver mapa",href:`/bairros?metrica=${metric.key}&aba=mapa`}]};}
  if (zones.length >= 2 && /compar|\bvs\b|versus|diferenca/.test(q)) {
    const list=zones.slice(0,3); const rows = [
      {label:"População",values:list.map(z=>fmt(z.populacao))},
      {label:"IQV-THE",values:list.map(z=>fmt(z.indice_urbano,"/100"))},
      {label:"Saneamento",values:list.map(z=>fmt(z.pilar_saneamento))},
      {label:"Clima",values:list.map(z=>fmt(z.pilar_clima_verde))},
      {label:"Acessibilidade",values:list.map(z=>fmt(z.pilar_caminhabilidade))},
      {label:"Infra & Mobilidade",values:list.map(z=>fmt(z.pilar_infra))},
      {label:"Educação",values:list.map(z=>fmt(z.pilar_educacao))},
      {label:"Temperatura de superfície",values:list.map(z=>fmt(z.temp_superficie_c,"°C"))},
      {label:"Esgoto em rede",values:list.map(z=>fmt(z.esgoto_rede_pct,"%"))},
      {label:"Arborização",values:list.map(z=>fmt(z.arborizacao_pct,"%"))},
      {label:"Bueiro",values:list.map(z=>fmt(z.bueiro_pct,"%"))},
      {label:"Rampa",values:list.map(z=>fmt(z.rampa_pct,"%"))},
    ];
    return {...base,answer:`### Comparação entre zonas\nOs valores usam os agregados oficiais das zonas. O IQV é ponderado pela população dos bairros elegíveis; temperatura de superfície não é temperatura do ar.`,blocks:[{type:"comparison_table",columns:list.map(z=>z.zona),rows}],links:[{label:"Explorar bairros",href:"/bairros"}],followUps:[`Qual o melhor bairro da zona ${list[0].zona} em arborização?`]};
  }
  if (selected.length >= 2) {
    const list=selected.slice(0,3); const fields: [string,keyof BairroRecord,string][]=[["IQV", "indice_urbano","/100"],["População","populacao",""],["Temperatura de superfície","temp_superficie_c","°C"],["Esgoto em rede","esgoto_rede_pct","%"],["Arborização","arborizacao_pct","%"],["Bueiro","bueiro_pct","%"],["Rampa","rampa_pct","%"],["Saneamento","pilar_saneamento",""],["Clima","pilar_clima_verde",""],["Acessibilidade","pilar_caminhabilidade",""],["Infra & Mobilidade","pilar_infra",""],["Educação","pilar_educacao",""]];
    const rows=fields.map(([label,key,unit])=>({label,values:list.map(b=>fmt(b[key] as number|null|undefined,unit))}));
    const wins=fields.slice(0,7).map(([label,key])=>{const vals=list.map(b=>b[key] as number|null|undefined);if(vals.some(v=>v==null))return null;const best=key==="temp_superficie_c"?Math.min(...vals.map(Number)):Math.max(...vals.map(Number));const winners=list.filter((_,i)=>vals[i]===best);return winners.length===1?`${label}: ${winners[0].nome}`:null}).filter(Boolean).slice(0,4);
    return {...base,answer:`### Comparação entre ${list.map(b=>b.nome).join(" e ")}\n${/dirceu/.test(q)?"Para esta comparação, usei Itararé como referência do Grande Dirceu; a região também inclui outros bairros.\n\n":""}Destaques: ${wins.join("; ")}. A temperatura é da superfície, não do ar.`,blocks:[{type:"comparison_table",columns:list.map(b=>b.nome),rows}],links:list.map(ficha),followUps:[`Como está o calor em ${list[0].nome}?`,`Como funciona o IQV-THE?`]};
  }
  if (selected.length === 1) {
    const b=selected[0], p=pillars(b); const metricValue=metric ? b[metric.key] as number|null|undefined : null;
    const blocks: AnswerBlock[]=[{type:"stat_grid",items:[{label:"IQV-THE",value:fmt(b.indice_urbano,"/100")},{label:"População",value:fmt(b.populacao)},{label:"Esgoto em rede",value:fmt(b.esgoto_rede_pct,"%")},{label:"Superfície Landsat",value:fmt(b.temp_superficie_c,"°C")}]},{type:"pillar_bars",title:"Os cinco pilares",items:p}];
    return {...base,answer:`### ${b.nome} · ${b.zona}\n${/dirceu/.test(q)?"Usei Itararé como referência para o Grande Dirceu, região que inclui outros bairros.\n\n":""}${b.iqv_elegivel===false?`Fora do ranking: ${b.iqv_motivo_inelegivel ?? "amostra insuficiente"}.`:`IQV **${fmt(b.indice_urbano,"/100")}**, posição **#${b.rank_indice_geral ?? "—"} de 121**${b.iqv_cobertura_parcial?" (clima parcial)":""}.`}\n\n${metric?`**${metric.label}: ${fmt(metricValue,metric.unit)}.**\n\n`:""}- Temperatura de superfície: ${fmt(b.temp_superficie_c,"°C")} (Landsat 9; não equivale à temperatura do ar).\n- Ilha de calor: ${fmt(b.delta_ilha_calor_c,"°C")}; calçada livre: ${fmt(b.calcada_livre_pct,"%")} ; arborização densa: ${fmt(b.arborizacao_5plus_pct,"%")}.`,blocks,links:[ficha(b),{label:`Ver no Índice de Forno`,href:`/ambiente?ficha=${encodeURIComponent(b.id)}`}],followUps:[`Comparar ${b.nome} com Iningá`,`Qual a temperatura de superfície de ${b.nome}?`,"Como funciona o IQV-THE?"]};
  }
  const zone=zones[0];
  if (/deficit de sombra|asfalto sem bueiro|alagamento|calcada ilusoria/.test(q)) {
    const shade=/deficit de sombra/.test(q), flood=/asfalto sem bueiro|alagamento/.test(q);
    let list=ibge.bairros.filter(b=>(!zone||b.zona===zone.zona)&&(shade?b.populacao>=2000&&b.arborizacao_pct!=null:flood?b.domicilios_entorno>=50&&(b.asfalto_pct??0)>=85&&(b.bueiro_pct??100)<=10:b.domicilios_entorno>=50&&(b.calcada_pct??0)>=85&&(b.rampa_pct??100)<=5));
    list=list.sort((a,b)=>shade?(a.arborizacao_pct??100)-(b.arborizacao_pct??100)||b.populacao-a.populacao:flood?((b.asfalto_pct??0)-(b.bueiro_pct??100))-((a.asfalto_pct??0)-(a.bueiro_pct??100))||b.populacao-a.populacao:(b.obstaculo_calcada_pct??0)-(a.obstaculo_calcada_pct??0)||b.populacao-a.populacao).slice(0,5);
    const key=shade?"arborizacao_pct":flood?"bueiro_pct":"obstaculo_calcada_pct";
    return {...base,answer:`### ${shade?"Déficit de sombra":flood?"Asfalto sem bueiro":"Calçada ilusória"}${zone?` · Zona ${zone.zona}`:""}\n${shade?"Bairros com ao menos 2.000 moradores ordenados pela menor arborização.":flood?"Bairros com ao menos 50 domicílios no entorno, pavimentação ≥ 85% e bueiro ≤ 10%, ordenados pela diferença entre pavimentação e bueiro. A combinação é um indicador, não uma medição de alagamentos.":"Bairros com ao menos 50 domicílios no entorno, calçada ≥ 85% e rampa ≤ 5%, ordenados por obstáculos."}${list.length?"":" Nenhum bairro neste recorte atende aos critérios."}`,blocks:[{type:"ranking_list",items:list.map(b=>({id:b.id,name:b.nome,value:flood?(b.asfalto_pct??0)-(b.bueiro_pct??0):Number(b[key]??0),formatted:flood?`${fmt((b.asfalto_pct??0)-(b.bueiro_pct??0)," p.p.")} (${fmt(b.asfalto_pct,"%")} pavimentação; ${fmt(b.bueiro_pct,"%")} bueiro)`:fmt(b[key],"%")}))}],links:[{label:"Ver análises",href:"/bairros?aba=analises"}],followUps:["Como está o calor nos bairros?","Qual bairro tem mais arborização?"]};
  }
  if (dengue && /dengue|bro|clima|chuva|mosquito/.test(q) && !zone) {const l=dengue.latest,e=dengue.extremos_clima;return {...base,answer:`### Clima e dengue em Teresina\nInfoDengue, ${l.label}: **${l.nivel_label}**, ${fmt(l.casos_est)} casos estimados e incidência ${fmt(l.incidencia_100k)} por 100 mil.\n\n${e?.dia_mais_quente?`Máxima do período registrado: **${fmt(e.dia_mais_quente.temp_max,"°C")}** em ${e.dia_mais_quente.date}.`:""}\n\n${dengue.resumo_anual.map(y=>`- ${y.ano}: ${fmt(y.casos_notificados)} casos notificados`).join("\n")}\n\nDados atualizados em ${dengue.updated_at}; não representam transmissão por bairro.`,sources:["InfoDengue", "Open-Meteo"],links:[{label:"Abrir clima e dengue",href:"/clima"},{label:"Ver queimadas e vento",href:"/ambiente/queimadas"}],followUps:["Como estão as queimadas e o vento em Teresina?","Quais bairros têm maior Índice de Forno?"]};}
  const rankRequest=/melhor|pior|maior|menor|mais|menos|ranking|quais bairros|top/.test(q);
  if (zone && !rankRequest && !metric) {
    const list=ibge.bairros.filter(b=>b.zona===zone.zona&&b.iqv_elegivel!==false&&b.indice_urbano!=null).sort((a,b)=>(b.indice_urbano??0)-(a.indice_urbano??0));
    const rank=(items:BairroRecord[],title:string):AnswerBlock=>({type:"ranking_list",title,items:items.map(b=>({id:b.id,name:b.nome,value:Number(b.indice_urbano),formatted:fmt(b.indice_urbano,"/100")}))});
    return {...base,answer:`### Zona ${zone.zona}\n${fmt(zone.populacao)} moradores em ${zone.bairros_count} bairros. IQV ponderado pela população: **${fmt(zone.indice_urbano,"/100")}**; arborização: ${fmt(zone.arborizacao_pct,"%")} e esgoto em rede: ${fmt(zone.esgoto_rede_pct,"%")}.`,blocks:[rank(list.slice(0,3),"Maiores IQVs da zona"),rank(list.slice(-3).reverse(),"Menores IQVs da zona")],links:[{label:"Explorar bairros",href:"/bairros"}],followUps:[`Qual o melhor bairro da zona ${zone.zona} em arborização?`]};
  }
  if (rankRequest || metric || zone) {
    const m=metric??metrics[metrics.length-1]; const asc=/menor|menos|baixo/.test(q)?true:/maior|mais|alto/.test(q)?false:/pior/.test(q)?!m.negative:!!m.negative;
    const valid=ibge.bairros.filter(b=>(!zone||b.zona===zone.zona)&&typeof b[m.key]==="number"&&b.domicilios>=50&&(m.key!=="indice_urbano"||b.iqv_elegivel!==false));
    const list=valid.sort((a,b)=>(Number(a[m.key])-Number(b[m.key]))*(asc?1:-1)).slice(0,5);
    return {...base,answer:`### ${asc?"Menores":"Maiores"} valores de ${m.label}${zone?` na zona ${zone.zona}`:""}\nForam considerados bairros com pelo menos 50 domicílios e dados disponíveis${m.key==="indice_urbano"?", elegíveis ao IQV":""}.${m.key==="temp_superficie_c"?" A temperatura de superfície Landsat não é temperatura do ar.":""}`,blocks:[{type:"ranking_list",items:list.map(b=>({id:b.id,name:b.nome,value:Number(b[m.key]),formatted:fmt(Number(b[m.key]),m.unit)}))}],links:[{label:`Ver mapa de ${m.label}`,href:`/bairros?metrica=${m.key}&aba=mapa`}],followUps:["Como funciona o IQV-THE?","Quais bairros têm maior Índice de Forno?"]};
  }
  return {
    ...base,
    answer: "Posso ajudar com dados dos 5 Especiais no ar: 123 bairros (IQV-THE, saneamento e clima), gasolina/voos/solar, apagões ANEEL e ônibus no sol, ilhas de calor, queimadas/vento, 40 anos no MapBiomas, cesta básica e IPCA. Experimente perguntar direto sobre um bairro ou tema.",
    links: [
      { label: "Explorar bairros", href: "/bairros" },
      { label: "Mapa dos Apagões", href: "/infra" },
      { label: "Calor & 40 Anos", href: "/ambiente" },
      { label: "Ver /bolso", href: "/bolso" },
      { label: "Ver /inflacao", href: "/inflacao" },
    ],
    followUps: ["Onde mais falta luz em Teresina?", "Como Teresina mudou em 40 anos?", "Onde está a gasolina mais barata?"],
  };
}
