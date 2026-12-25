"""Orquestrador de dados reais do Especial #04 — Teresina em 40 Verões.

Uso:
  python pipelines/sync_all.py            # baixa fontes oficiais e regenera JSONs + manifest.json
  python pipelines/sync_all.py --offline  # regenera tudo a partir do cache local e Especial 01
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "pipelines") not in sys.path:
    sys.path.insert(0, str(ROOT / "pipelines"))

from ilhas import sync_ilhas  # noqa: E402
from mapbiomas import sync_mapbiomas  # noqa: E402
from queimadas import sync_queimadas  # noqa: E402

OUT_DATA = ROOT / "public" / "data"


def build_manifest(ilhas: dict, queimadas: dict, mapbiomas: dict) -> dict:
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    r_ilhas = ilhas["resumo"]
    r_queim = queimadas["resumo"]
    r_mb = mapbiomas["resumo"]

    return {
        "project": "Teresina em 40 Verões — Meio Ambiente, Calor & Memória Urbana",
        "especial": "04",
        "slug": "ambiente",
        "municipality": "Teresina - PI",
        "ibge_code": "2211001",
        "updated_at": now_iso,
        "datasets": {
            "ilhas_calor": {
                "title": "Ilhas de Calor no B-R-O Bró & Índice de Forno",
                "source": ilhas["source"],
                "source_urls": ilhas["source_urls"],
                "status": ilhas["status"],
                "records": r_ilhas["total_bairros"],
                "period": [ilhas["overpass_date"], ilhas["overpass_date"]],
                "files": [
                    "public/data/ilhas_calor.json",
                    "public/data/teresina_geo.json",
                ],
                "pipeline": "04-calor-queimadas-40anos/pipelines/sync_all.py",
                "notes": (
                    f"{r_ilhas['bairros_elegiveis']}/{r_ilhas['total_bairros']} bairros elegíveis; "
                    f"mediana {r_ilhas['mediana_teresina_c']}°C, amplitude {r_ilhas['amplitude_total_c']}°C "
                    f"({r_ilhas['amplitude_elegivel_c']}°C entre elegíveis). "
                    f"Maior Índice de Forno: {r_ilhas['mais_critico_forno']['nome']} "
                    f"({r_ilhas['mais_critico_forno']['indice_forno']}/100)."
                ),
                "limitations": (
                    "Landsat 9 mede temperatura de superfície (LST) às ~10h15 de 10/09/2025 "
                    "(não temperatura do ar). Santa Rosa (2 domicílios) e Redonda (22 domicílios) "
                    "ficam fora do ranking por amostra < 50 domicílios; Árvores Verdes não teve pixel válido."
                ),
                "updated_at": ilhas["updated_at"],
            },
            "queimadas_vento": {
                "title": "Radar de Queimadas & Rosa dos Ventos de Teresina",
                "source": queimadas["source"],
                "source_urls": queimadas["source_urls"],
                "status": queimadas["status"],
                "records": r_queim["total_focos_serie"],
                "period": [
                    str(queimadas["periodo_focos"][0]),
                    str(queimadas["periodo_focos"][1]),
                ],
                "files": ["public/data/queimadas.json"],
                "pipeline": "04-calor-queimadas-40anos/pipelines/sync_all.py",
                "notes": (
                    f"{r_queim['total_focos_serie']} focos do satélite de referência "
                    f"({queimadas['periodo_focos'][0]}–{queimadas['periodo_focos'][1]}): "
                    f"{r_queim['focos_teresina_serie']} em Teresina, {r_queim['focos_timon_serie']} em Timon-MA "
                    f"e {r_queim['focos_entorno_serie']} no entorno imediato. "
                    f"{r_queim['pct_focos_bro_bro']}% concentrados no B-R-O Bró; "
                    f"vento predominante {r_queim['vento_predominante_bro']} soprando para {r_queim['vento_bro_empurra_para']}."
                ),
                "limitations": (
                    "Série histórica usa exclusivamente o satélite de referência do INPE (AQUA_M-T) "
                    "para comparabilidade entre anos (subestima pequenos focos urbanos sob nuvens/fumaça). "
                    "O índice direcional de fumaça por zona é uma estimativa geométrica de vento de superfície (10m), "
                    "não um modelo químico de dispersão de PM2.5."
                ),
                "updated_at": queimadas["updated_at"],
            },
            "mapbiomas_40anos": {
                "title": "Teresina em 40 Anos — Uso e Cobertura da Terra (MapBiomas Coleção 11)",
                "source": mapbiomas["source"],
                "source_urls": mapbiomas["source_urls"],
                "status": mapbiomas["status"],
                "records": mapbiomas["anos_total"],
                "period": [
                    str(mapbiomas["periodo"][0]),
                    str(mapbiomas["periodo"][1]),
                ],
                "files": ["public/data/mapbiomas_40anos.json"],
                "pipeline": "04-calor-queimadas-40anos/pipelines/sync_all.py",
                "notes": (
                    f"Série anual completa ({mapbiomas['periodo'][0]}–{mapbiomas['periodo'][1]}, "
                    f"{mapbiomas['anos_total']} anos): área urbanizada cresceu {r_mb['urbana_fator']}× "
                    f"({r_mb['urbana_inicio_ha']} → {r_mb['urbana_fim_ha']} ha); "
                    f"vegetação nativa variou {r_mb['vegetacao_delta_ha']} ha ({r_mb['vegetacao_delta_pct']}%)."
                ),
                "limitations": (
                    "Classificação automática Landsat de 30m (MapBiomas Coleção 11) mede todo o "
                    "território municipal de Teresina (zona urbana + rural, ~139 mil ha). "
                    "Oscilações interanuais pequenas podem refletir sazonalidade climática ou nuvens."
                ),
                "updated_at": mapbiomas["updated_at"],
            },
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sincroniza os dados reais do Especial 04.")
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Reprocessa apenas a partir do cache local sem baixar da rede.",
    )
    args = parser.parse_args()

    ilhas = sync_ilhas(offline=args.offline)
    mapbiomas = sync_mapbiomas(offline=args.offline)
    queimadas = sync_queimadas(offline=args.offline)

    manifest = build_manifest(ilhas, queimadas, mapbiomas)
    manifest_path = OUT_DATA / "manifest.json"
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"[Manifest] Atualizado -> {manifest_path}")


if __name__ == "__main__":
    main()
