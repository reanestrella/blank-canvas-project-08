-- Migration aplicada manualmente via SQL Editor em 26/08/2026
-- NÃO executar via CLI — registro histórico apenas
--
-- ============================================================================
-- CORREÇÃO CRÍTICA: RLS desabilitado em courses e course_students
-- ============================================================================
-- Confirmado via pg_class: relrowsecurity = false nas duas tabelas. Qualquer
-- usuário autenticado lia/escrevia cursos e matrículas de QUALQUER igreja.
-- Falha de isolamento multi-tenant.
--
-- ESCOPO
--   1. Helpers de rede (user_belongs_to_network / user_is_network_admin)
--   2. FK course_students_course_id_fkey -> ON DELETE CASCADE
--   3. RLS em public.courses
--   4. RLS em public.course_students
--   5. Aperto de escrita em course_lessons / course_quizzes /
--      course_quiz_questions (hoje tenant_all: qualquer membro escrevia)
--
-- REGRA DE ACESSO ADOTADA
--   LEITURA : membro da própria igreja  OU  membro de qualquer igreja da rede
--             (quando network_id IS NOT NULL)  OU  super admin
--   ESCRITA : pastor OU secretario da igreja do curso
--             OU network_admin da rede do curso  OU  super admin
--
--   'pastor OU secretario' é escrito como EXISTS inline contra user_roles,
--   copiando 20260729_rls_edit_ownership_pastoral.sql. NÃO usar
--   user_is_church_admin() aqui: ela inclui 'tesoureiro', que não deve
--   gerenciar cursos.
--
-- NÃO ALTERADO DE PROPÓSITO
--   course_lesson_progress e course_quiz_attempts. A hardening de 15/07/2026
--   já as escopou corretamente (write = user_id = auth.uid()): são dados do
--   ALUNO sobre si mesmo. Restringi-las a pastor+secretario quebraria
--   CoursesTab.toggleLessonComplete() no Meu App.
--
-- LIMITAÇÃO CONHECIDA (documentada, não corrigida aqui)
--   Em course_students a escrita é avaliada pela igreja do CURSO. Para um
--   curso de rede (church_id = igreja placeholder), o pastor de outra igreja
--   da rede não consegue matricular o próprio membro. Hoje isso não regride
--   nada — a UI de matrícula (CourseDetailView) só é alcançável a partir de
--   Ensino.tsx, que lista apenas courses.church_id = igreja do usuário.
--   Revisar se/quando existir matrícula em curso de rede.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. HELPERS DE REDE
-- ============================================================================
-- Espelham user_belongs_to_church / user_is_church_admin (20260429110548).
-- SECURITY DEFINER é obrigatório, não cosmético: churches, profiles e
-- user_roles têm RLS própria, e um EXISTS inline dentro de uma policy de
-- courses seria filtrado por ela. Encapsular evita filtragem silenciosa e
-- risco de recursão.

CREATE OR REPLACE FUNCTION public.user_belongs_to_network(_network_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _network_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.churches c
    JOIN public.user_roles ur ON ur.church_id = c.id
    WHERE ur.user_id = auth.uid()
      AND c.ministry_network_id = _network_id
  );
$$;

CREATE OR REPLACE FUNCTION public.user_is_network_admin(_network_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _network_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.user_id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'network_admin'
      AND p.ministry_network_id = _network_id
  );
$$;

-- ============================================================================
-- 2. FK course_students -> courses  (NO ACTION -> CASCADE)
-- ============================================================================
-- Causa do erro original:
--   update or delete on table "courses" violates foreign key constraint
--   "course_students_course_id_fkey" on table "course_students"
-- course_lessons e course_quizzes já estão com CASCADE (confirmado).

ALTER TABLE public.course_students
  DROP CONSTRAINT IF EXISTS course_students_course_id_fkey;

ALTER TABLE public.course_students
  ADD CONSTRAINT course_students_course_id_fkey
  FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;

