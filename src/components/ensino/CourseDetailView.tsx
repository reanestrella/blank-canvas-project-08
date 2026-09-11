import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { EnrollStudentsModal } from "@/components/modals/EnrollStudentsModal";
import { CourseSessionsCard } from "./CourseSessionsCard";
import {
  Users, CheckCircle2, UserPlus, Trash2, Loader2, BookOpen,
  Trophy, BarChart3, ArrowLeft, GraduationCap, XCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMembers } from "@/hooks/useMembers";
import type { Course } from "@/hooks/useCourses";

interface CourseStudent {
  id: string;
  course_id: string;
  member_id: string;
  enrolled_at: string;
  completed: boolean;
  completed_at: string | null;
}

interface CourseLesson {
  id: string;
  title: string;
  lesson_order: number;
}

interface LessonProgress {
  lesson_id: string;
  user_id: string;
  completed: boolean;
}

/**
 * Progresso de aulas de um aluno matriculado.
 *
 * ATENÇÃO — são DOIS sistemas independentes, e devem continuar assim:
 *   - progresso de AULA  → course_lesson_progress, por `user_id` (auth),
 *     registrado pelo próprio aluno no Meu App;
 *   - conclusão de CURSO → course_students.completed, por `member_id`,
 *     confirmada manualmente pela liderança nesta tela.
 * Concluir todas as aulas NÃO conclui o curso. A ponte entre os dois mundos
 * é `profiles` (member_id → user_id), e é opcional: um membro cadastrado pela
 * secretaria que nunca criou conta no app não tem profile, logo não tem
 * progresso mensurável — daí o estado "no-account", que não é 0%.
 */
type LessonProgressInfo =
  | { kind: "no-lessons" }
  | { kind: "no-account" }
  | { kind: "tracked"; completed: number; total: number; percent: number };

interface CourseDetailViewProps {
  course: Course;
  churchId: string;
  onBack: () => void;
}

