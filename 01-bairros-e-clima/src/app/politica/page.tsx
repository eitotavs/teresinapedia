import {
  QueuedEspecialPage,
  getQueuedEspecial,
} from "@/components/home/QueuedEspecialPage";
import { pageMetadata } from "@/lib/metadata";

const especial = getQueuedEspecial("06");

export const metadata = pageMetadata(
  "/politica",
  `${especial.titulo} — Na fila | Teresinapédia`,
  especial.descricao,
);

export default function PoliticaQueuedPage() {
  return (
    <QueuedEspecialPage
      codigo="06"
      path="/politica"
      pasta="06-politica-obras-consumidor"
      detalhesModulos={[
        {
          titulo: "6.1 · Hemiciclo da Câmara de Teresina",
          resumo:
            "Câmara Municipal (SAPL) + TSE: hemiciclo interativo dos 29 vereadores, fichas individuais e classificação de proposições por impacto.",
        },
        {
          titulo: "6.2 · Diário Oficial & Obras Públicas",
          resumo:
            "DOM Teresina + TCE-PI (SAGRES / Obras Web): feed traduzido, mapa de obras com status, valores e aditivos.",
        },
        {
          titulo: "6.3 · Empresas que Mais Dão Dor de Cabeça",
          resumo:
            "Consumidor.gov.br (Teresina - PI): ranking de reclamações, índice de solução, tempo médio de resposta e notas.",
        },
      ]}
    />
  );
}
