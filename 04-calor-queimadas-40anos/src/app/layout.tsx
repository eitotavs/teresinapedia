import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Header } from "@/components/Header";
import manifest from "../../public/data/manifest.json";
import { formatDateBR } from "@/lib/format";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4EFE6" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.teresinapedia.online"),
  title: {
    default: "Teresina em 40 Verões — Calor, Queimadas & 40 Anos | Rede Teresinapédia",
    template: "%s | Teresina em 40 Verões · Rede Teresinapédia",
  },
  description:
    "Explore ilhas de calor por satélite (Landsat 9), focos de queimadas e rosa dos ventos (INPE + Open-Meteo) e 41 anos de transformação urbana de Teresina (MapBiomas Coleção 11).",
  alternates: { canonical: "/ambiente" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Teresinapédia",
    title: "Teresina em 40 Verões — Calor, Queimadas & 40 Anos",
    description:
      "Ilhas de calor nos 123 bairros, radar de queimadas e vento no B-R-O Bró e 41 anos de expansão urbana pelo MapBiomas.",
    url: "/ambiente",
  },
  twitter: { card: "summary_large_image" },
};

const ANTI_FLICKER =
  "try{var t=localStorage.getItem('teresinapedia-theme');if(t==='light'){document.documentElement.classList.remove('dark');}}catch{}";

const updatedBR = formatDateBR(manifest.updated_at);

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTI_FLICKER }} />
      </head>
      <body className="atlas-mesh-bg">
        <a className="skip-link" href="#conteudo">
          Pular para o conteúdo
        </a>
        <ThemeProvider>
          <Header />
          <main
            id="conteudo"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-16 sm:px-6"
          >
            {children}
          </main>
        </ThemeProvider>

        <footer className="mt-auto border-t border-[var(--border)] bg-[var(--surface)] py-5 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] text-xs text-[var(--ink-muted)] shadow-[var(--glass-highlight)] backdrop-blur-md md:pb-5">
          <div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-4 sm:px-6">
            <div
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b border-[var(--border)] pb-3 font-mono-num text-[11px] text-[var(--ink-secondary)] md:justify-between"
              aria-label="Status das fontes oficiais"
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Fontes oficiais reais
              </span>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <i
                    className="inline-block size-1.5 rounded-full bg-emerald-500"
                    aria-hidden="true"
                  />
                  Landsat 9 + IBGE Censo 2022
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <i
                    className="inline-block size-1.5 rounded-full bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                  INPE BDQueimadas + Open-Meteo
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <i
                    className="inline-block size-1.5 rounded-full bg-amber-500"
                    aria-hidden="true"
                  />
                  MapBiomas Col. 11 (1985–2025)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                  href="/"
                  className="font-semibold text-[var(--ink)] hover:underline"
                >
                  Rede Teresinapédia
                </a>
                <span aria-hidden="true">/</span>
                <span>Especial #04 · Teresina em 40 Verões</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">Sincronizado {updatedBR}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="/ambiente/data/manifest.json"
                  className="font-medium text-[var(--accent-ink)] hover:underline"
                >
                  Fontes e métodos em JSON
                </a>
                <span aria-hidden="true">·</span>
                <span>Projeto cívico apartidário</span>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
