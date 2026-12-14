import { toast } from "@/hooks/use-toast";
import type { PdfExportOptions } from "./pdfExportImpl";

export type { PdfColumn, PdfExportOptions } from "./pdfExportImpl";

/**
 * Gera e baixa o PDF. O jsPDF só é baixado no primeiro clique de exportação,
 * para não pesar na abertura das páginas (ex.: Financeiro em conexão móvel lenta).
 */
export async function exportToPdf(opts: PdfExportOptions): Promise<void> {
  try {
    const { exportToPdf: render } = await import("./pdfExportImpl");
    render(opts);
  } catch (error) {
    console.error("[pdfExport] falha ao gerar PDF:", error);
    toast({
      title: "Não foi possível gerar o PDF",
      description: "Verifique sua conexão e tente novamente.",
      variant: "destructive",
    });
  }
}

export const formatBRL = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
