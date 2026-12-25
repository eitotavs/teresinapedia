export type CsvRow = Record<string, number | string | boolean | null | undefined>;

function save(href: string, filename: string) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = href;
  link.click();
}

export function csv(rows: CsvRow[]): string {
  if (!rows.length) return "\uFEFF";
  const fields = Object.keys(rows[0]);
  function cell(value: string | number | boolean | null | undefined) {
    if (typeof value === "number") {
      return Number.isFinite(value) ? String(value).replace(".", ",") : "";
    }
    if (typeof value === "boolean") return value ? "Sim" : "Não";
    const safe = String(value ?? "").replace(/^(\s*[=+@-])/, "'$1");
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  return (
    "\uFEFF" +
    [
      fields.join(";"),
      ...rows.map((row) => fields.map((key) => cell(row[key])).join(";")),
    ].join("\r\n")
  );
}

export function downloadCsv(rows: CsvRow[], name: string) {
  const url = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  save(url, `${name}.csv`);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function downloadPng(node: HTMLElement, name: string) {
  const { toPng } = await import("html-to-image");
  await document.fonts.ready;
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue("--bg")
    .trim();
  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    backgroundColor: bg || "#09090B",
    filter: (el) => {
      if (!(el instanceof Element)) return true;
      return !el.hasAttribute("data-skip");
    },
  });
  save(dataUrl, `${name}.png`);
}
