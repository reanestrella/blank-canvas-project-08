import { useState, useMemo, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Search, Plus, Filter, MoreHorizontal, Users, UserPlus, Heart,
  Droplets, Download, Loader2, Eye, UserCheck, Baby, Upload, Smartphone, Trash2, AlertTriangle,
  FileText, Printer, Cake, ChevronLeft, ChevronRight, X,
} from "lucide-react";
import { exportToPdf } from "@/lib/pdfExport";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAppUsersCount } from "@/hooks/useAppUsersCount";
import { useMembers, CreateMemberData } from "@/hooks/useMembers";
import { MemberModal } from "@/components/modals/MemberModal";
import { MemberImportModal } from "@/components/secretaria/MemberImportModal";
import { DeleteConfirmModal } from "@/components/modals/DeleteConfirmModal";
import { CongregationSelector } from "@/components/layout/CongregationSelector";
import { useCongregations } from "@/hooks/useCongregations";
import { useAuth } from "@/contexts/AuthContext";
import type { Member } from "@/hooks/useMembers";
import { RegistrationQrCode } from "@/components/shared/RegistrationQrCode";
import { PendingUsersTab } from "@/components/secretaria/PendingUsersTab";
import { AppUsersTab } from "@/components/secretaria/AppUsersTab";
import { SecretariaDashboard } from "@/components/secretaria/SecretariaDashboard";
import { FinancialFilters, PeriodMode } from "@/components/financial/FinancialFilters";
import { usePeopleStats } from "@/hooks/usePeopleStats";
import { useOpenPersistence } from "@/hooks/useOpenPersistence";

const statusConfig = {
  visitante: { label: "Visitante", color: "bg-chart-visitante text-white" },
  novo_convertido: { label: "Decidido", color: "bg-chart-decidido text-white" },
  membro: { label: "Membro", color: "bg-chart-membro text-white" },
  lider: { label: "Líder", color: "bg-chart-discipulado text-white" },
  discipulador: { label: "Discipulador", color: "bg-chart-consolidacao text-white" },
};

// Status disponíveis na alteração em massa (mesmos valores aceitos na importação).
type BulkStatus = "membro" | "visitante" | "novo_convertido";
const BULK_STATUS_OPTIONS: { value: BulkStatus; label: string }[] = [
  { value: "membro", label: "Membro" },
  { value: "visitante", label: "Visitante" },
  { value: "novo_convertido", label: "Decidido" },
];

const networkConfig: Record<string, { label: string; icon: any; color: string }> = {
  homens: { label: "Homens", icon: Users, color: "text-primary" },
  mulheres: { label: "Mulheres", icon: UserCheck, color: "text-secondary" },
  jovens: { label: "Jovens", icon: UserPlus, color: "text-info" },
  kids: { label: "Kids", icon: Baby, color: "text-success" },
};

