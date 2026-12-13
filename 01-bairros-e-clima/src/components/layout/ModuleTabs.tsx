"use client";

import React from "react";

export interface TabOption {
  id: string;
  label: string;
  count?: number;
}

interface ModuleTabsProps {
  tabs: TabOption[];
  activeTab: string;
  onChange: (id: string) => void;
}

export function ModuleTabs({ tabs, activeTab, onChange }: ModuleTabsProps) {
  return (
    <div
      role="tablist"
      className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border)] pb-2.5"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
              active
                ? "bg-[var(--accent)] font-semibold text-white"
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={`font-mono rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
