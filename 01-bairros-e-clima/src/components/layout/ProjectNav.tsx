"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CloudSun, Map, Sparkles } from "lucide-react";
import type { ProjectNavigation } from "@/lib/catalog";

const MODULE_ICONS = { bairros: Map, clima: CloudSun, perguntar: Sparkles };
const ACTIVE = "site-accent-action";
const INACTIVE = "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]";

export function ProjectNav({ project, mobile = false }: { project: ProjectNavigation; mobile?: boolean }) {
  const pathname = usePathname();
  const onProjectHome = pathname === project.href;
  const tab = mobile
    ? "inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-xs font-semibold"
    : "inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold";

  return (
    <nav
      aria-label={`Módulos do ${project.label}`}
      className={mobile
        ? "pointer-events-auto flex items-center gap-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-solid)] p-1 shadow-xl backdrop-blur-md"
        : "mx-auto flex w-full max-w-[1320px] items-center gap-1 px-6 py-1.5"}
    >
      <Link
        href={project.href}
        aria-current={onProjectHome ? "page" : undefined}
        className={`${tab} ${onProjectHome ? ACTIVE : INACTIVE} whitespace-nowrap`}
      >
        {project.label}
      </Link>
      <span className="mx-1 h-4 w-px bg-[var(--border-strong)]" aria-hidden="true" />
      {project.modules.map((module) => {
        const active = pathname === module.href || pathname.startsWith(`${module.href}/`);
        const Icon = MODULE_ICONS[module.id];

        return (
          <Link
            key={module.id}
            href={module.href}
            aria-current={active ? "page" : undefined}
            className={`${tab} ${active ? ACTIVE : INACTIVE}`}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            {module.label}
          </Link>
        );
      })}
    </nav>
  );
}
