/** Encontro datado de um curso (public.course_sessions). */
export interface CourseSession {
  id: string;
  course_id: string;
  lesson_id: string | null;
  session_date: string;
  teacher_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}
