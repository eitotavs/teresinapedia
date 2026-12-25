"""Validação de integridade, schemas e faixas dos datasets reais do Especial #04."""

from __future__ import annotations

import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"


class TestEspecial04Datasets(unittest.TestCase):
    def test_manifest_integrity(self) -> None:
        manifest = json.loads((DATA / "manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(manifest["especial"], "04")
        self.assertEqual(manifest["slug"], "ambiente")
        self.assertEqual(manifest["ibge_code"], "2211001")

        datasets = manifest["datasets"]
        for key in ("ilhas_calor", "queimadas_vento", "mapbiomas_40anos"):
            self.assertIn(key, datasets)
            entry = datasets[key]
            self.assertEqual(entry["status"], "real")
            self.assertGreater(entry["records"], 0)
            self.assertTrue(entry["source_urls"])
            self.assertTrue(entry["limitations"])
            for rel_file in entry["files"]:
                self.assertTrue(
                    (ROOT / rel_file).exists(),
                    f"Arquivo listado no manifest ausente: {rel_file}",
                )

    def test_ilhas_calor_schema_and_ranges(self) -> None:
        ilhas = json.loads((DATA / "ilhas_calor.json").read_text(encoding="utf-8"))
        self.assertEqual(ilhas["status"], "real")
        self.assertEqual(len(ilhas["bairros"]), 123)
        self.assertEqual(ilhas["resumo"]["bairros_elegiveis"], 120)
        self.assertEqual(len(ilhas["zonas"]), 5)
        self.assertEqual(len(ilhas["climatologia_mensal"]), 12)

        for b in ilhas["bairros"]:
            if b["indice_forno"] is not None:
                self.assertGreaterEqual(b["indice_forno"], 0.0)
                self.assertLessEqual(b["indice_forno"], 100.0)
            if b["temp_superficie_c"] is not None:
                self.assertGreaterEqual(b["temp_superficie_c"], 30.0)
                self.assertLessEqual(b["temp_superficie_c"], 60.0)
            if not b["elegivel"]:
                self.assertIsNone(b["rank_forno"])
                self.assertTrue(b["motivo_inelegivel"])

        geo = json.loads((DATA / "teresina_geo.json").read_text(encoding="utf-8"))
        self.assertEqual(len(geo["bairros"]["features"]), 123)

    def test_queimadas_and_wind_schema(self) -> None:
        q = json.loads((DATA / "queimadas.json").read_text(encoding="utf-8"))
        self.assertEqual(q["status"], "real")
        self.assertGreaterEqual(len(q["serie_anual"]), 10)
        self.assertEqual(len(q["serie_mensal"]), 12)
        self.assertEqual(len(q["exposicao_direcional_zonas"]), 5)
        self.assertGreater(len(q["focos_mapa"]), 500)

        for regime in ("geral", "bro_bro"):
            rose = q["rosa_ventos"][regime]
            self.assertEqual(len(rose["setores"]), 16)
            total_pct = sum(s["pct"] for s in rose["setores"])
            self.assertAlmostEqual(total_pct, 100.0, delta=1.5)
            self.assertGreater(rose["dias_analisados"], 300)

    def test_mapbiomas_40anos_schema(self) -> None:
        mb = json.loads((DATA / "mapbiomas_40anos.json").read_text(encoding="utf-8"))
        self.assertEqual(mb["status"], "real")
        self.assertEqual(mb["municipio"]["ibge"], "2211001")
        self.assertGreaterEqual(mb["anos_total"], 39)
        self.assertEqual(mb["periodo"][0], 1985)
        self.assertGreaterEqual(mb["periodo"][1], 2024)

        for row in mb["serie_anual"]:
            pct_sum = (
                row["urbana_pct"]
                + row["vegetacao_nativa_pct"]
                + row["agropecuaria_pct"]
                + row["agua_pct"]
                + row["outras_pct"]
            )
            self.assertAlmostEqual(pct_sum, 100.0, delta=0.2)
            self.assertGreater(row["total_ha"], 130000.0)


if __name__ == "__main__":
    unittest.main()
