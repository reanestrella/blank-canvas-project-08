import { exportToPdf, type PdfColumn } from "@/lib/pdfExport";
import { formatDateBR, todayISO } from "@/lib/dateUtils";

/**
 * Relatório de presença de um curso: matriz aluno × encontro.
 *
 * Célula:
 *   "P" — presente
 *   "F" — ausente (há registro de chamada com present = false)
 *   "—" — não registrado (sem linha em course_session_attendance)
 *
 * "F" e "—" são coisas diferentes por decisão de produto: um aluno matriculado
 * depois de um encontro não "faltou" àquele encontro. Por isso a coluna Total
 * divide presenças por encontros REGISTRADOS para aquele aluno, e não pelo
 * total de encontros do curso — senão quem entrou tarde seria penalizado.
 *
 * Letras em vez de ✓/✗: as fontes padrão do jsPDF (WinAnsi) não têm esses
 * glifos e eles saem como caixinhas. "—" e "·" existem no WinAnsi.
 */

export interface ReportSession {
  id: string;
  session_date: string;
  created_at?: string;
}

export interface ReportStudent {
  member_id: string;
  full_name: string;
}

export interface ReportAttendance {
  session_id: string;
  member_id: string;
  present: boolean;
}

export interface AttendanceMatrix {
  columns: PdfColumn[];
  rows: Record<string, string>[];
  sessionCount: number;
  studentCount: number;
}

/** Acima disso a tabela em A4 paisagem começa a comprimir. */
export const WIDE_REPORT_THRESHOLD = 25;

const NOT_RECORDED = "—";

/** "2026-09-11" -> "11/09", sem passar por Date (evita o bug de fuso). */
function shortDate(isoDate: string): string {
  const [, month, day] = isoDate.split("T")[0].split("-");
  return `${day}/${month}`;
}

export function buildAttendanceMatrix(
  sessions: ReportSession[],
  students: ReportStudent[],
  attendance: ReportAttendance[],
): AttendanceMatrix {
  // Encontros em ordem cronológica; created_at desempata encontros no mesmo dia.
  const orderedSessions = [...sessions].sort((a, b) => {
    const byDate = a.session_date.localeCompare(b.session_date);
    if (byDate !== 0) return byDate;
    return (a.created_at ?? "").localeCompare(b.created_at ?? "");
  });

  const orderedStudents = [...students].sort((a, b) =>
    a.full_name.localeCompare(b.full_name, "pt-BR"),
  );

  // session_id -> member_id -> present
  const lookup = new Map<string, Map<string, boolean>>();
  attendance.forEach(a => {
    if (!lookup.has(a.session_id)) lookup.set(a.session_id, new Map());
    lookup.get(a.session_id)!.set(a.member_id, a.present);
  });

  // Dois encontros no mesmo dia (turmas diferentes) teriam o mesmo cabeçalho;
  // numera a partir do segundo para as colunas continuarem distinguíveis.
  const seenDates = new Map<string, number>();
  const sessionColumns: PdfColumn[] = orderedSessions.map((s, i) => {
    const label = shortDate(s.session_date);
    const occurrence = (seenDates.get(label) ?? 0) + 1;
    seenDates.set(label, occurrence);
    return {
      header: occurrence > 1 ? `${label} (${occurrence})` : label,
      dataKey: `s${i}`,
      align: "center",
    };
  });

  const columns: PdfColumn[] = [
    { header: "Aluno", dataKey: "name" },
    ...sessionColumns,
    { header: "Total", dataKey: "total", align: "center" },
  ];

  const rows = orderedStudents.map(student => {
    const row: Record<string, string> = { name: student.full_name };
    let recorded = 0;
    let present = 0;

    orderedSessions.forEach((session, i) => {
      const value = lookup.get(session.id)?.get(student.member_id);
      if (value === undefined) {
        row[`s${i}`] = NOT_RECORDED;
        return;
      }
      recorded += 1;
      if (value) present += 1;
      row[`s${i}`] = value ? "P" : "F";
    });

    row.total = recorded === 0
      ? NOT_RECORDED
      : `${present}/${recorded} · ${Math.round((present / recorded) * 100)}%`;
    return row;
  });

  return {
    columns,
    rows,
    sessionCount: orderedSessions.length,
    studentCount: orderedStudents.length,
  };
}

/** Nome de arquivo seguro: sem acento, sem espaço, sem símbolo. */
function slugify(value: string): string {
  const slug = value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return slug || "curso";
}

export function exportCourseAttendancePdf(params: {
  courseName: string;
  churchName?: string;
  sessions: ReportSession[];
  students: ReportStudent[];
  attendance: ReportAttendance[];
}): AttendanceMatrix {
  const matrix = buildAttendanceMatrix(params.sessions, params.students, params.attendance);

  const dates = params.sessions.map(s => s.session_date).sort();
  const period = dates.length === 0
    ? undefined
    : dates[0] === dates[dates.length - 1]
      ? formatDateBR(dates[0])
      : `${formatDateBR(dates[0])} a ${formatDateBR(dates[dates.length - 1])}`;

  exportToPdf({
    title: `Relatório de presença — ${params.courseName}`,
    churchName: params.churchName,
    period,
    columns: matrix.columns,
    rows: matrix.rows,
    totals: [
      { label: "Encontros", value: String(matrix.sessionCount) },
      { label: "Alunos", value: String(matrix.studentCount) },
    ],
    orientation: "landscape",
    filename: `presenca_${slugify(params.courseName)}_${todayISO()}.pdf`,
  });

  return matrix;
}
