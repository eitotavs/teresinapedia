# Pesquisa de Fontes e Viabilidade Técnica — Especiais #05 (`/servicos`) e #06 (`/politica`)

> **Escopo:** Rede Teresinapédia (`teresinapedia.online`) — Município de **Teresina (PI)**  
> **Identificadores Oficiais Verificados:** IBGE `2211001` · RFB/TOM `1219` · TSE `12190` · CNPJ Prefeitura `06.554.869/0001-64` · CNPJ Câmara Municipal `05.521.463/0001-12`  
> **Base Territorial no Monorepo:** `01-bairros-e-clima/public/data/ibge_censo_2022.json` (`866.300` hab., `123` bairros oficiais, `121` elegíveis ao IQV-THE) e `01-bairros-e-clima/public/data/teresina_geo.json`  
> **Data da Pesquisa:** 25/12/2026

---

## 1. Resumo Executivo de Viabilidade (Semaforização)

| Módulo / Sub-módulo | Rota | Semáforo | Diagnóstico Resumido |
| :--- | :--- | :---: | :--- |
| **#05 — Desertos de Serviços e Negócios** (RFB CNPJ + CNEFE 2022 + IBGE Censo 2022) | `/servicos` | 🟢 **VERDE** | Bases 100% públicas, sem autenticação/CAPTCHA e gratuitas. Requer pipeline Python em *streaming* (~7–7,5 GB ZIP) e estratégia em 3 camadas (CNEFE 2022 → `point-in-polygon` → aliases) para normalizar os 123 bairros IBGE. |
| **#06.3 — Empresas que Mais Dão Dor de Cabeça** (Consumidor.gov.br / Senacon) | `/politica` | 🟢 **VERDE** | **Maior *quick win* do pacote.** Microdados mensais em CSV aberto (`dados.mj.gov.br`), já anonimizados, com filtro direto `UF="PI"` e `Cidade="Teresina"`. Zero CAPTCHA. |
| **#06.1 (Fase A) — Hemiciclo Eleitoral 2024** (TSE Dados Abertos) | `/politica` | 🟢 **VERDE** | Dados completos dos 29 vereadores eleitos em Teresina (`CD_MUNICIPIO=12190`), votação por zona eleitoral, partidos/coligações, receitas e despesas de campanha via ZIP/CSV no CDN do TSE. |
| **#06.2 (Fase A) — Contratos, Licitações, DOM e Obras Federais** (TCE-PI REST + PNCP + Obrasgov + Querido Diário) | `/politica` | 🟢 **VERDE** *(com ressalva de cobertura)* | TCE-PI possui APIs REST abertas (`Portal da Cidadania`, `MURALIC`, `MURALCON`), PNCP e Obrasgov.br expõem APIs REST federais limpas, e o **Querido Diário** (OKBR) já indexa o DOM de Teresina (`2211001`). Requer validação da defasagem do *spider* do Querido Diário e descoberta do `idUnidadeGestora` no TCE-PI. |
| **#06.2 (Fase B) — Obras Municipais no ObrasWeb TCE-PI & Portal PMT** | `/politica` | 🟡 **AMARELO** | O Mural de Obras do TCE-PI (`sistemas.tce.pi.gov.br/obrasweb/mural/index.xhtml`) roda em **JSF/PrimeFaces (`.xhtml`)** focado em consulta interativa e PDF unitário, sem API REST pública documentada no mesmo padrão do MURALIC/MURALCON, com risco de *ViewState* stateful e barreiras anti-bot. |
| **#06.1 (Fase B) — Produção Legislativa da CMT** (Proposições / Votações) | `/politica` | 🟡 **AMARELO** *(risco 🔴 se exigir votação nominal automática)* | **Achado crítico:** a Câmara Municipal de Teresina (`teresina.pi.leg.br`) **não** expõe instância pública padronizada do SAPL Interlegis em `sapl.teresina.pi.leg.br` (no PI, o SAPL público documentado é o da ALEPI em `sapl.al.pi.leg.br`). A CMT usa portal próprio e Acervo Digital historicamente hospedado em IP direto (`200.23.153.x`). Exige inspeção manual da interface atual ou pedido via LAI antes de automatizar. |

---

## 2. Tabela Consolidada de Fontes Oficiais Verificadas

