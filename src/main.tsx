import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { restoreManifestFromCache } from "./lib/setDynamicManifest";

// Restore manifest from localStorage BEFORE anything else
// so Chrome sees a valid manifest on reload after login
restoreManifestFromCache();

// Capture PWA install prompt — keep reference for InstallButton
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  (window as any).deferredPrompt = e;
  console.log("✅ beforeinstallprompt captured");
});

// Após um deploy, quem está com o app aberto ainda referencia os arquivos da versão
// antiga; ao abrir uma página nova, o download falha. Recarrega uma vez para pegar a
// versão atual. A trava de 30s evita loop de recarga se o problema for outro (ex.: offline).
const PRELOAD_RELOAD_KEY = "vite_preload_reload_at";
window.addEventListener("vite:preloadError", (event) => {
  let last = 0;
  try {
    last = Number(sessionStorage.getItem(PRELOAD_RELOAD_KEY) || 0);
  } catch {
    // sessionStorage indisponível: segue sem trava
  }
  if (Date.now() - last < 30_000) return; // já recarregou há pouco: deixa o erro aparecer
  event.preventDefault();
  try {
    sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(Date.now()));
  } catch {
    // ignora
  }
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);

// Service Worker: apenas em produção fora de iframe
const isInIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.getRegistration("/sw.js").then((existing) => {
      if (!existing) {
        navigator.serviceWorker.register("/sw.js");
      }
    });
  });
}
