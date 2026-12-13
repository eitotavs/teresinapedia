import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type {
  BairroRecord,
  IbgeCensoDataset,
  InfoDengueDataset,
} from "@/lib/types";
import { formatDecimal, formatInt, formatPct } from "@/lib/format";

function readData<T>(filename: string): T | null {
  try {
    const p = path.join(process.cwd(), "public", "data", filename);
    return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
  } catch {
    return null;
  }
}

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

interface AskLink {
  label: string;
  href: string;
}

function computeDeepAnalyses(ibge: IbgeCensoDataset | null) {
  if (!ibge) {
    return {
      deficitSombra: [] as BairroRecord[],
      asfaltoSemBueiro: [] as BairroRecord[],
      calcadaIlusoria: [] as BairroRecord[],
    };
  }

  const deficitSombra = [...ibge.bairros]
    .filter(
      (b) => b.populacao >= 2000 && typeof b.arborizacao_pct === "number"
    )
    .sort((a, b) => (a.arborizacao_pct ?? 100) - (b.arborizacao_pct ?? 100));

  const asfaltoSemBueiro = [...ibge.bairros]
    .filter(
      (b) =>
        b.domicilios_entorno >= 100 &&
        (b.asfalto_pct ?? 0) >= 85 &&
        (b.bueiro_pct ?? 100) <= 10
    )
    .sort(
      (a, b) =>
        (a.bueiro_pct ?? 100) - (b.bueiro_pct ?? 100) ||
        (b.asfalto_pct ?? 0) - (a.asfalto_pct ?? 0) ||
        b.populacao - a.populacao
    );

  const calcadaIlusoria = [...ibge.bairros]
    .filter(
      (b) =>
        b.domicilios_entorno >= 100 &&
        (b.calcada_pct ?? 0) >= 85 &&
        (b.rampa_pct ?? 100) <= 5
    )
    .sort(
      (a, b) =>
        (b.obstaculo_calcada_pct ?? 0) - (a.obstaculo_calcada_pct ?? 0) ||
        (a.rampa_pct ?? 100) - (b.rampa_pct ?? 100)
    );

  return { deficitSombra, asfaltoSemBueiro, calcadaIlusoria };
}

