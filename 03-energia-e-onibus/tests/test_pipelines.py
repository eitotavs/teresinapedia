import json
import math
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "public" / "data"
sys.path.insert(0, str(ROOT / "pipelines"))

import onibus as onibus_pipeline  # noqa: E402


def assert_no_bad_floats(obj, path="root"):
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            raise AssertionError(f"NaN/Inf detectado em {path}")
    elif isinstance(obj, dict):
        for k, v in obj.items():
            assert_no_bad_floats(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            assert_no_bad_floats(item, f"{path}[{idx}]")


class TestEspecial03Pipelines(unittest.TestCase):
    def test_manifest_integrity(self):
        manifest_path = DATA_DIR / "manifest.json"
        self.assertTrue(manifest_path.exists())
        m = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(m["especial"], "03")
        self.assertEqual(m["slug"], "infra")
        self.assertEqual(m["ibge_code"], "2211001")
        self.assertIn("aneel_apagoes", m["datasets"])
        self.assertIn("osm_onibus_calor", m["datasets"])

        for key, ds in m["datasets"].items():
            self.assertEqual(ds["status"], "real", f"{key} deve ter status real")
            self.assertGreater(ds["records"], 0)
            self.assertEqual(len(ds["period"]), 2)
            self.assertTrue(ds["source_urls"])
            for rel in ds["files"]:
                self.assertTrue((ROOT / rel).exists(), f"Arquivo ausente: {rel}")

    def test_apagoes_schema_and_ranges(self):
        ap = json.loads((DATA_DIR / "apagoes.json").read_text(encoding="utf-8"))
        assert_no_bad_floats(ap, "apagoes")

        self.assertEqual(ap["distribuidora"]["cnpj"], "06840748000189")
        r = ap["resumo"]
        self.assertGreaterEqual(r["conjuntos_ativos_total"], 14)
        self.assertEqual(r["conjuntos_ativos_exclusivos"], 10)
        self.assertEqual(r["conjuntos_ativos_compartilhados"], 4)
        self.assertGreater(r["dec_exclusivos_completo"], 0)
        self.assertLess(r["dec_exclusivos_completo"], 100)
        self.assertGreater(r["ucs_exclusivos_completo"], 250000)

        # Sazonalidade mensal completa (12 meses)
        saz = ap["clima_cruzamento"]["sazonalidade"]
        self.assertEqual(len(saz), 12)
        self.assertEqual([m["mes"] for m in saz], list(range(1, 13)))
        for m in saz:
            self.assertGreater(m["dec_medio_exclusivos"], 0)
            self.assertIsNotNone(m["temp_max_media"])
            self.assertIsNotNone(m["chuva_media_mm"])

        # Honestidade: anos pré-2024 sem série granular de compensação devem ser None (não 0 falso)
        s2022 = next(x for x in ap["serie_anual_exclusivos"] if x["ano"] == 2022)
        s2025 = next(x for x in ap["serie_anual_exclusivos"] if x["ano"] == 2025)
        self.assertIsNone(s2022["compensacao_rs"])
        self.assertIsNotNone(s2025["compensacao_rs"])
        self.assertGreater(s2025["compensacao_rs"], 1_000_000)

    def test_onibus_and_geo_integrity(self):
        on = json.loads((DATA_DIR / "onibus.json").read_text(encoding="utf-8"))
        geo = json.loads((DATA_DIR / "teresina_geo.json").read_text(encoding="utf-8"))
        assert_no_bad_floats(on, "onibus")

        features = geo["bairros"]["features"]
        self.assertEqual(len(features), 123)
        self.assertEqual(len(on["bairros"]), 123)
        self.assertEqual(len(on["zonas"]), 5)

        geo_ids = {str(f["properties"]["id"]) for f in features}
        on_ids = {str(b["id"]) for b in on["bairros"]}
        self.assertEqual(geo_ids, on_ids)

        r = on["resumo"]
        self.assertGreater(r["total_paradas_osm"], 500)
        self.assertEqual(
            r["abrigo_sim"] + r["abrigo_nao"] + r["abrigo_nao_informado"],
            r["total_paradas_osm"],
        )

        # Todos os bairros elegíveis têm score entre 0 e 100 e novos campos de caminhada válidos
        for b in on["bairros"]:
            if b["elegivel_ranking"]:
                self.assertIsNotNone(b["indice_espera_sol"])
                self.assertGreaterEqual(b["indice_espera_sol"], 0.0)
                self.assertLessEqual(b["indice_espera_sol"], 100.0)
            else:
                self.assertIsNone(b["indice_espera_sol"])
            for field in ("calcada_livre_pct", "rampa_pct", "pct_idosos_60plus"):
                self.assertIn(field, b)
                if b[field] is not None:
                    self.assertGreaterEqual(b[field], 0.0)
                    self.assertLessEqual(b[field], 100.0)
        self.assertIsNotNone(r.get("calcada_livre_ibge_pct"))
        self.assertIsNotNone(r.get("rampa_ibge_pct"))
        self.assertIsNotNone(r.get("pct_idosos_60plus_ibge"))

        # Transparência explícita do Inthegra
        self.assertEqual(
            on["transparencia"]["gps_tempo_real_status"], "indisponivel_aberto"
        )

    def test_point_in_polygon_helper(self):
        square = [[0.0, 0.0], [10.0, 0.0], [10.0, 10.0], [0.0, 10.0], [0.0, 0.0]]
        hole = [[3.0, 3.0], [7.0, 3.0], [7.0, 7.0], [3.0, 7.0], [3.0, 3.0]]
        self.assertTrue(onibus_pipeline.point_in_polygon(1.0, 1.0, [square, hole]))
        self.assertFalse(onibus_pipeline.point_in_polygon(5.0, 5.0, [square, hole]))
        self.assertFalse(onibus_pipeline.point_in_polygon(12.0, 5.0, [square, hole]))


if __name__ == "__main__":
    unittest.main()
