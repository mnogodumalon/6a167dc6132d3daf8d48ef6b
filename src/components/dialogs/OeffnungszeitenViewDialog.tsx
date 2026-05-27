import type { Oeffnungszeiten, Filialen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { APP_IDS } from '@/types/app';
import { AttachmentsSection } from '@/components/AttachmentsSection';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface OeffnungszeitenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Oeffnungszeiten | null;
  onEdit: (record: Oeffnungszeiten) => void;
  filialenList: Filialen[];
}

export function OeffnungszeitenViewDialog({ open, onClose, record, onEdit, filialenList }: OeffnungszeitenViewDialogProps) {
  function getFilialenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return filialenList.find(r => r.record_id === id)?.fields.strasse ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Öffnungszeiten anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Filiale</Label>
            <p className="text-sm">{getFilialenDisplayName(record.fields.filiale)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Wochentag</Label>
            <Badge variant="secondary">{record.fields.wochentag?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Öffnungszeit</Label>
            <p className="text-sm">{record.fields.oeffnungszeit ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Schließzeit</Label>
            <p className="text-sm">{record.fields.schliesszeit ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">An diesem Tag geschlossen</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.geschlossen ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.geschlossen ? 'Ja' : 'Nein'}
            </span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Sonderregelung / Hinweis</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.sonderregelung ?? '—'}</p>
          </div>
          <div className="pt-2 border-t border-border">
            <AttachmentsSection appId={APP_IDS.OEFFNUNGSZEITEN} recordId={record.record_id} readOnly />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}