| Módulo | Fonte / Órgão | URL Oficial Verificada | Formato | Periodicidade | Auth / CAPTCHA | Licença / Base Legal | Risco Técnico |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `#05` | **RFB — Dados Abertos CNPJ** | `https://arquivos.receitafederal.gov.br/dados/cnpj/dados_abertos_cnpj/` *(catálogo: `https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-da-pessoa-juridica---cnpj`)* | ZIP contendo CSV plano (`;`, `ISO-8859-1`, sem cabeçalho) | Mensal (pastas `AAAA-MM`) | Nenhum | Dados Abertos (Dec. 8.777/2016) | **Médio:** volume alto (~7,5 GB ZIP / ~21 GB extraído); RFB ocasionalmente altera path/hash Nextcloud WebDAV (ex.: token `YggdBLfdninEJX9`). |
| `#05` | **IBGE — CNEFE 2022 (Teresina)** | `https://ftp.ibge.gov.br/Censo_Demografico_2022/CNEFE/` → `22_PI/2211001_TERESINA.zip` | ZIP / CSV (`CEP`, `LATITUDE`, `LONGITUDE`) | Estática (Censo 2022) | Nenhum | Dados Abertos IBGE | **Baixo:** download único; resolve geocodificação de CEPs offline sem API paga. |
| `#05` | **IBGE — Censo 2022 (Local)** | Já ingerido no monorepo: `01-bairros-e-clima/public/data/ibge_censo_2022.json` e `teresina_geo.json` | JSON / GeoJSON | Estática (Censo 2022) | N/A (local) | Dados Abertos IBGE | **Muito Baixo:** já auditado no Especial `#01`. |
| `#06.1` | **TSE — Dados Abertos Eleições 2024** | `https://cdn.tse.jus.br/estatistica/sead/odsele/consulta_cand/consulta_cand_2024.zip`<br>`https://cdn.tse.jus.br/estatistica/sead/odsele/votacao_candidato_munzona/votacao_candidato_munzona_2024.zip`<br>`https://cdn.tse.jus.br/estatistica/sead/odsele/prestacao_contas/prestacao_de_contas_eleitorais_candidatos_2024.zip` | ZIP / CSV por UF (`_PI.csv`, `;`, `ISO-8859-1`) | Consolidada (retificações esporádicas de contas) | Nenhum | Dados Abertos TSE | **Muito Baixo:** CDN estável, schema maduro, chave `SQ_CANDIDATO`. |
| `#06.1` | **TSE — DivulgaCandContas** | `https://divulgacandcontas.tse.jus.br` | Web / API REST JSON (não oficializada como SLA) | Eventual (julgamento de contas) | Sem login; rate-limit / WAF moderado | Público TSE | **Baixo:** usar apenas para fotos oficiais de urna ou checagem pontual; preferir CDN para ingestão. |
| `#06.1` | **Câmara Municipal de Teresina (CMT)** | `https://www.teresina.pi.leg.br` *(Acervo Digital historicamente em faixa IP `200.23.153.x`)* | HTML / PDF *(SAPL REST aberto não confirmado)* | Contínua (sessões/proposições) | A verificar ao vivo (possível instabilidade/TLS em IP direto) | LAI (Lei 12.527/2011) | **Alto:** ausência de API SAPL padrão verificada; dependência de inspeção do sistema atual ou pedido LAI. |
| `#06.2` | **Querido Diário (OKBR) — DOM Teresina** | `https://api.queridodiario.ok.org.br/docs` (`GET /gazettes?territory_ids=2211001`) | API REST JSON + link para texto extraído e PDF | Diária (sujeita à saúde do *spider*) | Nenhum (API pública; respeitar rate-limit) | Código aberto / dados públicos | **Baixo-Médio:** evita scraping direto do DOM, mas requer monitoramento da data da última edição indexada. |
| `#06.2` | **DOM Teresina (PMT — Primária)** | `https://dom.pmt.pi.gov.br` *(padrão PDF: `/admin/upload/DOM[Número]-[Data]-ASSINADO.pdf`)* | PDF diário + busca web | Diária (dias úteis + extras) | Sem login; possível instabilidade ou PDFs parcialmente imagem | Ato Oficial Municipal | **Médio:** parsing de PDF semiestruturado; PDFs escaneados exigiriam OCR. Usar como fallback/fonte de link oficial. |
| `#06.2` | **TCE-PI — APIs Dados Abertos** | `https://sistemas.tce.pi.gov.br/api/portaldacidadania`<br>`https://sistemas.tce.pi.gov.br/muralic/api`<br>`https://sistemas.tce.pi.gov.br/muralcon/api`<br>*(OpenAPI `docs.json` via `https://www.tcepi.tc.br`)* | API REST JSON (OpenAPI 3.0) | Contínua / mensal (conforme envio TCEnvia) | Aberta (sem token complexo; validar headers/rate-limit ao vivo) | Dados Abertos TCE-PI | **Baixo-Médio:** descobrir e fixar os `idUnidadeGestora` de Teresina (Prefeitura, Secretarias, FMS, STRANS, ETURB, CMT). |
| `#06.2` | **TCE-PI — ObrasWeb (Mural de Obras)** | `https://sistemas.tce.pi.gov.br/obrasweb/mural/index.xhtml` | Web JSF/PrimeFaces + PDF unitário | Contínua (envio jurisdicionados) | Sem login; provável proteção anti-bot / JSF `ViewState` | Público TCE-PI | **Alto:** sem endpoint JSON bulk documentado; scraping frágil. |
| `#06.2` | **PNCP (Governo Federal)** | `https://pncp.gov.br/api/consulta/v1/orgaos/06554869000164/contratacoes` *(e portal `https://pncp.gov.br`)* | API REST JSON paginada | Diária / tempo real | Nenhum | Lei 14.133/2021 / Dados Abertos | **Baixo:** cobre contratações sob Nova Lei de Licitações de PMT (`06554869000164`) e CMT (`05521463000112`). |
| `#06.2` | **Obrasgov.br (MGI)** | `https://api-publica.obrasgov.gestao.gov.br` *(Swagger/OpenAPI; substitui legado `api.obrasgov.gestao.gov.br`)* | API REST JSON | Periódica (execução federal) | Nenhum | Dados Abertos MGI | **Baixo:** cobre apenas obras com recursos federais em Teresina (`2211001`); não substitui obras 100% municipais. |
| `#06.2` | **Portal da Transparência PMT** | `https://transparencia.pmt.pi.gov.br` | Web / exportações pontuais | Contínua / mensal | Sem login (validar export CSV/WAF ao vivo) | LAI / Lei da Transparência | **Médio:** usado como conferência/complemento para obras municipais. |
| `#06.3` | **Consumidor.gov.br (Senacon / MJSP)** | `https://dados.mj.gov.br/dataset/reclamacoes-do-consumidor-gov-br` *(CKAN API: `/api/3/action/package_show?id=reclamacoes-do-consumidor-gov-br`)*<br>`https://www.consumidor.gov.br/pages/dadosabertos/externo/` | CSV (`;`, `UTF-8` / `UTF-8-SIG`, com cabeçalho) | Mensal (reclamações finalizadas) | Nenhum nos arquivos abertos | Dados Abertos MJSP (Dec. 8.777/2016) | **Muito Baixo:** arquivos grandes (dezenas a centenas de MB/lote), mas triviais de filtrar em streaming para `UF="PI"` e `Cidade="Teresina"`. |

---

## 3. Detalhamento Técnico — Especial #05 (`05-desertos-servicos-cnpj/` → `/servicos`)

### 3.1 Receita Federal do Brasil (CNPJ): Layout, Código de Teresina e Pegadinhas

1. **Armadilha do Código de Município (CRÍTICO):**
   - A coluna 21 (`MUNICÍPIO`) dos arquivos `Estabelecimentos*.zip` **não utiliza o código IBGE (`2211001`)**. Ela utiliza o **código TOM/RFB de 4 dígitos**.
   - Para **Teresina (PI)**, o código TOM oficial é **`1219`**.
   - **Boa prática obrigatória no ETL:** nunca depender apenas de constante mágica; na etapa 0 do pipeline, abrir `Municipios.zip`, confirmar que o código `1219` resolve para `TERESINA` e abortar com erro explícito se houver divergência.

2. **Arquivos Necessários do Lote Mensal (`AAAA-MM/`):**
   - **Lote completo nacional:** ~7 GB a 7,5 GB compactados (~20–21 GB descompactados).
   - **Subconjunto estritamente necessário para `#05`:**
     - `Municipios.zip` (~100 KB) — validação de `1219 = TERESINA`.
     - `Cnaes.zip` (~100 KB) — descrições oficiais dos CNAEs.
     - `Estabelecimentos0.zip` a `Estabelecimentos9.zip` (~4–5 GB total compactado) — tabela principal com endereço, situação cadastral e CNAEs.
     - `Empresas0.zip` a `Empresas9.zip` (~1,5–2 GB total compactado) — `CNPJ BÁSICO`, `RAZÃO SOCIAL`, `NATUREZA JURÍDICA`, `CAPITAL SOCIAL`, `PORTE DA EMPRESA` (opcional se só precisar de contagem, mas valioso para segmentar micro/pequena/média-grande empresa e filtrar órgãos públicos pela natureza jurídica).
     - `Simples.zip` (~250 MB compactado) — contém `OPÇÃO PELO MEI` (`S`/`N`), **essencial** para separar MEIs residenciais de estabelecimentos comerciais estruturados.
   - **Desnecessários para `#05`:** `Socios0..9.zip` (não baixar — economiza ~1,5 GB e reduz superfície LGPD).

