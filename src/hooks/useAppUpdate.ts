import { useCallback, useEffect, useRef, useState } from "react";

/** Intervalo de checagem com o app aberto. */
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
/** Evita checagens em rajada (foco + visibilidade + online disparando juntos). */
const MIN_GAP_MS = 30 * 1000;

const CURRENT_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : null;

async function fetchDeployedVersion(): Promise<string | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { version?: unknown };
    return typeof data.version === "string" ? data.version : null;
  } catch {
    // Offline, rede instável ou resposta não-JSON: tenta de novo na próxima checagem.
    return null;
  }
}

/**
 * Detecta quando um deploy novo foi publicado enquanto o app está aberto
 * (comum no PWA instalado, que fica dias sem recarregar).
 * Só roda em produção — em dev não existe /version.json.
 */
export function useAppUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const lastCheckRef = useRef(0);

  const check = useCallback(async () => {
    if (!CURRENT_VERSION) return;
    const now = Date.now();
    if (now - lastCheckRef.current < MIN_GAP_MS) return;
    lastCheckRef.current = now;

    const deployed = await fetchDeployedVersion();
    if (deployed && deployed !== CURRENT_VERSION) {
      setUpdateAvailable(true);
    }
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !CURRENT_VERSION) return;

    void check();
    const interval = window.setInterval(() => void check(), CHECK_INTERVAL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const onOnline = () => void check();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [check]);

  const applyUpdate = useCallback(() => {
    window.location.reload();
  }, []);

  return { updateAvailable, applyUpdate };
}
