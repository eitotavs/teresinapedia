import apagoesRaw from "../../public/data/apagoes.json";
import type { ApagoesDataset } from "@/lib/types";
import { ApagoesClient } from "@/components/ApagoesClient";

const apagoes = apagoesRaw as unknown as ApagoesDataset;

export default function HomePage() {
  return <ApagoesClient data={apagoes} />;
}
