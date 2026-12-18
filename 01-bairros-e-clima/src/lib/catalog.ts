import { ESPECIAIS } from "@/lib/especiais";

export interface ProjectModule {
  id: "bairros" | "clima" | "perguntar";
  label: string;
  title: string;
  href: string;
  description: string;
}

export interface ProjectNavigation {
  label: string;
  href: string;
  modules: readonly ProjectModule[];
}

export const PROJECT_01_NAV: ProjectNavigation = {
  label: `Projeto ${ESPECIAIS[0].codigo}`,
  href: "/01",
  modules: [
    {
      id: "bairros",
      label: "Bairros",
      title: "Mapa & Bairros",
      href: "/bairros",
      description: "Explore o mapa, compare bairros e consulte o índice de qualidade de vida.",
    },
    {
      id: "clima",
      label: "Clima",
      title: "Clima & Dengue",
      href: "/clima",
      description: "Acompanhe o tempo, o B-R-O Bró e a série semanal do InfoDengue.",
    },
    {
      id: "perguntar",
      label: "IA",
      title: "Copiloto IA",
      href: "/perguntar",
      description: "Faça perguntas sobre bairros, clima e dengue com respostas baseadas nos dados do projeto.",
    },
  ],
};

export const ACTIVE_SOURCES = [
  "IBGE Censo 2022 (Domicílios, Alfabetização e Entorno 10171)",
  "IBGE Malha Oficial de Bairros (CD2022)",
  "NASA/USGS Landsat 9 (Térmico B-R-O Bró)",
  "InfoDengue (Fiocruz / FGV — 2211001)",
  "Open-Meteo Histórico & Tempo Real",
];
