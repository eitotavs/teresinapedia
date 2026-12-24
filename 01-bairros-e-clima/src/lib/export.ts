"use client";

import { toPng } from "html-to-image";

/**
 * Exporta qualquer bloco DOM como PNG de alta resolução respeitando o tema ativo (Dark #09090B ou Light #FFFFFF).
 */
export async function exportElementAsPng(
  element: HTMLElement | null,
  filename: string,
  watermarkSource?: string
): Promise<boolean> {
  if (!element) return false;

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");

  const bgColor = isDark ? "#09090B" : "#FFFFFF";
  const borderColor = isDark ? "#242429" : "#E2E8F0";
  const textColor = isDark ? "#A1A1AA" : "#64748B";
  const accentColor = isDark ? "#60A5FA" : "#2563EB";

  const badge = document.createElement("div");
  badge.setAttribute("data-export-watermark", "true");
  badge.style.cssText = [
    "margin-top: 16px",
    "padding-top: 10px",
    `border-top: 1px solid ${borderColor}`,
    "display: flex",
    "justify-content: space-between",
    "align-items: center",
    "gap: 12px",
    "font-family: ui-monospace, SFMono-Regular, Menlo, monospace",
    "font-size: 10px",
    "letter-spacing: 0.04em",
    `color: ${textColor}`,
  ].join(";");
  badge.innerHTML = `
    <span><strong style="color:${accentColor}">Teresinapédia</strong> · Especial #1 Bairros &amp; Clima (IBGE 2211001)</span>
    <span>${watermarkSource ? `Fonte: ${watermarkSource}` : "Dados públicos oficiais"}</span>
  `;

  element.appendChild(badge);
  try {
    const dataUrl = await toPng(element, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor: bgColor,
      filter: (node) =>
        !(node instanceof HTMLElement && node.hasAttribute("data-skip")),
      style: {
        padding: "20px",
      },
    });
    const link = document.createElement("a");
    link.download = filename.endsWith(".png") ? filename : `${filename}.png`;
    link.href = dataUrl;
    link.click();
    return true;
  } catch (err) {
    console.error("Erro ao exportar imagem PNG:", err);
    return false;
  } finally {
    badge.remove();
  }
}

export function exportRowsAsCsv(
  rows: Record<string, string | number | boolean | null | undefined>[],
  filename: string
): boolean {
  if (!rows.length) return false;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    const str = String(val);
    if (/[",;\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.join(";"),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(";")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}

export async function copyCurrentUrl(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    await navigator.clipboard.writeText(window.location.href);
    return true;
  } catch {
    return false;
  }
}
