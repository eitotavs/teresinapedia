export interface Especial {
  codigo: "01" | "02" | "03" | "04" | "05" | "06" | "07";
  slug: string;
  titulo: string;
  perguntaCentral: string;
  descricao: string;
  fontesOficiais: readonly string[];
  modulos: readonly string[];
  status: "no-ar" | "em-construcao" | "planejado";
  progresso?: number;
  href?: string;
}

export const ESPECIAIS: readonly [Especial, ...Especial[]] = [
  {
    codigo: "01",
    slug: "bairros-e-clima",
    titulo: "Bairros e clima / Teresina por Dentro",
    perguntaCentral: "Como é viver nos bairros de Teresina?",
    descricao:
      "Compare infraestrutura, arborização e qualidade de vida por bairro. Acompanhe o calor do B-R-O Bró e a série semanal da dengue.",
    fontesOficiais: ["IBGE Censo 2022", "NASA/USGS Landsat 9", "Open-Meteo", "InfoDengue"],
    modulos: ["Mapa & Bairros", "Clima & Dengue", "Copiloto IA"],
    status: "no-ar",
    href: "/01",
  },
  {
    codigo: "02",
    slug: "bolso-teresina",
    titulo: "Custo de vida / Quanto Custa, Teresina?",
    perguntaCentral: "Onde abastecer por menos, quais voos mais atrasam e quando a energia solar compensa?",
    descricao:
      "Compare preços por posto, pesquise a pontualidade de voos no Petrônio Portella e estime o retorno da energia solar.",
    fontesOficiais: ["ANP", "ANAC", "INPE", "ANEEL"],
    modulos: ["Preços de combustíveis", "Pontualidade de voos", "Simulador solar"],
    status: "no-ar",
    href: process.env.NEXT_PUBLIC_ESPECIAL_02_URL || "/bolso",
  },
  {
    codigo: "03",
    slug: "energia-e-onibus",
    titulo: "Energia e transporte / Luz e Linha",
    perguntaCentral: "Onde falta luz com mais frequência e quais bairros mais sofrem esperando ônibus no sol?",
    descricao:
      "Compare horas sem luz (DEC/FEC) e compensações da Equatorial Piauí por conjunto elétrico e cruze paradas de ônibus (OSM) com arborização e calor de satélite.",
    fontesOficiais: ["ANEEL (DEC/FEC)", "OpenStreetMap", "IBGE Censo 2022", "Landsat 9", "Open-Meteo"],
    modulos: ["Mapa dos Apagões", "Ônibus & Calor"],
    status: "em-construcao",
    progresso: 67,
    href: process.env.NEXT_PUBLIC_ESPECIAL_03_URL || "/infra",
  },
  {
    codigo: "04",
    slug: "calor-queimadas-40anos",
    titulo: "Meio ambiente / Teresina em 40 Verões",
    perguntaCentral: "Onde o calor e as queimadas se concentram e como Teresina cresceu em quatro décadas?",
    descricao:
      "Explore o Índice de Forno nos 123 bairros, acompanhe 5.060 focos de queimadas com rosa dos ventos real e navegue por 41 anos de expansão urbana pelo MapBiomas.",
    fontesOficiais: ["NASA/USGS Landsat 9", "INPE BDQueimadas", "MapBiomas Col. 11", "Open-Meteo", "IBGE"],
    modulos: ["Ilhas de Calor", "Queimadas & Vento", "40 Anos"],
    status: "em-construcao",
    progresso: 52,
    href: process.env.NEXT_PUBLIC_ESPECIAL_04_URL || "/ambiente",
  },
  {
    codigo: "05",
    slug: "desertos-servicos-cnpj",
    titulo: "Serviços e comércio / Tem no Bairro?",
    perguntaCentral: "Em quais bairros é mais difícil encontrar farmácias, mercados e outros serviços essenciais?",
    descricao:
      "Compare a oferta de serviços por habitante e localize áreas com pouca cobertura.",
    fontesOficiais: ["Receita Federal (CNPJ)", "IBGE"],
    modulos: ["Oferta de serviços", "Negócios por habitante"],
    status: "planejado",
    href: process.env.NEXT_PUBLIC_ESPECIAL_05_URL || "/servicos",
  },
  {
    codigo: "06",
    slug: "politica-obras-consumidor",
    titulo: "Política e contas / De Olho no Poder",
    perguntaCentral: "O que a Câmara vota, quanto custam as obras e quais empresas mais recebem reclamações?",
    descricao:
      "Consulte a atuação dos vereadores, acompanhe gastos e obras públicas e compare a resolução de reclamações de consumidores.",
    fontesOficiais: ["Câmara Municipal (SAPL)", "TSE", "Diário Oficial de Teresina", "TCE-PI", "Consumidor.gov.br"],
    modulos: ["Câmara Municipal", "Obras e contas públicas", "Reclamações de consumidores"],
    status: "planejado",
    href: process.env.NEXT_PUBLIC_ESPECIAL_06_URL || "/politica",
  },
  {
    codigo: "07",
    slug: "inflacao-e-precos",
    titulo: "Inflação e custo de vida / Termômetro da Inflação",
    perguntaCentral: "Como o IPCA oficial evolui e o que os preços locais mostram em Teresina?",
    descricao:
      "Explore os 457 itens do IPCA Brasil (IBGE), compare com Fortaleza, São Luís e Recife e acompanhe Cesta Básica DIEESE, SINAPI-PI e combustíveis ANP em Teresina.",
    fontesOficiais: ["IBGE SIDRA", "Banco Central (SGS)", "DIEESE", "SINAPI-PI", "ANP"],
    modulos: ["Explorer IPCA Brasil", "Série histórica", "Teresina na prática", "Índices macro BCB"],
    status: "no-ar",
    href: process.env.NEXT_PUBLIC_ESPECIAL_07_URL || "/inflacao",
  },
];

export function especialHref(especial: Especial): string | undefined {
  const href = especial.href?.trim();
  if ((especial.status !== "no-ar" && especial.status !== "em-construcao") || !href) return;
  if (/^\/(?![\/\\])/.test(href) && !href.includes("\\")) return href;

  try {
    const url = new URL(href);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    // A vitrine não publica links com configuração inválida.
  }
}
