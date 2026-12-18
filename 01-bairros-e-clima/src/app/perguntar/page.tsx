import { ModuleShell } from "@/components/layout/ModuleShell";
import { PerguntarModule } from "@/components/modules/PerguntarModule";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(
  "/perguntar",
  "Pergunte a Teresina | Copiloto da Teresinapédia",
  "Consulte dados públicos sobre os bairros de Teresina, qualidade de vida, calor, arborização e dengue com respostas que levam às fontes.",
);

export default async function PerguntarPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return (
    <ModuleShell>
      <PerguntarModule initialQuestion={typeof q === "string" ? q : ""} />
    </ModuleShell>
  );
}
