"""Orquestrador de pipelines do Especial #03 — Luz e Linha (Teresinapédia).

Uso:
  python pipelines/sync_all.py           # baixa/atualiza fontes oficiais e gera JSONs + manifest
  python pipelines/sync_all.py --offline # reconstrói JSONs + manifest apenas com o cache local
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "public" / "data"

# Permitir import relativo quando executado via `python pipelines/sync_all.py`
sys.path.insert(0, str(Path(__file__).resolve().parent))

import aneel  # noqa: E402
import onibus  # noqa: E402


def build_manifest(apagoes_data: dict, onibus_data: dict) -> dict:
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    r_ap = apagoes_data["resumo"]
    r_on = onibus_data["resumo"]
    anos = apagoes_data["anos_disponiveis"]
    period_ap = [f"{min(anos)}-01", r_ap["ultimo_mes_apurado"]]
    total_monthly_rows = sum(
        len(s["mensal"])
        for c in apagoes_data["conjuntos"]
        for s in c["serie_anual"]
    )

    return {
        "project": "Luz e Linha — Energia & Mobilidade Urbana",
        "especial": "03",
        "slug": "infra",
        "municipality": "Teresina - PI",
        "ibge_code": "2211001",
        "updated_at": now_iso,
        "datasets": {
            "aneel_apagoes": {
                "title": "Mapa dos Apagões — Continuidade DEC/FEC e Compensações (ANEEL · Equatorial Piauí)",
                "source": "ANEEL Dados Abertos (IndQual Município, Indicadores Coletivos DEC/FEC, Limites e Compensações) + Open-Meteo",
                "source_urls": [
                    "https://dadosabertos.aneel.gov.br/dataset/indicadores-coletivos-de-continuidade-dec-e-fec",
                    "https://dadosabertos.aneel.gov.br/dataset/indqual-municipio",
                    "https://open-meteo.com/",
                ],
                "status": "real",
                "records": total_monthly_rows,
                "period": period_ap,
                "files": ["public/data/apagoes.json"],
                "pipeline": "03-energia-e-onibus/pipelines/sync_all.py",
                "notes": (
                    f"{r_ap['conjuntos_ativos_total']} conjuntos elétricos ativos atendem Teresina "
                    f"({r_ap['conjuntos_ativos_exclusivos']} exclusivos de Teresina + "
                    f"{r_ap['conjuntos_ativos_compartilhados']} compartilhados com municípios vizinhos), "
                    f"filtrados pelo relacionamento oficial ANEEL IndQual Município (CodMunicipio = 2211001) "
                    f"e CNPJ 06840748000189 (Equatorial Piauí). Último ano completo ({r_ap['ano_completo_mais_recente']}): "
                    f"DEC médio ponderado {r_ap['dec_exclusivos_completo']}h (limite {r_ap['limite_dec_exclusivos_completo']}h), "
                    f"FEC {r_ap['fec_exclusivos_completo']}x; última apuração mensal: {r_ap['ultimo_mes_apurado']}."
                ),
                "limitations": (
                    "Conjuntos elétricos da ANEEL são divisões operacionais ligadas a subestações e não coincidem "
                    "com os 123 bairros do IBGE. Em 2024 a ANEEL reconfigurou os conjuntos da Equatorial Piauí "
                    "(ciclo 2024–2028), criando novos códigos; por isso, códigos distintos não são fundidos na série. "
                    "O ano mais recente pode estar parcial (meses já publicados pela ANEEL)."
                ),
                "updated_at": apagoes_data["updated_at"],
            },
            "osm_onibus_calor": {
                "title": "Cadê o Ônibus? & Esperar Ônibus no Sol (OSM + IBGE Censo 2022 + Landsat 9)",
                "source": "OpenStreetMap (Overpass API) + IBGE Censo Demográfico 2022 (Tabela 10171) + NASA/USGS Landsat 9 C2L2",
                "source_urls": [
                    "https://overpass-api.de/api/interpreter",
                    "https://www.openstreetmap.org/",
                    "https://servicodados.ibge.gov.br/api/v3/agregados/10171",
                    "https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2",
                ],
                "status": "real",
                "records": r_on["total_paradas_osm"] + r_on["total_terminais_osm"],
                "period": ["2022-08", now_iso[:7]],
                "files": [
                    "public/data/onibus.json",
                    "public/data/teresina_geo.json",
                ],
                "pipeline": "03-energia-e-onibus/pipelines/sync_all.py",
                "notes": (
                    f"{r_on['total_paradas_osm']} paradas de ônibus e {r_on['total_terminais_osm']} terminais/estações "
                    f"do OpenStreetMap associados por spatial join (ponto-em-polígono) aos {r_on['total_bairros']} "
                    f"bairros oficiais do IBGE em Teresina ({r_on['fora_poligonos_urbanos_descartados']} elementos fora "
                    f"dos polígonos urbanos descartados) + {r_on['rotas_osm_mapeadas']} rotas de ônibus mapeadas no OSM, "
                    f"cruzados com entorno IBGE 2022 (ponto de ônibus e arborização) e temperatura de superfície Landsat 9 (10/09/2025)."
                ),
                "limitations": (
                    "Sem API aberta de GPS em tempo real do Inthegra (STRANS exige credenciais privadas e Teresina não "
                    "publica GTFS aberto) e sem base estruturada pública de subsídios mensais por linha. "
                    "Os dados de paradas e abrigos do OpenStreetMap são colaborativos e têm completude heterogênea "
                    "entre bairros: ausência da tag shelter=yes significa 'não registrado no OSM', não necessariamente "
                    "ausência física de cobertura."
                ),
                "updated_at": onibus_data["updated_at"],
            },
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Sincroniza todos os dados reais do Especial #03.")
    parser.add_argument("--offline", action="store_true", help="Usa apenas caches locais sem consultar rede.")
    args = parser.parse_args()

    print(f"[sync_all] Iniciando pipeline Especial #03 (offline={args.offline})...")
    apagoes_data = aneel.run(offline=args.offline)
    onibus_data = onibus.run(offline=args.offline)
    manifest = build_manifest(apagoes_data, onibus_data)

    manifest_path = DATA_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"[sync_all] Concluído: apagoes.json ({manifest['datasets']['aneel_apagoes']['records']} registros mensais) + "
        f"onibus.json ({manifest['datasets']['osm_onibus_calor']['records']} pontos OSM em 123 bairros) + manifest.json"
    )


if __name__ == "__main__":
    main()