3. **Layout Oficial de `Estabelecimentos` (30 campos, sem cabeçalho, `;`, `ISO-8859-1`):**
   - `0` (`01`): `CNPJ BÁSICO` (8 chars — **sempre ler como `str`!** A partir de julho/2026 a RFB inicia a transição para **CNPJ alfanumérico**; converter para `int` quebrará o pipeline).
   - `1` (`02`): `CNPJ ORDEM` (4 chars, `0001` = matriz)
   - `2` (`03`): `CNPJ DV` (2 chars)
   - `3` (`04`): `IDENTIFICADOR MATRIZ/FILIAL` (`1` Matriz, `2` Filial)
   - `4` (`05`): `NOME FANTASIA`
   - `5` (`06`): `SITUAÇÃO CADASTRAL` (**filtrar `== "02"` para Ativa**; `01` Nula, `03` Suspensa, `04` Inapta, `08` Baixada)
   - `6` (`07`): `DATA SITUAÇÃO CADASTRAL` (`AAAAMMDD`)
   - `10` (`11`): `DATA DE INÍCIO ATIVIDADE` (`AAAAMMDD` — permite métrica editorial de *aberturas por ano/bairro* e *idade mediana dos negócios*)
   - `11` (`12`): `CNAE FISCAL PRINCIPAL` (7 dígitos, sem pontuação, ex.: `4771701`)
   - `12` (`13`): `CNAE FISCAL SECUNDÁRIA` (múltiplos códigos de 7 dígitos separados por vírgula)
   - `13–16` (`14–17`): `TIPO LOGRADOURO`, `LOGRADOURO`, `NÚMERO`, `COMPLEMENTO`
   - `17` (`18`): `BAIRRO` *(texto livre sujeito a ruído cadastral)*
   - `18` (`19`): `CEP` (8 dígitos)
   - `19` (`20`): `UF` (**filtrar `== "PI"`**)
   - `20` (`21`): `MUNICÍPIO` (**filtrar `== "1219"`**)
   - `21–27` (`22–28`): Telefones, fax e e-mail — **DESCARTAR imediatamente na leitura (nunca persistir nem exportar — LGPD)**.

4. **Observação sobre Instabilidade de URL da RFB:**
   - A RFB historicamente alterna entre diretórios HTTP diretos (`/dados/cnpj/dados_abertos_cnpj/AAAA-MM/`) e links públicos Nextcloud/WebDAV com token de compartilhamento (ex.: `YggdBLfdninEJX9`).
   - O script de ingestão deve aceitar `--base-url` configurável (ou descobrir a última competência `AAAA-MM` automaticamente via índice HTML/CKAN do `dados.gov.br`), usar `Range`/retry com backoff exponencial e suportar `--local-dir` para rodar sobre arquivos baixados previamente com `aria2c`/`curl -C -`.

---

### 3.2 Arquitetura do Pipeline Python em Streaming (Baixo Uso de Memória e Disco)

**Princípio:** jamais descompactar os 21 GB no disco nem carregar `pandas.read_csv()` sobre o arquivo nacional inteiro. Um fluxo em **2 passadas em streaming** processa o Brasil inteiro consumindo **< 250 MB de RAM** e **< 100 MB de saída local**:

```text
[Estabelecimentos0..9.zip] (1 por vez, em streaming via zipfile + io.TextIOWrapper)
   │  Filtro imediato em memória:
   │  row[19] == "PI" and row[20] == "1219" and row[5] == "02"
   │  Descarta imediatamente colunas 21..27 (telefones/e-mail)
   ▼
[~100k–160k estabelecimentos ativos de Teresina] → SQLite temporário ou Parquet (~15 MB)
   │  Extrai set(cnpj_basico) (~100k chaves = ~10 MB RAM)
   ▼
[Simples.zip] + [Empresas0..9.zip] (1 por vez, em streaming)
   │  Filtro imediato: row[0] in set_cnpj_basico
   ▼
[Join por cnpj_basico] → anexa flag is_mei, porte, natureza_juridica
   ▼
[Geocodificação/Bairro em 3 Camadas: CNEFE 2022 + teresina_geo.json + Aliases]
   ▼
[Cruzamento com ibge_censo_2022.json (123 bairros)]
   ▼
public/data/desertos_servicos_teresina.json (< 400 KB, apenas agregados por bairro/zona/categoria)
```

**Snippet de referência do núcleo de streaming:**

```python
import csv
import io
import zipfile
from pathlib import Path

def iter_estabelecimentos_teresina(zip_path: Path, cod_tom: str = "1219"):
    with zipfile.ZipFile(zip_path, "r") as zf:
        member = zf.namelist()[0]
        with zf.open(member, "r") as raw:
            text_stream = io.TextIOWrapper(raw, encoding="latin-1", newline="")
            reader = csv.reader(text_stream, delimiter=";", quotechar='"')
            for row in reader:
                if len(row) < 21:
                    continue
                if row[19] == "PI" and row[20] == cod_tom and row[5] == "02":
                    yield {
                        "cnpj_basico": row[0],
                        "cnpj_14": f"{row[0]}{row[1]}{row[2]}",
                        "matriz_filial": row[3],
                        "data_inicio": row[10],
                        "cnae_principal": row[11],
                        "cnae_secundaria": row[12],
                        "bairro_raw": row[17],
                        "cep": row[18].zfill(8) if row[18] else "",
                    }
```

> **Dica de armazenamento em GitHub Actions / máquina local:** baixar 1 arquivo `Estabelecimentos{i}.zip` (~450–600 MB), processar em streaming e remover o ZIP antes de baixar o próximo (`i+1`). Pico de disco < 1 GB!

---

### 3.3 Estratégia de Mapeamento para os 123 Bairros Oficiais IBGE (Resolvendo o Ruído Real de Teresina)

A inspeção direta de `01-bairros-e-clima/public/data/ibge_censo_2022.json` revelou **armadilhas reais de grafia na malha oficial do IBGE de Teresina** que fariam um match simples por texto perder milhares de estabelecimentos:
- **Acentuação e caixa divergentes no IBGE:** `Iningá` (com acento agudo no IBGE vs `Ininga` na RFB/Correios), `Angelica` (sem acento no IBGE vs `Angélica`), `Monte castelo`, `Cidade jardim`, `Flor do campo` (segunda palavra em minúscula no IBGE).
- **Abreviações e preposições oficiais vs populares:**
  - `N.S.das Graças` (IBGE) ↔ `NOSSA SENHORA DAS GRACAS`, `N S DAS GRACAS`, `N SRA DAS GRACAS` (RFB)
  - `Parque do Piauí` (IBGE) ↔ `PARQUE PIAUI`, `PQ PIAUI` (RFB)
  - `Marquês de Paranaguá` (IBGE) ↔ `MARQUES`, `MARQUES DE PARANAGUA` (RFB)
  - `Itararé` (IBGE) ↔ `DIRCEU`, `DIRCEU ARCOVERDE`, `CONJ DIRCEU`, `GRANDE DIRCEU` (RFB — erro clássico de Teresina!)
  - `Santa Maria` (IBGE) ↔ `SANTA MARIA DA CODIPI`, `STA MARIA DA CODIPI` (RFB)
  - `Jóquei` (IBGE) ↔ `JOQUEI CLUBE`, `JOCKEY`, `JOCKEY CLUB` (RFB)
  - `Centro` (IBGE) ↔ `CENTRO (NORTE)`, `CENTRO (SUL)`, `CENTRO NORTE`, `CENTRO SUL` (RFB/Correios)
  - `Pio XII` (IBGE) ↔ `PIO 12` (RFB)
  - `Água Mineral`, `Acarapé`, `Piçarra`, `Piçarreira`, `São Cristóvão`, `São João`, `São Joaquim`, `São Lourenço`, `São Pedro`, `São Raimundo`, `São Sebastião`, `Vila São Francisco`, `Morro da Esperança`, `Fátima`, `Três Andares`, `Árvores Verdes`, `Mafuá`, `Pirajá`, `Socopó` (variações sem acento/abreviação `S.`, `STA.`, `VL.`, `PQ.`, `CONJ.`).

