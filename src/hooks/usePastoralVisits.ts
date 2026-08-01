import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

export interface PastoralVisit {
  id: string;
  church_id: string;
  member_id: string | null;
  visitor_id: string | null;
  visit_date: string;
  reason: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  member?: { full_name: string } | null;
  visitor?: { full_name: string } | null;
}

export interface CreatePastoralVisitData {
  member_id?: string;
  visitor_id?: string;
  visit_date: string;
  reason?: string;
  notes?: string;
}

export function usePastoralVisits(churchId?: string) {
  const [visits, setVisits] = useState<PastoralVisit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  const fetchVisits = async () => {
    if (!churchId) return;
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("pastoral_visits")
        .select("*, member:members!pastoral_visits_member_id_fkey(full_name), visitor:members!pastoral_visits_visitor_id_fkey(full_name)")
        .eq("church_id", churchId)
        .order("visit_date", { ascending: false });
      if (error) throw error;
      setVisits((data as PastoralVisit[]) || []);
    } catch (error: any) {
      console.error("Error fetching pastoral visits:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const createVisit = async (data: CreatePastoralVisitData) => {
    if (!churchId) return { data: null, error: new Error("No church") };
    try {
      const { data: newItem, error } = await supabase
        .from("pastoral_visits")
        .insert([{ ...data, church_id: churchId, created_by: user?.id }])
        .select("*, member:members!pastoral_visits_member_id_fkey(full_name), visitor:members!pastoral_visits_visitor_id_fkey(full_name)")
        .single();
      if (error) throw error;
      setVisits(prev => [newItem as PastoralVisit, ...prev]);
      toast({ title: "Sucesso", description: "Visita registrada!" });
      return { data: newItem as PastoralVisit, error: null };
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return { data: null, error };
    }
  };

  const updateVisit = async (
    id: string,
    patch: Partial<Pick<PastoralVisit, "member_id" | "visitor_id" | "visit_date" | "reason" | "notes">>,
  ) => {
    try {
      const { data: updated, error } = await supabase
        .from("pastoral_visits")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*, member:members!pastoral_visits_member_id_fkey(full_name), visitor:members!pastoral_visits_visitor_id_fkey(full_name)")
        .single();
      if (error) throw error;
      setVisits(prev => prev.map(v => (v.id === id ? (updated as PastoralVisit) : v)));
      toast({ title: "Sucesso", description: "Visita atualizada!" });
      return { data: updated as PastoralVisit, error: null };
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return { data: null, error };
    }
  };

  const deleteVisit = async (id: string) => {
    try {
      const { error } = await supabase.from("pastoral_visits").delete().eq("id", id);
      if (error) throw error;
      setVisits(prev => prev.filter(v => v.id !== id));
      toast({ title: "Sucesso", description: "Visita removida!" });
      return { error: null };
    } catch (error: any) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return { error };
    }
  };

  useEffect(() => { fetchVisits(); }, [churchId]);

  return { visits, isLoading, createVisit, updateVisit, deleteVisit, fetchVisits };
}
