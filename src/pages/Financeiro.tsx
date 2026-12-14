import { useState, useMemo, useEffect, lazy, Suspense } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  TrendingUp, TrendingDown, Plus, Download, ArrowUpRight, ArrowDownRight,
  PiggyBank, Target, Loader2, MoreHorizontal, Users, Heart, Upload,
  DollarSign, Edit, Package, ArrowLeft,
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFinancial, CreateTransactionData } from "@/hooks/useFinancial";
import { useFinancialAccounts } from "@/hooks/useFinancialAccounts";
import { useMembers } from "@/hooks/useMembers";
import { useTithers } from "@/hooks/useTithers";
import { TransactionModal } from "@/components/modals/TransactionModal";
import { DeleteConfirmModal } from "@/components/modals/DeleteConfirmModal";
import { TithersTable } from "@/components/financial/TithersTable";
import { FinancialAccountsTab, FinancialCampaignsTab } from "@/components/financial/FinancialAccountsCampaigns";
import { FinancialFilters, PeriodMode } from "@/components/financial/FinancialFilters";
import { ExtratoTab } from "@/components/financial/ExtratoTab";
import { FinancialImportModal } from "@/components/financial/FinancialImportModal";
import { PatrimonioTab } from "@/components/patrimonio/PatrimonioTab";
import { OfertasCelulasTab } from "@/components/financial/OfertasCelulasTab";
import { FinancialSummaryTab } from "@/components/financial/FinancialSummaryTab";
import { PercentagesTab } from "@/components/financial/PercentagesTab";
import { PayablesTab } from "@/components/financial/PayablesTab";
import { CategoriesTab } from "@/components/financial/CategoriesTab";
import { useOpenPersistence } from "@/hooks/useOpenPersistence";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { exportToPdf, formatBRL } from "@/lib/pdfExport";
import type { FinancialTransaction } from "@/hooks/useFinancial";
import { todayISO } from "@/lib/dateUtils";

// Gráficos (recharts, ~100 KB gz) carregam só quando a aba é aberta,
// para não pesar na abertura da página em conexão móvel lenta.
const TithersChart = lazy(() =>
  import("@/components/financial/TithersChart").then((m) => ({ default: m.TithersChart })),
);
const FinancialChartsTab = lazy(() =>
  import("@/components/financial/FinancialChartsTab").then((m) => ({ default: m.FinancialChartsTab })),
);

function ChartFallback() {
  return (
    <div className="flex items-center justify-center p-12">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );
}

