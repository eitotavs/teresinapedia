import type { ReactNode } from "react";

// Render only a small, explicit Markdown subset. React escapes all text, including HTML.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="break-words rounded bg-surface-elevated px-1 py-0.5 font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
    return part;
  });
}

const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
const isSeparator = (line: string) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
const isList = (line: string) => /^\s*(?:[-*+]\s+|\d+[.)]\s+)/.test(line);
const isHeading = (line: string) => /^\s*#{1,4}\s+/.test(line);

export function MarkdownLite({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const nodes: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (i + 1 < lines.length && line.includes("|") && isSeparator(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) rows.push(cells(lines[i++]));
      nodes.push(<div key={i} className="max-w-full overflow-x-auto rounded-lg border border-border-subtle"><table className="w-full min-w-max border-collapse text-left text-sm"><thead className="bg-surface-elevated"><tr>{head.map((cell, n) => <th scope="col" key={n} className="px-3 py-2 font-semibold">{inline(cell)}</th>)}</tr></thead><tbody>{rows.map((row, n) => <tr key={n} className="border-t border-border-subtle">{head.map((_, c) => <td key={c} className="px-3 py-2 align-top">{inline(row[c] ?? "")}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    if (isHeading(line)) {
      nodes.push(<h3 key={i} className="font-display text-base font-bold text-ink">{inline(line.replace(/^\s*#{1,4}\s+/, ""))}</h3>); i++; continue;
    }
    if (isList(line)) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && isList(lines[i]) && /^\s*\d/.test(lines[i]) === ordered) items.push(lines[i++].replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, ""));
      const list = items.map((item, n) => <li key={n} className="pl-1">{inline(item)}</li>);
      nodes.push(ordered ? <ol key={i} className="list-decimal space-y-1 pl-5">{list}</ol> : <ul key={i} className="list-disc space-y-1 pl-5">{list}</ul>);
      continue;
    }
    const paragraph = [line.trim()]; i++;
    while (i < lines.length && lines[i].trim() && !isHeading(lines[i]) && !isList(lines[i]) && !(i + 1 < lines.length && lines[i].includes("|") && isSeparator(lines[i + 1]))) paragraph.push(lines[i++].trim());
    nodes.push(<p key={i}>{inline(paragraph.join(" "))}</p>);
  }
  return <div className="min-w-0 space-y-3 break-words text-sm leading-relaxed text-ink-secondary">{nodes}</div>;
}
