import type { Metadata } from "next";
import onibusRaw from "../../../public/data/onibus.json";
import geoRaw from "../../../public/data/teresina_geo.json";
import type { OnibusDataset, TeresinaGeoDataset } from "@/lib/types";
import { OnibusClient } from "@/components/OnibusClient";

export const metadata: Metadata = {
  title: "Cadê o Ônibus? & Esperar no Sol em Teresina | Rede Teresinapédia",
  description:
    "Mapa dos 123 bairros de Teresina cruzando paradas de ônibus do OpenStreetMap, entorno do IBGE 2022 e calor de superfície Landsat 9.",
  alternates: { canonical: "/infra/onibus" },
};

const onibus = onibusRaw as unknown as OnibusDataset;
const geo = geoRaw as unknown as TeresinaGeoDataset;

export default function OnibusPage() {
  return <OnibusClient data={onibus} geo={geo} />;
}