-- ============================================================================
-- 3. public.courses
-- ============================================================================
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- Policies legadas de 20260120141559 continuam existindo (RLS desligado NÃO
-- apaga policy). Se sobrevivessem, o OR entre policies reabriria o SELECT.
DROP POLICY IF EXISTS "Cursos visíveis para igreja" ON public.courses;
DROP POLICY IF EXISTS "Admin pode gerenciar cursos" ON public.courses;
DROP POLICY IF EXISTS courses_tenant_all ON public.courses;
DROP POLICY IF EXISTS courses_select     ON public.courses;
DROP POLICY IF EXISTS courses_insert     ON public.courses;
DROP POLICY IF EXISTS courses_update     ON public.courses;
DROP POLICY IF EXISTS courses_delete     ON public.courses;

CREATE POLICY courses_select ON public.courses
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.user_belongs_to_church(church_id)
    OR public.user_belongs_to_network(network_id)
  );

CREATE POLICY courses_insert ON public.courses
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_super_admin()
    OR public.user_is_network_admin(network_id)
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = courses.church_id
        AND ur.role IN ('pastor', 'secretario')
    )
  );

CREATE POLICY courses_update ON public.courses
  FOR UPDATE TO authenticated
  USING (
    public.is_super_admin()
    OR public.user_is_network_admin(network_id)
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = courses.church_id
        AND ur.role IN ('pastor', 'secretario')
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR public.user_is_network_admin(network_id)
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = courses.church_id
        AND ur.role IN ('pastor', 'secretario')
    )
  );

CREATE POLICY courses_delete ON public.courses
  FOR DELETE TO authenticated
  USING (
    public.is_super_admin()
    OR public.user_is_network_admin(network_id)
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = courses.church_id
        AND ur.role IN ('pastor', 'secretario')
    )
  );

-- ============================================================================
-- 4. public.course_students   (sem church_id — escopo via JOIN em courses)
-- ============================================================================
ALTER TABLE public.course_students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Alunos visíveis para igreja"  ON public.course_students;
DROP POLICY IF EXISTS "Admin pode matricular alunos" ON public.course_students;
DROP POLICY IF EXISTS course_students_tenant_all ON public.course_students;
DROP POLICY IF EXISTS course_students_select     ON public.course_students;
DROP POLICY IF EXISTS course_students_insert     ON public.course_students;
DROP POLICY IF EXISTS course_students_update     ON public.course_students;
DROP POLICY IF EXISTS course_students_delete     ON public.course_students;

CREATE POLICY course_students_select ON public.course_students
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_students.course_id
        AND (
          public.user_belongs_to_church(c.church_id)
          OR public.user_belongs_to_network(c.network_id)
        )
    )
  );

CREATE POLICY course_students_insert ON public.course_students
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_students.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  );

CREATE POLICY course_students_update ON public.course_students
  FOR UPDATE TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_students.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_students.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  );

CREATE POLICY course_students_delete ON public.course_students
  FOR DELETE TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_students.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  );

-- ============================================================================
-- 5. course_lessons / course_quizzes / course_quiz_questions
-- ============================================================================
-- Hoje: uma única policy tenant_all FOR ALL com user_belongs_to_church, ou
-- seja, QUALQUER membro da igreja pode criar/editar/apagar aulas e quizzes.
--
-- Aqui a policy FOR ALL é substituída por SELECT amplo + escrita restrita.
-- O SELECT PRECISA continuar amplo: o aluno lê as aulas e as questões do quiz
-- no Meu App (CoursesTab.openCourse). Trocar tudo por pastor+secretario
-- deixaria o curso vazio para o aluno.

-- ---------- course_lessons ----------
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS course_lessons_tenant_all ON public.course_lessons;
DROP POLICY IF EXISTS course_lessons_select     ON public.course_lessons;
DROP POLICY IF EXISTS course_lessons_write      ON public.course_lessons;

CREATE POLICY course_lessons_select ON public.course_lessons
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_lessons.course_id
        AND (
          public.user_belongs_to_church(c.church_id)
          OR public.user_belongs_to_network(c.network_id)
        )
    )
  );

