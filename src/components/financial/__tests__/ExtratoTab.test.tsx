import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { ExtratoTab } from "../ExtratoTab";
import type { FinancialTransaction, FinancialCategory } from "@/hooks/useFinancial";

const mocks = vi.hoisted(() => ({ exportToPdf: vi.fn() }));

vi.mock("@/lib/pdfExport", () => ({
  exportToPdf: (opts: unknown) => mocks.exportToPdf(opts),
  formatBRL: (n: number) =>
    n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
}));

const CAT_DIZIMOS = "cat-dizimos";
const CAT_OFERTAS = "cat-ofertas";
const CAT_CONTAS = "cat-contas";

const categories: FinancialCategory[] = [
  { id: CAT_DIZIMOS, church_id: "c1", name: "Dízimos", type: "receita", is_active: true, created_at: "" },
  { id: CAT_OFERTAS, church_id: "c1", name: "Ofertas", type: "receita", is_active: true, created_at: "" },
  { id: CAT_CONTAS, church_id: "c1", name: "Energia", type: "despesa", is_active: true, created_at: "" },
];

const tx = (
  id: string,
  date: string,
  type: "receita" | "despesa",
  amount: number,
  category_id: string,
): FinancialTransaction => ({
  id,
  church_id: "c1",
  category_id,
  account_id: null,
  type,
  amount,
  description: "",
  transaction_date: date,
  member_id: null,
  payment_method: null,
  reference_number: null,
  notes: null,
  created_by: null,
  created_at: "",
});

// Histórico completo da igreja (o que `allTransactions` recebe na página).
const DEZ_1 = tx("d1", "2025-12-10", "receita", 1000, CAT_DIZIMOS);
const DEZ_2 = tx("d2", "2025-12-20", "despesa", 300, CAT_CONTAS);
const JAN_1 = tx("j1", "2026-01-05", "receita", 500, CAT_DIZIMOS);
const JAN_2 = tx("j2", "2026-01-15", "despesa", 200, CAT_CONTAS);
const FEV_1 = tx("f1", "2026-02-03", "receita", 700, CAT_OFERTAS);
const ALL = [DEZ_1, DEZ_2, JAN_1, JAN_2, FEV_1];

type Props = Parameters<typeof ExtratoTab>[0];

function renderTab(overrides: Partial<Props>) {
  return render(
    <ExtratoTab
      transactions={ALL}
      allTransactions={ALL}
      categories={categories}
      accounts={[]}
      year={2026}
      month={0}
      mode="all"
      periodStart={null}
      periodEnd={null}
      {...overrides}
    />,
  );
}

/** Dispara o "Baixar PDF" e devolve o array `totals` enviado ao exportToPdf. */
function exportedTotals(): { label: string; value: string }[] {
  fireEvent.click(screen.getByRole("button", { name: /Baixar PDF/i }));
  expect(mocks.exportToPdf).toHaveBeenCalledTimes(1);
  return mocks.exportToPdf.mock.calls[0][0].totals;
}

