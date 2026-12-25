import redeStatusJson from "../../../public/data/rede_status.json";
import { Header } from "@/components/layout/Header";
import { StatusClient } from "@/components/status/StatusClient";
import { pageMetadata } from "@/lib/metadata";
import type { RedeStatus } from "@/lib/rede-status";

const redeStatus = redeStatusJson as unknown as RedeStatus;

export const metadata = pageMetadata(
  "/status",
  "Transparência e Saúde das Bases | Rede Teresinapédia",
  "Consulte a data de coleta, o número de registros, o status real/parcial e o código-fonte de todos os pipelines oficiais da Rede Teresinapédia.",
);

export default function StatusPage() {
  return (
    <div className="atlas-mesh-bg flex min-h-screen flex-col text-[var(--ink)]">
      <Header />
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1320px] flex-1 scroll-mt-28 px-4 pt-8 pb-16 sm:px-6 sm:pt-10"
      >
        <StatusClient data={redeStatus} />
      </main>
      <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-xs text-[var(--ink-muted)] sm:px-6">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2">
          <span>Rede Teresinapédia · Painel de Transparência e Integridade</span>
          <span>Zero dados fictícios · Pipelines auditáveis em Python</span>
        </div>
      </footer>
    </div>
  );
}
