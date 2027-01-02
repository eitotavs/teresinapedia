export type Row = Record<string, number | string | null>;

function save(href: string, filename: string) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = href;
  link.click();
}

export function csv(rows: Row[]): string {
  if (!rows.length) return "\uFEFF";
  const fields = Object.keys(rows[0]);

  function cell(value: string | number | null): string {
    if (typeof value === "number") {
      if (!Number.isFinite(value)) return '""';
      return String(value).replace(".", ",");
    }
    const raw = value ?? "";
    // Proteção contra CSV injection (fórmulas em planilhas)
    const safe = raw.replace(/^(\s*[=+@-])/, "'$1");
    return '"' + safe.replaceAll('"', '""') + '"';
  }

  return (
    "\uFEFF" +
    [
      fields.join(";"),
      ...rows.map((row) => fields.map((key) => cell(row[key] ?? null)).join(";")),
    ].join("\r\n")
  );
}

export function download(rows: Row[], name: string) {
  const url = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  save(url, name + ".csv");
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function image(
  node: HTMLElement,
  name: string,
  opts?: { width?: number; height?: number; backgroundColor?: string },
) {
  const { toPng } = await import("html-to-image");
  await document.fonts.ready;
  const isDark = document.documentElement.classList.contains("dark");
  const color =
    opts?.backgroundColor ??
    (getComputedStyle(document.documentElement)
      .getPropertyValue("--bg")
      .trim() || (isDark ? "#09090B" : "#FFFFFF"));

  save(
    await toPng(node, {
      pixelRatio: 2,
      backgroundColor: color,
      ...(opts?.width ? { width: opts.width } : {}),
      ...(opts?.height ? { height: opts.height } : {}),
      filter: (el) => !el.hasAttribute?.("data-skip"),
    }),
    name + ".png",
  );
}
