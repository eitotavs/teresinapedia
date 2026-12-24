#!/usr/bin/env python3
"""
Gera 01-bairros-e-clima/public/data/rede_resumo.json (~4 KB) com destaques reais
dos Especiais #02 (Bolso) e #07 (Inflação) para alimentar a vitrine viva da Home
e o Copiloto unificado (/perguntar) sem acoplar o deploy da Vercel entre pastas.

Uso:
    python scripts/build-rede-resumo.py
"""
from __future__ import annotations

import json
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
D02 = ROOT / "02-bolso-teresina" / "public" / "data"
D07 = ROOT / "07-inflacao-e-precos" / "public" / "data" / "inflacao"
OUT = ROOT / "01-bairros-e-clima" / "public" / "data" / "rede_resumo.json"

MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
COMP_NOMES = {"AZU": "Azul", "TAM": "LATAM", "GLO": "GOL"}


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def build() -> dict:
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

    # --- Especial #07: Inflação & Custo de Vida ---
    res07 = load(D07 / "resumo.json")
    th07 = load(D07 / "teresina.json")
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


def main() -> None:
    payload = build()
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