// Contribuição App moved to Gestão App page
export default function Financeiro() {
  const [activeTab, setActiveTab] = useState("overview");
  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [defaultTransactionType, setDefaultTransactionType] = useState<"receita" | "despesa">("receita");
  const [editingTransaction, setEditingTransaction] = useState<FinancialTransaction | undefined>();
  const [deletingTransaction, setDeletingTransaction] = useState<FinancialTransaction | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  useOpenPersistence("transaction-modal-new", transactionModalOpen, setTransactionModalOpen, { enabled: !editingTransaction });

  // Period filters
  const now = new Date();
  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");
  const [filterMonth, setFilterMonth] = useState(now.getMonth());
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [startDate, setStartDate] = useState<string>(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
  const [endDate, setEndDate] = useState<string>(todayISO());
  const [accountFilter, setAccountFilter] = useState("all");

  const { profile, church, roles } = useAuth();
  const navigate = useNavigate();
  const params = useParams<{ churchId?: string }>();

  // network_admin or network_finance accessing via /rede/financeiro/:churchId
  const networkChurchId = params.churchId ?? null;
  const isNetworkUser = roles.some((r: any) => r.role === "network_finance" || r.role === "network_admin");
  const isReadOnly = isNetworkUser && !!networkChurchId;
  const canApproveOfferings = !isReadOnly && roles.some((r: any) =>
    r.role === "tesoureiro" || r.role === "pastor" || r.role === "admin"
  );

  // Guard: /rede/financeiro/:churchId is exclusively for network_admin / network_finance
  if (networkChurchId && !isNetworkUser) {
    return <Navigate to="/app" replace />;
  }

  const churchId = networkChurchId ?? profile?.church_id;

  // Fetch the selected church name when coming from /rede
  const [networkChurchName, setNetworkChurchName] = useState<string | null>(null);
  useEffect(() => {
    if (!networkChurchId) return;
    setNetworkChurchName(null); // reset on id change
    supabase
      .from("churches")
      .select("name")
      .eq("id", networkChurchId)
      .single()
      .then(({ data }) => {
        if (data) setNetworkChurchName((data as any).name);
      });
  }, [networkChurchId]);

  const {
    transactions,
    categories,
    allCategories,
    isLoading,
    fetchTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    createCategory,
    updateCategory,
    deleteCategory,
  } = useFinancial(churchId || undefined);

  const { accounts } = useFinancialAccounts(churchId || undefined);
  const { members } = useMembers(churchId || undefined);

  const {
    tithers: allTithers, rawData: titherRawData, months, monthlyTotals: allMonthlyTotals,
    stats: allTitherStats, isLoading: loadingTithers,
  } = useTithers(churchId || undefined);

  // ─── Dizimistas: usa o filtro global de período ───
  const filteredTitherData = useMemo(() => {
    if (periodMode === "all") return titherRawData;
    return titherRawData.filter((d) => {
      if (periodMode === "custom") {
        if (startDate && d.date < startDate) return false;
        if (endDate && d.date > endDate) return false;
        return true;
      }
      if (periodMode === "year") return d.year === filterYear;
      return d.year === filterYear && d.monthNum === filterMonth;
    });
  }, [titherRawData, periodMode, filterMonth, filterYear, startDate, endDate]);

  const filteredTithers = useMemo(() => {
    const memberMap = new Map<string, { member_id: string; member_name: string; total_year: number; months_paid: number; monthly_data: Record<string, number> }>();
    filteredTitherData.forEach((item) => {
      if (!memberMap.has(item.member_id)) {
        memberMap.set(item.member_id, { member_id: item.member_id, member_name: item.member_name, total_year: 0, months_paid: 0, monthly_data: {} });
      }
      const member = memberMap.get(item.member_id)!;
      member.total_year += item.total;
      if (!member.monthly_data[item.month]) { member.monthly_data[item.month] = 0; member.months_paid++; }
      member.monthly_data[item.month] += item.total;
    });
    return Array.from(memberMap.values()).sort((a, b) => b.total_year - a.total_year);
  }, [filteredTitherData]);

  const titherStats = useMemo(() => {
    const totalTithers = filteredTithers.length;
    const totalAmount = filteredTithers.reduce((sum, t) => sum + t.total_year, 0);
    const averagePerTither = totalTithers > 0 ? totalAmount / totalTithers : 0;
    const regularTithers = filteredTithers.filter((t) => t.months_paid >= 3).length;
    return { totalTithers, totalAmount, averagePerTither, regularTithers };
  }, [filteredTithers]);

  // Filter transactions by period + account
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      // Account filter
      if (accountFilter !== "all" && tx.account_id !== accountFilter) return false;

      if (periodMode === "all") return true;

      // Custom date range (YYYY-MM-DD inclusive)
      if (periodMode === "custom") {
        if (startDate && tx.transaction_date < startDate) return false;
        if (endDate && tx.transaction_date > endDate) return false;
        return true;
      }

      // Parse date as local to avoid timezone shift
      const parts = tx.transaction_date.split("-");
      const txYear = parseInt(parts[0]);
      const txMonth = parseInt(parts[1]) - 1; // 0-indexed
      if (periodMode === "year") return txYear === filterYear;

      // month
      return txYear === filterYear && txMonth === filterMonth;
    });
  }, [transactions, periodMode, filterMonth, filterYear, accountFilter, startDate, endDate]);

  // Totals from filtered (transferências entre contas não são receita/despesa real)
  const totalIncome = filteredTransactions
    .filter((t) => t.type === "receita" && !t.is_transfer)
    .reduce((s, t) => s + Number(t.amount), 0);

  const totalExpense = filteredTransactions
    .filter((t) => t.type === "despesa" && !t.is_transfer)
    .reduce((s, t) => s + Number(t.amount), 0);

  const balance = totalIncome - totalExpense;

  const fmtBR = (d: string) => {
    if (!d) return "";
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
  };
  const periodLabel = periodMode === "month"
    ? `${["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"][filterMonth]}/${filterYear}`
    : periodMode === "year" ? String(filterYear)
    : periodMode === "custom" ? `${fmtBR(startDate)} a ${fmtBR(endDate)}`
    : "Total";

  // Global period range used by tabs that need a date window (e.g. PayablesTab)
  const globalRange = useMemo<{ start: string; end: string } | null>(() => {
    if (periodMode === "all") return null;
    if (periodMode === "custom") {
      if (!startDate || !endDate) return null;
      return { start: startDate, end: endDate };
    }
    if (periodMode === "year") {
      return { start: `${filterYear}-01-01`, end: `${filterYear}-12-31` };
    }
    const m = String(filterMonth + 1).padStart(2, "0");
    const last = new Date(filterYear, filterMonth + 1, 0).getDate();
    return { start: `${filterYear}-${m}-01`, end: `${filterYear}-${m}-${String(last).padStart(2, "0")}` };
  }, [periodMode, filterMonth, filterYear, startDate, endDate]);

  const stats = [
    {
      title: "Saldo",
      value: `R$ ${balance.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      change: periodLabel,
      changeType: balance >= 0 ? "positive" : "negative",
      icon: PiggyBank,
      color: "bg-primary/10 text-primary",
    },
    {
      title: "Entradas",
      value: `R$ ${totalIncome.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      change: "Receitas",
      changeType: "positive" as const,
      icon: TrendingUp,
      color: "bg-success/10 text-success",
    },
    {
      title: "Saídas",
      value: `R$ ${totalExpense.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      change: "Despesas",
      changeType: "negative" as const,
      icon: TrendingDown,
      color: "bg-destructive/10 text-destructive",
    },
    {
      title: "Transações",
      value: filteredTransactions.length.toString(),
      change: periodLabel,
      changeType: "neutral" as const,
      icon: Target,
      color: "bg-secondary/10 text-secondary",
    },
  ];

  const handleOpenNewTransaction = (type: "receita" | "despesa") => {
    setEditingTransaction(undefined);
    setDefaultTransactionType(type);
    setTransactionModalOpen(true);
  };

  const handleOpenEditTransaction = (transaction: FinancialTransaction) => {
    setEditingTransaction(transaction);
    setDefaultTransactionType(transaction.type);
    setTransactionModalOpen(true);
  };

  const handleCloseModal = (open: boolean) => {
    setTransactionModalOpen(open);
    if (!open) setEditingTransaction(undefined);
  };

  const handleCreateTransaction = async (data: CreateTransactionData) => {
    if (!churchId) return { data: null, error: new Error("Igreja não identificada") };
    return createTransaction({ ...data, church_id: churchId });
  };

  const handleUpdateTransaction = async (data: CreateTransactionData) => {
    if (!editingTransaction) return { data: null, error: new Error("No transaction to edit") };
    return updateTransaction(editingTransaction.id, data);
  };

  const exportTransactionsPdf = (only?: "receita" | "despesa") => {
    const data = only ? filteredTransactions.filter((t) => t.type === only) : filteredTransactions;
    const totalIn = data.filter((t) => t.type === "receita" && !t.is_transfer).reduce((s, t) => s + Number(t.amount), 0);
    const totalOut = data.filter((t) => t.type === "despesa" && !t.is_transfer).reduce((s, t) => s + Number(t.amount), 0);
    exportToPdf({
      title: only === "receita" ? "Entradas" : only === "despesa" ? "Saídas" : "Movimentações",
      period: periodLabel,
      columns: [
        { header: "Data", dataKey: "date" },
        { header: "Descrição", dataKey: "desc" },
        { header: "Conta", dataKey: "acc" },
        { header: "Tipo", dataKey: "type" },
        { header: "Valor", dataKey: "amount", align: "right" },
      ],
      rows: data.map((t) => ({
        date: new Date(t.transaction_date + "T12:00:00").toLocaleDateString("pt-BR"),
        desc: t.description,
        acc: accounts.find((a) => a.id === t.account_id)?.name || "—",
        type: t.type === "receita" ? "Entrada" : "Saída",
        amount: `${t.type === "receita" ? "+" : "-"} R$ ${formatBRL(Number(t.amount))}`,
      })),
      totals: only ? [{ label: "Total", value: `R$ ${formatBRL(only === "receita" ? totalIn : totalOut)}` }] : [
        { label: "Entradas", value: `R$ ${formatBRL(totalIn)}` },
        { label: "Saídas", value: `R$ ${formatBRL(totalOut)}` },
        { label: "Saldo", value: `R$ ${formatBRL(totalIn - totalOut)}` },
      ],
      filename: `${only || "movimentacoes"}-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            {isReadOnly && (
              <Button variant="ghost" size="sm" onClick={() => navigate("/rede")}>
                <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
              </Button>
            )}
            <div>
              {isReadOnly ? (
                <>
                  {networkChurchName ? (
                    <h1 className="text-2xl md:text-3xl font-bold">{networkChurchName}</h1>
                  ) : (
                    <div className="h-8 w-48 bg-muted animate-pulse rounded-md" />
                  )}
                  <p className="text-muted-foreground">Extrato financeiro · somente leitura</p>
                </>
              ) : (
                <>
                  <h1 className="text-2xl md:text-3xl font-bold">Financeiro</h1>
                  <p className="text-muted-foreground">Gestão financeira transparente da sua igreja</p>
                </>
              )}
            </div>
          </div>
          {!isReadOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" className="flex-1 sm:flex-none min-w-[110px]" onClick={() => setImportModalOpen(true)}>
                <Upload className="w-4 h-4 mr-2" />
                Importar
              </Button>
              <Button variant="outline" size="sm" className="flex-1 sm:flex-none min-w-[140px]" onClick={() => handleOpenNewTransaction("despesa")}>
                <ArrowDownRight className="w-4 h-4 mr-2" />
                Nova Despesa
              </Button>
              <Button
                size="sm"
                className="flex-1 sm:flex-none min-w-[140px] gradient-accent text-secondary-foreground shadow-lg hover:shadow-xl transition-all"
                onClick={() => handleOpenNewTransaction("receita")}
              >
                <Plus className="w-4 h-4 mr-2" />
                Nova Receita
              </Button>
            </div>
          )}
        </div>

        {/* Period Filters */}
        <FinancialFilters
          mode={periodMode}
          month={filterMonth}
          year={filterYear}
          onModeChange={setPeriodMode}
          onMonthChange={setFilterMonth}
          onYearChange={setFilterYear}
          accountFilter={accountFilter}
          accounts={accounts}
          onAccountFilterChange={setAccountFilter}
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
        />


        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div key={stat.title} className="stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  <p className={`text-xs mt-1 ${
                    stat.changeType === "positive" ? "text-success" :
                    stat.changeType === "negative" ? "text-destructive" : "text-muted-foreground"
                  }`}>{stat.change}</p>
                </div>
                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
           <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="transactions">Movimentações</TabsTrigger>
            <TabsTrigger value="payables">Contas Futuras</TabsTrigger>
            <TabsTrigger value="extrato">Extrato</TabsTrigger>
            <TabsTrigger value="charts">Gráficos</TabsTrigger>
            <TabsTrigger value="summary">Resumo</TabsTrigger>
            <TabsTrigger value="percentages">Percentuais</TabsTrigger>
            <TabsTrigger value="tithers">Dizimistas</TabsTrigger>
            <TabsTrigger value="accounts">Contas</TabsTrigger>
            <TabsTrigger value="campaigns">Campanhas</TabsTrigger>
            <TabsTrigger value="patrimonio">Patrimônio</TabsTrigger>
            <TabsTrigger value="categories">Categorias</TabsTrigger>
            {canApproveOfferings && (
              <TabsTrigger value="ofertas-celulas">Ofertas de Células</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Últimas Movimentações</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab("transactions")}>
                  Ver todas
                </Button>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : filteredTransactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-8 text-center">
                    <PiggyBank className="w-12 h-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium">Nenhuma transação</h3>
                    <p className="text-muted-foreground mb-4">
                      Nenhuma movimentação neste período.
                    </p>
                    {!isReadOnly && (
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => handleOpenNewTransaction("despesa")}>
                          Nova Despesa
                        </Button>
                        <Button onClick={() => handleOpenNewTransaction("receita")}>
                          Nova Receita
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredTransactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            tx.type === "receita"
                              ? "bg-success/10 text-success"
                              : "bg-destructive/10 text-destructive"
                          }`}>
                            {tx.type === "receita" ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownRight className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{tx.description}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(tx.transaction_date + "T12:00:00").toLocaleDateString("pt-BR")}
                            </p>
                          </div>
                        </div>
                        <span className={`font-semibold ${
                          tx.type === "receita" ? "text-success" : "text-destructive"
                        }`}>
                          {tx.type === "receita" ? "+" : "-"}R$ {Number(tx.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="transactions" className="mt-6">
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <CardTitle className="text-lg">Movimentações ({filteredTransactions.length})</CardTitle>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => exportTransactionsPdf("receita")}>
                    <Download className="w-4 h-4 mr-2" /> Entradas
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportTransactionsPdf("despesa")}>
                    <Download className="w-4 h-4 mr-2" /> Saídas
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => exportTransactionsPdf()}>
                    <Download className="w-4 h-4 mr-2" /> Tudo
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : filteredTransactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-8 text-center">
                    <PiggyBank className="w-12 h-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium">Nenhuma transação</h3>
                    <p className="text-muted-foreground">Nenhuma movimentação neste período.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Conta</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTransactions.map((tx) => (
                        <TableRow key={tx.id}>
                          <TableCell>
                            {new Date(tx.transaction_date + "T12:00:00").toLocaleDateString("pt-BR")}
                          </TableCell>
                          <TableCell className="font-medium">{tx.description}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {tx.account_id ? (accounts.find(a => a.id === tx.account_id)?.name || "—") : "—"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={
                                tx.type === "receita"
                                  ? "bg-success/20 text-success"
                                  : "bg-destructive/20 text-destructive"
                              }
                            >
                              {tx.type === "receita" ? "Entrada" : "Saída"}
                            </Badge>
                          </TableCell>
                          <TableCell className={`text-right font-semibold ${
                            tx.type === "receita" ? "text-success" : "text-destructive"
                          }`}>
                            {tx.type === "receita" ? "+" : "-"}R$ {Number(tx.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </TableCell>
                          {!isReadOnly && (
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleOpenEditTransaction(tx)}>
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => setDeletingTransaction(tx)}
                                >
                                  Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payables Tab */}
          <TabsContent value="payables" className="mt-6">
            {churchId && (
              <PayablesTab
                churchId={churchId}
                accounts={accounts}
                categories={categories}
                churchName={church?.name}
                externalRange={globalRange}
                externalLabel={periodLabel}
                hideInternalPeriod
                onChanged={fetchTransactions}
              />
            )}
          </TabsContent>

          {/* Extrato Tab */}
          <TabsContent value="extrato" className="mt-6">
            <ExtratoTab
              transactions={filteredTransactions}
              allTransactions={transactions}
              categories={categories}
              accounts={accounts}
              members={members}
              year={filterYear}
              month={filterMonth}
              mode={periodMode}
              accountFilter={accountFilter}
              periodStart={globalRange?.start ?? null}
              periodEnd={globalRange?.end ?? null}
              churchName={church?.name}
            />
          </TabsContent>

          {/* Charts Tab */}
          <TabsContent value="charts" className="mt-6">
            <Suspense fallback={<ChartFallback />}>
              <FinancialChartsTab transactions={filteredTransactions} periodLabel={periodLabel} />
            </Suspense>
          </TabsContent>

          {/* Summary Tab */}
          <TabsContent value="summary" className="mt-6">
            <FinancialSummaryTab transactions={filteredTransactions} categories={categories} />
          </TabsContent>

          {/* Percentages Tab */}
          <TabsContent value="percentages" className="mt-6">
            {churchId && (
              <PercentagesTab
                churchId={churchId}
                transactions={filteredTransactions}
                periodLabel={periodLabel}
              />
            )}
          </TabsContent>

          {/* Tithers Tab */}
          <TabsContent value="tithers" className="space-y-6 mt-6">
            <p className="text-xs text-muted-foreground">
              Usando o filtro global de período: <span className="font-medium text-foreground">{periodLabel}</span>
            </p>



            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="stat-card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Dizimistas</p>
                    <p className="text-2xl font-bold mt-1">{titherStats.totalTithers}</p>
                    <p className="text-xs mt-1 text-muted-foreground">No período selecionado</p>
                  </div>
                  <div className="p-3 rounded-xl bg-primary/10 text-primary">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total em Dízimos</p>
                    <p className="text-2xl font-bold mt-1">
                      R$ {titherStats.totalAmount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs mt-1 text-success">Acumulado do período</p>
                  </div>
                  <div className="p-3 rounded-xl bg-success/10 text-success">
                    <Heart className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Média por Dizimista</p>
                    <p className="text-2xl font-bold mt-1">
                      R$ {titherStats.averagePerTither.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs mt-1 text-muted-foreground">No período</p>
                  </div>
                  <div className="p-3 rounded-xl bg-secondary/10 text-secondary">
                    <Target className="w-5 h-5" />
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Dizimistas Regulares</p>
                    <p className="text-2xl font-bold mt-1">{titherStats.regularTithers}</p>
                    <p className="text-xs mt-1 text-muted-foreground">3+ meses de contribuição</p>
                  </div>
                  <div className="p-3 rounded-xl bg-accent/10 text-accent-foreground">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>

            {loadingTithers ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                <Suspense fallback={<ChartFallback />}>
                  <TithersChart data={allMonthlyTotals} />
                </Suspense>
                <TithersTable tithers={filteredTithers} months={months} />
              </>
            )}
          </TabsContent>

          <TabsContent value="accounts" className="mt-6">
            {churchId && <FinancialAccountsTab churchId={churchId} />}
          </TabsContent>

          <TabsContent value="campaigns" className="mt-6">
            {churchId && <FinancialCampaignsTab churchId={churchId} />}
          </TabsContent>

          <TabsContent value="patrimonio" className="mt-6">
            {churchId && <PatrimonioTab churchId={churchId} />}
          </TabsContent>

          <TabsContent value="categories" className="mt-6">
            {churchId && (
              <CategoriesTab
                allCategories={allCategories}
                onCreate={createCategory}
                onUpdate={updateCategory}
                onDelete={deleteCategory}
                churchId={churchId}
              />
            )}
          </TabsContent>

          {canApproveOfferings && churchId && (
            <TabsContent value="ofertas-celulas" className="mt-6">
              <OfertasCelulasTab churchId={churchId} onOfferingConfirmed={fetchTransactions} />
            </TabsContent>
          )}

        </Tabs>
      </div>

      <TransactionModal
        open={transactionModalOpen}
        onOpenChange={handleCloseModal}
        transaction={editingTransaction}
        categories={categories}
        accounts={accounts}
        defaultType={defaultTransactionType}
        churchId={churchId || ""}
        onSubmit={editingTransaction ? handleUpdateTransaction : handleCreateTransaction}
      />

      <DeleteConfirmModal
        open={!!deletingTransaction}
        onOpenChange={(open) => !open && setDeletingTransaction(null)}
        title="Excluir Transação"
        description={`Tem certeza que deseja excluir "${deletingTransaction?.description}"? Esta ação não pode ser desfeita.`}
        onConfirm={() => deleteTransaction(deletingTransaction!.id)}
      />

      {churchId && (
        <FinancialImportModal
          open={importModalOpen}
          onOpenChange={setImportModalOpen}
          churchId={churchId}
          categories={categories}
          accounts={accounts}
          onImportDone={fetchTransactions}
        />
      )}
    </AppLayout>
  );
}
