"use client";
import {
  useSyncExternalStore,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { Link2, X, RotateCcw } from "lucide-react";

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

export function Copy() {
  const [status, set] = useState("");
  return (
    <button
      type="button"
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
          type="button"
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
        <button type="button" aria-label="Fechar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
