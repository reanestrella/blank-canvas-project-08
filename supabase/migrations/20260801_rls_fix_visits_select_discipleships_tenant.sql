-- Migration aplicada manualmente via SQL Editor em 01/08/2026
-- NÃO executar via CLI — registro histórico apenas
--
-- CORREÇÃO pós-verificação do pg_policies REAL (o estado vivo divergia do repo).
--
-- (1) pastoral_visits estava SEM nenhuma policy de SELECT -> com RLS ligado,
--     isso NEGA leitura para todos. Cria pastoral_visits_select no mesmo
--     padrão das demais tabelas do módulo.
--
-- (2) discipleships ainda tinha as policies dinâmicas discipleships_tenant_*
--     (criadas pelo loop DO $$ da migration 20260429110548), que eram
--     permissivas e:
--       - anulavam a restrição por-posse de UPDATE/DELETE (OR permissivo);
--       - permitiam INSERT sem created_by (WITH CHECK só user_belongs_to_church),
--         furando a garantia de autoria confiável.
--     Faz DROP das 4 por NOME exato e recria discipleships_select (a
--     tenant_select removida deixaria a tabela sem leitura, repetindo o bug (1)).
--
-- ESCOPO ESTRITO: apenas policies de pastoral_visits e discipleships, por nome.
--   NÃO altera a migration 20260429110548, seu bloco DO nem o array de tabelas;
--   NÃO toca nas outras 14 tabelas daquele loop (members, cells, events, ...).
--   O loop é um DO $$ de execução única — dropar policies por nome não o re-roda.
--
-- Padrão de leitura idêntico a sermon_outlines_select / pastoral_notes_select /
-- pastoral_appointments_select: user_belongs_to_church(church_id) OR is_super_admin().
--
-- Idempotente (DROP IF EXISTS antes de cada CREATE) por segurança, caso parte
-- já tenha sido aplicada por sincronização automática.

BEGIN;

-- ============================================================
-- (1) pastoral_visits: restaura a leitura (não havia SELECT)
-- ============================================================
DROP POLICY IF EXISTS pastoral_visits_select ON public.pastoral_visits;
CREATE POLICY pastoral_visits_select ON public.pastoral_visits
  FOR SELECT TO authenticated
  USING (public.user_belongs_to_church(church_id) OR public.is_super_admin());

-- ============================================================
-- (2) discipleships: remove as policies dinâmicas permissivas (_tenant_*)
--     e recria a SELECT
-- ============================================================
DROP POLICY IF EXISTS discipleships_tenant_select ON public.discipleships;
DROP POLICY IF EXISTS discipleships_tenant_insert ON public.discipleships;
DROP POLICY IF EXISTS discipleships_tenant_update ON public.discipleships;
DROP POLICY IF EXISTS discipleships_tenant_delete ON public.discipleships;

DROP POLICY IF EXISTS discipleships_select ON public.discipleships;
CREATE POLICY discipleships_select ON public.discipleships
  FOR SELECT TO authenticated
  USING (public.user_belongs_to_church(church_id) OR public.is_super_admin());

COMMIT;
