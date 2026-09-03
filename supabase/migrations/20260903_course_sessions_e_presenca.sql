-- Migration aplicada manualmente via SQL Editor em 03/09/2026
-- NÃO executar via CLI — registro histórico apenas
--
-- ============================================================================
-- FASE 1 — Encontros (sessões) e chamada de presença no módulo Ensino
-- ============================================================================
-- Cria as duas tabelas que faltavam para controle de FREQUÊNCIA em cursos,
-- espelhando o modelo já consolidado do módulo de Células
-- (cell_reports + cell_report_attendance).
--
-- POR QUE DUAS TABELAS (Opção B do diagnóstico)
--   `course_lessons` é CONTEÚDO (título, vídeo, ordem) e não tem data. Uma
--   mesma aula pode acontecer em várias datas: reposição, turmas diferentes,
--   aula longa dividida em dois encontros. Por isso o encontro datado é uma
--   entidade própria (`course_sessions`), e a chamada pendura nele.
--   Consequência desejada: NÃO existe UNIQUE (course_id, session_date) — dois
--   encontros no mesmo dia (duas turmas) são válidos.
--
-- NÃO CONFUNDIR COM course_lesson_progress
--   course_lesson_progress  = o ALUNO marca, por `user_id`, que assistiu ao
--                             conteúdo no Meu App (auto-relato, progresso).
--   course_session_attendance = o PASTOR/SECRETÁRIO marca, por `member_id`,
--                             quem esteve presente no encontro (chamada).
--   Autores diferentes, propósitos diferentes, tabelas diferentes. As duas
--   coexistem e nenhuma alimenta a outra.
--
-- POR QUE member_id E NÃO user_id
--   Quem faz a chamada olha a lista de MATRICULADOS (course_students, por
--   member_id). Usar user_id exigiria traduzir via profiles na ida e na volta
--   e perderia todo aluno sem conta no app — justamente o público de um curso
--   presencial. É também o que cell_report_attendance faz.
--
-- RLS
--   Nasce com RLS HABILITADO. A regra é pastor OU secretário da igreja do
--   curso, para os quatro comandos. Escrito como EXISTS inline contra
--   user_roles, copiando 20260729_rls_edit_ownership_pastoral.sql e
--   20260826_rls_courses_e_fk_cascade.sql.
--
--   Nota sobre os helpers existentes: `user_belongs_to_church()` NÃO serve
--   aqui — ela devolve true para QUALQUER membro da igreja, e a decisão é
--   restringir a pastor+secretário. `user_is_church_admin()` também não, pois
--   inclui 'tesoureiro'. Daí o EXISTS inline. `is_super_admin()` é reusada.
--
-- FORA DE ESCOPO NESTA MIGRATION (decisão do Rean)
--   1. Leitura pelo aluno. O Meu App ainda não mostra presença, então não há
--      policy de SELECT para o aluno. Quando existir, basta ADICIONAR uma
--      policy de SELECT — policies se somam por OR, nada aqui precisa mudar:
--        USING (EXISTS (SELECT 1 FROM public.profiles p
--                       WHERE p.user_id = auth.uid()
--                         AND p.member_id = course_session_attendance.member_id))
--   2. Cursos de REDE. A regra abaixo avalia a igreja do curso. Para um curso
--      de rede (church_id = igreja placeholder), um network_admin de outra
--      igreja da rede NÃO consegue criar encontro nem fazer chamada. Hoje isso
--      não regride nada — não existe UI de sessões ainda (Fase 2). Se a chamada
--      precisar valer para cursos de rede, acrescentar o ramo
--      `public.user_is_network_admin(c.network_id)`, já disponível desde
--      20260826.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. public.course_sessions — o encontro datado
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.course_sessions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id    uuid NOT NULL REFERENCES public.courses(id)       ON DELETE CASCADE,
  -- Nullable de propósito: um encontro pode não corresponder a nenhuma aula de
  -- conteúdo (abertura, revisão, avaliação). SET NULL para que apagar a aula
  -- não apague o histórico de presença do encontro.
  lesson_id    uuid     NULL REFERENCES public.course_lessons(id) ON DELETE SET NULL,
  session_date date NOT NULL,
  -- Professor do ENCONTRO, não da aula: pode variar por data/turma.
  teacher_id   uuid     NULL REFERENCES public.members(id)        ON DELETE SET NULL,
  notes        text     NULL,
  -- Audit. SET NULL (e não NO ACTION como em cell_reports) para que excluir um
  -- usuário administrativo nunca fique bloqueado por um encontro antigo.
  created_by   uuid     NULL REFERENCES auth.users(id)            ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Listagem de encontros de um curso, em ordem cronológica (relatório e UI).
CREATE INDEX IF NOT EXISTS idx_course_sessions_course_date
  ON public.course_sessions (course_id, session_date);

-- FKs sem índice fazem seq scan a cada DELETE no pai. Estes dois cobrem o
-- ON DELETE SET NULL vindo de course_lessons e de members.
CREATE INDEX IF NOT EXISTS idx_course_sessions_lesson_id
  ON public.course_sessions (lesson_id);
CREATE INDEX IF NOT EXISTS idx_course_sessions_teacher_id
  ON public.course_sessions (teacher_id);

-- ============================================================================
-- 2. public.course_session_attendance — a chamada
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.course_session_attendance (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.course_sessions(id) ON DELETE CASCADE,
  member_id  uuid NOT NULL REFERENCES public.members(id)         ON DELETE CASCADE,
  present    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Chave do upsert em lote (onConflict: "session_id,member_id"), igual ao
  -- que services/attendance.ts já faz para células.
  CONSTRAINT course_session_attendance_session_member_unique
    UNIQUE (session_id, member_id)
);