**Solução em 3 Camadas (Determinística, 100% Gratuita e Offline):**

1. **Camada 1 — Georreferenciamento Oficial via IBGE CNEFE 2022 + `teresina_geo.json` (Prioritária):**
   - Baixar 1 vez o arquivo oficial do IBGE `2211001_TERESINA.zip` do CNEFE 2022 (`https://ftp.ibge.gov.br/Censo_Demografico_2022/CNEFE/`).
   - Construir uma tabela de lookup `cep_to_bairro_ibge.json`: para cada `CEP` presente no CNEFE de Teresina, calcular a mediana de `(LONGITUDE, LATITUDE)` (e checar dispersão: se >85% dos pontos daquele CEP caem dentro de um único polígono de `teresina_geo.json` via `shapely` `point-in-polygon`, atribuir diretamente o `id` do bairro IBGE).
   - *Vantagem:* corrige automaticamente empresas que cadastraram "Dirceu", "Centro Sul", "Santa Maria da Codipi" ou deixaram o campo `BAIRRO` com erro de digitação, pois o **CEP de logradouro em Teresina** (`64000-001` a `64099-999`) aponta direto para o polígono oficial do bairro!
   - *Limitação conhecida de CEP:* CEPs genéricos (ex.: `64000-000` ou CEPs de avenidas longas que cruzam 2+ bairros como Av. Frei Serafim, Av. João XXIII ou Av. Barão de Gurgueia) devem ser sinalizados como *ambíguos* no lookup e encaminhados para a Camada 2 (ou desambiguados por `CEP + NUM_ENDERECO` no CNEFE).

2. **Camada 2 — Normalização Textual + Dicionário Explícito de Aliases de Teresina:**
   - Aplicada quando o CEP estiver ausente, inválido, não constar no CNEFE ou for ambíguo entre múltiplos polígonos.
   - Normalização: `unicodedata.normalize('NFKD')` → remove acentos → uppercase → remove pontuação → expande abreviações (`PQ ` → `PARQUE `, `VL ` → `VILA `, `N S ` / `NS ` → `NOSSA SENHORA `, `STA ` → `SANTA `, `S ` → `SAO `, `CONJ ` → ``).
   - Tabela JSON versionada no repositório (`aliases_bairros_teresina.json`) cobrindo os casos reais acima (ex.: `DIRCEU ARCOVERDE` → `Itararé`, `SANTA MARIA DA CODIPI` → `Santa Maria`, `CENTRO SUL` → `Centro`, `PARQUE PIAUI` → `Parque do Piauí`, etc.).

3. **Camada 3 — Bucket de Auditoria Transparente (`nao_mapeado` / `zona_rural`):**
   - Estabelecimentos com CEP de zona rural (Teresina tem extensa área rural fora dos 123 polígonos urbanos) ou endereço irreconhecível **não** são forçados para um bairro por fuzzy matching agressivo.
   - Registrar no `manifest.json` do Especial `#05`: `total_ativos_teresina`, `mapeados_camada1_cnefe_pct`, `mapeados_camada2_alias_pct`, `zona_rural_ou_nao_mapeado_pct`. Meta de qualidade: **≥ 88–92% dos estabelecimentos urbanos mapeados** com método auditável.

---

### 3.4 Taxonomia de CNAEs 2.3 para Serviços Essenciais (Verificada IBGE/CONCLA)

Na RFB, os códigos aparecem com **7 dígitos sem máscara** (ex.: `4771-7/01` → `4771701`).

| Categoria Editorial (`/servicos`) | Códigos CNAE 2.3 (RFB 7 dígitos) | Descrição Oficial IBGE/CONCLA | Observação Metodológica / MEI |
| :--- | :--- | :--- | :--- |
| **1. Farmácias e Drogarias** | `4771701`, `4771702` | Comércio varejista de produtos farmacêuticos sem (`01`) e com (`02`) manipulação | MEI **não permitido** → excelente sinal de estabelecimento físico real! |
| **2. Supermercados e Mercearias** | `4711301`, `4711302`, `4712100` | Hipermercados (`4711301`, >5.000 m²), Supermercados (`4711302`, 300–5.000 m²), Minimercados/Mercearias (`4712100`, <300 m²) | Separar subindicador *Super/Hipermercados* (sem MEI) de *Minimercados/Mercearias* (aceita MEI). |
| **3. Padarias e Confeitarias** | `4721102`, `1091102` | Padaria/confeitaria com predominância de revenda (`4721102`) ou produção própria (`1091102`) | **Ambos permitem MEI** (confeiteiros domésticos inflam a contagem) → aplicar filtro/toggle `Sem MEI` como padrão para "padaria de rua". |
| **4. Academias e Fitness** | `9313100` | Atividades de condicionamento físico (musculação, pilates, funcional, crossfit) | MEI **não permitido** → bom sinal de ponto comercial (inclui estúdios pequenos). |
| **5. Clínicas, Consultórios e Labs** | `8630501`, `8630502`, `8630503`, `8630504`, `8640202` | Atividade médica ambulatorial (cirúrgica `01`, exames `02`, consultas `03`), odontológica (`04`) e laboratórios clínicos (`8640202`) | MEI não permitido. **Ressalva obrigatória:** mede oferta *privada/CNPJ próprio*; UBS/UPAs da FMS frequentemente não constam como CNPJs independentes por bairro (deixar explícito na UI e prever cruzamento futuro com CNES/DATASUS). |
| **6. Escolas (Educação Básica)** | `8511200`, `8512100`, `8513900`, `8520100` | Creche (`8511200`), Pré-escola (`8512100`), Ensino Fundamental (`8513900`), Ensino Médio (`8520100`) | MEI não permitido. **Ressalva crítica:** captura principalmente a **rede privada**; escolas municipais/estaduais costumam compartilhar o CNPJ da SEMEC/SEDUC (cruzamento complementar futuro com Censo Escolar INEP é altamente recomendado). |
| **7. Bancos, Lotéricas e Correspondentes** | `6421200`, `6422100`, `8299706`, `6619302` | Bancos comerciais (`6421200`), Bancos múltiplos c/ carteira comercial (`6422100`), Casas lotéricas (`8299706`), Correspondentes bancários (`6619302`) | MEI não permitido. Atenção: agências bancárias aparecem como **Filial (`matriz_filial == "2"`)** — jamais filtrar apenas matrizes! |
| **8. Restaurantes e Lanchonetes** | `5611201`, `5611203` | Restaurantes e similares (`5611201`); Lanchonetes, casas de chá, sucos e similares (`5611203`) | Alta presença de MEI e *dark kitchens* / delivery residencial → disponibilizar visão *Total* e *Excluindo MEI*. |

