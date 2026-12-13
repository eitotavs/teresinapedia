"""Orquestrador único de sincronização dos dados reais da Teresinapédia.

Uso:
    python pipelines/sync_all.py
"""
from __future__ import annotations

import sys
import time
import traceback

import fetch_ibge_teresina
import fetch_infodengue
import fetch_landsat_heat
import fetch_ibge_qualidade_vida
from common import MANIFEST_PATH


PIPELINES = [
    ("IBGE Censo 2022 + Malha de Bairros", fetch_ibge_teresina.run),
    ("InfoDengue (2211001) + Open-Meteo", fetch_infodengue.run),
    ("Landsat 9 Térmico (123 Bairros · B-R-O Bró)", fetch_landsat_heat.run),
    ("IQV-THE v1.0 — Qualidade de Vida (5 Pilares · OCDE/JRC)", fetch_ibge_qualidade_vida.run),
]


def main() -> int:
    print("=" * 64)
    print("TERESINAPÉDIA — SINCRONIZAÇÃO DE DADOS PÚBLICOS REAIS (2211001)")
    print("=" * 64)
    failures = 0
    for name, fn in PIPELINES:
        t0 = time.time()
        print(f"\n▶ Executando pipeline: {name}")
        try:
            fn()
            print(f"✔ OK ({time.time() - t0:.1f}s): {name}")
        except Exception:
            failures += 1
            print(f"✖ FALHA em {name}:")
            traceback.print_exc()

    print("\n" + "=" * 64)
    print(f"Manifesto atualizado em: {MANIFEST_PATH}")
    print(f"Resumo: {len(PIPELINES) - failures}/{len(PIPELINES)} pipelines concluídos.")
    print("=" * 64)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
