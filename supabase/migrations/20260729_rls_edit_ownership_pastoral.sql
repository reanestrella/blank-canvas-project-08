-- Migration aplicada manualmente via SQL Editor em 29/07/2026
-- NÃO executar via CLI — registro histórico apenas
--
-- Edição por-posse no módulo Gestão Pastoral (5 tabelas). Substitui as policies
-- FOR ALL por policies por-comando, apertando UPDATE e DELETE para a regra:
--   "cada um edita/exclui o que criou; pastor edita/exclui tudo; super admin tudo".
-- SELECT e INSERT são preservados como hoje (não expandir/restringir quem VÊ
-- nem quem CRIA), apenas com created_by = auth.uid() exigido no INSERT.
--
-- Tabelas: pastoral_visits, discipleships, sermon_outlines, pastoral_notes,
--          pastoral_appointments.
-- Gabinete (pastoral_counseling) NÃO é alterado aqui — regra própria já aplicada.
--
-- PRÉ-REQUISITO: os hooks já setam created_by no INSERT (deploy do frontend
-- ANTES desta migration). Registros antigos com created_by NULL só podem ser
-- editados/excluídos pelo pastor (created_by = auth.uid() é falso quando NULL).
--
-- Sem has_role(); usa user_roles, user_belongs_to_church e is_super_admin.

BEGIN;

-- ============================================================
-- pastoral_visits  (mantém INSERT pastor+secretário; SELECT church-view existente)
-- ============================================================
DROP POLICY IF EXISTS "Admin/Secretary can manage pastoral visits" ON public.pastoral_visits;
DROP POLICY IF EXISTS pastoral_visits_insert ON public.pastoral_visits;
DROP POLICY IF EXISTS pastoral_visits_update ON public.pastoral_visits;
DROP POLICY IF EXISTS pastoral_visits_delete ON public.pastoral_visits;

CREATE POLICY pastoral_visits_insert ON public.pastoral_visits
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      public.is_super_admin()
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_visits.church_id
          AND ur.role IN ('pastor', 'secretario')
      )
    )
  );

CREATE POLICY pastoral_visits_update ON public.pastoral_visits
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_visits.church_id AND ur.role = 'pastor')
  )
  WITH CHECK (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_visits.church_id AND ur.role = 'pastor')
  );

CREATE POLICY pastoral_visits_delete ON public.pastoral_visits
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_visits.church_id AND ur.role = 'pastor')
  );

-- ============================================================
-- discipleships  (mantém INSERT pastor+secretário; SELECT church-view existente)
-- ============================================================
DROP POLICY IF EXISTS "Admin/Secretary can manage discipleships" ON public.discipleships;
DROP POLICY IF EXISTS discipleships_insert ON public.discipleships;
DROP POLICY IF EXISTS discipleships_update ON public.discipleships;
DROP POLICY IF EXISTS discipleships_delete ON public.discipleships;

CREATE POLICY discipleships_insert ON public.discipleships
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      public.is_super_admin()
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid() AND ur.church_id = discipleships.church_id
          AND ur.role IN ('pastor', 'secretario')
      )
    )
  );

CREATE POLICY discipleships_update ON public.discipleships
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = discipleships.church_id AND ur.role = 'pastor')
  )
  WITH CHECK (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = discipleships.church_id AND ur.role = 'pastor')
  );

CREATE POLICY discipleships_delete ON public.discipleships
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = discipleships.church_id AND ur.role = 'pastor')
  );

-- ============================================================
-- sermon_outlines  (INSERT/SELECT = qualquer membro da igreja; tinha tenant_all)
-- ============================================================
DROP POLICY IF EXISTS sermon_outlines_tenant_all ON public.sermon_outlines;
DROP POLICY IF EXISTS sermon_outlines_select ON public.sermon_outlines;
DROP POLICY IF EXISTS sermon_outlines_insert ON public.sermon_outlines;
DROP POLICY IF EXISTS sermon_outlines_update ON public.sermon_outlines;
DROP POLICY IF EXISTS sermon_outlines_delete ON public.sermon_outlines;

CREATE POLICY sermon_outlines_select ON public.sermon_outlines
  FOR SELECT TO authenticated
  USING (public.user_belongs_to_church(church_id) OR public.is_super_admin());

CREATE POLICY sermon_outlines_insert ON public.sermon_outlines
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (public.user_belongs_to_church(church_id) OR public.is_super_admin())
  );

CREATE POLICY sermon_outlines_update ON public.sermon_outlines
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = sermon_outlines.church_id AND ur.role = 'pastor')
  )
  WITH CHECK (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = sermon_outlines.church_id AND ur.role = 'pastor')
  );

CREATE POLICY sermon_outlines_delete ON public.sermon_outlines
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = sermon_outlines.church_id AND ur.role = 'pastor')
  );

-- ============================================================
-- pastoral_notes  (INSERT/SELECT = qualquer membro da igreja; tinha tenant_all)
-- ============================================================
DROP POLICY IF EXISTS pastoral_notes_tenant_all ON public.pastoral_notes;
DROP POLICY IF EXISTS pastoral_notes_select ON public.pastoral_notes;
DROP POLICY IF EXISTS pastoral_notes_insert ON public.pastoral_notes;
DROP POLICY IF EXISTS pastoral_notes_update ON public.pastoral_notes;
DROP POLICY IF EXISTS pastoral_notes_delete ON public.pastoral_notes;

CREATE POLICY pastoral_notes_select ON public.pastoral_notes
  FOR SELECT TO authenticated
  USING (public.user_belongs_to_church(church_id) OR public.is_super_admin());

CREATE POLICY pastoral_notes_insert ON public.pastoral_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (public.user_belongs_to_church(church_id) OR public.is_super_admin())
  );

CREATE POLICY pastoral_notes_update ON public.pastoral_notes
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_notes.church_id AND ur.role = 'pastor')
  )
  WITH CHECK (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_notes.church_id AND ur.role = 'pastor')
  );

CREATE POLICY pastoral_notes_delete ON public.pastoral_notes
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_notes.church_id AND ur.role = 'pastor')
  );

-- ============================================================
-- pastoral_appointments  (INSERT/SELECT = qualquer usuário com role na igreja)
-- ============================================================
DROP POLICY IF EXISTS "Users can manage own church appointments" ON public.pastoral_appointments;
DROP POLICY IF EXISTS pastoral_appointments_select ON public.pastoral_appointments;
DROP POLICY IF EXISTS pastoral_appointments_insert ON public.pastoral_appointments;
DROP POLICY IF EXISTS pastoral_appointments_update ON public.pastoral_appointments;
DROP POLICY IF EXISTS pastoral_appointments_delete ON public.pastoral_appointments;

CREATE POLICY pastoral_appointments_select ON public.pastoral_appointments
  FOR SELECT TO authenticated
  USING (public.user_belongs_to_church(church_id) OR public.is_super_admin());

CREATE POLICY pastoral_appointments_insert ON public.pastoral_appointments
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (public.user_belongs_to_church(church_id) OR public.is_super_admin())
  );

CREATE POLICY pastoral_appointments_update ON public.pastoral_appointments
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_appointments.church_id AND ur.role = 'pastor')
  )
  WITH CHECK (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_appointments.church_id AND ur.role = 'pastor')
  );

CREATE POLICY pastoral_appointments_delete ON public.pastoral_appointments
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid() OR public.is_super_admin()
    OR EXISTS (SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.church_id = pastoral_appointments.church_id AND ur.role = 'pastor')
  );

COMMIT;
