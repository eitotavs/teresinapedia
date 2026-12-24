import ibgeJson from "../../public/data/ibge_censo_2022.json";
import geoJson from "../../public/data/teresina_geo.json";
import landsatJson from "../../public/data/landsat_calor_teresina.json";
export { default as dengue } from "../../public/data/infodengue_teresina.json";
import type { IbgeCensoDataset, TeresinaGeoDataset } from "@/lib/types";

export interface LandsatBairroThermal {
  id: string;
  temp_superficie_c: number | null;
  temp_superficie_p10_c: number | null;
  temp_superficie_p90_c: number | null;
  delta_ilha_calor_c: number | null;
}

// Os pipelines gravam as estruturas do atlas em JSON, que não preserva tipos
// literais nem tuplas de coordenadas na inferência do TypeScript.
export const ibge = ibgeJson as unknown as IbgeCensoDataset;
export const geo = geoJson as TeresinaGeoDataset;

const landsatEntries = (
  landsatJson as unknown as { bairros?: LandsatBairroThermal[] }
).bairros ?? [];

export const landsatById: Record<string, LandsatBairroThermal> = Object.fromEntries(
  landsatEntries.map((item) => [item.id, item])
);