> **Regra para CNAE Principal vs. Secundária:** o indicador principal de "desertos de serviços" deve contar apenas **CNAE Fiscal Principal** (`row[11]`), pois empresas brasileiras frequentemente cadastram 10–30 CNAEs secundários genéricos por precaução contábil sem operar o serviço no local. A contagem com CNAEs secundários pode existir apenas como nota técnica ou métrica auxiliar de sensibilidade.

---

### 3.5 Cruzamento com o Censo 2022 (`ibge_censo_2022.json`) e Proteção Estatística

- **Fórmula padrão:**
  $$\text{Taxa}_{b,c} = \frac{\text{Estabelecimentos Ativos}_{b,c}}{\text{População Censo 2022}_b} \times 10.000$$
- **Compatibilidade total com o Especial `#01`:** reutilizar diretamente `id`, `nome`, `zona`, `populacao`, `iqv_elegivel` e `qualidade_vida` de `01-bairros-e-clima/public/data/ibge_censo_2022.json` — habilitando gráficos cruzados poderosos (*ex.: "Bairros com menor IQV-THE também são desertos de farmácias e bancos?"*).
- **Regras anti-distorção obrigatórias:**
  1. **Denominador mínimo no ranking relativo:** manter a inelegibilidade já adotada no `#01` para `Redonda` (`72` hab.) e `Santa Rosa` (`9` hab.), e aplicar **badge de baixa população residente** para bairros com `populacao < 1.000` (ex.: `Distrito Industrial`, `Zoobotânico`, `Embrapa`), evitando que 2 farmácias num bairro de 100 habitantes gerem "200 farmácias por 10 mil hab.".
  2. **Efeito População Flutuante / Centralidade:** sinalizar visualmente polos comerciais/hospitalares como `Centro`, `Ilhotas`, `Jóquei` e `Fátima`, onde a altíssima taxa por 10 mil moradores reflete atendimento à cidade inteira (população diurna/flutuante), e não consumo exclusivo dos residentes.
  3. **Definição de "Deserto de Serviço":** preferir definição objetiva e verificável — ex.: **0 estabelecimentos ativos no bairro** (*deserto absoluto*) ou **abaixo do 1º quartil (< P25) entre os 121 bairros elegíveis com população ≥ 5.000 hab.** (*baixa cobertura*).

---

## 4. Detalhamento Técnico — Especial #06 (`06-politica-obras-consumidor/` → `/politica`)

### 4.1 Sub-módulo 6.1 — Hemiciclo da Câmara Municipal de Teresina

#### A. Diagnóstico Real do SAPL / Sistema Legislativo da CMT (Alerta Crítico)
- **O que foi verificado:** ao contrário da Assembleia Legislativa do Piauí (`https://sapl.al.pi.leg.br`, que expõe SAPL Interlegis padrão com Django Rest Framework e OpenAPI `/api/schema/`), **não há confirmação de instância pública aberta do SAPL Interlegis no subdomínio `sapl.teresina.pi.leg.br`** para a Câmara Municipal de Teresina (`https://www.teresina.pi.leg.br`, CNPJ `05.521.463/0001-12`).
- Os registros indexados indicam que a CMT concentra informações institucionais (lista de vereadores, Mesa Diretora, comissões) em `teresina.pi.leg.br`, transparência fiscal em módulos próprios/integrados (incluindo referências a `transparenciapiaui.com.br`) e consultas de leis/proposituras num **Acervo Digital** historicamente servido por endereço IP direto na faixa `200.23.153.x` (típico de servidor local/Interlegis legado, frequentemente sem certificado TLS válido em domínio institucional ou sem API JSON documentada).
- **Decisão técnica recomendada (Divisão em 2 Fases):**
  - **Fase A (Imediata — 🟢 Verde):** construir o **Hemiciclo Eleitoral 2025–2028** 100% a partir dos **Dados Abertos do TSE 2024** (os 29 vereadores eleitos, suplentes em exercício, bancadas partidárias, federações, distribuição de votos pelas zonas eleitorais de Teresina, patrimônio/receitas/despesas de campanha e custo médio por voto).
  - **Fase B (Após verificação manual / LAI — 🟡 Amarelo):** auditar em navegador real o link vigente de "Atividade Legislativa / Proposituras" em `teresina.pi.leg.br`. Se houver endpoint JSON/HTML limpo e estável, construir o ingestor de matérias; caso contrário, **protocolar pedido formal via e-SIC / LAI à CMT** solicitando a exportação semestral em CSV/JSON das proposições da legislatura 2025–2028 (número, tipo, data, autor(es), ementa, situação de tramitação).

#### B. Ingestão dos Dados Abertos do TSE (Eleições Municipais 2024)
- **Identificador de Teresina no TSE:** `SG_UF == "PI"` e `CD_MUNICIPIO == 12190` (ou `SG_UE == "12190"`), cargo `DS_CARGO == "VEREADOR"` (e opcionalmente `PREFEITO` para contexto).
- **Arquivos oficiais no CDN (`https://cdn.tse.jus.br/estatistica/sead/odsele/`):**
  1. `consulta_cand/consulta_cand_2024.zip` → extrair apenas `consulta_cand_2024_PI.csv` (`SQ_CANDIDATO`, `NR_CANDIDATO`, `NM_URNA_CANDIDATO`, `SG_PARTIDO`, `NM_COLIGACAO`, `DS_COMPOSICAO_COLIGACAO`, `DS_SIT_TOT_TURNO`, `DS_GRAU_INSTRUCAO`, `DS_COR_RACA`, `DS_OCUPACAO`, `VR_DESPESA_MAX_CAMPANHA`).
  2. `votacao_candidato_munzona/votacao_candidato_munzona_2024.zip` → extrair `votacao_candidato_munzona_2024_PI.csv` (`SQ_CANDIDATO`, `NR_ZONA`, `QT_VOTOS_NOMINAIS`, `CD_SIT_CAND_TOT` / `DS_SIT_CAND_TOT`). Permite mapear em quais zonas eleitorais de Teresina cada vereador concentrou seus votos!
  3. `prestacao_contas/prestacao_de_contas_eleitorais_candidatos_2024.zip` → extrair `receitas_candidatos_2024_PI.csv` (`DS_ORIGEM_RECEITA`, `DS_FONTE_RECEITA`, `VR_RECEITA`) e `despesas_contratadas_candidatos_2024_PI.csv` (`DS_TIPO_DESPESA`, `VR_DESPESA_CONTRATADA`, `VR_DESPESA_PAGA`, `NR_CPF_CNPJ_FORNECEDOR`, `NM_FORNECEDOR`).
- **Padrão técnico:** separador `;`, encoding `ISO-8859-1` (`latin-1`), valores monetários com vírgula decimal brasileira (`1234,56`), chave de junção universal `SQ_CANDIDATO` (string).
- **Atenção a mudanças pós-eleição:** vereadores licenciados para assumir secretarias municipais dão lugar a suplentes; manter um pequeno arquivo curado `mandato_atual_override.json` (com link para publicação no DOM/CMT) para refletir a composição real em plenário sem alterar o dado histórico oficial do TSE.

