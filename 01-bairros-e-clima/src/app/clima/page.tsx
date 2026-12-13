import React, { Suspense } from "react";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { DengueModule } from "@/components/modules/DengueModule";
import { LoadingState } from "@/components/ui/LoadingState";

export const metadata = {
  title: "Clima, B-R-O Bró & Dengue — Teresinapédia (2211001)",
  description:
    "Climatologia real do B-R-O Bró, chuvas e monitor epidemiológico semanal de dengue em Teresina (InfoDengue 2211001 + Open-Meteo).",
};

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
