export type Row = Record<string, number | string | null>;
function save(href: string, filename: string) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = href;
  link.click();
}
export function csv(rows: Row[]) {
  const fields = Object.keys(rows[0]);
  function cell(value: string | number | null) {
    if (typeof value === "number") return String(value).replace(".", ",");
    const safe = (value ?? "").replace(/^(\s*[=+@-])/, "'$1");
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
export function download(rows: Row[], name: string) {
  const url = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  save(url, name + ".csv");
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export async function image(node: HTMLElement, name: string) {
  const { toPng } = await import("html-to-image");
  await document.fonts.ready;
  const color = getComputedStyle(document.documentElement)
    .getPropertyValue("--bg")
    .trim();
  save(
    await toPng(node, {
      pixelRatio: 2,
      backgroundColor: color,
      filter: (el) => !el.hasAttribute?.("data-skip"),
    }),
    name + ".png",
  );
}