function buildGroundedContext(
  question: string,
  ibge: IbgeCensoDataset | null,
  dengue: InfoDengueDataset | null
): {
  fallbackAnswer: string;
  contextSnippet: string;
  links: AskLink[];
  sources: string[];
} {
  const q = norm(question);
  const links: AskLink[] = [];
  const sources: string[] = [];
  const lines: string[] = [];

  const analyses = computeDeepAnalyses(ibge);

  // 1. Verificar menção direta a algum dos 123 bairros
  const matchedBairros: BairroRecord[] = [];
  if (ibge) {
    for (const b of ibge.bairros) {
      const bn = norm(b.nome);
      if (bn.length >= 4 && q.includes(bn)) {
        matchedBairros.push(b);
      }
    }
  }

  if (matchedBairros.length > 0 && ibge) {
    sources.push("IBGE Censo 2022 + NASA/USGS Landsat 9 (IQV-THE v1.0)");
    const eligibleTotal = ibge.municipio.bairros_elegiveis_count ?? 121;
    for (const b of matchedBairros.slice(0, 3)) {
      const iqvText =
        b.iqv_elegivel === false
          ? `fora do ranking IQV-THE v1.0 (${b.iqv_motivo_inelegivel ?? "amostra insuficiente"})`
          : `#${b.rank_indice_geral ?? "—"} de ${eligibleTotal} elegíveis no IQV-THE v1.0: **${formatDecimal(b.indice_urbano, 1)}/100** (${b.iqv_faixa ?? "—"}${b.iqv_cobertura_parcial ? ", clima parcial" : ""})`;
      lines.push(
        `• **${b.nome}** (Zona ${b.zona}, ${iqvText}): **${formatInt(b.populacao)} moradores** em ${formatInt(b.domicilios)} domicílios. Pilares: Saneamento **${formatDecimal(b.pilar_saneamento, 1)}**, Clima **${formatDecimal(b.pilar_clima_verde, 1)}**, Acessibilidade **${formatDecimal(b.pilar_caminhabilidade, 1)}**, Infra **${formatDecimal(b.pilar_infra, 1)}**, Educação **${formatDecimal(b.pilar_educacao, 1)}**. Indicadores-chave: esgoto na rede **${formatPct(b.esgoto_rede_pct, 1)}**, água **${formatPct(b.agua_rede_pct, 1)}**, alfabetização 15+ **${formatPct(b.alfabetizacao_pct, 1)}**, arborização **${formatPct(b.arborizacao_pct, 1)}**, rampa **${formatPct(b.rampa_pct, 1)}**, bueiro **${formatPct(b.bueiro_pct, 1)}**${b.temp_superficie_c != null ? `, calor de superfície (Landsat 9) **${formatDecimal(b.temp_superficie_c, 1)}°C**` : ""}.`
      );
      links.push({
        label: `Abrir ficha de ${b.nome}`,
        href: `/bairros?ficha=${b.id}`,
      });
    }
  }

  // 2. Análises urbanas especiais (Déficit de Sombra, Asfalto sem Bueiro, Calçada Ilusória)
  const asksDeficitSombra =
    /(sombra|deficit|sem arvore|menos arvore|pouca arvore|calor nos bairros|ilha de calor|arboriz)/.test(
      q
    );
  const asksAlagamento =
    /(alag|enchent|bueiro|drenag|asfalto sem bueiro|impermeab|agua da chuva|escoamento)/.test(
      q
    );
  const asksCalcadaIlusoria =
    /(calcada ilusoria|obstaculo|acessibil|cadeirant|rampa|mobilidade a pe|pedestre)/.test(
      q
    );

  let handledSpecialAnalysis = false;

  if (ibge && asksDeficitSombra && matchedBairros.length === 0) {
    handledSpecialAnalysis = true;
    sources.push("IBGE Censo 2022 — Tabela 10171 (Arborização no Entorno)");
    const top5 = analyses.deficitSombra.slice(0, 5);
    const totalAffectedPop = analyses.deficitSombra
      .slice(0, 10)
      .reduce((acc, b) => acc + b.populacao, 0);

    lines.push(
      `• **Déficit de Sombra no B-R-O Bró** (bairros com ≥ 2.000 habitantes e menor arborização de quadra): os 5 mais críticos são ${top5
        .map(
          (b) =>
            `**${b.nome}** (${formatPct(b.arborizacao_pct, 1)} com árvores, ${formatPct(b.arborizacao_5plus_pct, 1)} com 5+ árvores · ${formatInt(b.populacao)} hab.)`
        )
        .join("; ")}.`
    );
    lines.push(
      `• **Referência de Teresina**: média municipal de **${formatPct(ibge.municipio.arborizacao_pct, 1)}** de domicílios com arborização no entorno (e apenas **${formatPct(ibge.municipio.arborizacao_5plus_pct, 1)}** com 5+ árvores). Só os 10 bairros populosos menos arborizados somam **${formatInt(totalAffectedPop)} moradores**.`
    );
    links.push(
      { label: "Ver análise de Déficit de Sombra", href: "/bairros?aba=analises" },
      {
        label: "Abrir mapa de arborização",
        href: "/bairros?metrica=arborizacao_pct&aba=mapa",
      }
    );
  }

  if (ibge && asksAlagamento && matchedBairros.length === 0) {
    handledSpecialAnalysis = true;
    sources.push("IBGE Censo 2022 — Tabela 10171 (Asfalto × Bueiros)");
    const top5 = analyses.asfaltoSemBueiro.slice(0, 5);
    const popExposta = analyses.asfaltoSemBueiro.reduce(
      (acc, b) => acc + b.populacao,
      0
    );

    lines.push(
      `• **Risco de Alagamento Urbano (Asfalto sem Bueiro)**: Teresina tem **${analyses.asfaltoSemBueiro.length} bairros** (≥ 100 domicílios) que combinam **≥ 85% de via pavimentada** com **≤ 10% de bueiro/boca de lobo**, reunindo **${formatInt(popExposta)} moradores**.`
    );
    lines.push(
      `• **Principais críticos**: ${top5
        .map(
          (b) =>
            `**${b.nome}** (${formatPct(b.asfalto_pct, 1)} asfalto · ${formatPct(b.bueiro_pct, 1)} bueiro · ${formatInt(b.populacao)} hab.)`
        )
        .join("; ")}.`
    );
    lines.push(
      `• **Contraste da capital**: Teresina registra **${formatPct(ibge.municipio.asfalto_pct, 1)}** de pavimentação, mas somente **${formatPct(ibge.municipio.bueiro_pct, 1)}** dos domicílios têm bueiro ou boca de lobo na face de quadra.`
    );
    links.push(
      { label: "Ver análise de Alagamento (Asfalto × Bueiro)", href: "/bairros?aba=analises" },
      { label: "Abrir mapa de bueiros", href: "/bairros?metrica=bueiro_pct&aba=mapa" }
    );
  }

  if (ibge && asksCalcadaIlusoria && matchedBairros.length === 0) {
    handledSpecialAnalysis = true;
    sources.push("IBGE Censo 2022 — Tabela 10171 (Calçada, Obstáculos e Rampas)");
    const top5 = analyses.calcadaIlusoria.slice(0, 5);
    const popExposta = analyses.calcadaIlusoria.reduce(
      (acc, b) => acc + b.populacao,
      0
    );

    lines.push(
      `• **Calçada Ilusória (Acessibilidade)**: **${analyses.calcadaIlusoria.length} bairros** de Teresina (≥ 100 domicílios) têm **≥ 85% de calçada**, mas **≤ 5% de rampa para cadeirante**, afetando **${formatInt(popExposta)} moradores**.`
    );
    lines.push(
      `• **Maiores barreiras**: ${top5
        .map(
          (b) =>
            `**${b.nome}** (${formatPct(b.calcada_pct, 1)} calçada · ${formatPct(b.obstaculo_calcada_pct, 1)} com obstáculo · ${formatPct(b.rampa_pct, 1)} rampa)`
        )
        .join("; ")}.`
    );
    lines.push(
      `• **Média de Teresina**: **${formatPct(ibge.municipio.calcada_pct, 1)}** dos domicílios têm calçada, mas **${formatPct(ibge.municipio.obstaculo_calcada_pct, 1)}** enfrentam obstáculos na calçada e apenas **${formatPct(ibge.municipio.rampa_pct, 1)}** contam com rampa de acessibilidade.`
    );
    links.push(
      { label: "Ver análise de Calçada Ilusória", href: "/bairros?aba=analises" },
      { label: "Abrir mapa de rampas", href: "/bairros?metrica=rampa_pct&aba=mapa" }
    );
  }

  // 3. Perguntas sobre dengue / clima / chuva / B-R-O Bró
  if (
    dengue &&
    /(dengue|mosquito|alerta|epidemia|casos|chuva|clima|calor|temperatura|bro|rt\b|tempo)/.test(
      q
    )
  ) {
    sources.push("InfoDengue (Fiocruz/FGV — 2211001) + Open-Meteo");
    const l = dengue.latest;
    const ext = dengue.extremos_clima;
    if (ext?.dia_mais_quente?.date) {
      lines.push(
        `• **Clima & B-R-O Bró (2023–2026)**: pico de calor de **${formatDecimal(ext.dia_mais_quente.temp_max, 1)}°C** em ${ext.dia_mais_quente.date}, com **${formatInt(ext.total_dias_acima_36)} dias ≥ 36°C** e **${formatInt(ext.total_dias_acima_38)} dias ≥ 38°C** registrados em Teresina.`
      );
    }
    lines.push(
      `• **Monitor da Dengue (${l.label})**: Teresina está em **${l.nivel_label}**, com **${formatInt(l.casos_est)} casos estimados** (incidência de ${formatDecimal(l.incidencia_100k, 1)} por 100 mil hab. e Rt = ${formatDecimal(l.rt, 2)}).`
    );
    if (dengue.current_weather?.temperature_c != null) {
      lines.push(
        `• **Telemetria climática (Open-Meteo)**: referência de ${formatDecimal(dengue.current_weather.temperature_c, 1)}°C, umidade ${formatInt(dengue.current_weather.humidity_pct)}% e vento de ${formatDecimal(dengue.current_weather.wind_speed_kmh, 0)} km/h (consulte a leitura ao vivo atualizada a cada 10 min na página Clima).`
      );
    }
    links.push({
      label: "Abrir Clima, B-R-O Bró & Dengue",
      href: "/clima",
    });
  }

  // 4. Rankings gerais de bairros quando não foi coberto pelas análises especiais
  if (
    ibge &&
    !handledSpecialAnalysis &&
    (matchedBairros.length === 0 ||
      /(qualidade|iqv|esgoto|agua|alfabetiz|ilumin|asfalt|paviment|calcad|popul|maior|menor|ranking|zona|indice|melhor|pior)/.test(
        q
      ))
  ) {
    sources.push("IBGE Censo 2022 + NASA/USGS Landsat 9 (IQV-THE v1.0 · 121 elegíveis)");
    let metricKey:
      | "indice_urbano"
      | "esgoto_rede_pct"
      | "agua_rede_pct"
      | "alfabetizacao_pct"
      | "arborizacao_pct"
      | "iluminacao_pct"
      | "asfalto_pct"
      | "calcada_pct"
      | "rampa_pct"
      | "bueiro_pct"
      | "populacao" = "indice_urbano";
    let metricName = "Qualidade de Vida (IQV-THE v1.0)";

    if (/esgoto|saneam/.test(q)) {
      metricKey = "esgoto_rede_pct";
      metricName = "esgoto na rede";
    } else if (/agua/.test(q)) {
      metricKey = "agua_rede_pct";
      metricName = "água encanada";
    } else if (/alfabetiz|educac/.test(q)) {
      metricKey = "alfabetizacao_pct";
      metricName = "alfabetização (15+)";
    } else if (/ilumin/.test(q)) {
      metricKey = "iluminacao_pct";
      metricName = "iluminação pública";
    } else if (/asfalt|paviment/.test(q)) {
      metricKey = "asfalto_pct";
      metricName = "via pavimentada";
    } else if (/calcad/.test(q)) {
      metricKey = "calcada_pct";
      metricName = "calçada";
    } else if (/rampa|cadeirant|acessibil/.test(q)) {
      metricKey = "rampa_pct";
      metricName = "rampa para cadeirante";
    } else if (/bueiro|drenag|alag/.test(q)) {
      metricKey = "bueiro_pct";
      metricName = "bueiro / boca de lobo";
    } else if (/popul|morador|gente|habitan/.test(q)) {
      metricKey = "populacao";
      metricName = "população";
    } else if (/arvor|arboriz/.test(q)) {
      metricKey = "arborizacao_pct";
      metricName = "arborização";
    }

    const valid = ibge.bairros.filter(
      (b) =>
        typeof b[metricKey] === "number" &&
        (metricKey === "indice_urbano"
          ? b.iqv_elegivel !== false
          : b.domicilios >= 50)
    );
    const top3 = [...valid]
      .sort((a, b) => Number(b[metricKey] ?? 0) - Number(a[metricKey] ?? 0))
      .slice(0, 3);
    const bottom3 = [...valid]
      .sort((a, b) => Number(a[metricKey] ?? 0) - Number(b[metricKey] ?? 0))
      .slice(0, 3);

    const fmt = (b: BairroRecord) =>
      metricKey === "populacao"
        ? `${formatInt(b.populacao)} hab.`
        : metricKey === "indice_urbano"
        ? `${formatDecimal(Number(b[metricKey]), 1)}/100`
        : formatPct(Number(b[metricKey]), 1);

    if (matchedBairros.length === 0) {
      lines.push(
        `• **Top 3 bairros em ${metricName}** (elegíveis, 50+ domicílios): ${top3
          .map((b) => `${b.nome} (${fmt(b)})`)
          .join(", ")}.`
      );
      lines.push(
        `• **Menores índices em ${metricName}**: ${bottom3
          .map((b) => `${b.nome} (${fmt(b)})`)
          .join(", ")}.`
      );
      lines.push(
        `• **Média oficial de Teresina**: IQV-THE v1.0 **${formatDecimal(ibge.municipio.indice_urbano, 1)}/100** (${ibge.municipio.iqv_faixa ?? "Médio-Baixo"}) · ${formatInt(ibge.municipio.populacao)} hab. · Esgoto rede ${formatPct(ibge.municipio.esgoto_rede_pct, 1)} · Arborização ${formatPct(ibge.municipio.arborizacao_pct, 1)} · Rampa ${formatPct(ibge.municipio.rampa_pct, 1)}.`
      );
    }

    links.push({
      label: `Ver mapa de ${metricName}`,
      href: `/bairros?metrica=${metricKey}&aba=mapa`,
    });
  }

  if (lines.length === 0) {
    lines.push(
      "Consultei as bases oficiais reais do Especial #1 da Teresinapédia (123 bairros do IBGE Censo 2022 + Climatologia Open-Meteo + InfoDengue 2211001). Pergunte sobre qualquer bairro (ex.: Jóquei, Iningá, Angelim, Itararé), déficit de sombra, risco de alagamento (asfalto sem bueiro), calçada ilusória ou sobre o B-R-O Bró e a dengue."
    );
    links.push(
      { label: "Explorar Raio-X dos Bairros", href: "/bairros" },
      { label: "Abrir Análises Urbanas", href: "/bairros?aba=analises" },
      { label: "Abrir Clima & Dengue", href: "/clima" }
    );
  }

  const uniqueSources = Array.from(new Set(sources));
  const uniqueLinks = Array.from(
    new Map(links.map((l) => [l.href, l])).values()
  );
  const fallbackAnswer = lines.join("\n\n");

  const contextSnippet = JSON.stringify(
    {
      municipio: ibge?.municipio ?? null,
      zonas: ibge?.zonas ?? [],
      matched_bairros: matchedBairros.slice(0, 4),
      analises_especiais: {
        deficit_sombra_top5: analyses.deficitSombra.slice(0, 5).map((b) => ({
          nome: b.nome,
          zona: b.zona,
          populacao: b.populacao,
          arborizacao_pct: b.arborizacao_pct,
          arborizacao_5plus_pct: b.arborizacao_5plus_pct,
        })),
        asfalto_sem_bueiro_total: analyses.asfaltoSemBueiro.length,
        asfalto_sem_bueiro_top5: analyses.asfaltoSemBueiro
          .slice(0, 5)
          .map((b) => ({
            nome: b.nome,
            zona: b.zona,
            populacao: b.populacao,
            asfalto_pct: b.asfalto_pct,
            bueiro_pct: b.bueiro_pct,
          })),
        calcada_ilusoria_total: analyses.calcadaIlusoria.length,
        calcada_ilusoria_top5: analyses.calcadaIlusoria
          .slice(0, 5)
          .map((b) => ({
            nome: b.nome,
            zona: b.zona,
            populacao: b.populacao,
            calcada_pct: b.calcada_pct,
            obstaculo_calcada_pct: b.obstaculo_calcada_pct,
            rampa_pct: b.rampa_pct,
          })),
      },
      dengue_latest: dengue?.latest ?? null,
      dengue_resumo_anual: dengue?.resumo_anual ?? [],
      current_weather: dengue?.current_weather ?? null,
    },
    null,
    2
  );

  return {
    fallbackAnswer,
    contextSnippet,
    links: uniqueLinks,
    sources: uniqueSources,
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { question?: string };
    const question = (body.question ?? "").trim();
    if (!question) {
      return NextResponse.json(
        { error: "Digite uma pergunta sobre Teresina." },
        { status: 400 }
      );
    }

    const ibge = readData<IbgeCensoDataset>("ibge_censo_2022.json");
    const dengue = readData<InfoDengueDataset>("infodengue_teresina.json");
    const grounded = buildGroundedContext(question, ibge, dengue);

    // Provedor opcional Gemini API via .env
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `Você é o copiloto cívico da Teresinapédia (Teresina-PI, IBGE 2211001). Responda em português claro, factual e apartidário usando APENAS os dados oficiais reais abaixo. Cite os números exatos e nunca invente estatísticas que não estejam no contexto.\n\nPERGUNTA: ${question}\n\nDADOS REAIS DISPONÍVEIS:\n${grounded.contextSnippet}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (resp.ok) {
          const data = await resp.json();
          const text =
            data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
          if (text) {
            return NextResponse.json({
              answer: text,
              mode: "gemini",
              links: grounded.links,
              sources: grounded.sources,
            });
          }
        }
      } catch (err) {
        console.error("Fallback para motor determinístico (Gemini):", err);
      }
    }

    return NextResponse.json({
      answer: grounded.fallbackAnswer,
      mode: "structured_local",
      links: grounded.links,
      sources: grounded.sources,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Erro ao processar pergunta: ${String(err)}` },
      { status: 500 }
    );
  }
}