export default function Secretaria() {
  const [searchTerm, setSearchTerm] = useState("");
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | undefined>();
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);
  const [activeTab, setActiveTab] = useState("todos");
  useOpenPersistence("member-modal-new", memberModalOpen, setMemberModalOpen, { enabled: !editingMember });
  const [networkFilter, setNetworkFilter] = useState<string>("all");
  
  const now = new Date();
  const [periodMode, setPeriodMode] = useState<PeriodMode>("all");
  const [filterMonth, setFilterMonth] = useState(now.getMonth());
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [birthdayMonth, setBirthdayMonth] = useState(now.getMonth());

  // Seleção em massa
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pendingBulkStatus, setPendingBulkStatus] = useState<BulkStatus | null>(null);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const { profile, church, hasAnyRole } = useAuth();
  const churchId = profile?.church_id;
  // A RLS de UPDATE em members permite apenas admin/pastor e secretário.
  const canBulkEdit = hasAnyRole("pastor", "secretario");
  const { congregations, selectedCongregation, setSelectedCongregation } = useCongregations(churchId || undefined);
  const { members, isLoading, createMember, updateMember, deleteMember, fetchMembers } = useMembers(churchId || undefined);
  const { count: appUsersCount } = useAppUsersCount(churchId);

  const handleResetMembers = async () => {
    if (!churchId) return;
    setResetting(true);
    try {
      const { data, error } = await supabase.rpc("reset_module_data" as any, {
        p_church_id: churchId,
        p_module: "membros",
      } as any);
      if (error) throw error;
      const result = data as { success: boolean; error?: string };
      if (!result?.success) {
        toast.error(result?.error || "Erro ao apagar dados.");
        return;
      }
      toast.success("Todos os membros foram apagados.");
      setResetDialogOpen(false);
      await fetchMembers();
    } catch (err: any) {
      toast.error(err?.message || "Erro ao apagar dados.");
    } finally {
      setResetting(false);
    }
  };

  // Filter members by tab, search, network, period, and active status
  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      // Search filter
      const matchesSearch = 
        member.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (member.email?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        (member.phone?.includes(searchTerm) ?? false);
      
      // Inactive tab shows only inactive
      if (activeTab === "inativos") {
        return matchesSearch && !member.is_active;
      }

      // All other tabs only show active
      if (!member.is_active) return false;

      // Period filter
      let matchesPeriod = true;
      if (periodMode !== "all") {
        const d = new Date(member.created_at || "");
        if (periodMode === "year") matchesPeriod = d.getFullYear() === filterYear;
        else matchesPeriod = d.getFullYear() === filterYear && d.getMonth() === filterMonth;
      }

      // Tab filter (by spiritual status) — Kids são excluídos dessas abas (contam apenas como Kids).
      const isKid = member.network === "kids";
      let matchesTab = true;
      if (activeTab === "membros") {
        matchesTab = !isKid && (member.spiritual_status === "membro" ||
                     member.spiritual_status === "lider" ||
                     member.spiritual_status === "discipulador");
      } else if (activeTab === "decididos") {
        matchesTab = !isKid && member.spiritual_status === "novo_convertido";
      } else if (activeTab === "visitantes") {
        matchesTab = !isKid && member.spiritual_status === "visitante";
      } else if (activeTab === "todos") {
        // "Todos" exclui Kids — eles aparecem ao filtrar pela rede Kids.
        matchesTab = !isKid || networkFilter === "kids";
      }

      // Network filter
      const matchesNetwork = networkFilter === "all" || (networkFilter === "__none" ? !member.network : member.network === networkFilter);

      // Congregation filter
      const matchesCongregation = !selectedCongregation || 
        member.congregation_id === selectedCongregation ||
        !member.congregation_id;

      return matchesSearch && matchesTab && matchesNetwork && matchesCongregation && matchesPeriod;
    });
  }, [members, searchTerm, activeTab, networkFilter, selectedCongregation, periodMode, filterMonth, filterYear]);

  // Troca de aba/filtro/busca invalida a seleção (os itens visíveis mudaram).
  useEffect(() => {
    setSelectedIds(new Set());
  }, [activeTab, searchTerm, networkFilter, selectedCongregation, periodMode, filterMonth, filterYear]);

  const selectedCount = selectedIds.size;
  const allVisibleSelected = filteredMembers.length > 0 && filteredMembers.every((m) => selectedIds.has(m.id));
  const someVisibleSelected = filteredMembers.some((m) => selectedIds.has(m.id));

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelectedIds((prev) => {
      if (filteredMembers.every((m) => prev.has(m.id))) return new Set();
      return new Set(filteredMembers.map((m) => m.id));
    });
  };

  const handleBulkStatusChange = async () => {
    if (!pendingBulkStatus || selectedCount === 0) return;
    const ids = Array.from(selectedIds);
    const label = BULK_STATUS_OPTIONS.find((o) => o.value === pendingBulkStatus)?.label ?? pendingBulkStatus;
    setBulkUpdating(true);
    try {
      // Update em lote (um único request) para não disparar N toasts do useMembers.
      const { error } = await supabase
        .from("members")
        .update({ spiritual_status: pendingBulkStatus })
        .in("id", ids);
      if (error) throw error;
      toast.success(
        ids.length === 1
          ? `1 pessoa alterada para ${label}.`
          : `${ids.length} pessoas alteradas para ${label}.`,
      );
      setSelectedIds(new Set());
      setPendingBulkStatus(null);
      await fetchMembers();
    } catch (err: any) {
      toast.error(err?.message || "Não foi possível alterar o status.");
    } finally {
      setBulkUpdating(false);
    }
  };

  const MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

  const [birthdaySubTab, setBirthdaySubTab] = useState<"nascimento" | "casamento">("nascimento");

  const birthdayList = useMemo(() => {
    return members
      .filter(m => m.is_active && m.birth_date)
      .filter(m => new Date(m.birth_date! + "T12:00:00").getMonth() === birthdayMonth)
      .sort((a, b) => new Date(a.birth_date! + "T12:00:00").getDate() - new Date(b.birth_date! + "T12:00:00").getDate());
  }, [members, birthdayMonth]);

  const weddingList = useMemo(() => {
    return members
      .filter(m => m.is_active && m.wedding_date)
      .filter(m => new Date(m.wedding_date! + "T12:00:00").getMonth() === birthdayMonth)
      .sort((a, b) => new Date(a.wedding_date! + "T12:00:00").getDate() - new Date(b.wedding_date! + "T12:00:00").getDate());
  }, [members, birthdayMonth]);

  const currentYear = new Date().getFullYear();

  const handlePrintBirthdays = () => {
    exportToPdf({
      title: `Aniversariantes de ${MONTHS[birthdayMonth]} — ${church?.name ?? "Igreja"}`,
      churchName: church?.name,
      columns: [
        { header: "Nome", dataKey: "name" },
        { header: "Aniversário", dataKey: "date", align: "center" },
        { header: "Telefone", dataKey: "phone" },
      ],
      rows: birthdayList.map(m => ({
        name: m.full_name,
        date: new Date(m.birth_date! + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        phone: m.phone ?? "",
      })),
      filename: `aniversariantes_${MONTHS[birthdayMonth].toLowerCase()}.pdf`,
    });
  };

  const handlePrintWeddings = () => {
    exportToPdf({
      title: `Aniversários de Casamento — ${MONTHS[birthdayMonth]} — ${church?.name ?? "Igreja"}`,
      churchName: church?.name,
      columns: [
        { header: "Nome", dataKey: "name" },
        { header: "Data de Casamento", dataKey: "date", align: "center" },
        { header: "Anos", dataKey: "years", align: "center" },
        { header: "Telefone", dataKey: "phone" },
      ],
      rows: weddingList.map(m => {
        const wDate = new Date(m.wedding_date! + "T12:00:00");
        return {
          name: m.full_name,
          date: wDate.toLocaleDateString("pt-BR"),
          years: String(currentYear - wDate.getFullYear()),
          phone: m.phone ?? "",
        };
      }),
      filename: `aniversarios_casamento_${MONTHS[birthdayMonth].toLowerCase()}.pdf`,
    });
  };

  // Stats by type — unified hook (single source of truth). Period filter aplicado.
  const stats = usePeopleStats(members as any, {
    congregationId: selectedCongregation,
    periodMode,
    filterMonth,
    filterYear,
  });

  // Visitantes count aligned with the "visitantes" tab: people currently with spiritual_status = visitante.
  // usePeopleStats counts historical visitors (by first_visit_date), which diverges from the tab filter.
  const visitantesCount = useMemo(() => {
    return members.filter((m) => {
      if (!m.is_active || m.spiritual_status !== "visitante") return false;
      if (selectedCongregation && m.congregation_id && m.congregation_id !== selectedCongregation) return false;
      return true;
    }).length;
  }, [members, selectedCongregation]);

  const handleExportCSV = () => {
    const statusLabels: Record<string, string> = {
      visitante: "Visitante",
      novo_convertido: "Decidido",
      membro: "Membro",
      lider: "Líder",
      discipulador: "Discipulador",
      crianca: "Criança",
    };
    const headers = ["Nome", "Email", "Telefone", "Data de Nascimento", "Endereço", "Bairro", "Cidade", "Estado", "Status Espiritual", "Data de Cadastro"];
    const rows = filteredMembers.map(m => [
      m.full_name,
      m.email ?? "",
      m.phone ?? "",
      m.birth_date ? new Date(m.birth_date + "T12:00:00").toLocaleDateString("pt-BR") : "",
      m.address ?? "",
      m.neighborhood ?? "",
      m.city ?? "",
      m.state ?? "",
      statusLabels[m.spiritual_status] ?? m.spiritual_status,
      m.created_at ? new Date(m.created_at).toLocaleDateString("pt-BR") : "",
    ]);
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map(r => r.map(escape).join(",")).join("\r\n");
    const bom = "﻿";
    const blob = new Blob([bom + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().split("T")[0];
    a.href = url;
    a.download = `membros_export_${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    const statusLabels: Record<string, string> = {
      visitante: "Visitante", novo_convertido: "Decidido", membro: "Membro",
      lider: "Líder", discipulador: "Discipulador", crianca: "Criança",
    };
    exportToPdf({
      title: `Lista de Membros — ${church?.name ?? "Igreja"}`,
      churchName: church?.name,
      columns: [
        { header: "Nome", dataKey: "name" },
        { header: "Telefone", dataKey: "phone" },
        { header: "Bairro", dataKey: "neighborhood" },
        { header: "Cidade", dataKey: "city" },
        { header: "Status", dataKey: "status" },
        { header: "Cadastro", dataKey: "created_at", align: "center" },
      ],
      rows: filteredMembers.map(m => ({
        name: m.full_name,
        phone: m.phone ?? "",
        neighborhood: m.neighborhood ?? "",
        city: m.city ?? "",
        status: statusLabels[m.spiritual_status] ?? m.spiritual_status,
        created_at: m.created_at ? new Date(m.created_at).toLocaleDateString("pt-BR") : "",
      })),
      filename: `membros_${new Date().toISOString().split("T")[0]}.pdf`,
    });
  };

  const handleCreateMember = async (data: CreateMemberData) => {
    if (!churchId) return { data: null, error: new Error("Igreja não identificada") };
    return createMember({ 
      ...data, 
      church_id: churchId,
      congregation_id: selectedCongregation || undefined,
    });
  };

  const handleUpdateMember = async (data: CreateMemberData) => {
    if (!editingMember) return { data: null, error: new Error("No member to edit") };
    return updateMember(editingMember.id, data);
  };

  const handleOpenEdit = (member: Member) => {
    setEditingMember(member);
    setMemberModalOpen(true);
  };

  const handleCloseModal = (open: boolean) => {
    setMemberModalOpen(open);
    if (!open) {
      setEditingMember(undefined);
    }
  };

  return (
    <AppLayout requireChurch>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Secretaria</h1>
            <p className="text-muted-foreground">
              Gerencie membros, decididos e visitantes da sua igreja
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button 
              className="gradient-accent text-secondary-foreground shadow-lg hover:shadow-xl transition-all"
              onClick={() => {
                setEditingMember(undefined);
                setMemberModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Novo Cadastro
            </Button>
            <RegistrationQrCode compact churchId={churchId} congregations={congregations} />
            <Button variant="outline" size="sm" onClick={() => setImportModalOpen(true)}>
              <Upload className="w-4 h-4 mr-2" />
              Importar
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setResetDialogOpen(true)}>
              <Trash2 className="w-4 h-4 mr-2" />
              Apagar Dados
            </Button>
            <FinancialFilters mode={periodMode} month={filterMonth} year={filterYear} onModeChange={(m) => setPeriodMode(m)} onMonthChange={setFilterMonth} onYearChange={setFilterYear} />
            <CongregationSelector
              congregations={congregations}
              selectedId={selectedCongregation}
              onSelect={setSelectedCongregation}
            />
          </div>
        </div>

        {/* Stats by Type */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.membros}</p>
                <p className="text-sm text-muted-foreground">Membros</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success/10 text-success">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.decididos}</p>
                <p className="text-sm text-muted-foreground">Decididos</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{visitantesCount}</p>
                <p className="text-sm text-muted-foreground">Visitantes</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-info/10 text-info">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.batizados}</p>
                <p className="text-sm text-muted-foreground">Batizados</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/10 text-accent-foreground">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{appUsersCount}</p>
                <p className="text-sm text-muted-foreground">App instalado</p>
              </div>
            </div>
          </div>
        </div>

        {/* Network Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries(stats.networks).map(([network, count]) => {
            const config = networkConfig[network] || { label: network.charAt(0).toUpperCase() + network.slice(1), icon: Users, color: "text-muted-foreground" };
            return (
              <button
                key={network}
                onClick={() => setNetworkFilter(networkFilter === network ? "all" : network)}
                className={`flex items-center gap-2 p-3 rounded-lg border transition-all min-w-0 ${
                  networkFilter === network 
                    ? "border-primary bg-primary/5" 
                    : "border-border hover:border-primary/50"
                }`}
              >
                <config.icon className={`w-4 h-4 flex-shrink-0 ${config.color}`} />
                <span className="text-sm font-medium truncate">{config.label}</span>
                <Badge variant="secondary" className="ml-auto flex-shrink-0">{count}</Badge>
              </button>
            );
          })}
          {stats.withoutNetwork > 0 && (
            <button
              onClick={() => setNetworkFilter(networkFilter === "__none" ? "all" : "__none")}
              className={`flex items-center gap-2 p-3 rounded-lg border transition-all min-w-0 ${
                networkFilter === "__none" 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50"
              }`}
            >
              <Users className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
              <span className="text-sm font-medium truncate">Sem rede</span>
              <Badge variant="secondary" className="ml-auto flex-shrink-0">{stats.withoutNetwork}</Badge>
            </button>
          )}
        </div>

        {/* Tabs by Person Type */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="todos">Todos ({stats.total})</TabsTrigger>
            <TabsTrigger value="membros">Membros ({stats.membros})</TabsTrigger>
            <TabsTrigger value="decididos">Decididos ({stats.decididos})</TabsTrigger>
            <TabsTrigger value="visitantes">Visitantes ({stats.visitantes})</TabsTrigger>
            <TabsTrigger value="inativos">Inativos ({stats.inativos})</TabsTrigger>
            <TabsTrigger value="aniversariantes">Aniversariantes</TabsTrigger>
            <TabsTrigger value="pendentes">Pendentes</TabsTrigger>
            <TabsTrigger value="usuarios">Usuários do App</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-4">
            {churchId && <SecretariaDashboard members={members} churchId={churchId} />}
          </TabsContent>

          {["todos", "membros", "decididos", "visitantes", "inativos"].map(tab => (
            <TabsContent key={tab} value={tab} className="mt-4">
              {/* Table Card */}
              <div className="card-elevated">
                {/* Table Header */}
                <div className="p-4 border-b flex flex-col md:flex-row md:items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar por nome, email ou telefone..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    {networkFilter !== "all" && (
                      <Button variant="ghost" size="sm" onClick={() => setNetworkFilter("all")}>
                        Limpar filtro
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={handleExportCSV}>
                      <Download className="w-4 h-4 mr-2" />
                      Exportar
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportPDF}>
                      <FileText className="w-4 h-4 mr-2" />
                      PDF
                    </Button>
                  </div>
                </div>

                {/* Table */}
                {isLoading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : filteredMembers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-12 text-center">
                    <Users className="w-12 h-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium">Nenhuma pessoa encontrada</h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm || networkFilter !== "all" 
                        ? "Tente ajustar os filtros." 
                        : "Comece cadastrando a primeira pessoa."}
                    </p>
                    {!searchTerm && networkFilter === "all" && (
                      <Button onClick={() => setMemberModalOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Cadastrar
                      </Button>
                    )}
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {canBulkEdit && (
                          <TableHead className="w-[40px]">
                            <Checkbox
                              checked={
                                allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false
                              }
                              onCheckedChange={toggleAllVisible}
                              aria-label="Selecionar todos os visíveis"
                            />
                          </TableHead>
                        )}
                        <TableHead>Pessoa</TableHead>
                        <TableHead className="hidden md:table-cell">Contato</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead className="hidden md:table-cell">Rede</TableHead>
                        <TableHead className="hidden lg:table-cell">Status</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMembers.map((member) => (
                        <TableRow
                          key={member.id}
                          className={`hover:bg-muted/50 ${!member.is_active ? "opacity-50" : ""} ${
                            selectedIds.has(member.id) ? "bg-primary/5" : ""
                          }`}
                        >
                          {canBulkEdit && (
                            <TableCell>
                              <Checkbox
                                checked={selectedIds.has(member.id)}
                                onCheckedChange={() => toggleMember(member.id)}
                                aria-label={`Selecionar ${member.full_name}`}
                              />
                            </TableCell>
                          )}
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar>
                                <AvatarImage src={member.photo_url || ""} />
                                <AvatarFallback className="bg-primary/10 text-primary">
                                  {member.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{member.full_name}</p>
                                <p className="text-sm text-muted-foreground md:hidden">
                                  {member.phone || member.email || "-"}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <div>
                              <p className="text-sm">{member.email || "-"}</p>
                              <p className="text-sm text-muted-foreground">{member.phone || "-"}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={statusConfig[member.spiritual_status]?.color || ""}
                            >
                              {statusConfig[member.spiritual_status]?.label || member.spiritual_status}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {member.network ? (
                              <Badge variant="outline">
                                {networkConfig[member.network as keyof typeof networkConfig]?.label || member.network}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {member.baptism_date ? (
                              <Badge variant="outline" className="bg-info/10 text-info border-info/30">
                                Batizado
                              </Badge>
                            ) : (
                              <Badge variant="outline">Não batizado</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleOpenEdit(member)}>
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => {
                                  handleOpenEdit(member);
                                }}>
                                  Ver perfil completo
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => {
                                  const newStatus = member.is_active ? false : true;
                                  updateMember(member.id, { is_active: newStatus } as any);
                                }}>
                                  {member.is_active ? "Tornar Inativo" : "Reativar"}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-destructive"
                                  onClick={() => setDeletingMember(member)}
                                >
                                  Remover
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                {/* Pagination placeholder */}
                {filteredMembers.length > 0 && (
                  <div className="p-4 border-t flex items-center justify-between text-sm text-muted-foreground">
                    <span>Mostrando {filteredMembers.length} de {members.length} pessoas</span>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" disabled>
                        Anterior
                      </Button>
                      <Button variant="outline" size="sm">
                        Próximo
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          ))}

          <TabsContent value="aniversariantes" className="mt-4">
            <div className="card-elevated">
              <div className="p-4 border-b flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <Cake className="w-4 h-4 text-secondary" />
                  <span className="font-medium text-sm">
                    {birthdaySubTab === "nascimento" ? "Aniversariantes" : "Aniversários de Casamento"} de {MONTHS[birthdayMonth]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ({birthdaySubTab === "nascimento" ? birthdayList.length : weddingList.length})
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex rounded-md border text-xs">
                    <button
                      className={`px-3 py-1 rounded-l-md transition-colors ${birthdaySubTab === "nascimento" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                      onClick={() => setBirthdaySubTab("nascimento")}
                    >
                      Nascimento
                    </button>
                    <button
                      className={`px-3 py-1 rounded-r-md transition-colors ${birthdaySubTab === "casamento" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                      onClick={() => setBirthdaySubTab("casamento")}
                    >
                      Casamento
                    </button>
                  </div>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setBirthdayMonth(m => (m - 1 + 12) % 12)}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Select value={String(birthdayMonth)} onValueChange={v => setBirthdayMonth(Number(v))}>
                    <SelectTrigger className="w-[130px] h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m, i) => (
                        <SelectItem key={i} value={String(i)}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setBirthdayMonth(m => (m + 1) % 12)}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  {birthdaySubTab === "nascimento" ? (
                    <Button variant="outline" size="sm" onClick={handlePrintBirthdays} disabled={birthdayList.length === 0}>
                      <Printer className="w-4 h-4 mr-1" /> Imprimir
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={handlePrintWeddings} disabled={weddingList.length === 0}>
                      <Printer className="w-4 h-4 mr-1" /> Imprimir
                    </Button>
                  )}
                </div>
              </div>

              {birthdaySubTab === "nascimento" ? (
                birthdayList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Cake className="w-8 h-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Nenhum aniversariante em {MONTHS[birthdayMonth]}</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead className="w-32 text-center">Aniversário</TableHead>
                        <TableHead>Telefone</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {birthdayList.map(m => (
                        <TableRow key={m.id}>
                          <TableCell className="font-medium">{m.full_name}</TableCell>
                          <TableCell className="text-center">
                            {new Date(m.birth_date! + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{m.phone ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )
              ) : (
                weddingList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Heart className="w-8 h-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Nenhum aniversário de casamento em {MONTHS[birthdayMonth]}</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead className="w-40 text-center">Data de Casamento</TableHead>
                        <TableHead className="w-24 text-center">Anos</TableHead>
                        <TableHead>Telefone</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {weddingList.map(m => {
                        const wDate = new Date(m.wedding_date! + "T12:00:00");
                        return (
                          <TableRow key={m.id}>
                            <TableCell className="font-medium">{m.full_name}</TableCell>
                            <TableCell className="text-center">
                              {wDate.toLocaleDateString("pt-BR")}
                            </TableCell>
                            <TableCell className="text-center text-muted-foreground">
                              {currentYear - wDate.getFullYear()} anos
                            </TableCell>
                            <TableCell className="text-muted-foreground">{m.phone ?? "—"}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )
              )}
            </div>
          </TabsContent>

          <TabsContent value="pendentes" className="mt-4">
            {churchId && <PendingUsersTab churchId={churchId} />}
          </TabsContent>

          <TabsContent value="usuarios" className="mt-4">
            {churchId && <AppUsersTab churchId={churchId} />}
          </TabsContent>
        </Tabs>
      </div>

      {/* Barra de ações em massa */}
      {canBulkEdit && selectedCount > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-xl">
          <div className="card-elevated bg-background border shadow-xl rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium">
              {selectedCount === 1 ? "1 pessoa selecionada" : `${selectedCount} pessoas selecionadas`}
            </span>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" disabled={bulkUpdating}>
                    {bulkUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Alterar status para
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {BULK_STATUS_OPTIONS.map((opt) => (
                    <DropdownMenuItem key={opt.value} onClick={() => setPendingBulkStatus(opt.value)}>
                      {opt.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                disabled={bulkUpdating}
              >
                <X className="w-4 h-4 mr-1" />
                Cancelar seleção
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmação da alteração em massa */}
      <AlertDialog
        open={!!pendingBulkStatus}
        onOpenChange={(open) => !open && !bulkUpdating && setPendingBulkStatus(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alterar status espiritual</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedCount === 1
                ? "1 pessoa terá o status alterado para "
                : `${selectedCount} pessoas terão o status alterado para `}
              <strong>
                {BULK_STATUS_OPTIONS.find((o) => o.value === pendingBulkStatus)?.label ?? ""}
              </strong>
              . Deseja continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkUpdating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleBulkStatusChange();
              }}
              disabled={bulkUpdating}
            >
              {bulkUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Member Modal */}
      <MemberModal
        open={memberModalOpen}
        onOpenChange={handleCloseModal}
        member={editingMember}
        onSubmit={editingMember ? handleUpdateMember : handleCreateMember}
        selectedCongregationId={selectedCongregation}
      />

      {/* Delete Confirmation */}
      <DeleteConfirmModal
        open={!!deletingMember}
        onOpenChange={(open) => !open && setDeletingMember(null)}
        title="Remover Pessoa"
        description={`Tem certeza que deseja remover ${deletingMember?.full_name}? Esta ação não pode ser desfeita.`}
        onConfirm={() => deleteMember(deletingMember!.id)}
      />

      {/* Import Modal */}
      {churchId && (
        <MemberImportModal
          open={importModalOpen}
          onOpenChange={setImportModalOpen}
          churchId={churchId}
          existingMembers={members.map(m => ({ full_name: m.full_name, email: m.email, phone: m.phone }))}
          onImportDone={fetchMembers}
        />
      )}

      {/* Reset Members Dialog */}
      <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Apagar TODOS os dados da Secretaria?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <span className="block">
                <strong className="text-destructive">ATENÇÃO:</strong> Esta ação irá apagar{" "}
                <strong>todos os membros</strong> desta igreja, incluindo vínculos com células,
                escalas, discipulados e demais registros relacionados.
              </span>
              <span className="block text-sm font-medium pt-2">
                Esta ação é irreversível. Tem certeza?
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResetMembers}
              disabled={resetting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {resetting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Sim, apagar tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </AppLayout>
  );
}
