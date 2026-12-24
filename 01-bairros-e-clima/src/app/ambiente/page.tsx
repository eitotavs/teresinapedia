import {
  QueuedEspecialPage,
  getQueuedEspecial,
} from "@/components/home/QueuedEspecialPage";
import { pageMetadata } from "@/lib/metadata";

const especial = getQueuedEspecial("04");

export const metadata = pageMetadata(
  "/ambiente",
  `${especial.titulo} — Na fila | Teresinapédia`,
  especial.descricao,
);

export default function AmbienteQueuedPage() {
  return (
    <QueuedEspecialPage
      codigo="04"
      path="/ambiente"
      pasta="04-calor-queimadas-40anos"
      detalhesModulos={[
        {
          titulo: "4.1 · Ilhas de Calor no B-R-O Bró",
          resumo:
            "Dados térmicos de superfície, INMET/Open-Meteo e arborização IBGE: mapa térmico e Índice de Forno por bairro.",
        },
        {
          titulo: "4.2 · Radar de Queimadas & Vento",
          resumo:
            "INPE BDQueimadas (Teresina, Timon-MA e entorno) cruzado com vetor do vento para alertar sobre fumaça por zona.",
        },
        {
          titulo: "4.3 · Teresina em 40 Anos",
          resumo:
            "MapBiomas (1985 → atual): evolução temporal da mancha urbana, vegetação nativa e margens dos rios Poti e Parnaíba.",
        },
      ]}
    />
  );
}
