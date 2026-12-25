"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap, Bus, Sun, Moon } from "lucide-react";
import { TeresinaEmblem } from "./ui/TeresinaEmblem";
import { useTheme } from "./theme/ThemeProvider";

const CENTRAL_URL = "https://www.teresinapedia.online";

const routes = [
  ["/", "Mapa dos Apagões", Zap],
  ["/onibus", "Ônibus & Calor", Bus],
] as const;

export function Header() {
  const path = usePathname();
  const { theme, toggleTheme } = useTheme();
  const Icon = theme === "dark" ? Sun : Moon;
  const label = theme === "dark" ? "Claro" : "Escuro";
  const next = theme === "dark" ? "claro" : "escuro";

  return (
    <>
      <header className="site-header">
        <div className="wrap mast">
          <a
            href={CENTRAL_URL}
            className="brand"
            aria-label="Central da Rede Teresinapédia"
          >
            <TeresinaEmblem className="size-8 shrink-0" />
            <span>Rede Teresinapédia</span>
          </a>

          <nav className="network-nav" aria-label="Navegação da rede">
            <a href={`${CENTRAL_URL}/`}>Central</a>
            <a href={`${CENTRAL_URL}/#projetos`}>Projetos</a>
            <a href={`${CENTRAL_URL}/status`}>Status</a>
            <a href={`${CENTRAL_URL}/perguntar`}>Perguntar</a>
          </nav>

          <button
            type="button"
            className="mode"
            onClick={toggleTheme}
            aria-label={`Mudar para tema ${next}`}
            title={`Tema ${next}`}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </button>
        </div>

        <div className="project-bar">
          <nav
            className="wrap project-nav"
            aria-label="Módulos de Luz e Linha"
          >
            <Link href="/" prefetch={false} className="project-label">
              Especial #03 · Luz e Linha
            </Link>
            <span className="project-sep" aria-hidden="true" />
            {routes.map(([href, title, Symbol]) => (
              <Link
                href={href}
                prefetch={false}
                key={href}
                className="project-tab"
                aria-current={href === path ? "page" : undefined}
              >
                <Symbol aria-hidden="true" />
                <span>{title}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="mobile-nav-wrap">
        <nav
          className="mobile-project-nav"
          aria-label="Módulos de Luz e Linha"
        >
          {routes.map(([href, title, Symbol]) => (
            <Link
              href={href}
              prefetch={false}
              key={href}
              className="mobile-tab"
              aria-current={href === path ? "page" : undefined}
            >
              <Symbol aria-hidden="true" />
              <span>{title}</span>
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
