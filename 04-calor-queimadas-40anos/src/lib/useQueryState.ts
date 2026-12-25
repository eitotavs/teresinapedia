"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener("recorte", callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener("recorte", callback);
  };
}

export function useQueryState() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );

  const query = new URLSearchParams(search);

  const setParams = useCallback(
    (updates: Record<string, string | null>, replace = false) => {
      const next = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      const target = window.location.pathname + (qs ? `?${qs}` : "");
      window.history[replace ? "replaceState" : "pushState"](null, "", target);
      window.dispatchEvent(new Event("recorte"));
    },
    [],
  );

  const clearParams = useCallback((preserveStress = true) => {
    const current = new URLSearchParams(window.location.search);
    const next = new URLSearchParams();
    if (preserveStress && current.get("stress") === "1") {
      next.set("stress", "1");
    }
    const qs = next.toString();
    const target = window.location.pathname + (qs ? `?${qs}` : "");
    window.history.pushState(null, "", target);
    window.dispatchEvent(new Event("recorte"));
  }, []);

  return { query, setParams, clearParams };
}
