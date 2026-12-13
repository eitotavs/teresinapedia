import React, { Suspense } from "react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { BairrosModule } from "@/components/modules/BairrosModule";
import { LoadingState } from "@/components/ui/LoadingState";

export const metadata = {
  title: "Raio-X dos Bairros — Teresinapédia (IBGE Censo 2022)",
  description:
    "Mapa interativo, 5 zonas, Qualidade de Vida (4 pilares), comparador e Card Wrapped dos 123 bairros de Teresina com dados oficiais do IBGE Censo 2022 e Landsat 9.",
};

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
