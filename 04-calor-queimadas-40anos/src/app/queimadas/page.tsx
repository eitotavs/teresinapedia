import type { Metadata } from "next";
import queimadasData from "../../../public/data/queimadas.json";
import geoData from "../../../public/data/teresina_geo.json";
import type { QueimadasDataset, TeresinaGeoDataset } from "@/lib/types";
import { QueimadasModule } from "@/components/modules/QueimadasModule";

export const metadata: Metadata = {
  title: "Radar de Queimadas & Vento",
  description:
    "Focos reais do Satélite de Referência do INPE (2016–2026) em Teresina, Timon e entorno cruzados com a Rosa dos Ventos real (Open-Meteo).",
};

export default function QueimadasPage() {
  return (
    <QueimadasModule
      dataset={queimadasData as unknown as QueimadasDataset}
      geo={geoData as unknown as TeresinaGeoDataset}
    />
  );
}
