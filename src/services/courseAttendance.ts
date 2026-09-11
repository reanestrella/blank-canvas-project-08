import { supabase } from "@/integrations/supabase/client";

/**
 * Chamada de presença em encontros de curso (course_session_attendance).
 *
 * Espelha services/attendance.ts, que faz o mesmo para células. São dois
 * módulos distintos com tabelas distintas — a forma é copiada de propósito
 * para que os dois fluxos se comportem igual (upsert em lote, erro tratado,
 * nunca lançando exceção para o componente).
 *
 * NÃO CONFUNDIR com course_lesson_progress: aquilo é o ALUNO marcando, por
 * user_id, que assistiu ao conteúdo no app. Aqui é o PASTOR/SECRETÁRIO
 * marcando, por member_id, quem esteve presente no encontro.
 */

export interface AttendanceEntry {
  memberId: string;
  present: boolean;
}

/**
 * Upsert em lote da chamada de um encontro.
 *
 * Usa a UNIQUE (session_id, member_id) criada na migration 20260903, então
 * regravar a chamada do mesmo encontro atualiza as linhas em vez de duplicar.
 */
export async function batchUpsertCourseAttendance(
  sessionId: string,
  entries: AttendanceEntry[]
): Promise<{ success: boolean; error?: string }> {
  if (entries.length === 0) return { success: true };

  try {
    const rows = entries.map((e) => ({
      session_id: sessionId,
      member_id: e.memberId,
      present: e.present,
    }));

    const { error } = await supabase
      .from("course_session_attendance")
      .upsert(rows, { onConflict: "session_id,member_id" });

    if (error) {
      console.error(
        "batchUpsertCourseAttendance error:",
        error.message,
        error.details,
        error.hint
      );
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (e) {
    console.error("batchUpsertCourseAttendance exception:", e);
    return {
      success: false,
      error: e instanceof Error ? e.message : "Erro desconhecido",
    };
  }
}
