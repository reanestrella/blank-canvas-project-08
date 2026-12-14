import { describe, it, expect, vi, beforeEach } from "vitest";
import type jsPDF from "jspdf";
import { exportToPdf, type PdfExportOptions } from "../pdfExportImpl";

/**
 * Estes testes rodam o exportToPdf de verdade, com jsPDF real, e inspecionam o
 * documento produzido. Só o save() é substituído — no browser ele dispararia um
 * download. Como o jsPDF define save() como propriedade da instância (e não do
 * prototype), a troca é feita no construtor de uma subclasse.
 */
const generated = vi.hoisted(() => [] as jsPDF[]);

vi.mock("jspdf", async () => {
  const actual = await vi.importActual<typeof import("jspdf")>("jspdf");
  const Real = actual.default;
  class CapturingPdf extends Real {
    constructor(...args: ConstructorParameters<typeof Real>) {
      super(...args);
      (this as jsPDF).save = () => {
        generated.push(this as unknown as jsPDF);
        return this as unknown as jsPDF;
      };
    }
  }
  return { ...actual, default: CapturingPdf, jsPDF: CapturingPdf };
});

beforeEach(() => {
  generated.length = 0;
});

function run(opts: Partial<PdfExportOptions> & Pick<PdfExportOptions, "columns" | "rows">) {
  exportToPdf({ title: "Teste", filename: "teste.pdf", ...opts });
  expect(generated).toHaveLength(1);
  return generated[0];
}

const size = (doc: jsPDF) => ({
  w: Math.round(doc.internal.pageSize.getWidth()),
  h: Math.round(doc.internal.pageSize.getHeight()),
});

/**
 * Texto bruto do PDF. O jsPDF não comprime o conteúdo por padrão, então o
 * texto desenhado aparece literal no arquivo — dá para procurar por nomes.
 * Evite procurar por trechos com parênteses: o formato PDF os escapa.
 */
const pdfText = (doc: jsPDF) =>
  Buffer.from(doc.output("arraybuffer") as ArrayBuffer).toString("latin1");

const SIMPLE_COLUMNS = [
  { header: "Nome", dataKey: "name" },
  { header: "Valor", dataKey: "value" },
];

describe("exportToPdf — orientation", () => {
  it("sem o parâmetro, continua em retrato A4 (comportamento das exportações existentes)", () => {
    const doc = run({ columns: SIMPLE_COLUMNS, rows: [{ name: "Fulano", value: "10" }] });
    expect(size(doc)).toEqual({ w: 210, h: 297 });
  });

  it('orientation: "portrait" é equivalente ao default', () => {
    const doc = run({
      columns: SIMPLE_COLUMNS,
      rows: [{ name: "Fulano", value: "10" }],
      orientation: "portrait",
    });
    expect(size(doc)).toEqual({ w: 210, h: 297 });
  });

  it('orientation: "landscape" gera página deitada', () => {
    const doc = run({
      columns: SIMPLE_COLUMNS,
      rows: [{ name: "Fulano", value: "10" }],
      orientation: "landscape",
    });
    expect(size(doc)).toEqual({ w: 297, h: 210 });
  });

  it("mantém rodapé de totais e cores por linha em paisagem", () => {
    const doc = run({
      columns: SIMPLE_COLUMNS,
      rows: [{ name: "Fulano", value: "10" }],
      orientation: "landscape",
      colorColumn: "value",
      rowColors: [[22, 163, 74]],
      totals: [{ label: "Total", value: "R$ 10,00" }],
    });
    expect(pdfText(doc)).toContain("Total: R$ 10,00");
  });
});

/** Reproduz o formato de colunas/linhas montado por handlePrintReports. */
const REPORT_COLUMNS = [
  { header: "Data", dataKey: "date" },
  { header: "Célula", dataKey: "cell" },
  { header: "Presentes", dataKey: "attendance", align: "center" as const },
  { header: "Visitantes", dataKey: "visitors", align: "center" as const },
  { header: "Conversões", dataKey: "conversions", align: "center" as const },
  { header: "Oferta (R$)", dataKey: "offering", align: "right" as const },
  { header: "Presentes (nomes)", dataKey: "presentNames" },
  { header: "Observações", dataKey: "notes" },
];

const NAMES = [
  "Ana Clara Souza", "Bruno Ferreira", "Carla Mendes", "Diego Ramos",
  "Elaine Castro", "Felipe Nogueira", "Gabriela Lima", "Henrique Alves",
  "Isabela Rocha", "João Pedro Martins",
];

const reportRow = (i: number, names: string[], cell = "Célula Central") => ({
  date: `0${(i % 4) + 1}/03/2026`.slice(-10),
  cell,
  attendance: names.length + 2,
  visitors: 2,
  conversions: 1,
  offering: "150.00",
  presentNames: names.length ? names.join(", ") : "—",
  notes: "Reunião normal",
});

describe("PDF de relatórios de célula — coluna de nomes", () => {
  it("(a) uma célula + um mês: nomes dos presentes saem no PDF", () => {
    const rows = [0, 1, 2, 3].map((i) => reportRow(i, NAMES));
    const doc = run({
      title: "Relatórios de Célula — Célula Central — março de 2026",
      columns: REPORT_COLUMNS,
      rows,
      orientation: "landscape",
    });

    const text = pdfText(doc);
    expect(size(doc)).toEqual({ w: 297, h: 210 });
    expect(text).toContain("nomes"); // cabeçalho da coluna nova
    expect(text).toContain("Ana Clara Souza");
    expect(text).toContain("Pedro Martins");
    expect(doc.getNumberOfPages()).toBe(1);
  });

  it("(b) todas as células + um mês: continua saindo, com mais páginas", () => {
    const cells = ["Célula Central", "Célula Norte", "Célula Sul", "Célula Leste"];
    const rows = Array.from({ length: 40 }, (_, i) =>
      reportRow(i, NAMES.slice(0, 6 + (i % 5)), cells[i % cells.length]),
    );
    const doc = run({
      title: "Relatórios de Célula — março de 2026",
      columns: REPORT_COLUMNS,
      rows,
      orientation: "landscape",
    });

    expect(size(doc)).toEqual({ w: 297, h: 210 });
    expect(pdfText(doc)).toContain("Ana Clara Souza");
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    // Guarda de tamanho: 40 reuniões não devem virar um calhamaço.
    expect(doc.getNumberOfPages()).toBeLessThanOrEqual(10);
  });

  it("relatório antigo sem presenças registradas não quebra a exportação", () => {
    const rows = [reportRow(0, []), reportRow(1, NAMES.slice(0, 3))];
    const doc = run({ columns: REPORT_COLUMNS, rows, orientation: "landscape" });

    const text = pdfText(doc);
    expect(text).toContain("Carla Mendes");
    expect(doc.getNumberOfPages()).toBe(1);
  });
});
