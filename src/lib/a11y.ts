import type { KeyboardEvent } from "react";

/**
 * Handler de teclado para elementos "clicáveis" (linhas de tabela / cards) que
 * abrem algo ao clicar. Dispara `action` em Enter/Espaço.
 *
 * Guarda `e.target === e.currentTarget`: a ação só roda quando o foco está no
 * PRÓPRIO elemento. Assim, controles internos (botões, switch, select) — cujos
 * eventos de teclado sobem por bubbling — não disparam a ação da linha ao serem
 * acionados pelo teclado, sem precisar de stopPropagation em cada um deles.
 */
export function onActivate<T extends HTMLElement>(action: () => void) {
  return (e: KeyboardEvent<T>) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
      e.preventDefault();
      action();
    }
  };
}
