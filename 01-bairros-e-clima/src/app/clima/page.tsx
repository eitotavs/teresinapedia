import React, { Suspense } from "react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { DengueModule } from "@/components/modules/DengueModule";
import { LoadingState } from "@/components/ui/LoadingState";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/clima",
  "Clima, B-R-O Bró e Dengue em Teresina | Teresinapédia",
  "Acompanhe o tempo em Teresina, explore o mapa térmico do Landsat 9 e consulte a série semanal de dengue do InfoDengue.",
);

export default function ClimaMainPage() {
  return (
    <ModuleShell>
      <Suspense
        fallback={
          <LoadingState message="Carregando climatologia do B-R-O Bró e boletins do InfoDengue…" />
        }
      >
        <DengueModule />
      </Suspense>
    </ModuleShell>
  );
}
