import { useState, useEffect, useMemo } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Search, UserPlus, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Member } from "@/hooks/useMembers";

interface EnrollStudentsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  courseName: string;
  /** Membros da igreja, já carregados pelo componente pai (useMembers). */
  members: Member[];
  /** member_id de quem já está matriculado — some da lista. */
  enrolledMemberIds: string[];
  /** Chamado após matricular, para o pai recarregar a lista. */
  onEnrolled: () => void;
}

/**
 * Remove acentos para que "jose" encontre "José".
 * `\p{Diacritic}` em vez do range U+0300-U+036F escrito à mão: aquele range
 * só pode ser digitado com caracteres combinantes invisíveis no fonte, que
 * editores e ferramentas de diff embaralham com facilidade.
 */
function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function initials(name: string): string {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2);
}

export function EnrollStudentsModal({
  open,
  onOpenChange,
  courseId,
  courseName,
  members,
  enrolledMemberIds,
  onEnrolled,
}: EnrollStudentsModalProps) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Estado limpo a cada abertura — evita herdar seleção de um curso anterior.
  useEffect(() => {
    if (open) {
      setSearch("");
      setSelectedIds(new Set());
    }
  }, [open]);

  // Se alguém for matriculado por fora enquanto o modal está aberto, tira essas
  // pessoas da seleção — senão a contagem mente e o envio falha de novo no
  // mesmo UNIQUE. A comparação de tamanho evita loop: `enrolledMemberIds` é um
  // array novo a cada render do pai, e devolver `prev` faz o React desistir.
  useEffect(() => {
    const enrolled = new Set(enrolledMemberIds);
    setSelectedIds(prev => {
      const next = new Set([...prev].filter(id => !enrolled.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [enrolledMemberIds]);

  // Candidatos: ativos e ainda não matriculados, em ordem alfabética.
  const available = useMemo(() => {
    const enrolled = new Set(enrolledMemberIds);
    return members
      .filter(m => m.is_active && !enrolled.has(m.id))
      .sort((a, b) => a.full_name.localeCompare(b.full_name, "pt-BR"));
  }, [members, enrolledMemberIds]);

  // Busca livre, sem mínimo de caracteres: com o campo vazio a lista inteira
  // fica navegável (era a principal limitação do autocomplete anterior).
  const visible = useMemo(() => {
    const q = normalize(search.trim());
    if (!q) return available;
    return available.filter(m => normalize(m.full_name).includes(q));
  }, [available, search]);

  const selectedCount = selectedIds.size;
  const allVisibleSelected = visible.length > 0 && visible.every(m => selectedIds.has(m.id));
  const someVisibleSelected = visible.some(m => selectedIds.has(m.id));

  const toggleOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allVisibleSelected) visible.forEach(m => next.delete(m.id));
      else visible.forEach(m => next.add(m.id));
      return next;
    });
  };

  const handleConfirm = async () => {
    if (selectedCount === 0) return;
    setIsSaving(true);
    // Um único INSERT com array — não um insert por aluno.
    const rows = Array.from(selectedIds).map(memberId => ({
      course_id: courseId,
      member_id: memberId,
    }));
    const { error } = await supabase.from("course_students").insert(rows);
    if (error) {
      console.error("[EnrollStudentsModal] Erro ao matricular:", error);
      // 23505 = unique_violation em course_students (course_id, member_id).
      // O INSERT em lote é tudo-ou-nada: se alguém matriculou uma dessas
      // pessoas entre a abertura do modal e o envio, nada foi gravado. Dizer
      // "verifique suas permissões" aqui mandaria o usuário para o lugar errado.
      const isDuplicate = error.code === "23505";
      toast({
        title: "Erro",
        description: isDuplicate
          ? "Alguns alunos já foram matriculados por outra pessoa. A lista foi atualizada — confira a seleção e tente novamente."
          : "Não foi possível matricular. Verifique suas permissões.",
        variant: "destructive",
      });
      setIsSaving(false);
      // Recarrega para o modal refletir o estado real; o efeito acima limpa da
      // seleção quem já entrou. Sem isso não há como o usuário "recarregar".
      if (isDuplicate) onEnrolled();
      return;
    }
    toast({
      title: "Sucesso",
      description: selectedCount === 1 ? "1 aluno matriculado." : `${selectedCount} alunos matriculados.`,
    });
    setIsSaving(false);
    onOpenChange(false);
    onEnrolled();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            Matricular alunos
          </DialogTitle>
          <DialogDescription>
            Selecione quem deve ser matriculado em "{courseName}". Quem já está
            matriculado e quem está inativo não aparece na lista.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por nome..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {available.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            Todos os membros ativos já estão matriculados neste curso.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-3 px-1 pb-1 border-b">
              <Checkbox
                checked={allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false}
                onCheckedChange={toggleAllVisible}
                disabled={visible.length === 0}
                aria-label="Selecionar todos os visíveis"
              />
              <span className="text-xs text-muted-foreground">
                {visible.length === 0
                  ? "Nenhum membro encontrado"
                  : `Selecionar todos os ${visible.length} visíveis`}
              </span>
            </div>

            <ScrollArea className="flex-1 max-h-[40vh]">
              <div className="space-y-1 pr-3">
                {visible.map(member => (
                  <label
                    key={member.id}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                      selectedIds.has(member.id) ? "bg-primary/5" : "hover:bg-muted/50"
                    }`}
                  >
                    <Checkbox
                      checked={selectedIds.has(member.id)}
                      onCheckedChange={() => toggleOne(member.id)}
                    />
                    <Avatar className="w-7 h-7">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {initials(member.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm flex-1 min-w-0 truncate">{member.full_name}</span>
                  </label>
                ))}
              </div>
            </ScrollArea>
          </>
        )}

        <div className="flex items-center justify-between gap-3 border-t pt-3">
          <span className="text-sm text-muted-foreground">
            {selectedCount === 0
              ? "Nenhum selecionado"
              : selectedCount === 1
                ? "1 aluno selecionado"
                : `${selectedCount} alunos selecionados`}
          </span>
          <div className="flex items-center gap-2">
            {selectedCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
                disabled={isSaving}
              >
                <X className="w-4 h-4 mr-1" />
                Limpar
              </Button>
            )}
            <Button size="sm" onClick={handleConfirm} disabled={selectedCount === 0 || isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <UserPlus className="w-4 h-4 mr-1" />}
              Matricular
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
