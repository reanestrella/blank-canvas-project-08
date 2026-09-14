import { useState, useEffect, useMemo } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, ClipboardCheck, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { batchUpsertCourseAttendance } from "@/services/courseAttendance";
import { formatDateBR } from "@/lib/dateUtils";
import type { CourseSession } from "./courseSessionTypes";

interface EnrolledStudent {
  member_id: string;
  full_name: string;
}

interface SessionAttendanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: CourseSession | null;
  /** Matriculados no curso, já em ordem alfabética. */
  students: EnrolledStudent[];
  /** Chamado após salvar, para o pai recarregar os totais. */
  onSaved: () => void;
}

function initials(name: string): string {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2);
}

export function SessionAttendanceModal({
  open,
  onOpenChange,
  session,
  students,
  onSaved,
}: SessionAttendanceModalProps) {
  // member_id -> presente. Ausência de chave = ainda não registrado.
  const [presence, setPresence] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!open || !session) return;
    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("course_session_attendance")
        .select("member_id, present")
        .eq("session_id", session.id);

      if (cancelled) return;
      if (error) {
        console.error("[SessionAttendanceModal] Erro ao carregar chamada:", error);
        toast({
          title: "Erro",
          description: "Não foi possível carregar a chamada deste encontro.",
          variant: "destructive",
        });
        setPresence({});
      } else {
        const map: Record<string, boolean> = {};
        (data || []).forEach(row => { map[row.member_id] = row.present; });
        setPresence(map);
      }
      setIsLoading(false);
    };

    load();
    return () => { cancelled = true; };
  }, [open, session, toast]);

  const presentCount = useMemo(
    () => students.filter(s => presence[s.member_id]).length,
    [students, presence],
  );

  const allPresent = students.length > 0 && presentCount === students.length;

  const toggleOne = (memberId: string) => {
    setPresence(prev => ({ ...prev, [memberId]: !prev[memberId] }));
  };

  const toggleAll = () => {
    const next: Record<string, boolean> = { ...presence };
    students.forEach(s => { next[s.member_id] = !allPresent; });
    setPresence(next);
  };

  const handleSave = async () => {
    if (!session) return;
    setIsSaving(true);
    // Grava uma linha por matriculado, inclusive os ausentes: "faltou" é um
    // dado, diferente de "não registrado".
    const entries = students.map(s => ({
      memberId: s.member_id,
      present: !!presence[s.member_id],
    }));
    const result = await batchUpsertCourseAttendance(session.id, entries);
    setIsSaving(false);

    if (!result.success) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar a chamada. Verifique suas permissões.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Chamada salva",
      description: `${presentCount} de ${students.length} presentes.`,
    });
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-primary" />
            Chamada — {session ? formatDateBR(session.session_date) : ""}
          </DialogTitle>
          <DialogDescription>
            Marque quem esteve presente neste encontro. Este registro é da
            liderança e não se mistura com o progresso de aulas do aluno no app.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : students.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <Users className="w-10 h-10 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Nenhum aluno matriculado neste curso. Matricule alunos antes de
              fazer a chamada.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-1 pb-1 border-b">
              <Checkbox
                checked={allPresent}
                onCheckedChange={toggleAll}
                aria-label="Marcar todos como presentes"
              />
              <span className="text-xs text-muted-foreground">
                Marcar todos como presentes
              </span>
              <span className="ml-auto text-xs font-medium">
                {presentCount}/{students.length}
              </span>
            </div>

            {/* div simples (não ScrollArea do Radix): dentro de um Dialog só
                com max-height, o height:100% do Viewport do Radix não herda
                uma altura definida e a lista não rolava. */}
            <div className="flex-1 max-h-[45vh] overflow-y-auto">
              <div className="space-y-1 pr-3">
                {students.map(student => (
                  <label
                    key={student.member_id}
                    className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                      presence[student.member_id] ? "bg-success/10" : "hover:bg-muted/50"
                    }`}
                  >
                    <Checkbox
                      checked={!!presence[student.member_id]}
                      onCheckedChange={() => toggleOne(student.member_id)}
                    />
                    <Avatar className="w-7 h-7">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {initials(student.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm flex-1 min-w-0 truncate">{student.full_name}</span>
                    <span className="text-xs text-muted-foreground">
                      {presence[student.member_id] ? "Presente" : "Ausente"}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancelar
          </Button>
          <Button size="sm" onClick={handleSave} disabled={isSaving || isLoading || students.length === 0}>
            {isSaving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            Salvar chamada
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
