import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Header } from "@/components/Header";
import manifest from "../../public/data/manifest.json";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.teresinapedia.online"),
  title: "Quanto Custa, Teresina? | Rede Teresinapédia",
  description:
    "Compare preços de gasolina em Teresina, consulte partidas no Petrônio Portella e simule a geração solar residencial.",
  alternates: { canonical: "/bolso" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Teresinapédia",
    title: "Quanto Custa, Teresina? | Rede Teresinapédia",
    description:
      "Compare preços de gasolina em Teresina, consulte pontualidade de voos no Petrônio Portella e simule a geração solar residencial.",
    url: "/bolso",
  },
  twitter: { card: "summary_large_image" },
};

const init =
  "try{if(localStorage.getItem('teresinapedia-theme')==='light')document.documentElement.classList.remove('dark')}catch{}";

const updatedBR = manifest.atualizado.split("-").reverse().join("/");

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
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
          <div className="wrap footer-inner">
            <div className="footer-status" aria-label="Status das Fontes">
              <span className="footer-status-label">Status das Fontes</span>
              <div className="footer-status-items">
                <span>
                  <i className="dot dot-emerald" aria-hidden="true" />
                  ANP · Gasolina ({updatedBR})
                </span>
                <b aria-hidden="true">·</b>
                <span>
                  <i className="dot dot-accent" aria-hidden="true" />
                  ANAC · VRA (SBTE)
                </span>
                <b aria-hidden="true">·</b>
                <span>
                  <i className="dot dot-muted" aria-hidden="true" />
                  INPE &amp; ANEEL · Solar B1
                </span>
              </div>
            </div>
            <div className="footer-bottom">
              <div className="footer-crumb">
                <a href="https://www.teresinapedia.online/">
                  Rede Teresinapédia
                </a>
                <span aria-hidden="true">/</span>
                <span>Quanto Custa, Teresina?</span>
              </div>
              <div className="footer-links">
                <a href="/bolso/data/manifest.json">Fontes e métodos em JSON</a>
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