#### C. Estratégia Auditável e Apartidária de Classificação de Matérias Legislativas (Fase B)
Para evitar qualquer acusação de viés partidário ou "caixa-preta de IA", a classificação deve ser **100% determinística, baseada em taxonomia pública versionada (`regras_classificacao_v1.json`)**:

| Categoria | Critério Objetivo (Tipo + Regex na Ementa) | Tratamento Editorial |
| :--- | :--- | :--- |
| **1. Honrarias e Homenagens** | `titulo de cidadan`, `cidadao teresinense`, `medalha`, `comenda`, `voto de aplauso`, `voto de pesar`, `mocao de congratulac`, `mocao de louvor`, `homenagem` | Contabilizado separadamente como *Homenagens e Moções*. |
| **2. Denominação de Logradouros e Datas** | `denomina`, `da denominacao`, `nome de rua`, `praca`, `avenida`, `institui o dia municipal`, `semana municipal`, `calendario oficial` | Contabilizado separadamente como *Nomes de Rua e Datas Comemorativas*. |
| **3. Declaração de Utilidade Pública** | `utilidade publica` | **Categoria própria** (não misturar com "homenagem vazia", pois entidades beneficentes precisam desse título legal para celebrar convênios e receber emendas). |
| **4. Políticas Públicas e Normas Urbanas** | Projetos de Lei Ordinária/Complementar/Emenda à Lei Orgânica **fora** das classes 1–3, subcategorizados por tema (`Orçamento/Tributos`, `Mobilidade/Transporte`, `Saúde`, `Educação`, `Meio Ambiente/Clima`, `Urbanismo/Saneamento`, `Economia/Consumidor`). | Destaque principal para análise de impacto urbano — sempre diferenciando *Apresentado* vs. *Aprovado/Sancionado*. |
| **5. Fiscalização e Requerimentos** | `requerimento`, `indicacao`, `pedido de informacao`, `audiencia publica`, `convocacao`, `cpi`, pedidos de manutenção (asfalto, iluminação, capina, semáforo). | Separado de Projetos de Lei (pois vereadores apresentam centenas de requerimentos operacionais que distorceriam comparações se somados a PLs). |

**Regra de transparência radical:** cada matéria exibida na interface deve mostrar: *(1)* ementa original literal, *(2)* tipo e data, *(3)* tag de categoria + regra exata que acionou a classificação, *(4)* link direto ao documento oficial da CMT, e *(5)* botão *"Reportar erro de classificação"*.

---

### 4.2 Sub-módulo 6.2 — Diário Oficial, Contratos e Obras Públicas

#### A. Diário Oficial do Município (DOM Teresina) — Arquitetura Híbrida
1. **Via Primária Recomendada (API Aberta — 🟢 Verde): Querido Diário (Open Knowledge Brasil)**
   - Teresina (`territory_ids=2211001`) já possui cobertura integrada no **Querido Diário**, que realiza o scraping do `dom.pmt.pi.gov.br`, extrai texto dos PDFs e oferece busca textual estruturada via REST:
     - Documentação OpenAPI: `https://api.queridodiario.ok.org.br/docs`
     - Endpoint de consulta: `GET https://api.queridodiario.ok.org.br/gazettes?territory_ids=2211001&querystring=...&published_since=YYYY-MM-DD`
   - **Vantagens:** elimina manutenção de scraper do DOM, devolve excertos com highlight, data, número da edição, URL do `.txt` completo e URL do PDF oficial da PMT.
   - **Risco a mitigar:** verificar no smoke-test a data da edição mais recente indexada para `2211001`. Se o *spider* do Querido Diário estiver defasado (>7 dias), acionar fallback ético ou contribuir com PR no repositório `okfn-brasil/querido-diario`.
2. **Via Direta / Fallback: `https://dom.pmt.pi.gov.br`**
   - Publicação em PDF diário (padrão observado: `https://dom.pmt.pi.gov.br/admin/upload/DOM[Número]-[Data]-ASSINADO.pdf`).
   - **Limitações de raspagem ética:** respeitar `robots.txt`, cadência baixa (1 req / 2–3 s), download apenas de edições novas por número/data. Atenção: extratos de contratos/aditivos publicados em texto nativo são legíveis via `pypdf`/`pdfplumber`, mas anexos escaneados como imagem exigiriam OCR (não vale o custo operacional para o MVP — sinalizar como "anexo em imagem não indexado").

#### B. TCE-PI + Fontes Federais Complementares (Contratos, Licitações e Obras)
O ecossistema do TCE-PI (`https://sistemas.tce.pi.gov.br`) divide-se em **dois níveis distintos de maturidade para ingestão**:

1. **Camada API REST Aberta do TCE-PI (🟢 Verde — Usar no MVP!):**
   - Documentada via especificação OpenAPI 3.0 (`docs.json`) no portal do TCE-PI (`https://www.tcepi.tc.br`), sem exigência de token complexo para consultas públicas:
     - **Portal da Cidadania (`/api/portaldacidadania`):** receitas (`/receitas/{idUnidadeGestora}/{exercicio}`), despesas por elemento/função (`/despesas/{idUnidadeGestora}/{exercicio}/porElemento`), maiores credores e documentos.
     - **MURALIC (`/muralic/api`):** listagem de unidades gestoras (`GET /muralic/api/ugs`, `GET /muralic/api/ugs/{idug}`), licitações com filtros e anexos (`/muralic/api/licitacoes/{idlic}/arquivos/{idarq}`).
     - **MURALCON (`/muralcon/api`):** contratos firmados, status, vigência, esfera administrativa e datas de alteração.
   - **Passo 1 obrigatório de ingestão:** consultar `GET /muralic/api/ugs` para mapear e fixar em arquivo de configuração todos os `idUnidadeGestora` pertencentes ao Município de Teresina (Administração Direta/PMT, FMS, SEMEC, SDU/SAADs, ETURB, STRANS, PRODATER, Câmara Municipal, etc.).

2. **Camada Federal Complementar — PNCP + Obrasgov.br (🟢 Verde — Alto Valor com Baixo Esforço!):**
   - **PNCP API (`https://pncp.gov.br/api/consulta/v1/...`):** traz licitações, dispensas, inexigibilidades e contratos publicados sob a Lei 14.133/2021 filtrando diretamente por CNPJ:
     - Prefeitura Municipal de Teresina: `06554869000164` (Unidade Compradora principal `981219 - CPI-PREFEITURA MUNICIPAL DE TERESINA`)
     - Câmara Municipal de Teresina: `05521463000112`
   - **Obrasgov.br API (`https://api-publica.obrasgov.gestao.gov.br`):** API REST oficial do MGI (Swagger/OpenAPI; substitui a antiga `api.obrasgov.gestao.gov.br`) filtrável por município IBGE `2211001`. Entrega obras de infraestrutura com recursos federais em Teresina (execução física, valores previstos/empenhados, status). *Nota editorial:* deixar claro que cobre apenas obras com investimento federal.

