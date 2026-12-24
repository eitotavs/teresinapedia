import {
  QueuedEspecialPage,
  getQueuedEspecial,
} from "@/components/home/QueuedEspecialPage";
import { pageMetadata } from "@/lib/metadata";

const especial = getQueuedEspecial("05");

export const metadata = pageMetadata(
  "/servicos",
  `${especial.titulo} — Na fila | Teresinapédia`,
  especial.descricao,
);

export default function ServicosQueuedPage() {
  return (
    <QueuedEspecialPage
      codigo="05"
      path="/servicos"
      pasta="05-desertos-servicos-cnpj"
      detalhesModulos={[
        {
          titulo: "5.1 · Desertos de Serviços e Negócios",
          resumo:
            "Receita Federal (CNPJ Teresina) + população IBGE: farmácias, mercados, academias, clínicas e escolas por 10 mil habitantes.",
        },
      ]}
    />
  );
}
