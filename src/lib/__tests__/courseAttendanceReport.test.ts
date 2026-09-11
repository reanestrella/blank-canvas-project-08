import { describe, it, expect } from "vitest";
import { buildAttendanceMatrix } from "@/lib/courseAttendanceReport";

const sessions = [
  // fora de ordem de propósito: o builder precisa ordenar
  { id: "s2", session_date: "2026-09-10", created_at: "2026-09-10T20:00:00Z" },
  { id: "s1", session_date: "2026-09-03", created_at: "2026-09-03T20:00:00Z" },
];

const students = [
  { member_id: "m-zeca", full_name: "Zeca" },
  { member_id: "m-ana", full_name: "Ana" },
  { member_id: "m-joao", full_name: "João" },
];

describe("buildAttendanceMatrix", () => {
  it("ordena alunos alfabeticamente e encontros cronologicamente", () => {
    const m = buildAttendanceMatrix(sessions, students, []);
    expect(m.rows.map(r => r.name)).toEqual(["Ana", "João", "Zeca"]);
    expect(m.columns.map(c => c.header)).toEqual(["Aluno", "03/09", "10/09", "Total"]);
  });

  it("distingue P, F e — (não registrado)", () => {
    const m = buildAttendanceMatrix(sessions, students, [
      { session_id: "s1", member_id: "m-ana", present: true },
      { session_id: "s2", member_id: "m-ana", present: false },
      { session_id: "s1", member_id: "m-joao", present: false },
    ]);
    const ana = m.rows.find(r => r.name === "Ana")!;
    const joao = m.rows.find(r => r.name === "João")!;
    expect([ana.s0, ana.s1]).toEqual(["P", "F"]);
    expect([joao.s0, joao.s1]).toEqual(["F", "—"]);
  });

  it("divide presenças por encontros registrados, não pelo total do curso", () => {
    // João só tem registro no segundo encontro (matriculado depois do primeiro)
    const m = buildAttendanceMatrix(sessions, students, [
      { session_id: "s2", member_id: "m-joao", present: true },
    ]);
    const joao = m.rows.find(r => r.name === "João")!;
    expect(joao.total).toBe("1/1 · 100%");
  });

  it("mostra — no total de quem não tem nenhum registro", () => {
    const m = buildAttendanceMatrix(sessions, students, []);
    expect(m.rows.every(r => r.total === "—")).toBe(true);
  });

  it("arredonda o percentual", () => {
    const three = [
      { id: "a", session_date: "2026-09-01" },
      { id: "b", session_date: "2026-09-02" },
      { id: "c", session_date: "2026-09-03" },
    ];
    const m = buildAttendanceMatrix(three, [students[1]], [
      { session_id: "a", member_id: "m-ana", present: true },
      { session_id: "b", member_id: "m-ana", present: true },
      { session_id: "c", member_id: "m-ana", present: false },
    ]);
    expect(m.rows[0].total).toBe("2/3 · 67%");
  });

  it("numera cabeçalhos de encontros no mesmo dia", () => {
    const sameDay = [
      { id: "x", session_date: "2026-09-03", created_at: "2026-09-03T19:00:00Z" },
      { id: "y", session_date: "2026-09-03", created_at: "2026-09-03T21:00:00Z" },
    ];
    const m = buildAttendanceMatrix(sameDay, students, []);
    expect(m.columns.map(c => c.header)).toEqual(["Aluno", "03/09", "03/09 (2)", "Total"]);
  });

  it("não usa Date para formatar (sem deslocamento de fuso)", () => {
    const m = buildAttendanceMatrix([{ id: "z", session_date: "2026-01-01" }], students, []);
    expect(m.columns[1].header).toBe("01/01");
  });
});