3. **Camada ObrasWeb TCE-PI & Portal PMT (🟡 Amarelo — Fase B):**
   - **ObrasWeb / Mural de Obras (`https://sistemas.tce.pi.gov.br/obrasweb/mural/index.xhtml`):** aplicação **JSF/PrimeFaces** centrada em formulários interativos e geração unitária de relatórios PDF. Não possui endpoint REST JSON público documentado no pacote do MURALIC/MURALCON e está sujeita a *ViewState* stateful e possíveis proteções anti-bot/CAPTCHA.
   - Os arquivos CSV estruturados de *Obras Realizadas* existem no protocolo de envio dos gestores (*TCEnvia* / *Documentação Web* / *SAGRES*), mas não como exportação bulk direta na tela pública.
   - **Recomendação:** não travar o lançamento do `/politica` por causa do ObrasWeb. Entregar a v1 com **MURALIC + MURALCON + Portal da Cidadania (TCE-PI) + PNCP + Obrasgov.br + Querido Diário (DOM)** — onde já é possível filtrar obras/engenharia por objeto e natureza da despesa — e avaliar na Fase B o ObrasWeb ou pedido LAI ao TCE-PI / Prefeitura (`transparencia.pmt.pi.gov.br`).

---

### 4.3 Sub-módulo 6.3 — Empresas que Mais Dão Dor de Cabeça (`Consumidor.gov.br`)

- **Fontes Oficiais Verificadas:**
  - Repositório CKAN do MJSP: `https://dados.mj.gov.br/dataset/reclamacoes-do-consumidor-gov-br`
  - Descoberta automatizada de recursos mensais via API CKAN: `GET https://dados.mj.gov.br/api/3/action/package_show?id=reclamacoes-do-consumidor-gov-br`
  - Página alternativa oficial da Senacon: `https://www.consumidor.gov.br/pages/dadosabertos/externo/`
- **Formato e Volume:**
  - Arquivos CSV mensais (ou anuais consolidados) de reclamações **finalizadas**, delimitador `;`, codificação `UTF-8` / `UTF-8-SIG` (prever fallback para `latin-1` em lotes mais antigos).
  - Volume nacional elevado (milhões de registros/ano → dezenas a centenas de MB por arquivo), mas o recorte de Teresina (`UF == "PI"` e `Cidade == "Teresina"`, normalizando caixa/acentos) representa uma fração enxuta (~10k–30k registros/ano), cabendo facilmente num JSON agregado `< 200 KB`.
- **Colunas Reais Verificadas no Dicionário Oficial:**
  - Geografia e perfil: `Região`, `UF`, `Cidade`, `Sexo`, `Faixa Etária`, `Canal de Origem`
  - Tempo: `Ano Abertura`, `Mês Abertura`, `Data Finalização`, `Tempo Resposta` (dias entre abertura e resposta)
  - Empresa e tema: `Nome Fantasia`, `Segmento de Mercado`, `Área`, `Assunto`, `Grupo Problema`, `Problema`, `Como Comprou Contratou`, `Procurou Empresa`
  - Desfecho e qualidade: `Respondida`, `Situação`, `Avaliação Reclamação` (`Resolvida`, `Não Resolvida`, `Não Avaliada`), `Nota do Consumidor` (escala `1` a `5`), `Total`
- **Métricas Editoriais Recomendadas para Teresina (Janela móvel de 12 meses + série histórica mensal):**
  1. **Ranking por Volume Absoluto** (Top 20 empresas mais reclamadas em Teresina)
  2. **Índice de Solução (%)** = `Resolvida / (Resolvida + Não Resolvida)` *(exclui `Não Avaliada` do denominador, seguindo a metodologia oficial da Senacon — ou exibir ambos explicitamente!)*
  3. **Nota Média do Consumidor (1–5)** e **Tempo Médio de Resposta (dias)**
  4. **Mapa de Problemas por Segmento** (*Bancos/Financeiras*, *Telecom*, *Energia/Água se presentes*, *Aéreas*, *E-commerce*) — ex.: cobrança indevida, dificuldade de cancelamento, oferta não cumprida, atraso na entrega.
- **Corte Estatístico Obrigatório:** para rankings de *menor taxa de solução* ou *pior nota média*, aplicar piso mínimo de volume em Teresina (ex.: **`n >= 30` reclamações avaliadas nos últimos 12 meses**) para impedir que uma empresa com 2 reclamações (0% resolvida) lidere artificialmente a lista.
- **Limitação Metodológica Obrigatória na UI:** apenas empresas voluntariamente/obrigatoriamente **cadastradas no Consumidor.gov.br** aparecem na base. Empresas locais menores não cadastradas ficam fora (e registros do Procon-PI/MPPI não integram automaticamente este CSV).

---

## 5. Cuidados Editoriais, LGPD e Apartidarismo

### 5.1 Conformidade LGPD (Lei nº 13.709/2018)

| Módulo | Risco LGPD Específico | Regra Obrigatória na Teresinapédia |
| :--- | :--- | :--- |
| **#05 (CNPJ / RFB)** | Dados de PJ não são dados pessoais, **mas MEIs e Empresários Individuais** frequentemente têm nome civil (e historicamente CPF em razões antigas) e **endereço residencial** no cadastro. | **Nunca** exportar CNPJs individuais, endereços, telefones (`DDD/TELEFONE`), e-mails (`CORREIO ELETRÔNICO`) ou nomes de MEIs no frontend/JSON público. Publicar **exclusivamente agregados por bairro, zona e categoria CNAE**. Descartar colunas 21–27 ainda no streaming. |
| **#06.1 (TSE / CMT)** | Dados eleitorais são públicos (interesse público/LAI), mas `consulta_cand` e `receitas` trazem `NR_CPF_CANDIDATO`, `NM_EMAIL_CANDIDATO` e CPFs/nomes de doadores pessoas físicas comuns. | **Descartar sempre** CPF e e-mail pessoal de candidatos. Para receitas de campanha, exibir apenas totais por origem/fonte (Fundo Eleitoral, Fundo Partidário, Recursos Próprios, Doações PF agregadas) e fornecedores PJ (CNPJ). |
| **#06.2 (DOM / TCE-PI)** | Atos do DOM e Portal da Cidadania podem citar CPFs de servidores, fiscais de contrato ou cidadãos em benefícios sociais. | Exibir apenas **CNPJs/Razões Sociais de contratadas PJ**, órgãos públicos, objetos, valores e datas. Aplicar sanitização regex de CPF (`\d{3}\.\d{3}\.\d{3}-\d{2}`) antes de publicar qualquer excerto textual do DOM. |
| **#06.3 (Consumidor.gov.br)** | Base já anonimizada pela Senacon, sem identificação do reclamante. | Publicar apenas agregados por empresa/segmento/problema/mês; evitar células com `n < 5` em cruzamentos demográficos (`Faixa Etária × Sexo × Empresa`). |

### 5.2 Apartidarismo, Rigor Jurídico e Governança Editorial

