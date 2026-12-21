import json
import unittest
from datetime import date, timedelta
from pathlib import Path
from pipelines.sync_all import weeks


def dataset(name):
    path = Path(__file__).resolve().parents[1] / "public/data" / (name + ".json")
    return json.loads(path.read_text(encoding="utf-8"))


class Coverage(unittest.TestCase):
    def test_anp(self):
        manifest = dataset("manifest")
        data = dataset("gasolina")
        self.assertEqual(len(data), 12)
        previous = None
        for (start, end, url), week in zip(weeks(), data, strict=True):
            self.assertIn(url, manifest["sha256"])
            if previous:
                self.assertEqual(start - previous, timedelta(days=1))
            previous = end
            values = week["postos"]
            self.assertEqual(len(values), manifest["gasolina"]["cobertura"][str(start)])
            self.assertEqual(len(values), len({r["cnpj"] for r in values}))
            self.assertEqual(values, sorted(values, key=lambda p: p["preco"]))
            for r in values:
                self.assertTrue(start <= date.fromisoformat(r["coleta"]) <= end)
                self.assertRegex(r["cnpj"], r"^\d{14}$")
                self.assertGreater(r["preco"], 0)

    def test_other_sources(self):
        manifest = dataset("manifest")
        flights = dataset("voos")
        self.assertEqual(len(flights), manifest["voos"]["cobertura"]["previstos"])
        coverage = manifest["voos"]["cobertura"]["porMes"]
        self.assertEqual(len(coverage), 12)
        for month, counts in coverage.items():
            for kind, count in counts.items():
                rows = [r for r in flights if r["sentido"] == kind and r["prevista"].startswith(month)]
                self.assertEqual(len(rows), count)
                field = "origem" if kind == "Partida" else "destino"
                self.assertTrue(all(r[field] == "SBTE" for r in rows))
        reference = dataset("solar")
        self.assertEqual(reference["whDia"], 5582)
        self.assertEqual(len(reference["whMesDia"]), 12)
        self.assertAlmostEqual(reference["fioB"], 490.75815911)
        self.assertAlmostEqual((reference["te"] + reference["tusd"]) / 1000, 1.00533)
