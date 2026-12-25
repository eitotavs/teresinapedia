#!/usr/bin/env python3
"""
Gera:
1. 01-bairros-e-clima/public/data/rede_resumo.json (~10 KB) com destaques reais
   dos Especiais #02 (Bolso), #03 (Infra), #04 (Ambiente) e #07 (Inflação)
   para alimentar a vitrine viva da Home e o Copiloto unificado (/perguntar).
2. 01-bairros-e-clima/public/data/rede_status.json consolidando todos os
   manifest.json da rede (01, 02, 03, 04 e 07) para o Painel de Transparência (/status).

Uso:
    python scripts/build-rede-resumo.py
"""
from __future__ import annotations

import json
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D01 = ROOT / "01-bairros-e-clima" / "public" / "data"
D02 = ROOT / "02-bolso-teresina" / "public" / "data"
D03 = ROOT / "03-energia-e-onibus" / "public" / "data"
D04 = ROOT / "04-calor-queimadas-40anos" / "public" / "data"
D07 = ROOT / "07-inflacao-e-precos" / "public" / "data"

OUT_RESUMO = D01 / "rede_resumo.json"
OUT_STATUS = D01 / "rede_status.json"

GITHUB_BLOB = "https://github.com/eitotavs/teresinapedia/blob/main/"
MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
COMP_NOMES = {"AZU": "Azul", "TAM": "LATAM", "GLO": "GOL"}


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def build_resumo() -> dict:
    # --- Especial #02: Gasolina ANP ---
    gas_weeks = load(D02 / "gasolina.json")
    last_w = gas_weeks[-1]
    postos = sorted(last_w["postos"], key=lambda p: (p["preco"], p["nome"]))
    precos = [p["preco"] for p in postos]
    media_gas = round(sum(precos) / len(precos), 3) if precos else None

    def slim_posto(p: dict) -> dict:
        return {
            "nome": p["nome"],
            "bairro": p.get("bairro"),
            "bandeira": p.get("bandeira"),
            "preco": round(float(p["preco"]), 2),
            "coleta": p.get("coleta"),
        }

    # --- Especial #02: Voos SBTE (ANAC VRA) ---
    voos = load(D02 / "voos.json")
    m02 = load(D02 / "manifest.json")
    by_hour: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    by_comp: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for v in voos:
        st = v.get("situacao")
        mins = v.get("minutos")
        if st == "CANCELADO" or (st == "REALIZADO" and mins is not None):
            h = v["prevista"][11:13]
            risco = 1 if (st == "CANCELADO" or mins > 30) else 0
            by_hour[h][0] += risco
            by_hour[h][1] += 1
            by_comp[v["empresa"]][0] += risco
            by_comp[v["empresa"]][1] += 1

    horas = [
        {"hora": f"{h}h", "riscoPct": round(r / n * 100, 1), "riscoN": r, "n": n}
        for h, (r, n) in by_hour.items()
        if n >= 50
    ]
    horas_sorted = sorted(horas, key=lambda x: -x["riscoPct"])
    companhias = sorted(
        [
            {
                "codigo": c,
                "nome": COMP_NOMES.get(c, c),
                "riscoPct": round(r / n * 100, 1),
                "n": n,
            }
            for c, (r, n) in by_comp.items()
            if n >= 50
        ],
        key=lambda x: x["riscoPct"],
    )

    # --- Especial #02: Solar (INPE + ANEEL) ---
    sol = load(D02 / "solar.json")
    wh = sol["whMesDia"]
    pico_idx = max(range(len(wh)), key=lambda i: wh[i])
    min_idx = min(range(len(wh)), key=lambda i: wh[i])

    # --- Especial #03: Energia & Mobilidade (/infra) ---
    apag = load(D03 / "apagoes.json")
    onib = load(D03 / "onibus.json")
    ra = apag["resumo"]
    cc = apag["clima_cruzamento"]
    ro = onib["resumo"]

    ano_ref = ra["ano_completo_mais_recente"]
    top_apagoes_exclusivos = []
    for c in apag["conjuntos"]:
        if c.get("escopo") != "exclusivo_teresina":
            continue
        row_ano = next((s for s in c.get("serie_anual", []) if s.get("ano") == ano_ref), None)
        if row_ano and row_ano.get("dec") is not None:
            top_apagoes_exclusivos.append(
                {
                    "id": c["id"],
                    "nome": c["nome"],
                    "dec": row_ano["dec"],
                    "limiteDec": row_ano.get("limite_dec"),
                    "fec": row_ano.get("fec"),
                    "ucs": row_ano.get("ucs"),
                }
            )
    top_apagoes_exclusivos.sort(key=lambda x: -x["dec"])

    top_espera_sol = [
        {
            "id": b["id"],
            "nome": b["nome"],
            "zona": b["zona"],
            "score": b["indice_espera_sol"],
            "tempC": b.get("temp_superficie_c"),
            "arborizacaoPct": b.get("arborizacao_pct"),
            "pontoOnibusIbgePct": b.get("ponto_onibus_pct"),
            "paradasOsm": b.get("paradas_osm", 0),
        }
        for b in onib["bairros"]
        if b.get("elegivel_ranking") and b.get("indice_espera_sol") is not None
    ]
    top_espera_sol.sort(key=lambda x: -x["score"])

    # --- Especial #04: Meio Ambiente, Calor & 40 Anos (/ambiente) ---
    ilhas = load(D04 / "ilhas_calor.json")
    queim = load(D04 / "queimadas.json")
    mb = load(D04 / "mapbiomas_40anos.json")
    ri = ilhas["resumo"]
    rq = queim["resumo"]
    rm = mb["resumo"]

    top_forno = [
        {
            "id": b["id"],
            "nome": b["nome"],
            "zona": b["zona"],
            "indiceForno": b["indice_forno"],
            "tempC": b.get("temp_superficie_c"),
            "arborizacaoPct": b.get("arborizacao_pct"),
            "riscoDuplo60": b.get("risco_duplo_60plus"),
        }
        for b in ilhas["bairros"]
        if b.get("elegivel") and b.get("indice_forno") is not None
    ]
    top_forno.sort(key=lambda x: -x["indiceForno"])

    top_risco_duplo = sorted(
        [b for b in top_forno if b.get("riscoDuplo60") is not None],
        key=lambda x: -x["riscoDuplo60"],
    )[:5]

    # --- Especial #07: Inflação & Custo de Vida ---
    i07_dir = D07 / "inflacao"
    res07 = load(i07_dir / "resumo.json")
    th07 = load(i07_dir / "teresina.json")
    ultima_ref = res07["meta"]["ultimaReferencia"]

    def reg(code: str) -> dict:
        s = res07["serieRegioes"][code]
        return {
            "m": s["m"][-1],
            "ano": s["ano"][-1],
            "a12": s["a12"][-1],
        }

    grupos_ult = [
        {"nome": g["nome"], "m": g["m"][-1], "ano": g["ano"][-1], "a12": g["a12"][-1]}
        for g in res07["grupos"]
        if g["m"][-1] is not None
    ]
    grupos_alta = sorted(grupos_ult, key=lambda g: -g["m"])[:3]
    grupos_queda = sorted(grupos_ult, key=lambda g: g["m"])[:3]

    cesta_series = th07["dieeseCesta"]["series"]
    cesta_last = cesta_series[-1]
    cesta_prev = cesta_series[-2] if len(cesta_series) >= 2 else None
    cesta_var_mes = (
        round((cesta_last["valor"] / cesta_prev["valor"] - 1) * 100, 2)
        if cesta_prev and cesta_prev.get("valor")
        else None
    )

    sinapi_last = th07["sinapiPi"]["series"][-1]
    comb_series = th07["combustiveisAnp"]["series"]
    comb_last_dt = max(x["fim"] for x in comb_series)
    comb_ult = [
        {
            "produto": x["produto"],
            "unidade": x["unidade"],
            "precoMedio": round(float(x["precoMedio"]), 3),
            "n": x["n"],
        }
        for x in comb_series
        if x["fim"] == comb_last_dt
    ]

    return {
        "geradoEm": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "gasolina": {
            "inicio": last_w["inicio"],
            "fim": last_w["fim"],
            "semanasTotal": len(gas_weeks),
            "n": len(postos),
            "media": round(media_gas, 2) if media_gas is not None else None,
            "min": round(precos[0], 2) if precos else None,
            "max": round(precos[-1], 2) if precos else None,
            "baratos": [slim_posto(p) for p in postos[:5]],
            "caros": [slim_posto(p) for p in reversed(postos[-3:])],
        },
        "combustiveis": {
            "fim": comb_last_dt,
            "itens": comb_ult,
        },
        "voos": {
            "periodo": m02["voos"]["periodo"],
            "totalMovimentos": len(voos),
            "piorHora": horas_sorted[0] if horas_sorted else None,
            "melhorHora": horas_sorted[-1] if horas_sorted else None,
            "pioresHoras": horas_sorted[:3],
            "companhias": companhias,
        },
        "solar": {
            "mediaWhDia": sol["whDia"],
            "picoMes": MESES[pico_idx],
            "picoWhDia": wh[pico_idx],
            "minMes": MESES[min_idx],
            "minWhDia": wh[min_idx],
            "te": sol["te"],
            "tusd": sol["tusd"],
            "fioB": round(sol["fioB"], 2),
            "tarifaKwh": round((sol["te"] + sol["tusd"]) / 1000, 3),
            "resolucao": sol["resolucao"],
            "inicio": sol["inicio"],
            "fim": sol["fim"],
        },
        "infra": {
            "apagoes": {
                "anoCompleto": ano_ref,
                "ultimoMes": ra["ultimo_mes_apurado"],
                "conjuntosAtivos": ra["conjuntos_ativos_total"],
                "conjuntosExclusivos": ra["conjuntos_ativos_exclusivos"],
                "conjuntosAcimaLimite": ra["conjuntos_acima_limite_dec_completo"],
                "decMedioExclusivos": ra["dec_exclusivos_completo"],
                "limiteDecExclusivos": ra["limite_dec_exclusivos_completo"],
                "fecMedioExclusivos": ra["fec_exclusivos_completo"],
                "piorExclusivo": ra["pior_conjunto_exclusivo"],
                "melhorExclusivo": ra["melhor_conjunto_exclusivo"],
                "piorGeral": ra["pior_conjunto_geral"],
                "compensacaoAcumuladaTodosRs": ra["compensacao_acumulada_todos_rs"],
                "compensacaoAnoCompletoTodosRs": ra["compensacao_ano_completo_todos_rs"],
                "decChuvosoMes": cc["dec_medio_mensal_chuvoso_jan_abr"],
                "decBroBroMes": cc["dec_medio_mensal_bro_bro_set_dez"],
                "decTransicaoMes": cc["dec_medio_mensal_transicao_mai_ago"],
                "correlacaoChuva": cc["correlacao_dec_chuva"],
                "piorMes": cc["pior_mes"],
                "melhorMes": cc["melhor_mes"],
                "topExclusivos": top_apagoes_exclusivos[:5],
            },
            "onibus": {
                "paradasOsm": ro["total_paradas_osm"],
                "terminaisOsm": ro["total_terminais_osm"],
                "rotasOsm": ro["rotas_osm_mapeadas"],
                "abrigoSimPct": ro["abrigo_sim_pct"],
                "semAbrigoRegistradoPct": ro["sem_abrigo_registrado_pct"],
                "bairrosSemParadaOsm": ro["bairros_sem_parada_osm"],
                "pontoOnibusIbgePct": ro["ponto_onibus_ibge_pct"],
                "bairrosCriticosSol": ro["bairros_exposicao_critica"],
                "populacaoCriticaSol": ro["populacao_exposicao_critica"],
                "piorBairroSol": ro["pior_bairro"],
                "piorScoreSol": ro["pior_bairro_score"],
                "topEsperaSol": top_espera_sol[:5],
            },
        },
        "ambiente": {
            "ilhasCalor": {
                "bairrosElegiveis": ri["bairros_elegiveis"],
                "medianaC": ri["mediana_teresina_c"],
                "amplitudeTotalC": ri["amplitude_total_c"],
                "amplitudeElegivelC": ri["amplitude_elegivel_c"],
                "indiceFornoMedio": ri["indice_forno_medio_ponderado"],
                "maisCriticoForno": ri["mais_critico_forno"],
                "maisAmenoForno": ri["mais_ameno_forno"],
                "maisQuenteElegivel": ri["mais_quente_elegivel"],
                "maisAmenoElegivel": ri["mais_ameno_elegivel"],
                "maiorRiscoDuplo": ri["maior_risco_duplo"],
                "broBroDiasAcima36": ri["bro_bro_dias_acima_36"],
                "topForno": top_forno[:5],
                "topRiscoDuplo": top_risco_duplo,
            },
            "queimadas": {
                "periodo": queim["periodo_focos"],
                "ultimaData": queim["ultima_data_foco"],
                "totalSerie": rq["total_focos_serie"],
                "teresinaSerie": rq["focos_teresina_serie"],
                "timonSerie": rq["focos_timon_serie"],
                "entornoSerie": rq["focos_entorno_serie"],
                "pctBroBro": rq["pct_focos_bro_bro"],
                "pctForaTeresina": rq["pct_focos_fora_teresina"],
                "ultimoAnoCompleto": rq["ultimo_ano_completo"],
                "anoMaisRecente": rq["ano_mais_recente"],
                "picoMes": rq["pico_mes"],
                "ventoBroOrigem": rq["vento_predominante_bro"],
                "ventoBroEmpurraPara": rq["vento_bro_empurra_para"],
                "ventoBroVelMediaKmh": rq["vento_bro_vel_media_kmh"],
                "zonaMaisExposta": rq["zona_mais_exposta_direcional"],
            },
            "mapbiomas": {
                "colecao": mb["colecao"],
                "periodo": mb["periodo"],
                "anosTotal": mb["anos_total"],
                "urbanaInicioHa": rm["urbana_inicio_ha"],
                "urbanaFimHa": rm["urbana_fim_ha"],
                "urbanaInicioPct": rm["urbana_inicio_pct"],
                "urbanaFimPct": rm["urbana_fim_pct"],
                "urbanaDeltaHa": rm["urbana_delta_ha"],
                "urbanaFator": rm["urbana_fator"],
                "urbanaCamposFutebol": rm["urbana_campos_futebol"],
                "vegetacaoInicioHa": rm["vegetacao_inicio_ha"],
                "vegetacaoFimHa": rm["vegetacao_fim_ha"],
                "vegetacaoDeltaHa": rm["vegetacao_delta_ha"],
                "vegetacaoDeltaPct": rm["vegetacao_delta_pct"],
                "vegetacaoCamposPerdidos": rm["vegetacao_campos_futebol_perdidos"],
                "aguaInicioHa": rm["agua_inicio_ha"],
                "aguaFimHa": rm["agua_fim_ha"],
                "aguaDeltaHa": rm["agua_delta_ha"],
                "agroInicioHa": rm["agropecuaria_inicio_ha"],
                "agroFimHa": rm["agropecuaria_fim_ha"],
                "picoExpansaoUrbana": rm["pico_expansao_urbana_anual"],
            },
        },
        "inflacao": {
            "ultimaRef": ultima_ref,
            "br": reg("BR"),
            "regioes": {
                "BR": reg("BR"),
                "FOR": reg("FOR"),
                "SLZ": reg("SLZ"),
                "REC": reg("REC"),
            },
            "gruposAlta": grupos_alta,
            "gruposQueda": grupos_queda,
            "cestaBasica": {
                "mes": cesta_last["mes"],
                "valor": cesta_last["valor"],
                "anteriorValor": cesta_prev["valor"] if cesta_prev else None,
                "varMesPct": cesta_var_mes,
                "pctSalarioMin": cesta_last["pctSalarioMin"],
                "horasTrabalho": cesta_last["horasTrabalho"],
            },
            "sinapiPi": {
                "mes": sinapi_last["mes"],
                "custoComDeson": sinapi_last["custoComDeson"],
                "varMesComDeson": sinapi_last["varMesComDeson"],
            },
        },
    }