CREATE POLICY course_lessons_write ON public.course_lessons
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_lessons.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_lessons.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  );

-- ---------- course_quizzes ----------
ALTER TABLE public.course_quizzes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS course_quizzes_tenant_all ON public.course_quizzes;
DROP POLICY IF EXISTS course_quizzes_select     ON public.course_quizzes;
DROP POLICY IF EXISTS course_quizzes_write      ON public.course_quizzes;

CREATE POLICY course_quizzes_select ON public.course_quizzes
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_quizzes.course_id
        AND (
          public.user_belongs_to_church(c.church_id)
          OR public.user_belongs_to_network(c.network_id)
        )
    )
  );

CREATE POLICY course_quizzes_write ON public.course_quizzes
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_quizzes.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_quizzes.course_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  );

-- ---------- course_quiz_questions (2 níveis: quiz -> course) ----------
ALTER TABLE public.course_quiz_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS course_quiz_questions_tenant_all ON public.course_quiz_questions;
DROP POLICY IF EXISTS course_quiz_questions_select     ON public.course_quiz_questions;
DROP POLICY IF EXISTS course_quiz_questions_write      ON public.course_quiz_questions;

CREATE POLICY course_quiz_questions_select ON public.course_quiz_questions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.course_quizzes q
      JOIN public.courses c ON c.id = q.course_id
      WHERE q.id = course_quiz_questions.quiz_id
        AND (
          public.user_belongs_to_church(c.church_id)
          OR public.user_belongs_to_network(c.network_id)
        )
    )
  );

CREATE POLICY course_quiz_questions_write ON public.course_quiz_questions
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.course_quizzes q
      JOIN public.courses c ON c.id = q.course_id
      WHERE q.id = course_quiz_questions.quiz_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.course_quizzes q
      JOIN public.courses c ON c.id = q.course_id
      WHERE q.id = course_quiz_questions.quiz_id
        AND (
          public.user_is_network_admin(c.network_id)
          OR EXISTS (
            SELECT 1 FROM public.user_roles ur
            WHERE ur.user_id = auth.uid()
              AND ur.church_id = c.church_id
              AND ur.role IN ('pastor', 'secretario')
          )
        )
    )
  );

-- ============================================================================
-- 6. course_lesson_progress / course_quiz_attempts — INTENCIONALMENTE INTACTAS
-- ============================================================================
-- Mantidas como 20260715_rls_tabelas_secundarias.sql as deixou:
--   *_select : user_id = auth.uid() OR super admin OR membro da igreja do curso
--   *_write  : user_id = auth.uid() OR super admin
-- É o escopo correto — o aluno escreve o próprio progresso. Não tocar.

COMMIT;

-- ============================================================================
-- VERIFICAÇÃO (rodar DEPOIS do COMMIT, fora da transação)
-- ============================================================================
-- 1) RLS ligado nas 7 tabelas:
--
-- select relname, relrowsecurity
-- from pg_class
-- where relnamespace = 'public'::regnamespace
--   and relname in ('courses','course_students','course_lessons',
--                   'course_quizzes','course_quiz_questions',
--                   'course_lesson_progress','course_quiz_attempts')
-- order by relname;
--
-- 2) Policies resultantes (nenhuma órfã em português deve sobrar):
--
-- select tablename, policyname, cmd from pg_policies
-- where schemaname = 'public' and tablename like 'course%'
-- order by tablename, policyname;
--
-- 3) FK com CASCADE:
--
-- select con.conname,
--        case con.confdeltype when 'c' then 'CASCADE' when 'a' then 'NO ACTION'
--             when 'r' then 'RESTRICT' when 'n' then 'SET NULL'
--             when 'd' then 'SET DEFAULT' end as on_delete
-- from pg_constraint con
-- join pg_class tgt on tgt.oid = con.confrelid
-- where con.contype = 'f' and tgt.relname = 'courses'
--   and tgt.relnamespace = 'public'::regnamespace;
