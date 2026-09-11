import { useState, useEffect, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CalendarDays, Plus, Loader2, ClipboardCheck, Pencil, Trash2, FileDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { formatDateBR, todayISO } from "@/lib/dateUtils";
import { exportCourseAttendancePdf, WIDE_REPORT_THRESHOLD } from "@/lib/courseAttendanceReport";
import { DeleteConfirmModal } from "@/components/modals/DeleteConfirmModal";
import { SessionAttendanceModal } from "./SessionAttendanceModal";
import type { CourseSession } from "./courseSessionTypes";
import type { Member } from "@/hooks/useMembers";

interface CourseLesson {
  id: string;
  title: string;
  lesson_order: number;
}

interface EnrolledStudent {
  member_id: string;
  full_name: string;
}

interface CourseSessionsCardProps {
  courseId: string;
  /** Aulas de conteúdo do curso, para vincular opcionalmente ao encontro. */
  lessons: CourseLesson[];
  /** Membros da igreja, para escolher o professor do encontro. */
  members: Member[];
  /** Matriculados, em ordem alfabética — a lista da chamada. */
  students: EnrolledStudent[];
  /** Nome do curso, usado no título e no nome do arquivo do relatório. */
  courseName: string;
}

interface SessionFormState {
  session_date: string;
  lesson_id: string;
  teacher_id: string;
  notes: string;
}

const NONE = "none";

const emptyForm = (): SessionFormState => ({
  session_date: todayISO(),
  lesson_id: NONE,
  teacher_id: NONE,
  notes: "",
});

export function CourseSessionsCard({
  courseId,
  lessons,
  members,
  students,
  courseName,
}: CourseSessionsCardProps) {
  const [sessions, setSessions] = useState<CourseSession[]>([]);
  const [presentCounts, setPresentCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Formulário compartilhado entre criar e editar. `editingSession` null = criar.
  const [formOpen, setFormOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<CourseSession | null>(null);
  const [form, setForm] = useState<SessionFormState>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);

  const [attendanceSession, setAttendanceSession] = useState<CourseSession | null>(null);

  // Exclusão em duas etapas: conta os registros ANTES de abrir a confirmação,
  // para a mensagem dizer exatamente o que será perdido.
  const [countingDeleteId, setCountingDeleteId] = useState<string | null>(null);
  const [deletingSession, setDeletingSession] = useState<CourseSession | null>(null);
  const [deleteRecordCount, setDeleteRecordCount] = useState(0);

  const [isExporting, setIsExporting] = useState(false);

  const { toast } = useToast();
  const { user, church } = useAuth();

  // ---------- relatório de presença (PDF) ----------

  const handleExportReport = async () => {
    if (students.length === 0) {
      toast({
        title: "Nada para exportar",
        description: "Este curso não tem alunos matriculados.",
      });
      return;
    }

    setIsExporting(true);
    try {
      // Busca fresca em vez de reaproveitar o estado do card: o relatório
      // precisa de member_id por célula, e o card só guarda contagens.
      const { data: sessionRows, error: sessionsError } = await supabase
        .from("course_sessions")
        .select("id, session_date, created_at")
        .eq("course_id", courseId);
      if (sessionsError) throw sessionsError;

      if (!sessionRows || sessionRows.length === 0) {
        toast({
          title: "Nada para exportar",
          description: "Este curso ainda não tem encontros registrados.",
        });
        return;
      }

      const { data: attendanceRows, error: attendanceError } = await supabase
        .from("course_session_attendance")
        .select("session_id, member_id, present")
        .in("session_id", sessionRows.map(s => s.id));
      if (attendanceError) throw attendanceError;

      exportCourseAttendancePdf({
        courseName,
        churchName: church?.name,
        sessions: sessionRows,
        students,
        attendance: attendanceRows ?? [],
      });

      if (sessionRows.length > WIDE_REPORT_THRESHOLD) {
        toast({
          title: "Relatório gerado",
          description: `Este curso tem ${sessionRows.length} encontros; com mais de ${WIDE_REPORT_THRESHOLD} a tabela pode ficar comprimida no PDF.`,
        });
      } else {
        toast({ title: "Relatório gerado" });
      }
    } catch (error) {
      console.error("[CourseSessionsCard] Erro ao gerar relatório:", error);
      toast({
        title: "Erro",
        description: "Não foi possível gerar o relatório de presença.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const fetchSessions = useCallback(async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("course_sessions")
      .select("*")
      .eq("course_id", courseId)
      .order("session_date", { ascending: false });

    if (error) {
      console.error("[CourseSessionsCard] Erro ao carregar encontros:", error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os encontros.",
        variant: "destructive",
      });
      setSessions([]);
      setPresentCounts({});
      setIsLoading(false);
      return;
    }

    const rows = (data as CourseSession[]) || [];
    setSessions(rows);

    // Total de presentes por encontro, para o resumo de cada linha.
    if (rows.length > 0) {
      const { data: att, error: attError } = await supabase
        .from("course_session_attendance")
        .select("session_id, present")
        .in("session_id", rows.map(s => s.id));
      if (attError) {
        console.error("[CourseSessionsCard] Erro ao carregar presenças:", attError);
        setPresentCounts({});
      } else {
        const counts: Record<string, number> = {};
        (att || []).forEach(a => {
          if (a.present) counts[a.session_id] = (counts[a.session_id] ?? 0) + 1;
        });
        setPresentCounts(counts);
      }
    } else {
      setPresentCounts({});
    }
    setIsLoading(false);
  }, [courseId, toast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const teacherCandidates = useMemo(
    () => members.filter(m => m.spiritual_status === "lider" || m.spiritual_status === "discipulador"),
    [members],
  );

  const lessonTitle = (lessonId: string | null) =>
    lessonId ? lessons.find(l => l.id === lessonId)?.title ?? "Aula removida" : null;

  const teacherName = (teacherId: string | null) =>
    teacherId ? members.find(m => m.id === teacherId)?.full_name ?? "Desconhecido" : null;

  // ---------- criar / editar ----------

  const openCreate = () => {
    setEditingSession(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (session: CourseSession) => {
    setEditingSession(session);
    setForm({
      session_date: session.session_date,
      lesson_id: session.lesson_id ?? NONE,
      teacher_id: session.teacher_id ?? NONE,
      notes: session.notes ?? "",
    });
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.session_date) return;
    setIsSaving(true);

    const teacherId = form.teacher_id !== NONE ? form.teacher_id : null;
    const notes = form.notes.trim() || null;

    if (editingSession) {
      // Edição NÃO altera lesson_id, por decisão de produto: trocar a aula de um
      // encontro com chamada registrada mudaria o significado retroativo do
      // registro. Para mudar a aula, exclui-se e recria-se o encontro.
      // `.select("id")` + checagem de linhas: um UPDATE bloqueado por RLS não
      // devolve erro, devolve zero linhas — sem isso o toast mentiria "salvo".
      const { data, error } = await supabase
        .from("course_sessions")
        .update({ session_date: form.session_date, teacher_id: teacherId, notes })
        .eq("id", editingSession.id)
        .select("id");
      setIsSaving(false);

      if (error || !data || data.length === 0) {
        console.error("[CourseSessionsCard] Erro ao editar encontro:", error ?? "0 linhas afetadas");
        toast({
          title: "Erro",
          description: "Não foi possível salvar o encontro. Verifique suas permissões.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Encontro atualizado!" });
    } else {
      const { error } = await supabase.from("course_sessions").insert([{
        course_id: courseId,
        session_date: form.session_date,
        lesson_id: form.lesson_id !== NONE ? form.lesson_id : null,
        teacher_id: teacherId,
        notes,
        created_by: user?.id ?? null,
      }]);
      setIsSaving(false);

      if (error) {
        console.error("[CourseSessionsCard] Erro ao criar encontro:", error);
        toast({
          title: "Erro",
          description: "Não foi possível criar o encontro. Verifique suas permissões.",
          variant: "destructive",
        });
        return;
      }
      toast({ title: "Encontro criado!" });
    }

    setFormOpen(false);
    setEditingSession(null);
    fetchSessions();
  };

  // ---------- excluir ----------

  const requestDelete = async (session: CourseSession) => {
    setCountingDeleteId(session.id);
    // Conta TODOS os registros (presentes e ausentes): é tudo isso que o
    // ON DELETE CASCADE da migration apaga junto com o encontro.
    const { count, error } = await supabase
      .from("course_session_attendance")
      .select("id", { count: "exact", head: true })
      .eq("session_id", session.id);
    setCountingDeleteId(null);

    if (error) {
      // Falha fechada: sem saber o que será perdido, não oferecemos excluir.
      console.error("[CourseSessionsCard] Erro ao contar presenças:", error);
      toast({
        title: "Erro",
        description: "Não foi possível verificar os registros deste encontro. Tente novamente.",
        variant: "destructive",
      });
      return;
    }
    setDeleteRecordCount(count ?? 0);
    setDeletingSession(session);
  };

  const confirmDelete = async (): Promise<{ error: unknown }> => {
    if (!deletingSession) return { error: null };
    const { data, error } = await supabase
      .from("course_sessions")
      .delete()
      .eq("id", deletingSession.id)
      .select("id");

    // Mesmo cuidado do UPDATE: DELETE negado por RLS devolve 0 linhas, não erro.
    if (error || !data || data.length === 0) {
      console.error("[CourseSessionsCard] Erro ao excluir encontro:", error ?? "0 linhas afetadas");
      toast({
        title: "Erro",
        description: "Não foi possível excluir o encontro. Verifique suas permissões.",
        variant: "destructive",
      });
      return { error: error ?? new Error("Nenhuma linha excluída") };
    }

    toast({ title: "Encontro excluído." });
    setDeletingSession(null);
    fetchSessions();
    return { error: null };
  };

  const deleteDescription = (() => {
    if (!deletingSession) return "";
    const date = formatDateBR(deletingSession.session_date);
    if (deleteRecordCount === 0) {
      return `O encontro de ${date} ainda não tem chamada registrada. Esta ação não pode ser desfeita.`;
    }
    const registros = deleteRecordCount === 1 ? "1 registro" : `${deleteRecordCount} registros`;
    return `O encontro de ${date} tem ${registros} de presença. Excluir apagará tudo. Esta ação não pode ser desfeita.`;
  })();

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="w-4 h-4" />
                Encontros e chamada
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Cada encontro é uma data. Uma mesma aula pode ter mais de um
                encontro (reposição, turmas diferentes).
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportReport}
                disabled={isExporting || sessions.length === 0}
                title={sessions.length === 0 ? "Crie um encontro para exportar" : undefined}
              >
                {isExporting
                  ? <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  : <FileDown className="w-4 h-4 mr-1" />}
                Exportar relatório de presença
              </Button>
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-4 h-4 mr-1" />
                Novo encontro
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : sessions.length === 0 ? (
            <p className="text-center text-muted-foreground py-6 text-sm">
              Nenhum encontro registrado. Crie o primeiro para fazer a chamada.
            </p>
          ) : (
            <div className="space-y-2">
              {sessions.map(session => {
                const lesson = lessonTitle(session.lesson_id);
                const teacher = teacherName(session.teacher_id);
                const present = presentCounts[session.id] ?? 0;
                return (
                  <div
                    key={session.id}
                    className="flex items-center gap-2 p-3 rounded-lg border bg-muted/30"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">
                          {formatDateBR(session.session_date)}
                        </span>
                        {lesson && (
                          <Badge variant="outline" className="text-[10px]">{lesson}</Badge>
                        )}
                        <Badge variant="secondary" className="text-[10px]">
                          {present}/{students.length} presentes
                        </Badge>
                      </div>
                      {(teacher || session.notes) && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {teacher && <>Prof. {teacher}</>}
                          {teacher && session.notes && " · "}
                          {session.notes}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAttendanceSession(session)}
                    >
                      <ClipboardCheck className="w-4 h-4 mr-1" />
                      Chamada
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(session)}
                      title="Editar encontro"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => requestDelete(session)}
                      disabled={countingDeleteId === session.id}
                      title="Excluir encontro"
                    >
                      {countingDeleteId === session.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Trash2 className="w-4 h-4" />}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Criar / editar encontro */}
      <Dialog
        open={formOpen}
        onOpenChange={open => {
          setFormOpen(open);
          if (!open) setEditingSession(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingSession ? "Editar encontro" : "Novo encontro"}</DialogTitle>
            <DialogDescription>
              {editingSession
                ? "Altere data, professor ou observações. A chamada já registrada é mantida."
                : "Registre a data do encontro. Vincular a uma aula e informar o professor é opcional."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Data do encontro *</Label>
              <Input
                type="date"
                value={form.session_date}
                onChange={e => setForm(f => ({ ...f, session_date: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Aula (opcional)</Label>
              <Select
                value={form.lesson_id}
                onValueChange={v => setForm(f => ({ ...f, lesson_id: v }))}
                disabled={editingSession !== null}
              >
                <SelectTrigger><SelectValue placeholder="Sem aula vinculada" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Sem aula vinculada</SelectItem>
                  {lessons.map((lesson, i) => (
                    <SelectItem key={lesson.id} value={lesson.id}>
                      {i + 1}. {lesson.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editingSession && (
                <p className="text-xs text-muted-foreground">
                  A aula não pode ser trocada depois de criado o encontro. Para
                  mudar, exclua e recrie o encontro.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Professor deste encontro (opcional)</Label>
              <Select
                value={form.teacher_id}
                onValueChange={v => setForm(f => ({ ...f, teacher_id: v }))}
              >
                <SelectTrigger><SelectValue placeholder="Sem professor definido" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Sem professor definido</SelectItem>
                  {teacherCandidates.map(member => (
                    <SelectItem key={member.id} value={member.id}>{member.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Observações</Label>
              <Textarea
                rows={2}
                placeholder="Ex: aula de reposição, turma da noite..."
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={!form.session_date || isSaving}>
              {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {editingSession ? "Salvar" : "Criar encontro"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SessionAttendanceModal
        open={attendanceSession !== null}
        onOpenChange={open => !open && setAttendanceSession(null)}
        session={attendanceSession}
        students={students}
        onSaved={fetchSessions}
      />

      <DeleteConfirmModal
        open={deletingSession !== null}
        onOpenChange={open => !open && setDeletingSession(null)}
        title="Excluir encontro"
        description={deleteDescription}
        onConfirm={confirmDelete}
      />
    </>
  );
}