def build_status() -> dict:
    """Consolida manifest.json de 01, 02, 03, 04 e 07 em um catálogo normalizado para /status."""
    m01 = load(D01 / "manifest.json")
    m02 = load(D02 / "manifest.json")
    m03 = load(D03 / "manifest.json")
    m04 = load(D04 / "manifest.json")
    m07 = load(D07 / "manifest.json")

    gas02 = load(D02 / "gasolina.json")
    voos02 = load(D02 / "voos.json")
    hier07 = load(D07 / "inflacao" / "hierarquia.json")
    th07 = load(D07 / "inflacao" / "teresina.json")

    especiais = []

    # 01 — Bairros e Clima
    ds01 = []
    pipe_map_01 = {
        "ibge_censo_2022": "01-bairros-e-clima/pipelines/fetch_ibge_teresina.py",
        "infodengue_teresina": "01-bairros-e-clima/pipelines/fetch_infodengue.py",
        "landsat_calor_teresina": "01-bairros-e-clima/pipelines/fetch_landsat_heat.py",
        "ibge_qualidade_vida": "01-bairros-e-clima/pipelines/fetch_ibge_qualidade_vida.py",
    }
    for key, item in m01.get("datasets", {}).items():
        pipe = pipe_map_01.get(key, "01-bairros-e-clima/pipelines/sync_all.py")
        ds01.append(
            {
                "id": key,
                "title": item.get("title", key),
                "source": item.get("source", ""),
                "status": item.get("status", "real"),
                "records": item.get("records"),
                "period": None,
                "notes": item.get("notes", ""),
                "limitations": "Temperatura Landsat 9 é de superfície (solo/telhado), não do ar; Santa Rosa e Redonda ficam fora do ranking IQV por amostra < 50 domicílios.",
                "pipelinePath": pipe,
                "pipelineUrl": GITHUB_BLOB + pipe,
                "updatedAt": item.get("updated_at") or m01.get("updated_at"),
            }
        )
    especiais.append(
        {
            "codigo": "01",
            "titulo": "Teresina por Dentro — Bairros & Clima",
            "rota": "/01",
            "manifestUrl": "/data/manifest.json",
            "updatedAt": m01.get("updated_at"),
            "cadencia": "Semanal (InfoDengue/Open-Meteo) · Estático Censo 2022 / Landsat 9",
            "datasets": ds01,
        }
    )

    # 02 — Bolso Teresina
    gas_total_obs = sum(len(w.get("postos", [])) for w in gas02)
    especiais.append(
        {
            "codigo": "02",
            "titulo": "Quanto Custa, Teresina? — Bolso",
            "rota": "/bolso",
            "manifestUrl": "/bolso/data/manifest.json",
            "updatedAt": m02.get("atualizado"),
            "cadencia": "Semanal (ANP) · Mensal (ANAC VRA) · Anual (ANEEL/INPE)",
            "datasets": [
                {
                    "id": "anp_gasolina",
                    "title": "Radar da Gasolina — ANP Série Histórica + LPC Semanal",
                    "source": "ANP (Levantamento de Preços de Combustíveis)",
                    "status": "real",
                    "records": gas_total_obs,
                    "period": m02["gasolina"].get("periodo"),
                    "notes": f"{len(gas02)} semanas apuradas em Teresina ({gas_total_obs} observações de preços por CNPJ).",
                    "limitations": m02["gasolina"].get("limites", ""),
                    "pipelinePath": "02-bolso-teresina/pipelines/sync_all.py",
                    "pipelineUrl": GITHUB_BLOB + "02-bolso-teresina/pipelines/sync_all.py",
                    "updatedAt": m02.get("atualizado"),
                },
                {
                    "id": "anac_voos_sbte",
                    "title": "Pontualidade de Voos — Aeroporto Petrônio Portella (SBTE)",
                    "source": "ANAC — Voo Regular Ativo (VRA)",
                    "status": "real",
                    "records": len(voos02),
                    "period": m02["voos"].get("periodo"),
                    "notes": f"{len(voos02)} movimentos previstos (partidas e chegadas, Linha N) em 12 meses.",
                    "limitations": m02["voos"].get("limites", ""),
                    "pipelinePath": "02-bolso-teresina/pipelines/anac.py",
                    "pipelineUrl": GITHUB_BLOB + "02-bolso-teresina/pipelines/anac.py",
                    "updatedAt": m02.get("atualizado"),
                },
                {
                    "id": "inpe_aneel_solar",
                    "title": "Simulador de Energia Solar B1 — Equatorial PI",
                    "source": "INPE Atlas Solar 2017 + ANEEL Tarifas Homologadas (B1 Convencional)",
                    "status": "real",
                    "records": 12,
                    "period": m02["solar"].get("periodo"),
                    "notes": m02["solar"].get("cobertura", ""),
                    "limitations": m02["solar"].get("limites", ""),
                    "pipelinePath": "02-bolso-teresina/pipelines/sync_all.py",
                    "pipelineUrl": GITHUB_BLOB + "02-bolso-teresina/pipelines/sync_all.py",
                    "updatedAt": m02.get("atualizado"),
                },
            ],
        }
    )

    # 03 — Infra (Energia & Ônibus)
    ds03 = []
    for key, item in m03.get("datasets", {}).items():
        pipe = item.get("pipeline", "03-energia-e-onibus/pipelines/sync_all.py")
        ds03.append(
            {
                "id": key,
                "title": item.get("title", key),
                "source": item.get("source", ""),
                "status": item.get("status", "real"),
                "records": item.get("records"),
                "period": item.get("period"),
                "notes": item.get("notes", ""),
                "limitations": item.get("limitations", ""),
                "pipelinePath": pipe,
                "pipelineUrl": GITHUB_BLOB + pipe,
                "updatedAt": item.get("updated_at") or m03.get("updated_at"),
            }
        )
    especiais.append(
        {
            "codigo": "03",
            "titulo": "Luz e Linha — Energia & Mobilidade Urbana",
            "rota": "/infra",
            "manifestUrl": "/infra/data/manifest.json",
            "updatedAt": m03.get("updated_at"),
            "cadencia": "Mensal (ANEEL DEC/FEC + OpenStreetMap Overpass)",
            "datasets": ds03,
        }
    )

    # 04 — Ambiente (Calor, Queimadas & 40 Anos)
    ds04 = []
    for key, item in m04.get("datasets", {}).items():
        pipe = item.get("pipeline", "04-calor-queimadas-40anos/pipelines/sync_all.py")
        ds04.append(
            {
                "id": key,
                "title": item.get("title", key),
                "source": item.get("source", ""),
                "status": item.get("status", "real"),
                "records": item.get("records"),
                "period": item.get("period"),
                "notes": item.get("notes", ""),
                "limitations": item.get("limitations", ""),
                "pipelinePath": pipe,
                "pipelineUrl": GITHUB_BLOB + pipe,
                "updatedAt": item.get("updated_at") or m04.get("updated_at"),
            }
        )
    especiais.append(
        {
            "codigo": "04",
            "titulo": "Teresina em 40 Verões — Calor, Queimadas & Memória Urbana",
            "rota": "/ambiente",
            "manifestUrl": "/ambiente/data/manifest.json",
            "updatedAt": m04.get("updated_at"),
            "cadencia": "Semanal (INPE Queimadas + Open-Meteo Vento) · Anual (MapBiomas)",
            "datasets": ds04,
        }
    )

    # 07 — Inflação e Preços
    inf = m07["inflacao"]
    cov = inf["cobertura"]
    cepro_disp = bool(th07.get("ceproIpc", {}).get("disponivel"))
    especiais.append(
        {
            "codigo": "07",
            "titulo": "Termômetro da Inflação & Custo de Vida",
            "rota": "/inflacao",
            "manifestUrl": "/inflacao/data/manifest.json",
            "updatedAt": m07.get("atualizado"),
            "cadencia": "Mensal (dia 15 — IBGE SIDRA, BCB SGS, DIEESE, SINAPI-PI) · Semanal (ANP)",
            "datasets": [
                {
                    "id": "ibge_ipca_sidra",
                    "title": "Explorer IPCA Brasil & Comparativo Regional (SIDRA 1737/1419/7060)",
                    "source": "IBGE SIDRA (IPCA Brasil, Fortaleza, São Luís e Recife)",
                    "status": "real",
                    "records": len(hier07.get("nos", [])),
                    "period": inf.get("periodo"),
                    "notes": f"{len(hier07.get('nos', []))} nós hierárquicos do IPCA (POF 2017–2018) e série histórica desde 1979.",
                    "limitations": cov["ibge"].get("limites", ""),
                    "pipelinePath": "07-inflacao-e-precos/pipelines/inflacao.py",
                    "pipelineUrl": GITHUB_BLOB + "07-inflacao-e-precos/pipelines/inflacao.py",
                    "updatedAt": m07.get("atualizado"),
                },
                {
                    "id": "bcb_sgs_macro",
                    "title": "Índices Macro (IPCA, INPC, IGP-M e IPCA-15)",
                    "source": "Banco Central do Brasil (SGS 433, 188, 189 e 4449)",
                    "status": "real",
                    "records": 4,
                    "period": cov["sgs"]["433"].get("periodo"),
                    "notes": "4 séries oficiais do SGS em vigência mensal contínua.",
                    "limitations": "O acumulado 12m do SGS encadeia as taxas mensais publicadas.",
                    "pipelinePath": "07-inflacao-e-precos/pipelines/inflacao.py",
                    "pipelineUrl": GITHUB_BLOB + "07-inflacao-e-precos/pipelines/inflacao.py",
                    "updatedAt": m07.get("atualizado"),
                },
                {
                    "id": "dieese_sinapi_local",
                    "title": "Teresina na Prática — Cesta Básica DIEESE, SINAPI-PI e ANP",
                    "source": "DIEESE/Conab + IBGE SINAPI-PI + ANP LPC",
                    "status": "real",
                    "records": len(th07["dieeseCesta"]["series"]) + len(th07["sinapiPi"]["series"]),
                    "period": cov["local"]["dieeseCesta"].get("periodo"),
                    "notes": f"Cesta Básica Teresina ({len(th07['dieeseCesta']['series'])} meses), SINAPI-PI ({len(th07['sinapiPi']['series'])} meses) e etanol/diesel/GLP ANP.",
                    "limitations": cov["local"]["dieeseCesta"].get("limites", ""),
                    "pipelinePath": "07-inflacao-e-precos/pipelines/inflacao.py",
                    "pipelineUrl": GITHUB_BLOB + "07-inflacao-e-precos/pipelines/inflacao.py",
                    "updatedAt": m07.get("atualizado"),
                },
                {
                    "id": "cepro_ipc_teresina",
                    "title": "IPC Municipal de Teresina (CEPRO-PI)",
                    "source": "Fundação CEPRO-PI",
                    "status": "real" if cepro_disp else "parcial",
                    "records": 0,
                    "period": None,
                    "notes": "Status documentado com transparência: sem API ou planilha aberta mensal validável da série histórica do IPC de Teresina.",
                    "limitations": cov["local"]["ceproIpc"].get("limites", ""),
                    "pipelinePath": "07-inflacao-e-precos/pipelines/inflacao.py",
                    "pipelineUrl": GITHUB_BLOB + "07-inflacao-e-precos/pipelines/inflacao.py",
                    "updatedAt": m07.get("atualizado"),
                },
            ],
        }
    )

    all_ds = [d for e in especiais for d in e["datasets"]]
    return {
        "geradoEm": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "resumo": {
            "especiaisNoAr": len(especiais),
            "totalDatasets": len(all_ds),
            "datasetsReais": sum(1 for d in all_ds if d["status"] == "real"),
            "datasetsParciais": sum(1 for d in all_ds if d["status"] == "parcial"),
            "datasetsDemo": sum(1 for d in all_ds if d["status"] == "demo"),
            "totalRegistros": sum(int(d["records"] or 0) for d in all_ds),
        },
        "especiais": especiais,
    }


def main() -> None:
    resumo = build_resumo()
    OUT_RESUMO.write_text(json.dumps(resumo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {OUT_RESUMO} ({OUT_RESUMO.stat().st_size} bytes)")

    status = build_status()
    OUT_STATUS.write_text(json.dumps(status, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {OUT_STATUS} ({OUT_STATUS.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
