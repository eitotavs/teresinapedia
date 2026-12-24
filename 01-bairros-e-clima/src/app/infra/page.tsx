import {
  QueuedEspecialPage,
  getQueuedEspecial,
} from "@/components/home/QueuedEspecialPage";
import { pageMetadata } from "@/lib/metadata";

const especial = getQueuedEspecial("03");

export const metadata = pageMetadata(
  "/infra",
  `${especial.titulo} — Na fila | Teresinapédia`,
  especial.descricao,
);

export default function InfraQueuedPage() {
  return (
    <QueuedEspecialPage
      codigo="03"
      path="/infra"
      pasta="03-energia-e-onibus"
      detalhesModulos={[
        {
          titulo: "3.1 · Mapa dos Apagões",
          resumo:
            "ANEEL (DEC/FEC Equatorial Piauí): ranking dos conjuntos elétricos de Teresina, limite regulatório, sazonalidade e fichas por conjunto.",
        },
        {
          titulo: "3.2 · Cadê o Ônibus?",
          resumo:
            "Inthegra/STRANS e Transparência/TCE-PI: cobertura de linhas e paradas por zona, intervalos críticos e histórico de subsídios públicos.",
        },
      ]}
    />
  );
}
