"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CloudSun, Home, Map, Sparkles } from "lucide-react";

const MOBILE_ITEMS = [
  { id: "inicio", label: "Início", href: "/", icon: Home, match: (p: string) => p === "/" },
  {
    id: "bairros",
    label: "Bairros",
    href: "/bairros",
    icon: Map,
    match: (p: string) => p.startsWith("/bairros") || p.startsWith("/cidade"),
  },
  {
    id: "clima",
    label: "Clima",
    href: "/clima",
    icon: CloudSun,
    match: (p: string) => p.startsWith("/clima"),
  },
  {
    id: "perguntar",
    label: "IA",
    href: "/perguntar",
    icon: Sparkles,
    match: (p: string) => p.startsWith("/perguntar"),
  },
];

/**
 * Barra inferior compacta apenas no mobile (< md), mantendo o desktop limpo.
 */
export function FloatingDock() {
  const pathname = usePathname();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3 md:hidden">
      <nav
        aria-label="Navegação mobile"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)]/95 p-1.5 shadow-lg backdrop-blur-md"
      >
        {MOBILE_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
