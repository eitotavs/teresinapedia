# Guia de Instalação e Uso — `IQV-THE v1.0`

> Escolha abaixo o fluxo que melhor combina com o seu objetivo: **planilha/GIS sem código**, **Python (CLI ou biblioteca)**, **reexecução completa dos pipelines oficiais** ou **painel interativo no navegador**.  
> **Voltar:** [`README.md`](./README.md) · [`METODOLOGIA.md`](./METODOLOGIA.md) · [`DADOS.md`](./DADOS.md)

---

## Caminho 1 — Usar sem programar (Excel, Google Sheets, Power BI, QGIS)

Se você quer apenas analisar rankings, montar gráficos, matérias ou mapas temáticos, **não precisa instalar Python nem Node.js**:

1. Baixe os arquivos prontos da pasta [`dados/`](./dados):
   - [`dados/iqv_the_v1_bairros.csv`](./dados/iqv_the_v1_bairros.csv) *(123 bairros, 39 colunas)*
   - [`dados/iqv_the_v1_zonas.csv`](./dados/iqv_the_v1_zonas.csv) *(5 zonas + média ponderada municipal)*
2. **No Excel (Windows/Mac):** abra diretamente o CSV — ele já está salvo em **UTF-8 com BOM** para preservar acentos (`Jóquei`, `Iningá`, `Médio-Baixo`). Se o seu Excel em português não separar colunas automaticamente pela vírgula, vá em **Dados → De Texto/CSV**, selecione delimitador **Vírgula** e localidade **Inglês (EUA)** para manter o ponto decimal (`.`).
3. **No Google Sheets:** vá em **Arquivo → Importar → Fazer upload**, escolha o CSV e mantenha o tipo de separador como **Detectar automaticamente**.
4. **No QGIS (mapa temático):**
   - Carregue a malha de polígonos oficial [`01-bairros-e-clima/public/data/teresina_geo.json`](../01-bairros-e-clima/public/data/teresina_geo.json) (camada vetorial) e o CSV `iqv_the_v1_bairros.csv` (camada de texto delimitado, sem geometria).
   - Faça um **Join** ligando o campo `id` do GeoJSON ao campo `id` do CSV (`CD_BAIRRO` de 10 dígitos).
   - Aplique simbologia graduada na coluna `qualidade_vida` (ou em qualquer um dos 5 pilares `pilar_*`).

---

## Caminho 2 — Instalar e usar via Python (CLI e Biblioteca Standalone)

O arquivo [`iqv_the.py`](./iqv_the.py) usa **apenas a biblioteca padrão do Python 3.10+** — não precisa `pip install` nem ambiente virtual!

### Pré-requisito
- **Python 3.10 ou superior** (`python --version`)

### Passo 1 — Clonar o repositório
```bash
git clone https://github.com/eitotavs/teresinapedia.git
cd teresinapedia/iqv-the
```

### Passo 2 — Auditar 100% dos cálculos oficiais
Este comando recalcula do zero os 123 bairros, as 5 zonas e o total municipal a partir dos 16 indicadores brutos e compara com os valores publicados:

```bash
python iqv_the.py --verify
```

Saída esperada:
```text
[OK] Auditoria 100% reproduzida — IQV-THE v1.0
     Bairros conferidos : 123 (121 elegíveis, 2 inelegíveis)
     Média Teresina     : 51.6/100 (Médio-Baixo)
     Pilares (pond.)    : P1=75.6 | P2=39.1 | P3=29.3 | P4=52.8 | P5=71.1
     Divergências       : 0 (precisão exata nos 123 bairros, 5 zonas e total municipal)
```

### Passo 3 — Consultar rankings, zonas e bairros
```bash
# Top 10 melhores bairros
python iqv_the.py --top 10

# 10 bairros mais vulneráveis
python iqv_the.py --bottom 10

# Todos os bairros de uma zona (Centro, Leste, Norte, Sul ou Sudeste)
python iqv_the.py --zona Sul

# Ficha detalhada de um bairro (aceita busca sem acento)
python iqv_the.py --bairro "Jóquei"
python iqv_the.py --bairro "Itarare"
```

### Passo 4 — Simular impacto de políticas públicas (`--set`)
Quer testar quanto o IQV-THE de um bairro sobe se houver investimento em esgoto, arborização ou acessibilidade? Use `--bairro` combinado com um ou mais `--set CAMPO=VALOR`:

```bash
# Exemplo: Angelim saindo de 10,7% para 85% de esgoto na rede (e 92% adequado) + 45% de sombra densa
python iqv_the.py --bairro "Angelim" \
  --set esgoto_rede_pct=85 \
  --set esgoto_adequado_pct=92 \
  --set arborizacao_5plus_pct=45
```

> **Windows (PowerShell):** escreva em uma única linha ou use crase `` ` `` no lugar de `\`.

### Passo 5 — Aplicar o `IQV-THE v1.0` a outra cidade ou planilha própria
Você pode aplicar exatamente a mesma fórmula a qualquer outro município brasileiro (ou recortes por setor censitário/distrito) passando um CSV com as colunas dos indicadores descritas em [`DADOS.md`](./DADOS.md):

```bash
python iqv_the.py --input meu_municipio.csv --output meu_municipio_iqv.csv
```

Se quiser ajustar o corte mínimo de domicílios para bairros menores:
```bash
python iqv_the.py --input meu_municipio.csv --output meu_municipio_iqv.csv --min-domicilios 30
```

### Passo 6 — Usar como biblioteca em scripts Python / Notebooks / Pandas

```python
from iqv_the import calcular_iqv

