import React, { Suspense } from "react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { BairrosModule } from "@/components/modules/BairrosModule";
import { LoadingState } from "@/components/ui/LoadingState";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/bairros",
  "Raio-X dos Bairros de Teresina | Teresinapédia",
  "Explore 123 bairros de Teresina no mapa, compare indicadores do Censo 2022 e conheça os 5 pilares do índice de qualidade de vida IQV-THE.",
);

export default function BairrosMainPage() {
  return (
    <ModuleShell>
      <Suspense
        fallback={
          <LoadingState message="Cruzando os 123 bairros e o Censo 2022 de Teresina…" />
        }
      >
        <BairrosModule />
      </Suspense>
    </ModuleShell>
  );
}
