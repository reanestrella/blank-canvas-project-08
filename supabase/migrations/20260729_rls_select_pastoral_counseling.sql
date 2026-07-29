-- Migration aplicada manualmente via SQL Editor em 29/07/2026
-- NÃO executar via CLI — registro histórico apenas
--
-- Gabinete Pastoral (pastoral_counseling): permissão GRANULAR por papel + por
-- atendimento. Substitui a policy FOR ALL antiga (que dava a pastor E secretário
-- acesso irrestrito) por policies separadas por comando.
--
-- REGRA DE NEGÓCIO:
--   1) pastor (mesma igreja): SELECT/INSERT/UPDATE/DELETE de todos os atendimentos.
--   2) secretario (mesma igreja):
--        - INSERT: pode criar/agendar.
--        - SELECT: só vê um atendimento se secretario_pode_ver = true
--                  OU se ele mesmo o criou (created_by = auth.uid()).
--        - UPDATE/DELETE: NÃO pode.
--   3) demais papéis (membro, tesoureiro, lider_celula, lider_ministerio,
--      consolidacao, network_admin, network_finance): NENHUM acesso.
--   4) is_super_admin(): acesso total (suporte da plataforma).
--   O switch de liberação é POR ATENDIMENTO (coluna secretario_pode_ver),
--   alterável só via UPDATE — ou seja, só pelo pastor.
--
-- PRÉ-REQUISITO DE APLICAÇÃO (importante):
--   A policy de INSERT exige created_by = auth.uid(). O frontend PRECISA passar
--   created_by no insert (hoje não passa). Aplicar esta migration ANTES de
--   atualizar o hook quebraria a criação de atendimentos. Coordenar a ordem.
--   Registros antigos têm created_by NULL -> secretário não os verá a menos que
--   o pastor marque secretario_pode_ver (backfill de autoria é impossível).

BEGIN;

-- Liberação por-atendimento (default: fechado)
ALTER TABLE public.pastoral_counseling
  ADD COLUMN IF NOT EXISTS secretario_pode_ver boolean NOT NULL DEFAULT false;

-- Remove a policy FOR ALL antiga e quaisquer versões anteriores desta migration
DROP POLICY IF EXISTS "Admin/Secretary can manage counseling" ON public.pastoral_counseling;
DROP POLICY IF EXISTS "Church members can view counseling" ON public.pastoral_counseling;
DROP POLICY IF EXISTS "Counseling visibility (sensitive)" ON public.pastoral_counseling;
DROP POLICY IF EXISTS counseling_select ON public.pastoral_counseling;
DROP POLICY IF EXISTS counseling_insert ON public.pastoral_counseling;
DROP POLICY IF EXISTS counseling_update ON public.pastoral_counseling;
DROP POLICY IF EXISTS counseling_delete ON public.pastoral_counseling;

-- SELECT: pastor tudo; secretário (liberado OU criado por ele); super admin tudo
CREATE POLICY counseling_select ON public.pastoral_counseling
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = pastoral_counseling.church_id
        AND ur.role = 'pastor'
    )
    OR (
      EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid()
          AND ur.church_id = pastoral_counseling.church_id
          AND ur.role = 'secretario'
      )
      AND (secretario_pode_ver = true OR created_by = auth.uid())
    )
  );

-- INSERT: pastor e secretário; exige autoria própria (created_by = auth.uid())
CREATE POLICY counseling_insert ON public.pastoral_counseling
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      public.is_super_admin()
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = auth.uid()
          AND ur.church_id = pastoral_counseling.church_id
          AND ur.role IN ('pastor', 'secretario')
      )
    )
  );

-- UPDATE: somente pastor (inclui alternar secretario_pode_ver)
CREATE POLICY counseling_update ON public.pastoral_counseling
  FOR UPDATE TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = pastoral_counseling.church_id
        AND ur.role = 'pastor'
    )
  )
  WITH CHECK (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = pastoral_counseling.church_id
        AND ur.role = 'pastor'
    )
  );

-- DELETE: somente pastor
CREATE POLICY counseling_delete ON public.pastoral_counseling
  FOR DELETE TO authenticated
  USING (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.church_id = pastoral_counseling.church_id
        AND ur.role = 'pastor'
    )
  );

COMMIT;