-- O UNIQUE acima já indexa (session_id, member_id), cobrindo busca por sessão.
-- Falta o lado do membro: usado pelo ON DELETE CASCADE de members e, no
-- futuro, pela tela "minha presença" do aluno.
CREATE INDEX IF NOT EXISTS idx_course_session_attendance_member_id
  ON public.course_session_attendance (member_id);

-- ============================================================================
-- 3. RLS — course_sessions
-- ============================================================================
ALTER TABLE public.course_sessions ENABLE ROW LEVEL SECURITY;

-- DROP por precaução: torna a migration reexecutável sem erro e evita que uma
-- policy homônima de tentativa anterior sobreviva (policies se somam por OR).
DROP POLICY IF EXISTS course_sessions_admin_all ON public.course_sessions;
DROP POLICY IF EXISTS course_sessions_select    ON public.course_sessions;
DROP POLICY IF EXISTS course_sessions_insert    ON public.course_sessions;
DROP POLICY IF EXISTS course_sessions_update    ON public.course_sessions;
DROP POLICY IF EXISTS course_sessions_delete    ON public.course_sessions;
DROP POLICY IF EXISTS course_sessions_tenant_all ON public.course_sessions;

-- Uma única policy FOR ALL: os quatro comandos compartilham exatamente o mesmo
-- predicado (pastor OU secretário da igreja do curso), então quatro policies
-- idênticas só multiplicariam a superfície de erro. Em FOR ALL o Postgres
-- aplica USING a SELECT/UPDATE/DELETE e WITH CHECK a INSERT/UPDATE.
CREATE POLICY course_sessions_admin_all ON public.course_sessions
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.courses c
      JOIN public.user_roles ur
        ON ur.church_id = c.church_id
       AND ur.user_id = auth.uid()
       AND ur.role IN ('pastor', 'secretario')
      WHERE c.id = course_sessions.course_id
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.courses c
      JOIN public.user_roles ur
        ON ur.church_id = c.church_id
       AND ur.user_id = auth.uid()
       AND ur.role IN ('pastor', 'secretario')
      WHERE c.id = course_sessions.course_id
    )
  );

-- ============================================================================
-- 4. RLS — course_session_attendance
-- ============================================================================
ALTER TABLE public.course_session_attendance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS course_session_attendance_admin_all  ON public.course_session_attendance;
DROP POLICY IF EXISTS course_session_attendance_select     ON public.course_session_attendance;
DROP POLICY IF EXISTS course_session_attendance_insert     ON public.course_session_attendance;
DROP POLICY IF EXISTS course_session_attendance_update     ON public.course_session_attendance;
DROP POLICY IF EXISTS course_session_attendance_delete     ON public.course_session_attendance;
DROP POLICY IF EXISTS course_session_attendance_tenant_all ON public.course_session_attendance;

-- Mesma regra, um nível mais fundo: attendance -> sessions -> courses.church_id.
CREATE POLICY course_session_attendance_admin_all ON public.course_session_attendance
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.course_sessions s
      JOIN public.courses c
        ON c.id = s.course_id
      JOIN public.user_roles ur
        ON ur.church_id = c.church_id
       AND ur.user_id = auth.uid()
       AND ur.role IN ('pastor', 'secretario')
      WHERE s.id = course_session_attendance.session_id
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.course_sessions s
      JOIN public.courses c
        ON c.id = s.course_id
      JOIN public.user_roles ur
        ON ur.church_id = c.church_id
       AND ur.user_id = auth.uid()
       AND ur.role IN ('pastor', 'secretario')
      WHERE s.id = course_session_attendance.session_id
    )
  );

COMMIT;

-- ============================================================================
-- VERIFICAÇÃO (rodar DEPOIS do COMMIT, fora da transação)
-- ============================================================================
-- 1) As duas tabelas existem e nascem com RLS ligado (esperado: true / true):
--
-- select relname, relrowsecurity, relforcerowsecurity
-- from pg_class
-- where relnamespace = 'public'::regnamespace
--   and relname in ('course_sessions','course_session_attendance')
-- order by relname;
--
-- 2) Policies resultantes (esperado: 1 policy ALL por tabela):
--
-- select tablename, policyname, cmd, roles
-- from pg_policies
-- where schemaname = 'public'
--   and tablename in ('course_sessions','course_session_attendance')
-- order by tablename, policyname;
--
-- 3) FKs e seus ON DELETE (esperado:
--      course_sessions.course_id            -> CASCADE
--      course_sessions.lesson_id            -> SET NULL
--      course_sessions.teacher_id           -> SET NULL
--      course_sessions.created_by           -> SET NULL
--      course_session_attendance.session_id -> CASCADE
--      course_session_attendance.member_id  -> CASCADE):
--
-- select src.relname as tabela, con.conname, att.attname as coluna,
--        case con.confdeltype
--          when 'a' then 'NO ACTION' when 'r' then 'RESTRICT'
--          when 'c' then 'CASCADE'   when 'n' then 'SET NULL'
--          when 'd' then 'SET DEFAULT' end as on_delete
-- from pg_constraint con
-- join pg_class src on src.oid = con.conrelid
-- join unnest(con.conkey) with ordinality k(attnum, ord) on true
-- join pg_attribute att on att.attrelid = con.conrelid and att.attnum = k.attnum
-- where con.contype = 'f'
--   and src.relname in ('course_sessions','course_session_attendance')
-- order by 1, 2;
--
-- 4) UNIQUE da chamada (esperado: course_session_attendance_session_member_unique):
--
-- select conname, pg_get_constraintdef(oid)
-- from pg_constraint
-- where conrelid = 'public.course_session_attendance'::regclass
--   and contype = 'u';
