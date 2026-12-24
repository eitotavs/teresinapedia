import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Header } from "@/components/Header";
import manifest from "../../public/data/manifest.json";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.teresinapedia.online"),
  title: "Termômetro da Inflação | Rede Teresinapédia",
  description:
    "Acompanhe o IPCA mensal do IBGE (Brasil e capitais/RMs do Nordeste), a hierarquia completa de produtos e serviços e os indicadores de custo de vida coletados em Teresina e no Piauí.",
  alternates: { canonical: "/inflacao" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Teresinapédia",
    title: "Termômetro da Inflação | Rede Teresinapédia",
    description:
      "IPCA oficial do IBGE, Cesta Básica DIEESE, SINAPI-PI e combustíveis ANP em Teresina.",
    url: "/inflacao",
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
                  IBGE · IPCA ({updatedBR})
                </span>
                <b aria-hidden="true">·</b>
                <span>
                  <i className="dot dot-accent" aria-hidden="true" />
                  BCB · SGS &amp; DIEESE
                </span>
                <b aria-hidden="true">·</b>
                <span>
                  <i className="dot dot-muted" aria-hidden="true" />
                  SINAPI-PI &amp; ANP
                </span>
              </div>
            </div>
            <div className="footer-bottom">
              <div className="footer-crumb">
                <a href="https://www.teresinapedia.online/">
                  Rede Teresinapédia
                </a>
                <span aria-hidden="true">/</span>
                <span>Termômetro da Inflação</span>
              </div>
              <div className="footer-links">
                <a href="/inflacao/data/manifest.json">Fontes e métodos em JSON</a>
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
