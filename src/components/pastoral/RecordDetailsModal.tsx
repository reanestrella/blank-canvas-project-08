import type { ReactNode } from "react";
import { Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";

export interface DetailField {
  label: string;
  value: ReactNode;
}

interface RecordDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fields: DetailField[];
  /** Só mostra o botão "Editar" quando canEdit && onEdit. */
  canEdit?: boolean;
  onEdit?: () => void;
}

const isEmpty = (v: ReactNode) => v === null || v === undefined || v === "";

/**
 * Modal genérico de detalhes (somente leitura), reutilizado nas abas da
 * Gestão Pastoral. Cada tela monta o array `fields`; o botão "Editar" só
 * aparece quando `canEdit && onEdit` (mesmo gating por-posse das linhas).
 */
export function RecordDetailsModal({
  open, onOpenChange, title, fields, canEdit, onEdit,
}: RecordDetailsModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {fields.map((f, i) => (
            <div key={i} className="grid grid-cols-3 gap-2">
              <span className="text-sm font-medium text-muted-foreground">{f.label}</span>
              <span className="col-span-2 text-sm whitespace-pre-wrap break-words">
                {isEmpty(f.value) ? "—" : f.value}
              </span>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
          {canEdit && onEdit && (
            <Button onClick={onEdit}><Edit2 className="w-4 h-4 mr-2" /> Editar</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
