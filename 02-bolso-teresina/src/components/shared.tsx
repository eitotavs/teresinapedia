"use client";
import {
  useSyncExternalStore,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import {
  BadgeCheck,
  BookOpen,
  ImageDown,
  Link2,
  Download,
  X,
  RotateCcw,
  CircleHelp,
} from "lucide-react";
import { docs } from "@/lib/metrics-docs";
import { image, download, type Row } from "@/lib/export";
import manifest from "../../public/data/manifest.json";

export const date = (iso: string) => iso.split("-").reverse().join("/");
export const short = (iso: string) => date(iso).slice(0, 5);
export const num = (v: number, d = 2) =>
  v.toLocaleString("pt-BR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
export const money = (v: number) => "R$ " + num(v);
function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("recorte", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("recorte", update);
  };
}
export function useQuery() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  const query = new URLSearchParams(search);
  function change(values: Record<string, string>, replace = false) {
    const params = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(values))
      if (v) params.set(k, v);
      else params.delete(k);
    window.history[replace ? "replaceState" : "pushState"](
      null,
      "",
      location.pathname + (params.size ? "?" + params : ""),
    );
    window.dispatchEvent(new Event("recorte"));
  }
  return { query, change };
}
export function Intro({
  title,
  source,
  href,
  children,
  art,
}: {
  title: string;
  source: string;
  href: string;
  children: ReactNode;
  art?: ReactNode;
}) {
  return (
    <div className="intro">
      <div>
        <div className="edition">
          Especial 02 <span>/</span> Quanto Custa, Teresina?
        </div>
        <h1>{title}</h1>
        <div className="source">
          <a href={href} className="source-pill">
            <BadgeCheck />
            {source}
          </a>
          <span className="source-date">
            Atualizado em {date(manifest.atualizado)}
          </span>
        </div>
        <details className="methodology">
          <summary>
            <BookOpen />
            Como ler esta página
          </summary>
          <div>{children}</div>
        </details>
      </div>
      {art}
    </div>
  );
}
export function Select({
  title,
  options,
  value,
  set,
  all,
}: {
  title: string;
  options: string[];
  value: string;
  set: (s: string) => void;
  all?: string;
}) {
  return (
    <label>
      {title}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Copy() {
  const [status, set] = useState("");
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          set("Link copiado");
        } catch {
          set("Copie pela barra de endereço");
        }
        setTimeout(() => set(""), 2500);
      }}
    >
      <Link2 />
      <span aria-live="polite">{status || "Copiar link"}</span>
    </button>
  );
}
export function Active({ text }: { text: string }) {
  return (
    <div className="active">
      <span>
        <b>Recorte ativo</b> {text}
      </span>
      <div className="flex gap-4">
        <button
          onClick={() => {
            history.pushState(null, "", location.pathname);
            window.dispatchEvent(new Event("recorte"));
          }}
        >
          <RotateCcw />
          Limpar
        </button>
        <Copy />
      </div>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <div className="flex justify-between gap-3 items-start">
        <h2>{title}</h2>
        <button aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Panel({
  title,
  source,
  metric,
  rows,
  children,
}: {
  title: string;
  source: string;
  metric: keyof typeof docs;
  rows: Row[];
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [explain, set] = useState(false);
  const [status, message] = useState("");
  const name =
    "teresina-" +
    metric +
    "-" +
    title
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
  return (
    <section>
      <div ref={ref} className="sheet">
        <h2>{title}</h2>
        {children}
        <div className="credit">Teresinapédia · {source}</div>
      </div>
      <div className="tools">
        <button onClick={() => set(true)}>
          <CircleHelp />
          Como essa métrica é feita?
        </button>
        <div className="flex gap-4">
          <button
            className="tools-primary"
            onClick={async () => {
              message("Gerando…");
              try {
                await image(ref.current!, name);
                message("");
              } catch {
                message("Erro ao gerar PNG");
              }
            }}
          >
            {status || (
              <>
                <ImageDown />
                Baixar imagem
              </>
            )}
          </button>
          {rows.length > 0 && (
            <button onClick={() => download(rows, name)}>
              <Download />
              CSV
            </button>
          )}
        </div>
      </div>
      {explain && (
        <Modal title={title} close={() => set(false)}>
          <p>{docs[metric]}</p>
          <small>{source}</small>
        </Modal>
      )}
    </section>
  );
}
