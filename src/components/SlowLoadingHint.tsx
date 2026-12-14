import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Tempo de carregamento a partir do qual oferecemos uma saída ao usuário. */
export const SLOW_LOADING_MS = 20_000;

/**
 * Aparece dentro das telas de carregamento depois de SLOW_LOADING_MS.
 * Em conexão móvel instável, o download de uma página pode ficar pendurado
 * sem erro — sem isto o usuário fica preso no spinner para sempre.
 */
export function SlowLoadingHint({ delayMs = SLOW_LOADING_MS }: { delayMs?: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!visible) return null;

  return (
    <div className="mt-2 flex max-w-xs flex-col items-center gap-3" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <WifiOff className="h-4 w-4 shrink-0" />
        <span>Está demorando mais que o normal. Sua conexão pode estar lenta.</span>
      </div>
      <Button variant="outline" size="sm" className="gap-2" onClick={() => window.location.reload()}>
        <RefreshCw className="h-4 w-4" />
        Tentar novamente
      </Button>
    </div>
  );
}
