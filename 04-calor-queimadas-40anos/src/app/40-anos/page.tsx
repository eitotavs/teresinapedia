import type { Metadata } from "next";
import mapbiomasData from "../../../public/data/mapbiomas_40anos.json";
import type { MapBiomasDataset } from "@/lib/types";
import { QuarentaAnosModule } from "@/components/modules/QuarentaAnosModule";

export const metadata: Metadata = {
  title: "Teresina em 40 Anos (MapBiomas)",
  description:
    "Evolução anual de 1985 a 2025 da mancha urbana, vegetação nativa, agropecuária e corpos d'água de Teresina (MapBiomas Brasil Coleção 11).",
};

export default function QuarentaAnosPage() {
  return (
    <QuarentaAnosModule
      dataset={mapbiomasData as unknown as MapBiomasDataset}
    />
  );
}