export function CourseDetailView({ course, churchId, onBack }: CourseDetailViewProps) {
  const [students, setStudents] = useState<CourseStudent[]>([]);
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  // member_id -> user_id, resolvido via profiles. Membros sem conta no app
  // simplesmente não aparecem neste Map.
  const [memberUserIds, setMemberUserIds] = useState<Map<string, string>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const { toast } = useToast();
  const { members } = useMembers(churchId);

  const fetchData = async () => {
    setIsLoading(true);
    const [studentsRes, lessonsRes] = await Promise.all([
      supabase.from("course_students").select("*").eq("course_id", course.id).order("enrolled_at"),
      supabase.from("course_lessons").select("id, title, lesson_order").eq("course_id", course.id).order("lesson_order"),
    ]);
    const studentsData = (studentsRes.data as CourseStudent[]) || [];
    const lessonsData = (lessonsRes.data as CourseLesson[]) || [];
    setStudents(studentsData);
    setLessons(lessonsData);

    // Ponte member_id -> user_id: o progresso de aula é gravado por user_id
    // (auth), mas a matrícula é por member_id. O vínculo usado é
    // profiles.member_id, mantido em Secretaria › Usuários do App
    // (AppUsersTab). Existe uma coluna members.user_id, mas ela não tem FK e
    // nada no sistema a preenche — não confiar nela. Também não há view.
    const memberIds = studentsData.map(s => s.member_id);
    const userIdByMember = new Map<string, string>();
    if (memberIds.length > 0) {
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("member_id, user_id")
        .in("member_id", memberIds);
      (profilesData || []).forEach(p => {
        if (p.member_id) userIdByMember.set(p.member_id, p.user_id);
      });
    }
    setMemberUserIds(userIdByMember);

    // Fetch lesson progress for all lessons
    if (lessonsData.length > 0) {
      const lessonIds = lessonsData.map(l => l.id);
      const { data: progressData } = await supabase
        .from("course_lesson_progress")
        .select("lesson_id, user_id, completed")
        .in("lesson_id", lessonIds);
      setLessonProgress((progressData as LessonProgress[]) || []);
    } else {
      // Sem aulas não há progresso — zerar evita herdar o curso anterior.
      setLessonProgress([]);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [course.id]);

  const getMemberName = (memberId: string) =>
    members.find(m => m.id === memberId)?.full_name || "Desconhecido";

  const handleToggleComplete = async (student: CourseStudent) => {
    const newCompleted = !student.completed;
    const { error } = await supabase.from("course_students").update({
      completed: newCompleted,
      completed_at: newCompleted ? new Date().toISOString() : null,
    }).eq("id", student.id);
    if (error) {
      console.error("[CourseDetailView] Erro ao atualizar conclusão:", error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar a conclusão do curso. Verifique suas permissões.",
        variant: "destructive",
      });
      return;
    }
    fetchData();
  };

  const handleRemoveStudent = async (id: string) => {
    const { error } = await supabase.from("course_students").delete().eq("id", id);
    if (error) {
      console.error("[CourseDetailView] Erro ao remover aluno:", error);
      toast({
        title: "Erro",
        description: "Não foi possível remover o aluno. Verifique suas permissões.",
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Aluno removido." });
    fetchData();
  };

  // Stats
  const totalStudents = students.length;
  const completedStudents = students.filter(s => s.completed).length;
  const completionRate = totalStudents > 0 ? Math.round((completedStudents / totalStudents) * 100) : 0;
  const inProgressStudents = totalStudents - completedStudents;

  // Aulas concluídas por user_id (auth), a partir de course_lesson_progress.
  const completedLessonsByUser = useMemo(() => {
    const map = new Map<string, number>();
    lessonProgress.forEach(p => {
      if (!p.completed) return;
      map.set(p.user_id, (map.get(p.user_id) ?? 0) + 1);
    });
    return map;
  }, [lessonProgress]);

  // Matriculados com nome resolvido, em ordem alfabética — é a lista da
  // chamada e do relatório de presença.
  const enrolledStudents = useMemo(
    () =>
      students
        .map(s => ({ member_id: s.member_id, full_name: getMemberName(s.member_id) }))
        .sort((a, b) => a.full_name.localeCompare(b.full_name, "pt-BR")),
    // getMemberName depende de `members`; recalcula quando qualquer um muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [students, members],
  );

  // Progresso real de aulas de um aluno matriculado. Ver LessonProgressInfo.
  const getLessonProgressFor = (memberId: string): LessonProgressInfo => {
    if (lessons.length === 0) return { kind: "no-lessons" };
    const userId = memberUserIds.get(memberId);
    if (!userId) return { kind: "no-account" };
    const done = completedLessonsByUser.get(userId) ?? 0;
    return {
      kind: "tracked",
      completed: done,
      total: lessons.length,
      percent: Math.round((done / lessons.length) * 100),
    };
  };

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h2 className="text-xl font-bold">{course.name}</h2>
          <p className="text-sm text-muted-foreground">{course.description || "Sem descrição"}</p>
        </div>
        <Badge variant={course.is_active ? "default" : "secondary"}>
          {course.is_active ? "Ativo" : "Inativo"}
        </Badge>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10"><Users className="w-5 h-5 text-primary" /></div>
            <div>
              <p className="text-2xl font-bold">{totalStudents}</p>
              <p className="text-xs text-muted-foreground">Matriculados</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10"><Trophy className="w-5 h-5 text-success" /></div>
            <div>
              <p className="text-2xl font-bold">{completedStudents}</p>
              <p className="text-xs text-muted-foreground">Concluíram</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info/10"><BookOpen className="w-5 h-5 text-info" /></div>
            <div>
              <p className="text-2xl font-bold">{inProgressStudents}</p>
              <p className="text-xs text-muted-foreground">Em andamento</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10"><BarChart3 className="w-5 h-5 text-secondary" /></div>
            <div>
              <p className="text-2xl font-bold">{completionRate}%</p>
              <p className="text-xs text-muted-foreground">Conclusão</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Completion progress */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <GraduationCap className="w-4 h-4" />
            Taxa de Conclusão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Progress value={completionRate} className="h-3" />
          <p className="text-xs text-muted-foreground mt-2">
            {completedStudents} de {totalStudents} alunos com conclusão confirmada pela liderança
          </p>
        </CardContent>
      </Card>

      {/* Lessons summary */}
      {lessons.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Aulas ({lessons.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {lessons.map((lesson, i) => (
                <div key={lesson.id} className="p-3 rounded-lg bg-muted/50 text-center">
                  <p className="text-xs font-medium truncate">{lesson.title}</p>
                  <p className="text-xs text-muted-foreground">Aula {i + 1}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add student */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Alunos</CardTitle>
          <p className="text-xs text-muted-foreground">
            O <strong>progresso das aulas</strong> é registrado pelo próprio aluno no app.
            A <strong>conclusão do curso</strong> é uma confirmação manual da liderança e não
            acontece sozinha ao final das aulas.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setEnrollModalOpen(true)} size="sm">
              <UserPlus className="w-4 h-4 mr-1" />
              Matricular alunos
            </Button>
          </div>

          {students.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">Nenhum aluno matriculado.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Aluno</TableHead>
                  <TableHead>Matrícula</TableHead>
                  <TableHead className="min-w-[150px]">Progresso das aulas</TableHead>
                  <TableHead>Conclusão do curso</TableHead>
                  <TableHead className="hidden md:table-cell">Confirmada em</TableHead>
                  <TableHead className="w-[80px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map(student => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="w-7 h-7">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {getMemberName(student.member_id).split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{getMemberName(student.member_id)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(student.enrolled_at).toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const info = getLessonProgressFor(student.member_id);
                        if (info.kind === "no-lessons") {
                          return <span className="text-xs text-muted-foreground">Curso sem aulas</span>;
                        }
                        if (info.kind === "no-account") {
                          return (
                            <span
                              className="text-xs text-muted-foreground"
                              title="Este aluno não tem conta vinculada no app, então não há progresso de aulas para medir."
                            >
                              Sem conta no app
                            </span>
                          );
                        }
                        return (
                          <div className="flex items-center gap-2 min-w-[130px]">
                            <Progress value={info.percent} className="h-2 flex-1" />
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {info.completed}/{info.total} ({info.percent}%)
                            </span>
                          </div>
                        );
                      })()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant={student.completed ? "default" : "outline"}
                        size="sm"
                        className={`text-xs ${student.completed ? "bg-success hover:bg-success/90" : ""}`}
                        onClick={() => handleToggleComplete(student)}
                        title="Confirmação manual da liderança — independe do progresso das aulas."
                      >
                        {student.completed ? (
                          <><CheckCircle2 className="w-3 h-3 mr-1" />Confirmada</>
                        ) : (
                          <><XCircle className="w-3 h-3 mr-1" />Não confirmada</>
                        )}
                      </Button>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                      {student.completed_at
                        ? new Date(student.completed_at).toLocaleDateString("pt-BR")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemoveStudent(student.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CourseSessionsCard
        courseId={course.id}
        courseName={course.name}
        lessons={lessons}
        members={members}
        students={enrolledStudents}
      />

      <EnrollStudentsModal
        open={enrollModalOpen}
        onOpenChange={setEnrollModalOpen}
        courseId={course.id}
        courseName={course.name}
        members={members}
        enrolledMemberIds={students.map(s => s.member_id)}
        onEnrolled={fetchData}
      />
    </div>
  );
}
