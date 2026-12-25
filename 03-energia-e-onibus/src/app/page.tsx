import apagoesRaw from "../../public/data/apagoes.json";
import geoRaw from "../../public/data/teresina_geo.json";
import type { ApagoesDataset, TeresinaGeoDataset } from "@/lib/types";
import { ApagoesClient } from "@/components/ApagoesClient";

const apagoes = apagoesRaw as unknown as ApagoesDataset;
const geo = geoRaw as unknown as TeresinaGeoDataset;

export default function HomePage() {
  return <ApagoesClient data={apagoes} geo={geo} />;
}