resultado = calcular_iqv({
    "domicilios": 1800,
    "esgoto_rede_pct": 78.5,
    "esgoto_adequado_pct": 91.0,
    "agua_rede_pct": 98.4,
    "lixo_coletado_pct": 99.1,
    "banheiro_exclusivo_pct": 99.6,
    "media_moradores": 2.95,
    "temp_superficie_c": 44.2,
    "arborizacao_5plus_pct": 42.0,
    "arborizacao_pct": 76.5,
    "obstaculo_calcada_pct": 62.0,   # calcada_livre_pct é derivado automaticamente (38.0)
    "rampa_pct": 28.0,
    "calcada_pct": 95.0,
    "bueiro_pct": 38.0,
    "asfalto_pct": 97.0,
    "iluminacao_pct": 99.4,
    "ponto_onibus_pct": 12.5,
    "ciclovia_pct": 4.5,
    "alfabetizacao_pct": 95.8,
    "alfabetizacao_resp_pct": 94.6,
})

print(resultado["qualidade_vida"], resultado["iqv_faixa"])
print(
    resultado["pilar_saneamento"],
    resultado["pilar_clima_verde"],
    resultado["pilar_caminhabilidade"],
    resultado["pilar_infra"],
    resultado["pilar_educacao"],
)
```

Exemplo rápido com **Pandas** (lendo os dados oficiais prontos):
```python
import pandas as pd

df = pd.read_csv("dados/iqv_the_v1_bairros.csv")
elegiveis = df[df["iqv_elegivel"] == True]

# Bairros populosos (>= 10 mil hab.) com menor IQV-THE
criticos_pop = (
    elegiveis[elegiveis["populacao"] >= 10_000]
    .sort_values("qualidade_vida")
    [["rank_indice_geral", "nome", "zona", "populacao", "qualidade_vida", "pilar_saneamento", "pilar_clima_verde"]]
)
print(criticos_pop.head(10).to_string(index=False))
```

---

## Caminho 3 — Reexecutar todos os pipelines oficiais do zero (IBGE + NASA/Landsat 9)

Se você quiser **baixar novamente os dados brutos direto dos servidores do IBGE e da Microsoft Planetary Computer (Landsat 9)** e reconstruir tudo do zero:

### 1. Criar ambiente virtual e instalar dependências geoespaciais
> Os scripts do IBGE usam só a biblioteca padrão do Python; as dependências de [`requirements-pipelines.txt`](./requirements-pipelines.txt) são necessárias apenas para o processamento orbital do Landsat 9 (`rasterio`, `shapely`, `pyproj`, `planetary-computer`, `numpy`).

**Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r iqv-the/requirements-pipelines.txt
```

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r iqv-the\requirements-pipelines.txt
```

### 2. Rodar os pipelines na ordem oficial
```bash
cd 01-bairros-e-clima

# Opção A: rodar toda a suíte oficial (IBGE + InfoDengue + Landsat 9 + IQV-THE v1.0)
python pipelines/sync_all.py

# Opção B: rodar apenas os 3 pipelines necessários para o IQV-THE v1.0
python pipelines/fetch_ibge_teresina.py
python pipelines/fetch_landsat_heat.py
python pipelines/fetch_ibge_qualidade_vida.py
```

### 3. Atualizar e auditar os arquivos em `iqv-the/dados/`
```bash
cd ..
python iqv-the/iqv_the.py --export-from-censo
python iqv-the/iqv_the.py --verify
```

---

## Caminho 4 — Subir o Painel Interativo da Teresinapédia (Mapa, Zonas, Comparador e Card PNG)

Se você quiser explorar o `IQV-THE v1.0` visualmente com mapa coroplético, comparador A vs B, radiografia das 5 zonas, exportação PNG/CSV e Copiloto IA:

### Pré-requisito
- **Node.js 20+** e **npm**

```bash
cd 01-bairros-e-clima
npm install
npm run dev
```

Abra **`http://localhost:3000/bairros`** no navegador.

> **Windows (PowerShell com ExecutionPolicy restrita):** substitua `npm` por `npm.cmd` (`npm.cmd install` e `npm.cmd run dev`).

---

## Dúvidas frequentes (Troubleshooting)

- **`ModuleNotFoundError: No module named 'rasterio'` ao rodar `sync_all.py`:** instale as dependências de satélite com `pip install -r iqv-the/requirements-pipelines.txt` (ou rode apenas `fetch_ibge_qualidade_vida.py` usando o `landsat_calor_teresina.json` já versionado no repositório).
- **Acentos estranhos no Excel:** use **Dados → De Texto/CSV** e confirme a origem do arquivo como **65001: Unicode (UTF-8)**.
- **Por que `pilar_educacao` é menor que `alfabetizacao_pct`?** Porque o Pilar 5 usa a régua normativa **`75%–100%`** para gerar contraste entre os bairros (`84,2%` a `100%`). Ex.: `90%` de alfabetização corresponde a `(90 − 75) / 25 × 100 = 60,0` pontos no Pilar 5. Veja os detalhes em [`METODOLOGIA.md`](./METODOLOGIA.md#42-composição-intra-pilar-e-balizas-normativas-fixas-goalposts).
