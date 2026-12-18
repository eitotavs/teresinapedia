import ibgeJson from "../../public/data/ibge_censo_2022.json";
import geoJson from "../../public/data/teresina_geo.json";
export { default as dengue } from "../../public/data/infodengue_teresina.json";
import type { IbgeCensoDataset, TeresinaGeoDataset } from "@/lib/types";

// Os pipelines gravam as estruturas do atlas em JSON, que não preserva tipos
// literais nem tuplas de coordenadas na inferência do TypeScript.
export const ibge = ibgeJson as unknown as IbgeCensoDataset;
export const geo = geoJson as TeresinaGeoDataset;
