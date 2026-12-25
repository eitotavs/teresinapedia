import type { Metadata } from "next";
import ilhasData from "../../public/data/ilhas_calor.json";
import geoData from "../../public/data/teresina_geo.json";
import mapbiomasData from "../../public/data/mapbiomas_40anos.json";
import type {
  IlhasCalorDataset,
  MapBiomasDataset,
  TeresinaGeoDataset,
} from "@/lib/types";
import { IlhasModule } from "@/components/modules/IlhasModule";

export const metadata: Metadata = {
  title: "Ilhas de Calor no B-R-O Bró",
  description:
    "Mapa térmico real por satélite (Landsat 9) e Índice de Forno dos 123 bairros de Teresina cruzados com arborização e idosos do IBGE Censo 2022.",
};

export default function HomePage() {
  return (
    <IlhasModule
      dataset={ilhasData as unknown as IlhasCalorDataset}
      geo={geoData as unknown as TeresinaGeoDataset}
      mapbiomas={mapbiomasData as unknown as MapBiomasDataset}
    />
  );
}
