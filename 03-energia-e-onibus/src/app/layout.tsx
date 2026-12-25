import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Header } from "@/components/Header";
import manifest from "../../public/data/manifest.json";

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
  title: "Luz e Linha — Apagões e Ônibus em Teresina | Rede Teresinapédia",
  description:
    "Mapa dos apagões da Equatorial Piauí em Teresina (ANEEL DEC/FEC e compensações) e cobertura de paradas de ônibus cruzada com calor extremo (OSM, IBGE e Landsat 9).",
  alternates: { canonical: "/infra" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Rede Teresinapédia",
    title: "Luz e Linha — Energia e Mobilidade em Teresina | Rede Teresinapédia",
    description:
      "Onde a luz cai mais em Teresina, quando os apagões disparam no ano e onde esperar ônibus significa exposição extrema ao sol.",
    url: "/infra",
    images: [{ url: "/infra/opengraph-image", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/infra/opengraph-image"],
  },
};

const themeInitScript =
  "try{if(localStorage.getItem('teresinapedia-theme')==='light')document.documentElement.classList.remove('dark')}catch{}";

const updatedBR = manifest.updated_at.slice(0, 10).split("-").reverse().join("/");

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="atlas-mesh-bg">
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <ThemeProvider>
          <Header />
          <main id="conteudo" tabIndex={-1}>
            {children}
          </main>
        </ThemeProvider>
        <footer className="site-footer">
          <div className="wrap flex flex-col gap-3">
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3 font-mono-num text-[11px] text-[var(--ink-secondary)]"
              aria-label="Status das fontes oficiais"
            >
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--ink-muted)]">
                Status das Fontes
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <i className="dot dot-emerald" aria-hidden="true" />
                  ANEEL · DEC/FEC &amp; Compensações ({updatedBR})
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="dot dot-accent" aria-hidden="true" />
                  OSM + IBGE 2022 + Landsat 9
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="dot dot-amber" aria-hidden="true" />
                  GPS Inthegra: sem API aberta
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <a
                  href="https://www.teresinapedia.online/"
                  className="font-semibold text-[var(--ink)]"
                >
                  Rede Teresinapédia
                </a>
                <span aria-hidden="true">/</span>
                <span>Especial #03 · Luz e Linha</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/infra/data/manifest.json"
                  className="font-medium text-[var(--accent-ink)] underline-offset-2 hover:underline"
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
