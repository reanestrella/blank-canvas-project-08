import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface FinancialTransaction {
  id: string;
  church_id: string;
  category_id: string | null;
  account_id: string | null;
  type: "receita" | "despesa";
  amount: number;
  description: string;
  transaction_date: string;
  member_id: string | null;
  payment_method: string | null;
  reference_number: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  is_transfer: boolean;
}

export interface FinancialCategory {
  id: string;
  church_id: string;
  name: string;
  type: "receita" | "despesa" | "ambos";
  is_active: boolean;
  color?: string | null;
  icon?: string | null;
  description?: string | null;
  sort_order?: number | null;
  is_system?: boolean;
  created_at: string;
}

export interface CreateTransactionData {
  type: "receita" | "despesa";
  amount: number;
  description: string;
  transaction_date: string;
  category_id?: string;
  member_id?: string;
  payment_method?: string;
  reference_number?: string;
  notes?: string;
  account_id?: string;
}

export function useFinancial(churchId?: string) {
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [categories, setCategories] = useState<FinancialCategory[]>([]);
  const [allCategories, setAllCategories] = useState<FinancialCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchTransactions = async () => {
    if (!churchId) {
      setTransactions([]);
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("church_id", churchId)
        .order("transaction_date", { ascending: false });
      
      if (error) throw error;
      setTransactions((data as FinancialTransaction[]) || []);
    } catch (error: any) {
      console.error("Error fetching transactions:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as transações.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const seedDefaultCategories = async () => {
    if (!churchId) return;
    const defaults = [
      // receita
      { name: "Dízimos", type: "receita" },
      { name: "Ofertas", type: "receita" },
      { name: "Ofertas de Célula", type: "receita" },
      { name: "Campanhas", type: "receita" },
      { name: "Eventos", type: "receita" },
      { name: "Doações", type: "receita" },
      { name: "Contribuições", type: "receita" },
      { name: "Vendas", type: "receita" },
      { name: "Inscrições", type: "receita" },
      { name: "Aluguel recebido", type: "receita" },
      { name: "Rendimentos", type: "receita" },
      { name: "Entrada extraordinária", type: "receita" },
      { name: "Outros (Receita)", type: "receita" },
      // despesa
      { name: "Água", type: "despesa" },
      { name: "Energia", type: "despesa" },
      { name: "Internet", type: "despesa" },
      { name: "Aluguel", type: "despesa" },
      { name: "Manutenção", type: "despesa" },
      { name: "Limpeza", type: "despesa" },
      { name: "Material de escritório", type: "despesa" },
      { name: "Material infantil", type: "despesa" },
      { name: "Sonorização", type: "despesa" },
      { name: "Mídia", type: "despesa" },
      { name: "Instrumentos", type: "despesa" },
      { name: "Ajuda social", type: "despesa" },
      { name: "Missões", type: "despesa" },
      { name: "Eventos (Despesa)", type: "despesa" },
      { name: "Transporte", type: "despesa" },
      { name: "Alimentação", type: "despesa" },
      { name: "Salários / ajuda de custo", type: "despesa" },
      { name: "Impostos / taxas", type: "despesa" },
      { name: "Reforma / construção", type: "despesa" },
      { name: "Compras gerais", type: "despesa" },
      { name: "Outros (Despesa)", type: "despesa" },
    ];
    const rows = defaults.map((d) => ({ ...d, church_id: churchId, is_active: true, is_system: true } as any));
    await supabase.from("financial_categories").insert(rows);
  };

  const fetchCategories = async () => {
    if (!churchId) {
      setCategories([]);
      setAllCategories([]);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("financial_categories")
        .select("*")
        .eq("church_id", churchId)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;

      // Seed defaults if church has no categories
      if (!data || data.length === 0) {
        await seedDefaultCategories();
        const { data: seeded } = await supabase
          .from("financial_categories")
          .select("*")
          .eq("church_id", churchId)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true });
        const all = (seeded as FinancialCategory[]) || [];
        setAllCategories(all);
        setCategories(all.filter((c) => c.is_active));
        return;
      }

      const all = (data as FinancialCategory[]) || [];
      setAllCategories(all);
      setCategories(all.filter((c) => c.is_active));
    } catch (error: any) {
      console.error("Error fetching categories:", error);
    }
  };

  const createTransaction = async (data: CreateTransactionData & { church_id: string }) => {
    try {
      console.log("[Financial] INSERT payload:", { ...data });
      
      const { data: newTransaction, error } = await supabase
        .from("financial_transactions")
        .insert([data])
        .select("*")
        .single();
      
      if (error) throw error;
      
      const saved = newTransaction as FinancialTransaction;
      console.log("[Financial] ✅ INSERT returned — id:", saved.id, "account_id:", saved.account_id);
      
      // Proof: fetch account name from DB
      let accountName = "N/A";
      if (saved.account_id) {
        const { data: accData } = await supabase
          .from("financial_accounts")
          .select("name")
          .eq("id", saved.account_id)
          .single();
        accountName = accData?.name || saved.account_id;
      }
      
      setTransactions((prev) => [saved, ...prev]);
      toast({
        title: "✅ Lançamento salvo",
        description: `${data.type === "receita" ? "Receita" : "Despesa"} registrada na conta: ${accountName}`,
      });
      return { data: saved, error: null };
    } catch (error: any) {
      console.error("Error creating transaction:", error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível registrar a transação.",
        variant: "destructive",
      });
      return { data: null, error };
    }
  };

  const updateTransaction = async (id: string, data: Partial<CreateTransactionData>) => {
    try {
      const { data: updatedTransaction, error } = await supabase
        .from("financial_transactions")
        .update(data)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? (updatedTransaction as FinancialTransaction) : t))
      );
      toast({
        title: "Sucesso",
        description: "Transação atualizada com sucesso!",
      });
      return { data: updatedTransaction as FinancialTransaction, error: null };
    } catch (error: any) {
      console.error("Error updating transaction:", error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível atualizar a transação.",
        variant: "destructive",
      });
      return { data: null, error };
    }
  };

  const deleteTransaction = async (id: string) => {
    try {
      const { error } = await supabase
        .from("financial_transactions")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      toast({
        title: "Sucesso",
        description: "Transação removida com sucesso!",
      });
      return { error: null };
    } catch (error: any) {
      console.error("Error deleting transaction:", error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível remover a transação.",
        variant: "destructive",
      });
      return { error };
    }
  };

  const createCategory = async (data: {
    name: string;
    type: "receita" | "despesa" | "ambos";
    church_id: string;
    color?: string | null;
    icon?: string | null;
    description?: string | null;
    sort_order?: number;
  }) => {
    try {
      const payload = { ...data, is_active: true, is_system: false } as any;
      const { data: newCategory, error } = await supabase
        .from("financial_categories")
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      const saved = newCategory as FinancialCategory;
      setAllCategories((prev) => [...prev, saved]);
      setCategories((prev) => [...prev, saved]);
      toast({ title: "Categoria criada", description: `"${saved.name}" foi adicionada.` });
      return { data: saved, error: null };
    } catch (error: any) {
      console.error("Error creating category:", error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível criar a categoria.",
        variant: "destructive",
      });
      return { data: null, error };
    }
  };

  const updateCategory = async (
    id: string,
    data: Partial<Pick<FinancialCategory, "name" | "type" | "color" | "icon" | "description" | "sort_order" | "is_active">>
  ) => {
    try {
      const { data: updated, error } = await supabase
        .from("financial_categories")
        .update(data as any)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      const saved = updated as FinancialCategory;
      setAllCategories((prev) => prev.map((c) => (c.id === id ? saved : c)));
      setCategories((prev) => {
        const others = prev.filter((c) => c.id !== id);
        return saved.is_active ? [...others, saved] : others;
      });
      toast({ title: "Categoria atualizada" });
      return { data: saved, error: null };
    } catch (error: any) {
      console.error("Error updating category:", error);
      toast({ title: "Erro", description: error.message || "Não foi possível atualizar.", variant: "destructive" });
      return { data: null, error };
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      const { count: txCount } = await supabase
        .from("financial_transactions")
        .select("id", { count: "exact", head: true })
        .eq("category_id", id);
      if ((txCount || 0) > 0) {
        toast({
          title: "Não é possível excluir",
          description: "Existem lançamentos vinculados. Desative a categoria em vez de excluir.",
          variant: "destructive",
        });
        return { error: new Error("has_transactions") };
      }
      const { error } = await supabase.from("financial_categories").delete().eq("id", id);
      if (error) throw error;
      setAllCategories((prev) => prev.filter((c) => c.id !== id));
      setCategories((prev) => prev.filter((c) => c.id !== id));
      toast({ title: "Categoria excluída" });
      return { error: null };
    } catch (error: any) {
      console.error("Error deleting category:", error);
      toast({ title: "Erro", description: error.message || "Não foi possível excluir.", variant: "destructive" });
      return { error };
    }
  };

  useEffect(() => {
    fetchTransactions();
    fetchCategories();
  }, [churchId]);

  // Calculate totals (transferências entre contas não são receita/despesa real)
  const totalIncome = transactions
    .filter((t) => t.type === "receita" && !t.is_transfer)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = transactions
    .filter((t) => t.type === "despesa" && !t.is_transfer)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = totalIncome - totalExpense;

  return {
    transactions,
    categories,
    allCategories,
    isLoading,
    totalIncome,
    totalExpense,
    balance,
    fetchTransactions,
    fetchCategories,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}