1. **Vereadores (`#06.1`) — Zero "Nota de Desempenho" Subjetiva:**
   - **Proibido:** rankings opinativos ("piores vereadores", "quem menos trabalha") ou pontuações arbitrárias.
   - **Permitido e forte editorialmente:** indicadores objetivos com contexto metodológico explícito — bancadas, votos por zona eleitoral, despesas contratadas de campanha, custo médio por voto (*com aviso de que o sistema proporcional distorce comparações lineares*), e — na Fase B — contagem de proposições por categoria auditável com link para as ementas originais.
   - **Simetria:** todos os 29 parlamentares recebem exatamente o mesmo layout, métricas e espaço visual.

2. **Empresas (`#06.3`) — Linguagem Factual e Contextualizada:**
   - Evitar termos valorativos ou potencialmente difamatórios ("piores empresas", "campeãs de golpe"). Usar linguagem estritamente descritiva das métricas da Senacon: *"Empresas com maior volume de reclamações registradas em Teresina"*, *"Menor índice de solução avaliado pelos consumidores"*.
   - Explicar explicitamente que **volume absoluto não mede qualidade sozinho** (empresas com centenas de milhares de clientes em Teresina — bancos, operadoras, concessionárias — tendem naturalmente a liderar em volume; por isso **Taxa de Solução**, **Nota Média** e **Tempo de Resposta** devem aparecer sempre lado a lado).

3. **Obras e Contratos (`#06.2`) — Fatos sem Presunção de Irregularidade:**
   - Nunca sugerir "superfaturamento", "fraude" ou "desvio" a partir de aditivos contratuais, dispensas ou atrasos de obra (aditivos e dispensas possuem hipóteses legais na Lei 14.133/2021).
   - Exibir o status oficial exatamente como publicado pelo TCE-PI / PNCP / Obrasgov (`Em execução`, `Paralisada`, `Concluída`, valor inicial vs. valor atualizado), sempre com data da última sincronização e link para a fonte primária.

4. **Padrão de Contrato de Dados do Monorepo:**
   - Todos os JSONs públicos de `#05` e `#06` devem seguir o padrão já adotado em `01`, `02` e `07` (`source`, `source_urls`, `status: "real"`, `updated_at`, `methodology_version`, cobertura e limitações documentadas no `manifest.json`) e ser integrados ao `scripts/audit-dados.py` e `scripts/check-all.ps1`.

---

## 6. Ordem Recomendada de Construção (Quick Wins → Módulos Mais Custosos)

| Onda | Entrega | Módulo | Por que nesta ordem? | Esforço Estimado |
| :---: | :--- | :--- | :--- | :--- |
| **Onda 1** | **Painel Consumidor Teresina** (Consumidor.gov.br) | `#06.3` (`/politica`) | **Maior *quick win*:** CSV mensal oficial, sem CAPTCHA, zero geocodificação, pautas imediatas de altíssimo engajamento local (bancos, teles, e-commerce, aéreas em Teresina). | Baixo (2–4 dias) |
| **Onda 1B** | **Hemiciclo Eleitoral 2024** (TSE Dados Abertos) | `#06.1` Fase A (`/politica`) | 29 vereadores eleitos, partidos, mapa de zonas eleitorais e gastos de campanha via ZIPs estáveis do CDN do TSE. Já viabiliza lançar `/politica` v1 completo e apartidário. | Baixo (3–5 dias) |
| **Onda 2** | **Desertos de Serviços e Negócios** (RFB CNPJ + CNEFE 2022 + Censo 2022) | `#05` (`/servicos`) | Reaproveita 100% da malha dos 123 bairros (`teresina_geo.json`) e dados demográficos (`ibge_censo_2022.json`) do Especial `#01`. Pipeline streaming Python é o principal investimento técnico, mas o retorno visual/editorial (mapa + ranking + comparador de bairros) é enorme. | Médio (1–2 semanas) |
| **Onda 3** | **Radar de Contratos, DOM e Obras Federais** (TCE-PI REST + PNCP + Obrasgov + Querido Diário) | `#06.2` Fase A (`/politica`) | 100% baseado em APIs REST abertas oficiais, sem scraping frágil. Entrega monitoramento real de licitações, contratos, despesas da PMT/CMT, atos do DOM e obras federais em Teresina. | Médio (1–2 semanas) |
| **Onda 4** | **Produção Legislativa CMT + ObrasWeb TCE-PI** | `#06.1` Fase B e `#06.2` Fase B | Módulos com maior atrito técnico (ausência de SAPL REST padrão na CMT; interface JSF/PrimeFaces no ObrasWeb). Devem ser atacados apenas após smoke-test manual em navegador real e, se necessário, pedidos LAI para fornecimento em formato aberto. | Médio-Alto (sob demanda) |

---

## 7. Checklist de Smoke-Test de Rede (Executar Fora do Sandbox Antes de Codar)

Como a política de rede do ambiente de pesquisa bloqueou requisições HTTP diretas, executar este checklist rápido numa máquina com acesso livre à internet antes de iniciar cada ingestor:

1. **RFB CNPJ (`#05`):** verificar se a pasta mais recente em `https://arquivos.receitafederal.gov.br/dados/cnpj/dados_abertos_cnpj/` lista diretamente `AAAA-MM/Estabelecimentos0.zip` ou se exige descoberta via link atualizado em `dados.gov.br`.
2. **IBGE CNEFE 2022 (`#05`):** confirmar path exato de `2211001_TERESINA.zip` sob `https://ftp.ibge.gov.br/Censo_Demografico_2022/CNEFE/`.
3. **Consumidor.gov.br (`#06.3`):** consultar `https://dados.mj.gov.br/api/3/action/package_show?id=reclamacoes-do-consumidor-gov-br` e inspecionar o cabeçalho da primeira linha do CSV mensal mais recente (confirmando presença de concessionárias locais como Equatorial/Águas de Teresina na amostra de `Cidade == "Teresina"`).
4. **TSE 2024 (`#06.1`):** confirmar `HTTP 200` nos 3 ZIPs do CDN (`consulta_cand_2024.zip`, `votacao_candidato_munzona_2024.zip`, `prestacao_de_contas_eleitorais_candidatos_2024.zip`) e validar contagem de 29 eleitos com `CD_MUNICIPIO == 12190`.
5. **TCE-PI (`#06.2`):** baixar `docs.json` das APIs abertas, chamar `GET https://sistemas.tce.pi.gov.br/muralic/api/ugs` e listar todos os `idUnidadeGestora` de Teresina (PMT + secretarias + CMT).
6. **Querido Diário (`#06.2`):** chamar `GET https://api.queridodiario.ok.org.br/gazettes?territory_ids=2211001&size=5` e verificar a data da edição mais recente indexada.
7. **PNCP e Obrasgov (`#06.2`):** testar `GET https://pncp.gov.br/api/consulta/v1/orgaos/06554869000164/contratacoes` (e `05521463000112` para CMT) e consultar Swagger de `https://api-publica.obrasgov.gestao.gov.br` para o parâmetro de município `2211001`.
8. **CMT (`#06.1` Fase B):** abrir `https://www.teresina.pi.leg.br` no navegador, localizar o link atual de *Proposituras / Atividade Legislativa / Acervo Digital* e inspecionar via DevTools (aba Network) se há API XHR/JSON, HTML paginado ou apenas PDFs.
