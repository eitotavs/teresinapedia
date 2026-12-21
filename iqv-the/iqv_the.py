#!/usr/bin/env python3
"""IQV-THE v1.0 — Implementação oficial standalone em Python (zero dependências externas).

Índice de Qualidade de Vida Intraurbana de Teresina (PI · IBGE 2211001).
Protocolo estatístico: Manual OCDE/JRC (2008) + equidade intraurbana (IQVU-BH) + média geométrica (IDH).

Uso como CLI:
    python iqv_the.py --verify
    python iqv_the.py --top 10
    python iqv_the.py --bottom 10
    python iqv_the.py --zona Leste
    python iqv_the.py --bairro "Jóquei"
    python iqv_the.py --bairro "Angelim" --set esgoto_rede_pct=85 --set arborizacao_5plus_pct=45
    python iqv_the.py --input minha_cidade.csv --output resultado.csv

Uso como biblioteca Python:
    from iqv_the import calcular_iqv

    resultado = calcular_iqv({
        "domicilios": 2500,
        "esgoto_rede_pct": 85.0,
        "esgoto_adequado_pct": 95.0,
        "agua_rede_pct": 98.0,
        "lixo_coletado_pct": 99.0,
        "banheiro_exclusivo_pct": 99.5,
        "media_moradores": 2.9,
        "temp_superficie_c": 44.5,
        "arborizacao_5plus_pct": 40.0,
        "arborizacao_pct": 75.0,
        "obstaculo_calcada_pct": 55.0,
        "rampa_pct": 35.0,
        "calcada_pct": 95.0,
        "bueiro_pct": 45.0,
        "asfalto_pct": 98.0,
        "iluminacao_pct": 99.5,
        "ponto_onibus_pct": 14.0,
        "ciclovia_pct": 6.0,
        "alfabetizacao_pct": 96.0,
        "alfabetizacao_resp_pct": 95.0,
    })
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import re
import sys
import unicodedata
from collections.abc import Iterable
from pathlib import Path
from typing import Any, TextIO

IQV_VERSION = "1.0"
MIN_DOMICILIOS_ELEGIVEL = 50
GEOM_FLOOR = 1.0

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DATA_JSON = BASE_DIR / "dados" / "iqv_the_v1_bairros.json"
DEFAULT_DATA_CSV = BASE_DIR / "dados" / "iqv_the_v1_bairros.csv"
DEFAULT_ZONAS_CSV = BASE_DIR / "dados" / "iqv_the_v1_zonas.csv"
CENSO_SOURCE_JSON = BASE_DIR.parent / "01-bairros-e-clima" / "public" / "data" / "ibge_censo_2022.json"

PILAR_PESOS = {
    "pilar_saneamento": 0.30,
    "pilar_clima_verde": 0.25,
    "pilar_caminhabilidade": 0.15,
    "pilar_infra": 0.15,
    "pilar_educacao": 0.15,
}

INDICATOR_FIELDS = [
    "esgoto_rede_pct",
    "esgoto_adequado_pct",
    "agua_rede_pct",
    "lixo_coletado_pct",
    "banheiro_exclusivo_pct",
    "media_moradores",
    "temp_superficie_c",
    "arborizacao_5plus_pct",
    "arborizacao_pct",
    "obstaculo_calcada_pct",
    "calcada_livre_pct",
    "rampa_pct",
    "calcada_pct",
    "bueiro_pct",
    "asfalto_pct",
    "iluminacao_pct",
    "ponto_onibus_pct",
    "ciclovia_pct",
    "alfabetizacao_pct",
    "alfabetizacao_resp_pct",
]

CSV_COLUMNS = [
    "id",
    "nome",
    "zona",
    "populacao",
    "domicilios",
    "iqv_versao",
    "iqv_elegivel",
    "iqv_motivo_inelegivel",
    "iqv_cobertura_parcial",
    "rank_indice_geral",
    "rank_indice_zona",
    "qualidade_vida",
    "iqv_faixa",
    "pilar_saneamento",
    "pilar_clima_verde",
    "pilar_caminhabilidade",
    "pilar_infra",
    "pilar_educacao",
    "esgoto_rede_pct",
    "esgoto_adequado_pct",
    "agua_rede_pct",
    "lixo_coletado_pct",
    "banheiro_exclusivo_pct",
    "media_moradores",
    "temp_superficie_c",
    "conforto_termico_score",
    "arborizacao_5plus_pct",
    "arborizacao_pct",
    "obstaculo_calcada_pct",
    "calcada_livre_pct",
    "rampa_pct",
    "calcada_pct",
    "bueiro_pct",
    "asfalto_pct",
    "iluminacao_pct",
    "ponto_onibus_pct",
    "ciclovia_pct",
    "alfabetizacao_pct",
    "alfabetizacao_resp_pct",
]


def _to_float(val: Any) -> float | None:
    """Converte entrada numérica preservando vazios e sigilo IBGE (X, .., ..., -) como None."""
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return None if math.isnan(val) or math.isinf(val) else float(val)
    s = str(val).strip()
    if s in ("", "-", "X", "x", "..", "...", "null", "None", "NA", "N/A", "nan"):
        return None
    try:
        return float(s.replace(",", "."))
    except ValueError:
        return None


def norm_pos(val: float | None, low: float, high: float) -> float | None:
    """Normalização linear crescente com balizas fixas [low, high] -> [0, 100]."""
    if val is None or high <= low:
        return None
    score = ((val - low) / (high - low)) * 100.0
    return max(0.0, min(100.0, score))


def norm_neg(val: float | None, low: float, high: float) -> float | None:
    """Normalização linear decrescente (quanto menor, melhor) [low, high] -> [100, 0]."""
    if val is None or high <= low:
        return None
    score = ((high - val) / (high - low)) * 100.0
    return max(0.0, min(100.0, score))


def weighted_arith(pairs: list[tuple[float | None, float]]) -> float | None:
    """Média aritmética ponderada intra-pilar com reponderação proporcional em ausências."""
    clean = [(v, w) for v, w in pairs if v is not None]
    if not clean:
        return None
    tot_w = sum(w for _, w in clean)
    if tot_w <= 0:
        return None
    return sum(v * w for v, w in clean) / tot_w


def weighted_geom(
    pairs: list[tuple[float | None, float]],
    floor: float = GEOM_FLOOR,
) -> float | None:
    """Média geométrica ponderada inter-pilares (exige os 5 pilares preenchidos)."""
    if any(v is None for v, _ in pairs):
        return None
    tot_w = sum(w for _, w in pairs)
    if tot_w <= 0:
        return None
    log_sum = sum((w / tot_w) * math.log(max(floor, float(v))) for v, w in pairs)
    return math.exp(log_sum)


def classificar_faixa(score: float | None) -> str | None:
    """Classifica o IQV-THE v1.0 nas 4 faixas interpretativas oficiais."""
    if score is None:
        return None
    if score >= 65.0:
        return "Alto"
    if score >= 55.0:
        return "Médio-Alto"
    if score >= 45.0:
        return "Médio-Baixo"
    return "Crítico"


def calcular_iqv(
    registro: dict[str, Any],
    min_domicilios: int = MIN_DOMICILIOS_ELEGIVEL,
) -> dict[str, Any]:
    """Calcula os 5 pilares e o índice composto IQV-THE v1.0 para uma unidade territorial."""
    dom_val = _to_float(registro.get("domicilios"))
    if dom_val is None:
        dom_val = _to_float(registro.get("domicilios_entorno"))
    dom = int(round(dom_val)) if dom_val is not None else None

    esg_rede = _to_float(registro.get("esgoto_rede_pct"))
    esg_adeq = _to_float(registro.get("esgoto_adequado_pct"))
    agua = _to_float(registro.get("agua_rede_pct"))
    lixo = _to_float(registro.get("lixo_coletado_pct"))
    banheiro = _to_float(registro.get("banheiro_exclusivo_pct"))
    media_mor = _to_float(registro.get("media_moradores"))

    temp_c = _to_float(registro.get("temp_superficie_c"))
    arb_5plus = _to_float(registro.get("arborizacao_5plus_pct"))
    arb_1plus = _to_float(registro.get("arborizacao_pct"))

    obst = _to_float(registro.get("obstaculo_calcada_pct"))
    calcada_livre = _to_float(registro.get("calcada_livre_pct"))
    if calcada_livre is None and obst is not None:
        calcada_livre = round(max(0.0, 100.0 - obst), 2)
    rampa = _to_float(registro.get("rampa_pct"))
    calcada = _to_float(registro.get("calcada_pct"))

    bueiro = _to_float(registro.get("bueiro_pct"))
    asfalto = _to_float(registro.get("asfalto_pct"))
    iluminacao = _to_float(registro.get("iluminacao_pct"))
    onibus = _to_float(registro.get("ponto_onibus_pct"))
    ciclovia = _to_float(registro.get("ciclovia_pct"))

    alfab = _to_float(registro.get("alfabetizacao_pct"))
    alfab_resp = _to_float(registro.get("alfabetizacao_resp_pct"))

    # P1. Saneamento & Saúde Ambiental (30%)
    esgoto_escalonado = (
        0.65 * esg_rede + 0.35 * esg_adeq
        if (esg_rede is not None and esg_adeq is not None)
        else esg_rede
    )
    conforto_hab = norm_neg(media_mor, 2.5, 4.5)
    p1_raw = weighted_arith(
        [
            (esgoto_escalonado, 0.45),
            (agua, 0.20),
            (lixo, 0.15),
            (banheiro, 0.10),
            (conforto_hab, 0.10),
        ]
    )

    # P2. Clima & Conforto Térmico — B-R-O Bró (25%)
    conforto_termico_raw = norm_neg(temp_c, 38.0, 52.0)
    p2_raw = weighted_arith(
        [
            (conforto_termico_raw, 0.50),
            (arb_5plus, 0.30),
            (arb_1plus, 0.20),
        ]
    )
    clima_parcial = temp_c is None and p2_raw is not None

    # P3. Acessibilidade & Caminhabilidade (15%)
    p3_raw = weighted_arith(
        [
            (calcada_livre, 0.45),
            (rampa, 0.35),
            (calcada, 0.20),
        ]
    )

    # P4. Infraestrutura & Mobilidade Urbana (15%)
    p4_raw = weighted_arith(
        [
            (bueiro, 0.35),
            (asfalto, 0.25),
            (iluminacao, 0.15),
            (norm_pos(onibus, 0.0, 25.0), 0.15),
            (norm_pos(ciclovia, 0.0, 15.0), 0.10),
        ]
    )

    # P5. Educação & Capital Humano (15%)
    p5_raw = weighted_arith(
        [
            (norm_pos(alfab, 75.0, 100.0), 0.50),
            (norm_pos(alfab_resp, 75.0, 100.0), 0.50),
        ]
    )

    # Elegibilidade
    motivos: list[str] = []
    if dom is not None and dom < min_domicilios:
        motivos.append(f"Amostra insuficiente ({dom} domicílios; mínimo {min_domicilios})")
    if any(p is None for p in (p1_raw, p2_raw, p3_raw, p4_raw, p5_raw)):
        motivos.append("Sigilo estatístico IBGE em variáveis censitárias")

    elegivel = len(motivos) == 0
    motivo = " · ".join(motivos) if motivos else None

    if elegivel:
        iqv_raw = weighted_geom(
            [
                (p1_raw, PILAR_PESOS["pilar_saneamento"]),
                (p2_raw, PILAR_PESOS["pilar_clima_verde"]),
                (p3_raw, PILAR_PESOS["pilar_caminhabilidade"]),
                (p4_raw, PILAR_PESOS["pilar_infra"]),
                (p5_raw, PILAR_PESOS["pilar_educacao"]),
            ]
        )
        iqv = round(iqv_raw, 1) if iqv_raw is not None else None
    else:
        iqv = None

    return {
        "iqv_versao": IQV_VERSION,
        "iqv_elegivel": elegivel,
        "iqv_motivo_inelegivel": motivo,
        "iqv_cobertura_parcial": bool(elegivel and clima_parcial),
        "calcada_livre_pct": calcada_livre,
        "conforto_termico_score": round(conforto_termico_raw, 1) if conforto_termico_raw is not None else None,
        "pilar_saneamento": round(p1_raw, 1) if p1_raw is not None else None,
        "pilar_clima_verde": round(p2_raw, 1) if p2_raw is not None else None,
        "pilar_caminhabilidade": round(p3_raw, 1) if p3_raw is not None else None,
        "pilar_infra": round(p4_raw, 1) if p4_raw is not None else None,
        "pilar_educacao": round(p5_raw, 1) if p5_raw is not None else None,
        "qualidade_vida": iqv,
        "iqv_faixa": classificar_faixa(iqv),
    }


def pop_weighted_mean(items: list[dict[str, Any]], key: str) -> float | None:
    pairs = [
        (it.get(key), _to_float(it.get("populacao")) or 0.0)
        for it in items
        if it.get(key) is not None and (_to_float(it.get("populacao")) or 0.0) > 0
    ]
    if not pairs:
        return None
    tot_pop = sum(pop for _, pop in pairs)
    if tot_pop <= 0:
        return None
    return round(sum(float(v) * pop for v, pop in pairs) / tot_pop, 1)


def calcular_dataset(
    registros: list[dict[str, Any]],
    min_domicilios: int = MIN_DOMICILIOS_ELEGIVEL,
) -> list[dict[str, Any]]:
    """Calcula o IQV-THE v1.0 e o ranking competitivo para uma lista de bairros/territórios."""
    out: list[dict[str, Any]] = []
    for row in registros:
        merged = dict(row)
        merged.update(calcular_iqv(row, min_domicilios=min_domicilios))
        out.append(merged)

    elegiveis = [r for r in out if r["iqv_elegivel"]]
    inelegiveis = [r for r in out if not r["iqv_elegivel"]]

    ranked = sorted(
        elegiveis,
        key=lambda x: (
            x["qualidade_vida"] if x["qualidade_vida"] is not None else -1.0,
            _to_float(x.get("populacao")) or 0.0,
        ),
        reverse=True,
    )
    z_rank: dict[str, int] = {}
    for idx, r in enumerate(ranked, start=1):
        r["rank_indice_geral"] = idx
        zona = str(r.get("zona") or "").strip()
        if zona:
            z_rank[zona] = z_rank.get(zona, 0) + 1
            r["rank_indice_zona"] = z_rank[zona]
        else:
            r["rank_indice_zona"] = None

    for r in inelegiveis:
        r["rank_indice_geral"] = None
        r["rank_indice_zona"] = None

    return out


def _normalize_text(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch)).lower().strip()


_DECIMAL_LITERAL = re.compile(r"[+-]?(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)(?:[eE][+-]?[0-9]+)?")


def _spreadsheet_cell(value: Any) -> Any:
    if value is None:
        return ""
    if not isinstance(value, str):
        return value

    # Check the first meaningful character without changing the exported text.
    for char in unicodedata.normalize("NFKC", value):
        if char in "\t\r\n":
            return "'" + value
        if char.isspace() or unicodedata.category(char) in ("Cc", "Cf"):
            continue
        if char in "=+-@−" and not _DECIMAL_LITERAL.fullmatch(value.strip(" ")):
            return "'" + value
        break
    return value


def _write_spreadsheet_csv(
    stream: TextIO, columns: list[str], rows: Iterable[dict[str, Any]]
) -> None:
    writer = csv.writer(stream, quoting=csv.QUOTE_NONNUMERIC)
    writer.writerow(_spreadsheet_cell(column) for column in columns)
    for row in rows:
        writer.writerow(_spreadsheet_cell(row.get(column)) for column in columns)


def export_from_censo(source_path: Path = CENSO_SOURCE_JSON) -> None:
    """Exporta datasets limpos (CSV + JSON) para iqv-the/dados/ a partir de ibge_censo_2022.json."""
    if not source_path.exists():
        raise FileNotFoundError(f"Arquivo fonte não encontrado: {source_path}")

    censo = json.loads(source_path.read_text(encoding="utf-8"))
    dados_dir = BASE_DIR / "dados"
    dados_dir.mkdir(parents=True, exist_ok=True)

    bairros_clean: list[dict[str, Any]] = []
    for b in censo["bairros"]:
        row = {col: b.get(col) for col in CSV_COLUMNS}
        bairros_clean.append(row)

    # Ordenar por ranking (elegíveis #1..#121 e inelegíveis ao final por nome)
    bairros_clean.sort(
        key=lambda r: (
            0 if r["iqv_elegivel"] else 1,
            r["rank_indice_geral"] if r["rank_indice_geral"] is not None else 9999,
            str(r["nome"] or ""),
        )
    )

    # 1. CSV de bairros (UTF-8 com BOM para abrir acentos direto no Excel/Windows e Pandas)
    with DEFAULT_DATA_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        _write_spreadsheet_csv(f, CSV_COLUMNS, bairros_clean)

    # 2. CSV de zonas + município
    zonas_cols = [
        "escopo",
        "bairros_total",
        "bairros_elegiveis",
        "populacao",
        "qualidade_vida",
        "iqv_faixa",
        "pilar_saneamento",
        "pilar_clima_verde",
        "pilar_caminhabilidade",
        "pilar_infra",
        "pilar_educacao",
        "esgoto_rede_pct",
        "agua_rede_pct",
        "lixo_coletado_pct",
        "alfabetizacao_pct",
        "temp_superficie_c",
    ]
    zonas_rows: list[dict[str, Any]] = []
    for z in sorted(censo["zonas"], key=lambda x: x.get("qualidade_vida") or 0, reverse=True):
        zonas_rows.append(
            {
                "escopo": z["zona"],
                "bairros_total": z["bairros_count"],
                "bairros_elegiveis": z.get("bairros_elegiveis_count"),
                "populacao": z["populacao"],
                "qualidade_vida": z["qualidade_vida"],
                "iqv_faixa": z["iqv_faixa"],
                "pilar_saneamento": z["pilar_saneamento"],
                "pilar_clima_verde": z["pilar_clima_verde"],
                "pilar_caminhabilidade": z["pilar_caminhabilidade"],
                "pilar_infra": z["pilar_infra"],
                "pilar_educacao": z["pilar_educacao"],
                "esgoto_rede_pct": z.get("esgoto_rede_pct"),
                "agua_rede_pct": z.get("agua_rede_pct"),
                "lixo_coletado_pct": z.get("lixo_coletado_pct"),
                "alfabetizacao_pct": z.get("alfabetizacao_pct"),
                "temp_superficie_c": z.get("temp_superficie_c"),
            }
        )
    m = censo["municipio"]
    zonas_rows.append(
        {
            "escopo": "Teresina (Total Elegível Pond.)",
            "bairros_total": len(censo["bairros"]),
            "bairros_elegiveis": m.get("bairros_elegiveis_count"),
            "populacao": sum(b["populacao"] for b in bairros_clean if b["iqv_elegivel"]),
            "qualidade_vida": m["qualidade_vida"],
            "iqv_faixa": m["iqv_faixa"],
            "pilar_saneamento": m["pilar_saneamento"],
            "pilar_clima_verde": m["pilar_clima_verde"],
            "pilar_caminhabilidade": m["pilar_caminhabilidade"],
            "pilar_infra": m["pilar_infra"],
            "pilar_educacao": m["pilar_educacao"],
            "esgoto_rede_pct": m.get("esgoto_rede_pct"),
            "agua_rede_pct": m.get("agua_rede_pct"),
            "lixo_coletado_pct": m.get("lixo_coletado_pct"),
            "alfabetizacao_pct": m.get("alfabetizacao_pct"),
            "temp_superficie_c": m.get("temp_superficie_c"),
        }
    )

    with DEFAULT_ZONAS_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        _write_spreadsheet_csv(f, zonas_cols, zonas_rows)

    # 3. JSON estruturado
    payload = {
        "indice": "IQV-THE",
        "versao": IQV_VERSION,
        "protocolo": "OCDE/JRC (2008) + IQVU-BH + Média Geométrica (IDH)",
        "municipio": "Teresina - PI",
        "ibge_code": "2211001",
        "updated_at": censo.get("updated_at"),
        "fontes": [
            "IBGE Censo Demográfico 2022 (Tabelas 9923, 9922, 10171 + Agregados por Bairro: Domicílios Parte 2 e Alfabetização)",
            "NASA/USGS Landsat 9 Collection 2 Level-2 (ST_B10 / lwir11, 10/09/2025, 0% nuvens, Planetary Computer STAC)",
        ],
        "pesos_pilares": PILAR_PESOS,
        "elegibilidade": {
            "min_domicilios": MIN_DOMICILIOS_ELEGIVEL,
            "pilares_obrigatorios": 5,
            "piso_geometrico": GEOM_FLOOR,
        },
        "resumo_municipal": {
            "bairros_total": len(bairros_clean),
            "bairros_elegiveis": m.get("bairros_elegiveis_count"),
            "bairros_inelegiveis": m.get("bairros_inelegiveis_count"),
            "populacao_municipio": m["populacao"],
            "populacao_elegivel": sum(b["populacao"] for b in bairros_clean if b["iqv_elegivel"]),
            "qualidade_vida": m["qualidade_vida"],
            "iqv_faixa": m["iqv_faixa"],
            "pilar_saneamento": m["pilar_saneamento"],
            "pilar_clima_verde": m["pilar_clima_verde"],
            "pilar_caminhabilidade": m["pilar_caminhabilidade"],
            "pilar_infra": m["pilar_infra"],
            "pilar_educacao": m["pilar_educacao"],
        },
        "zonas": zonas_rows[:-1],
        "bairros": bairros_clean,
    }
    DEFAULT_DATA_JSON.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Exportados com sucesso:")
    print(f"  - {DEFAULT_DATA_CSV} ({len(bairros_clean)} bairros)")
    print(f"  - {DEFAULT_ZONAS_CSV} ({len(zonas_rows)} linhas)")
    print(f"  - {DEFAULT_DATA_JSON}")


def load_official_data(path: Path = DEFAULT_DATA_JSON) -> dict[str, Any]:
    if not path.exists():
        raise FileNotFoundError(
            f"Dataset não encontrado em {path}. Execute 'python iqv_the.py --export-from-censo' ou verifique a pasta dados/."
        )
    return json.loads(path.read_text(encoding="utf-8"))


def verify_official_data(path: Path = DEFAULT_DATA_JSON) -> int:
    """Recalcula todos os 123 bairros, 5 zonas e total municipal e audita divergências."""
    data = load_official_data(path)
    original_bairros = data["bairros"]

    # Recalcular do zero usando apenas os indicadores brutos
    recomputed = calcular_dataset(original_bairros)
    orig_by_id = {b["id"]: b for b in original_bairros}

    checked_fields = (
        "iqv_elegivel",
        "iqv_cobertura_parcial",
        "rank_indice_geral",
        "rank_indice_zona",
        "qualidade_vida",
        "iqv_faixa",
        "pilar_saneamento",
        "pilar_clima_verde",
        "pilar_caminhabilidade",
        "pilar_infra",
        "pilar_educacao",
    )

    mismatches: list[str] = []
    for rec in recomputed:
        orig = orig_by_id[rec["id"]]
        for field in checked_fields:
            if rec.get(field) != orig.get(field):
                mismatches.append(
                    f"Bairro {rec['nome']} ({field}): calculado={rec.get(field)} vs publicado={orig.get(field)}"
                )

    elegiveis = [r for r in recomputed if r["iqv_elegivel"]]
    resumo = data["resumo_municipal"]
    for pk in ("qualidade_vida", *PILAR_PESOS.keys()):
        calc_m = pop_weighted_mean(elegiveis, pk)
        if calc_m != resumo.get(pk):
            mismatches.append(f"Município ({pk}): calculado={calc_m} vs publicado={resumo.get(pk)}")

    for z in data["zonas"]:
        z_eleg = [r for r in elegiveis if r["zona"] == z["escopo"]]
        for pk in ("qualidade_vida", *PILAR_PESOS.keys()):
            calc_z = pop_weighted_mean(z_eleg, pk)
            if calc_z != z.get(pk):
                mismatches.append(
                    f"Zona {z['escopo']} ({pk}): calculado={calc_z} vs publicado={z.get(pk)}"
                )

    if mismatches:
        print(f"[FALHA] {len(mismatches)} divergência(s) encontrada(s):")
        for msg in mismatches[:20]:
            print("  -", msg)
        return 1

    print(f"[OK] Auditoria 100% reproduzida — IQV-THE v{IQV_VERSION}")
    print(f"     Bairros conferidos : {len(recomputed)} ({len(elegiveis)} elegíveis, {len(recomputed) - len(elegiveis)} inelegíveis)")
    print(f"     Média Teresina     : {resumo['qualidade_vida']}/100 ({resumo['iqv_faixa']})")
    print(
        f"     Pilares (pond.)    : P1={resumo['pilar_saneamento']} | P2={resumo['pilar_clima_verde']} | "
        f"P3={resumo['pilar_caminhabilidade']} | P4={resumo['pilar_infra']} | P5={resumo['pilar_educacao']}"
    )
    print("     Divergências       : 0 (precisão exata nos 123 bairros, 5 zonas e total municipal)")
    return 0


def print_table(rows: list[dict[str, Any]], title: str) -> None:
    print(f"\n{title}")
    print("-" * 98)
    print(
        f"{'#':>4}  {'Bairro':<26} {'Zona':<8} {'IQV':>5} {'Faixa':<12} "
        f"{'P1 San':>6} {'P2 Cli':>6} {'P3 Ace':>6} {'P4 Inf':>6} {'P5 Edu':>6}"
    )
    print("-" * 98)
    for r in rows:
        rank = f"#{r['rank_indice_geral']}" if r.get("rank_indice_geral") else "  -"
        iqv = f"{r['qualidade_vida']:.1f}" if r.get("qualidade_vida") is not None else " N/A"
        faixa = r.get("iqv_faixa") or "Inelegível"
        fmt = lambda k: f"{r[k]:6.1f}" if r.get(k) is not None else "   N/A"
        suffix = "*" if r.get("iqv_cobertura_parcial") else ""
        nome = f"{r['nome']}{suffix}"[:26]
        print(
            f"{rank:>4}  {nome:<26} {str(r.get('zona') or '-'):<8} {iqv:>5} {faixa:<12} "
            f"{fmt('pilar_saneamento')} {fmt('pilar_clima_verde')} {fmt('pilar_caminhabilidade')} "
            f"{fmt('pilar_infra')} {fmt('pilar_educacao')}"
        )
    print("-" * 98)


def cmd_bairro(data: dict[str, Any], query: str, overrides: list[str] | None = None) -> int:
    q = _normalize_text(query)
    bairros = data["bairros"]
    exact = [b for b in bairros if _normalize_text(b["nome"]) == q]
    matches = exact or [b for b in bairros if q in _normalize_text(b["nome"])]
    if not matches:
        print(f"Nenhum bairro encontrado para '{query}'.")
        return 1

    b = dict(matches[0])
    print(f"\n=== {b['nome']} ({b['zona']}) — IQV-THE v{IQV_VERSION} ===")
    print(f"População: {b['populacao']:,} hab. | Domicílios: {b['domicilios']:,}".replace(",", "."))
    if b["iqv_elegivel"]:
        print(
            f"Nota oficial: {b['qualidade_vida']}/100 ({b['iqv_faixa']}) | "
            f"Ranking Geral: #{b['rank_indice_geral']}/121 | Zona {b['zona']}: #{b['rank_indice_zona']}"
        )
        if b.get("iqv_cobertura_parcial"):
            print("Aviso: Cobertura parcial no Pilar 2 (sem pixel válido Landsat 9).")
    else:
        print(f"Status: Inelegível ao ranking ({b.get('iqv_motivo_inelegivel')})")

    print(
        f"Pilares: P1 Saneamento={b['pilar_saneamento']} (30%) | "
        f"P2 Clima={b['pilar_clima_verde']} (25%) | "
        f"P3 Acessib.={b['pilar_caminhabilidade']} (15%) | "
        f"P4 Infra={b['pilar_infra']} (15%) | "
        f"P5 Educação={b['pilar_educacao']} (15%)"
    )

    if overrides:
        sim = dict(b)
        applied: list[str] = []
        for item in overrides:
            if "=" not in item:
                print(f"Ignorando --set inválido (use campo=valor): {item}")
                continue
            k, v = item.split("=", 1)
            k = k.strip()
            val = _to_float(v)
            sim[k] = val
            # Se alterar obstaculo_calcada_pct, recalcular calcada_livre_pct automaticamente
            if k == "obstaculo_calcada_pct":
                sim["calcada_livre_pct"] = None
            applied.append(f"{k}={val}")

        res = calcular_iqv(sim)
        delta = (
            round(res["qualidade_vida"] - b["qualidade_vida"], 1)
            if (res["qualidade_vida"] is not None and b["qualidade_vida"] is not None)
            else None
        )
        sinal = f"{delta:+.1f}" if delta is not None else "N/A"
        print("\n--- Simulação de Cenário (--set) ---")
        print("Alterações :", ", ".join(applied))
        print(
            f"Novo IQV   : {res['qualidade_vida']}/100 ({res['iqv_faixa']}) | "
            f"Variação: {sinal} pts"
        )
        print(
            f"Pilares    : P1={res['pilar_saneamento']} | P2={res['pilar_clima_verde']} | "
            f"P3={res['pilar_caminhabilidade']} | P4={res['pilar_infra']} | P5={res['pilar_educacao']}"
        )

    return 0


def cmd_custom_csv(input_path: Path, output_path: Path | None, min_domicilios: int) -> int:
    """Aplica a fórmula oficial do IQV-THE v1.0 a qualquer CSV externo (outra cidade/cenário)."""
    with input_path.open(encoding="utf-8-sig", newline="") as f:
        sample = f.read(4096)
        delimiter = ";" if sample.count(";") > sample.count(",") else ","
        f.seek(0)
        rows = list(csv.DictReader(f, delimiter=delimiter))
    if not rows:
        print("CSV de entrada está vazio.")
        return 1

    results = calcular_dataset(rows, min_domicilios=min_domicilios)

    if output_path is None:
        print_table(results[:20], f"IQV-THE v{IQV_VERSION} aplicado a {input_path.name} ({len(results)} registros)")
        return 0

    fieldnames = list(rows[0].keys())
    extra_cols = [
        "iqv_versao",
        "iqv_elegivel",
        "iqv_motivo_inelegivel",
        "iqv_cobertura_parcial",
        "rank_indice_geral",
        "rank_indice_zona",
        "qualidade_vida",
        "iqv_faixa",
        "pilar_saneamento",
        "pilar_clima_verde",
        "pilar_caminhabilidade",
        "pilar_infra",
        "pilar_educacao",
        "calcada_livre_pct",
        "conforto_termico_score",
    ]
    for col in extra_cols:
        if col not in fieldnames:
            fieldnames.append(col)

    with output_path.open("w", encoding="utf-8-sig", newline="") as f:
        _write_spreadsheet_csv(f, fieldnames, results)

    eleg = sum(1 for r in results if r["iqv_elegivel"])
    print(f"[OK] Calculado IQV-THE v{IQV_VERSION} para {len(results)} registros ({eleg} elegíveis).")
    print(f"     Salvo em: {output_path}")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="IQV-THE v1.0 — Calculadora oficial, auditoria e consulta do Índice de Qualidade de Vida de Teresina."
    )
    parser.add_argument("--verify", action="store_true", help="Recalcula e audita 100%% dos 123 bairros, 5 zonas e total municipal.")
    parser.add_argument("--export-from-censo", action="store_true", help="Regera dados/ a partir de 01-bairros-e-clima/public/data/ibge_censo_2022.json.")
    parser.add_argument("--top", type=int, metavar="N", help="Exibe os N melhores bairros no ranking IQV-THE v1.0.")
    parser.add_argument("--bottom", type=int, metavar="N", help="Exibe os N bairros mais vulneráveis no ranking IQV-THE v1.0.")
    parser.add_argument("--zona", type=str, help="Lista os bairros de uma zona administrativa (Centro, Leste, Norte, Sul, Sudeste).")
    parser.add_argument("--bairro", type=str, help="Exibe a ficha detalhada de um bairro específico.")
    parser.add_argument(
        "--set",
        action="append",
        dest="overrides",
        metavar="CAMPO=VALOR",
        help="Usado com --bairro para simular melhorias (ex.: --set esgoto_rede_pct=85).",
    )
    parser.add_argument("--input", type=Path, help="CSV externo para calcular o IQV-THE v1.0 em outra cidade ou cenário.")
    parser.add_argument("--output", type=Path, help="Arquivo CSV de saída (usado com --input).")
    parser.add_argument(
        "--min-domicilios",
        type=int,
        default=MIN_DOMICILIOS_ELEGIVEL,
        help=f"Mínimo de domicílios para elegibilidade (padrão: {MIN_DOMICILIOS_ELEGIVEL}).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.export_from_censo:
        export_from_censo()
        return 0

    if args.input:
        return cmd_custom_csv(args.input, args.output, args.min_domicilios)

    if args.verify:
        return verify_official_data()

    data = load_official_data()
    elegiveis = [b for b in data["bairros"] if b["iqv_elegivel"]]

    if args.bairro:
        return cmd_bairro(data, args.bairro, args.overrides)

    if args.zona:
        z_norm = _normalize_text(args.zona)
        filtrados = [b for b in data["bairros"] if _normalize_text(b["zona"]) == z_norm]
        if not filtrados:
            print(f"Zona não encontrada: '{args.zona}'. Use: Centro, Leste, Norte, Sul ou Sudeste.")
            return 1
        print_table(filtrados, f"Bairros da Zona {filtrados[0]['zona']} — IQV-THE v{IQV_VERSION}")
        return 0

    if args.top:
        print_table(elegiveis[: args.top], f"Top {args.top} Bairros — IQV-THE v{IQV_VERSION}")
        return 0

    if args.bottom:
        print_table(elegiveis[-args.bottom :], f"Bottom {args.bottom} Bairros (Mais Vulneráveis) — IQV-THE v{IQV_VERSION}")
        return 0

    # Padrão sem argumentos: resumo executivo + verificação rápida
    resumo = data["resumo_municipal"]
    print(f"IQV-THE v{IQV_VERSION} — Índice de Qualidade de Vida de Teresina (PI · IBGE 2211001)")
    print(
        f"Média ponderada municipal: {resumo['qualidade_vida']}/100 ({resumo['iqv_faixa']}) | "
        f"{resumo['bairros_elegiveis']}/{resumo['bairros_total']} bairros elegíveis"
    )
    print(
        f"Pilares: P1 Saneamento {resumo['pilar_saneamento']} · P2 Clima {resumo['pilar_clima_verde']} · "
        f"P3 Acessibilidade {resumo['pilar_caminhabilidade']} · P4 Infra {resumo['pilar_infra']} · "
        f"P5 Educação {resumo['pilar_educacao']}"
    )
    print("\nExemplos rápidos:")
    print("  python iqv_the.py --verify")
    print("  python iqv_the.py --top 10")
    print("  python iqv_the.py --bairro \"Angelim\" --set esgoto_rede_pct=85")
    return 0


if __name__ == "__main__":
    sys.exit(main())
