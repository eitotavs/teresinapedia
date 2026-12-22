import hashlib
import json
import math
import unittest
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path


DATA = Path(__file__).resolve().parents[1] / "public" / "data"
INFLACAO = DATA / "inflacao"
VARIACOES = ("m", "ano", "a12")
ULTIMAS = ("ultVarMes", "ultVarAno", "ultVar12m")


def sem_chaves_repetidas(pares):
    objeto = dict(pares)
    if len(objeto) != len(pares):
        raise ValueError("Chave repetida em objeto JSON")
    return objeto


def ler_json(caminho):
    return json.loads(caminho.read_text(encoding="utf-8"), object_pairs_hook=sem_chaves_repetidas)


def ordem_mensal(mes):
    ano, mes = map(int, mes.split("-"))
    return ano * 12 + mes


class Inflacao(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.resumo = ler_json(INFLACAO / "resumo.json")
        cls.hierarquia = ler_json(INFLACAO / "hierarquia.json")
        cls.teresina = ler_json(INFLACAO / "teresina.json")

    def assertCampos(self, objeto, campos):
        self.assertIsInstance(objeto, dict)
        self.assertEqual(set(objeto), set(campos))

    def assertTexto(self, texto):
        self.assertIsInstance(texto, str)
        self.assertTrue(texto.strip())

    def assertMeses(self, meses):
        self.assertIsInstance(meses, list)
        self.assertTrue(meses)
        for mes in meses:
            self.assertRegex(mes, r"^[0-9]{4}-(0[1-9]|1[0-2])$")
        self.assertEqual(meses, sorted(set(meses)))

    def assertData(self, valor):
        self.assertEqual(date.fromisoformat(valor).isoformat(), valor)

    def assertNumeros(self, valores, tamanho, *, peso=False):
        self.assertIsInstance(valores, list)
        self.assertEqual(len(valores), tamanho)
        for valor in valores:
            if valor is not None:
                self.assertTrue(type(valor) in (int, float) and math.isfinite(valor), repr(valor))
                if peso:
                    self.assertTrue(0 <= valor <= 100, repr(valor))

    def test_resumo(self):
        resumo = self.resumo
        self.assertCampos(resumo, (
            "meta", "regioes", "mesesLongo", "serieGeralLongo", "meses", "serieRegioes", "grupos", "bcb",
        ))
        meta = resumo["meta"]
        self.assertCampos(meta, ("atualizadoEm", "ultimaReferencia", "bases", "anosDisponiveis", "notaMetodologica"))
        self.assertData(meta["atualizadoEm"])
        self.assertCampos(meta["bases"], ("ipcaAtual", "ipcaAnterior"))
        self.assertRegex(meta["bases"]["ipcaAtual"], r"7060.*2020")
        self.assertRegex(meta["bases"]["ipcaAnterior"], r"1419.*2012.*2019")
        for termo in ("teresina", "mensal"):
            self.assertIn(termo, meta["notaMetodologica"].lower())

        meses, meses_longos = resumo["meses"], resumo["mesesLongo"]
        self.assertMeses(meses)
        self.assertMeses(meses_longos)
        for grade in (meses, meses_longos):
            self.assertEqual(ordem_mensal(grade[-1]) - ordem_mensal(grade[0]) + 1, len(grade))
        self.assertLess(meses_longos[0], meses[0])
        self.assertEqual(meta["ultimaReferencia"], meses[-1])
        self.assertLessEqual(meta["ultimaReferencia"], meta["atualizadoEm"][:7])

        geral_longo = resumo["serieGeralLongo"]
        self.assertCampos(geral_longo, ("BR", "INPC_BR", "IGPM"))
        for valores in geral_longo.values():
            self.assertNumeros(valores, len(meses_longos))
        self.assertTrue(any(valor is not None for valor in geral_longo["BR"]))

        regioes = {
            "BR": ("Brasil", "nacional"), "FOR": ("Fortaleza", "nordeste"),
            "SLZ": ("São Luís", "nordeste"), "REC": ("Recife", "nordeste"),
        }
        self.assertEqual(len(resumo["regioes"]), len(regioes))
        for regiao in resumo["regioes"]:
            self.assertCampos(regiao, ("id", "nome", "tipo"))
        self.assertEqual({r["id"]: (r["nome"], r["tipo"]) for r in resumo["regioes"]}, regioes)
        self.assertCampos(resumo["serieRegioes"], regioes)
        for serie in resumo["serieRegioes"].values():
            self.assertCampos(serie, VARIACOES)
            for valores in serie.values():
                self.assertNumeros(valores, len(meses))
        for campo in VARIACOES:
            for mes, valor in zip(meses, resumo["serieRegioes"]["SLZ"][campo]):
                if mes < "2018-05":
                    self.assertIsNone(valor, (mes, "SLZ", campo))
        longo_br = dict(zip(meses_longos, geral_longo["BR"]))
        comparaveis = [
            (mes, longo_br[mes], mensal)
            for mes, mensal in zip(meses, resumo["serieRegioes"]["BR"]["m"])
            if longo_br.get(mes) is not None and mensal is not None
        ]
        self.assertTrue(comparaveis)
        for mes, longo, mensal in comparaveis:
            self.assertAlmostEqual(longo, mensal, delta=0.01001, msg=mes)

        bcb = resumo["bcb"]
        self.assertCampos(bcb, ("ultimaRef", "series"))
        referencia_bcb = bcb["ultimaRef"]
        if referencia_bcb is not None:
            self.assertMeses([referencia_bcb])
        self.assertIsInstance(bcb["series"], list)
        self.assertCountEqual([s["id"] for s in bcb["series"]], ["433", "188", "189", "4449"])
        for serie in bcb["series"]:
            self.assertCampos(serie, ("id", "nome", "valor", "a12"))
            self.assertTexto(serie["nome"])
            self.assertNumeros([serie["valor"], serie["a12"]], 2)
            if referencia_bcb is None:
                self.assertIsNone(serie["valor"])
                self.assertIsNone(serie["a12"])

    def test_acumulados_do_ipca_geral(self):
        meses = self.resumo["meses"]
        serie = self.resumo["serieRegioes"]["BR"]
        self.assertIsNotNone(serie["m"][-1])
        for fim, mes in enumerate(meses):
            for campo, quantidade in (("ano", int(mes[-2:])), ("a12", 12)):
                inicio = fim + 1 - quantidade
                acumulado = serie[campo][fim]
                if inicio < 0 or acumulado is None:
                    continue
                janela = serie["m"][inicio:fim + 1]
                if None in janela or ordem_mensal(mes) - ordem_mensal(meses[inicio]) != quantidade - 1:
                    continue
                # Cada taxa do SIDRA está arredondada a dois decimais.
                minimo = (math.prod(1 + (taxa - 0.005) / 100 for taxa in janela) - 1) * 100
                maximo = (math.prod(1 + (taxa + 0.005) / 100 for taxa in janela) - 1) * 100
                self.assertTrue(minimo - 0.00501 <= acumulado <= maximo + 0.00501, (mes, campo, acumulado))

    def test_hierarquia_e_pesos(self):
        dados = self.hierarquia
        self.assertCampos(dados, ("ultimaReferencia", "base", "nodes"))
        self.assertEqual(dados["ultimaReferencia"], self.resumo["meta"]["ultimaReferencia"])
        self.assertRegex(dados["base"], r"7060.*POF 2017.2018")
        lista = dados["nodes"]
        self.assertIsInstance(lista, list)
        nos = {no["codigo"]: no for no in lista}
        self.assertEqual(len(nos), len(lista))
        self.assertEqual({no["nivel"] for no in lista}, set(range(5)))
        geral, = (no for no in lista if no["nivel"] == 0)
        self.assertEqual(geral["codigo"], "7169")
        self.assertIsNone(geral["pai"])
        self.assertEqual(geral["pesoAtual"], 100.0)
        pesos_filhos = defaultdict(list)
        for no in lista:
            self.assertCampos(no, ("codigo", "nivel", "pai", "nome", "pesoAtual", *ULTIMAS))
            self.assertRegex(no["codigo"], r"^[0-9]+$")
            self.assertTexto(no["nome"])
            self.assertIs(type(no["nivel"]), int)
            self.assertNumeros([no["pesoAtual"]], 1, peso=True)
            self.assertNumeros([no[campo] for campo in ULTIMAS], 3)
            if no["nivel"] > 0:
                self.assertIn(no["pai"], nos)
                self.assertEqual(nos[no["pai"]]["nivel"], no["nivel"] - 1)
                pesos_filhos[no["pai"]].append(no["pesoAtual"])

        for pai, pesos in pesos_filhos.items():
            peso_pai = nos[pai]["pesoAtual"]
            if peso_pai is not None and None not in pesos:
                # O peso de cada filho e do pai é arredondado a quatro decimais pelo SIDRA.
                erro_maximo = (len(pesos) + 1) * 0.00005 + 1e-8
                self.assertAlmostEqual(math.fsum(pesos), peso_pai, delta=erro_maximo, msg=pai)

        for ultima, campo in zip(ULTIMAS, VARIACOES):
            self.assertEqual(geral[ultima], self.resumo["serieRegioes"]["BR"][campo][-1])
        grupos = self.resumo["grupos"]
        self.assertEqual(len(grupos), 9)
        self.assertCountEqual([grupo["codigo"] for grupo in grupos], [str(n) for n in range(1, 10)])
        nos_grupos = {no["nome"]: no for no in lista if no["nivel"] == 1}
        self.assertCountEqual([grupo["nome"] for grupo in grupos], nos_grupos.keys())
        for grupo in grupos:
            self.assertCampos(grupo, ("codigo", "nome", "pesoAtual", *VARIACOES))
            self.assertRegex(grupo["codigo"], r"^[0-9]+$")
            self.assertTexto(grupo["nome"])
            self.assertNumeros([grupo["pesoAtual"]], 1, peso=True)
            no = nos_grupos[grupo["nome"]]
            self.assertEqual(grupo["pesoAtual"], no["pesoAtual"])
            self.assertIsNotNone(grupo["pesoAtual"])
            for campo, ultima in zip(VARIACOES, ULTIMAS):
                self.assertNumeros(grupo[campo], len(self.resumo["meses"]))
                self.assertEqual(grupo[campo][-1], no[ultima])

    def test_arquivos_anuais(self):
        meta = self.resumo["meta"]
        ano_final = int(meta["ultimaReferencia"][:4])
        anos = meta["anosDisponiveis"]
        self.assertIsInstance(anos, list)
        self.assertTrue(all(type(ano) is int for ano in anos))
        self.assertEqual(anos, list(range(2020, ano_final + 1)))
        caminhos = sorted(INFLACAO.glob("subitens-*.json"))
        anos_arquivos = [int(c.stem.removeprefix("subitens-")) for c in caminhos]
        anteriores = [ano for ano in anos_arquivos if ano < 2020]
        if anteriores:
            self.assertEqual(anteriores, list(range(2012, 2020)))
        self.assertEqual(anos_arquivos, anteriores + anos)
        subitens = {no["codigo"] for no in self.hierarquia["nodes"] if no["nivel"] == 4}
        for ano, caminho in zip(anos_arquivos, caminhos):
            with self.subTest(ano=ano):
                dados = ler_json(caminho)
                self.assertCampos(dados, ("ano", "base", "meses", "series"))
                self.assertEqual(dados["ano"], ano)
                self.assertEqual(dados["base"], "SIDRA 7060" if ano >= 2020 else "SIDRA 1419")
                meses = dados["meses"]
                self.assertMeses(meses)
                self.assertTrue(all(mes[:4] == str(ano) for mes in meses))
                self.assertEqual(meses, [mes for mes in self.resumo["meses"] if mes[:4] == str(ano)])
                series = dados["series"]
                self.assertIsInstance(series, dict)
                self.assertTrue(series)
                if ano == ano_final:
                    self.assertTrue(subitens <= series.keys())
                for codigo, serie in series.items():
                    self.assertRegex(codigo, r"^[0-9]+$")
                    self.assertCampos(serie, (*VARIACOES, "p"))
                    for campo, valores in serie.items():
                        self.assertNumeros(valores, len(meses), peso=campo == "p")
                if ano == ano_final:
                    for no in self.hierarquia["nodes"]:
                        if no["codigo"] in series:
                            serie = series[no["codigo"]]
                            for campo, ultima in zip((*VARIACOES, "p"), (*ULTIMAS, "pesoAtual")):
                                self.assertEqual(serie[campo][-1], no[ultima], (no["codigo"], campo))

    def test_indicadores_locais(self):
        dados = self.teresina
        fontes = {
            "dieeseCesta": "DIEESE/Conab", "sinapiPi": "IBGE SIDRA 2296/6586 (Piauí)",
            "ceproIpc": "CEPRO/SEPLAN-PI", "combustiveisAnp": "ANP",
        }
        self.assertCampos(dados, ("meta", *fontes))
        self.assertCampos(dados["meta"], ("atualizadoEm",))
        self.assertData(dados["meta"]["atualizadoEm"])
        for chave, nome in fontes.items():
            serie = dados[chave]
            self.assertCampos(serie, ("disponivel", "fonte", "motivo", "series"))
            self.assertIs(type(serie["disponivel"]), bool)
            self.assertEqual(serie["fonte"], nome)
            self.assertIsInstance(serie["series"], list)
            self.assertEqual(serie["disponivel"], bool(serie["series"]))
            if serie["motivo"] is not None or (not serie["disponivel"] and chave != "combustiveisAnp"):
                self.assertTexto(serie["motivo"])

        cesta = dados["dieeseCesta"]["series"]
        sinapi = dados["sinapiPi"]["series"]
        for registros in (cesta, sinapi):
            if registros:
                self.assertMeses([registro["mes"] for registro in registros])
        for registro in cesta:
            self.assertCampos(registro, ("mes", "valor", "pctSalarioMin", "horasTrabalho"))
            self.assertNumeros([registro["valor"], registro["pctSalarioMin"]], 2)
            if registro["horasTrabalho"] is not None:
                self.assertRegex(registro["horasTrabalho"], r"^[0-9]{2,}:[0-5][0-9]$")
        campos_sinapi = ("custoComDeson", "varMesComDeson", "custoSemDeson", "varMesSemDeson")
        for registro in sinapi:
            self.assertCampos(registro, ("mes", *campos_sinapi))
            self.assertNumeros([registro[campo] for campo in campos_sinapi], len(campos_sinapi))
            for campo in ("custoComDeson", "custoSemDeson"):
                if registro[campo] is not None:
                    self.assertGreater(registro[campo], 0)

        chaves_semanais = set()
        unidades = {"Etanol": "R$ / litro", "Diesel S10": "R$ / litro", "Diesel S500": "R$ / litro", "GLP": "R$ / 13 kg"}
        for registro in dados["combustiveisAnp"]["series"]:
            self.assertCampos(registro, ("inicio", "fim", "produto", "unidade", "precoMedio", "n"))
            self.assertData(registro["inicio"])
            self.assertData(registro["fim"])
            inicio, fim = date.fromisoformat(registro["inicio"]), date.fromisoformat(registro["fim"])
            self.assertEqual(fim - inicio, timedelta(days=6))
            self.assertEqual(inicio.weekday(), 6)
            self.assertIn(registro["produto"], unidades)
            self.assertEqual(registro["unidade"], unidades[registro["produto"]])
            self.assertNumeros([registro["precoMedio"]], 1)
            self.assertGreater(registro["precoMedio"], 0)
            self.assertIs(type(registro["n"]), int)
            self.assertGreater(registro["n"], 0)
            chave = (inicio, registro["produto"], registro["unidade"])
            self.assertNotIn(chave, chaves_semanais)
            chaves_semanais.add(chave)

    def test_rotulos_e_manifesto(self):
        caminhos = list(INFLACAO.glob("*.json"))
        for caminho in caminhos:
            self.assertNotRegex(caminho.read_text(encoding="utf-8").casefold(), r"\bipca\s+teresina\b")
        manifesto = ler_json(DATA / "manifest.json")
        metadados = manifesto["inflacao"]
        self.assertData(metadados["atualizado"])
        self.assertEqual(metadados["atualizado"], self.resumo["meta"]["atualizadoEm"])
        meses = self.resumo["meses"]
        self.assertEqual(metadados["periodo"], [meses[0], meses[-1]])
        self.assertTexto(metadados["limites"])
        hashes = metadados["sha256"]
        self.assertTrue(any("ibge.gov.br" in url for url in hashes))
        for digest in hashes.values():
            self.assertRegex(digest, r"^[a-f0-9]{64}$")
        self.assertEqual(metadados["arquivos"], {
            caminho.name: hashlib.sha256(caminho.read_bytes()).hexdigest() for caminho in caminhos
        })