const money = (n: number) =>
  `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Saldo Total impresso tem que ser exatamente Saldo Anterior + Saldo do Período. */
function expectFooterAddsUp(totals: { label: string; value: string }[]) {
  const parse = (v: string) => Number(v.replace("R$ ", "").replace(/\./g, "").replace(",", "."));
  const get = (label: RegExp) => parse(totals.find((t) => label.test(t.label))!.value);
  expect(get(/^Saldo (Mês )?Anterior$/) + get(/^Saldo do Período$/)).toBeCloseTo(get(/^Saldo Total$/), 2);
}

beforeEach(() => {
  mocks.exportToPdf.mockClear();
  cleanup();
});

describe("ExtratoTab — rodapé do PDF", () => {
  it("modo mês: rótulo 'Saldo Mês Anterior' e acumulado até o dia anterior ao início", () => {
    renderTab({
      transactions: [JAN_1, JAN_2],
      mode: "month",
      year: 2026,
      month: 0,
      periodStart: "2026-01-01",
      periodEnd: "2026-01-31",
    });

    const totals = exportedTotals();
    expect(totals.map((t) => t.label)).toEqual([
      "Saldo Mês Anterior",
      "Entradas",
      "Saídas",
      "Saldo do Período",
      "Saldo Total",
    ]);
    // Dezembro: 1000 - 300 = 700
    expect(totals[0].value).toBe(money(700));
    expect(totals[1].value).toBe(money(500));
    expect(totals[2].value).toBe(money(200));
    expect(totals[3].value).toBe(money(300));
    expect(totals[4].value).toBe(money(1000));
    expectFooterAddsUp(totals);
    expect(screen.getByText("Saldo Mês Anterior")).toBeInTheDocument();
  });

  it("modo ano: rótulo 'Saldo Anterior' e corte em 01/01 do ano filtrado", () => {
    renderTab({
      transactions: [JAN_1, JAN_2, FEV_1],
      mode: "year",
      year: 2026,
      periodStart: "2026-01-01",
      periodEnd: "2026-12-31",
    });

    const totals = exportedTotals();
    expect(totals[0].label).toBe("Saldo Anterior");
    expect(totals[0].value).toBe(money(700)); // só 2025
    expect(totals[3].value).toBe(money(1000)); // 500 - 200 + 700
    expect(totals[4].value).toBe(money(1700));
    expectFooterAddsUp(totals);
    expect(screen.getByText("Saldo Anterior")).toBeInTheDocument();
  });

  it("modo custom: corte na data inicial exata (transação do dia entra no período)", () => {
    renderTab({
      transactions: [JAN_2, FEV_1],
      mode: "custom",
      periodStart: "2026-01-10",
      periodEnd: "2026-02-28",
    });

    const totals = exportedTotals();
    expect(totals[0].label).toBe("Saldo Anterior");
    // 2025 (700) + 05/01 (500) = 1200
    expect(totals[0].value).toBe(money(1200));
    expect(totals[3].value).toBe(money(500)); // -200 + 700
    expect(totals[4].value).toBe(money(1700));
    expectFooterAddsUp(totals);
  });

  it("modo todos: não há período anterior, saldo anterior é zero", () => {
    renderTab({ transactions: ALL, mode: "all", periodStart: null, periodEnd: null });

    const totals = exportedTotals();
    expect(totals[0].label).toBe("Saldo Anterior");
    expect(totals[0].value).toBe(money(0));
    expect(totals[3].value).toBe(money(1700));
    expect(totals[4].value).toBe(money(1700));
    expectFooterAddsUp(totals);
  });

  it("com filtro local aplicado, o rodapé continua fechando sobre o recorte filtrado", () => {
    renderTab({
      transactions: [JAN_1, JAN_2],
      mode: "month",
      year: 2026,
      month: 0,
      periodStart: "2026-01-01",
      periodEnd: "2026-01-31",
    });

    fireEvent.change(screen.getByPlaceholderText(/Buscar por pessoa/i), {
      target: { value: "Dízimos" },
    });

    const totals = exportedTotals();
    expect(totals[1].value).toBe(money(500)); // entradas
    expect(totals[2].value).toBe(money(0)); // saídas filtradas fora
    expect(totals[3].value).toBe(money(500)); // saldo do período filtrado
    expect(totals[4].value).toBe(money(1200)); // 700 + 500, e NÃO o acumulado 1000
    expectFooterAddsUp(totals);
  });

  it("respeita a conta selecionada no saldo anterior", () => {
    const withAccounts = [
      { ...DEZ_1, account_id: "acc-1" },
      { ...DEZ_2, account_id: "acc-2" },
      { ...JAN_1, account_id: "acc-1" },
    ];
    renderTab({
      transactions: [withAccounts[2]],
      allTransactions: withAccounts,
      accounts: [{ id: "acc-1", name: "Caixa" } as never],
      accountFilter: "acc-1",
      mode: "month",
      year: 2026,
      month: 0,
      periodStart: "2026-01-01",
      periodEnd: "2026-01-31",
    });

    const totals = exportedTotals();
    expect(totals[0].value).toBe(money(1000)); // despesa de 300 é da acc-2
    expect(totals[4].value).toBe(money(1500));
    expectFooterAddsUp(totals);
  });
});
