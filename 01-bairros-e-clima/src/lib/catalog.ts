export interface NavItem {
  id: string;
  label: string;
  href: string;
  description: string;
}

/**
 * Navegação enxuta e focada 100% no Especial #1:
 * Raio-X dos Bairros de Teresina (IBGE Censo 2022) + Clima & Dengue.
 */
export const MAIN_NAV: NavItem[] = [
  {
    id: "inicio",
    label: "Início",
    href: "/",
    description: "Capa do Especial #1",
  },
  {
    id: "bairros",
    label: "Raio-X dos Bairros",
    href: "/bairros",
    description: "Mapa, 5 zonas, qualidade de vida, comparador e Card Wrapped",
  },
  {
    id: "clima",
    label: "Clima & Dengue",
    href: "/clima",
    description: "B-R-O Bró, chuvas e monitor semanal InfoDengue",
  },
  {
    id: "perguntar",
    label: "Pergunte à IA",
    href: "/perguntar",
    description: "Consulte os dados reais de Teresina em linguagem natural",
  },
];

export const ACTIVE_SOURCES = [
  "IBGE Censo 2022 (Domicílios, Alfabetização e Entorno 10171)",
  "IBGE Malha Oficial de Bairros (CD2022)",
  "NASA/USGS Landsat 9 (Térmico B-R-O Bró)",
  "InfoDengue (Fiocruz / FGV — 2211001)",
  "Open-Meteo Histórico & Tempo Real",
];
