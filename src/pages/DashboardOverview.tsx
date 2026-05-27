import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichMitarbeiter, enrichOeffnungszeiten } from '@/lib/enrich';
import type { EnrichedMitarbeiter, EnrichedOeffnungszeiten } from '@/types/enriched';
import type { Filialen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FilialenDialog } from '@/components/dialogs/FilialenDialog';
import { MitarbeiterDialog } from '@/components/dialogs/MitarbeiterDialog';
import { OeffnungszeitenDialog } from '@/components/dialogs/OeffnungszeitenDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconBuildingStore, IconUsers, IconClock, IconPlus,
  IconPencil, IconTrash, IconMapPin, IconPhone, IconMail,
  IconChevronRight, IconCalendar,
} from '@tabler/icons-react';

const APPGROUP_ID = '6a167dc6132d3daf8d48ef6b';
const REPAIR_ENDPOINT = '/claude/build/repair';

const WEEKDAY_ORDER = ['montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag', 'sonntag', 'feiertag'];

function statusColor(key?: string) {
  if (key === 'aktiv') return 'bg-emerald-100 text-emerald-700';
  if (key === 'inaktiv') return 'bg-red-100 text-red-700';
  return 'bg-amber-100 text-amber-700';
}

export default function DashboardOverview() {
  const {
    filialen, mitarbeiter, oeffnungszeiten,
    filialenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedMitarbeiter = enrichMitarbeiter(mitarbeiter, { filialenMap });
  const enrichedOeffnungszeiten = enrichOeffnungszeiten(oeffnungszeiten, { filialenMap });

  const [selectedFiliale, setSelectedFiliale] = useState<Filialen | null>(null);

  // Filiale dialog
  const [filialeDialogOpen, setFilialeDialogOpen] = useState(false);
  const [editingFiliale, setEditingFiliale] = useState<Filialen | null>(null);
  const [deleteFiliale, setDeleteFiliale] = useState<Filialen | null>(null);

  // Mitarbeiter dialog
  const [maDialogOpen, setMaDialogOpen] = useState(false);
  const [editingMa, setEditingMa] = useState<EnrichedMitarbeiter | null>(null);
  const [deleteMa, setDeleteMa] = useState<EnrichedMitarbeiter | null>(null);

  // Öffnungszeiten dialog
  const [ozDialogOpen, setOzDialogOpen] = useState(false);
  const [editingOz, setEditingOz] = useState<EnrichedOeffnungszeiten | null>(null);
  const [deleteOz, setDeleteOz] = useState<EnrichedOeffnungszeiten | null>(null);

  const filialeMitarbeiter = useMemo(() => {
    if (!selectedFiliale) return [] as EnrichedMitarbeiter[];
    return enrichedMitarbeiter.filter(m => {
      const id = extractRecordId(m.fields.filiale);
      return id === selectedFiliale.record_id;
    });
  }, [enrichedMitarbeiter, selectedFiliale]);

  const filialeOeffnungszeiten = useMemo(() => {
    if (!selectedFiliale) return [] as EnrichedOeffnungszeiten[];
    return enrichedOeffnungszeiten
      .filter(o => {
        const id = extractRecordId(o.fields.filiale);
        return id === selectedFiliale.record_id;
      })
      .sort((a, b) => {
        const ai = WEEKDAY_ORDER.indexOf(a.fields.wochentag?.key ?? '');
        const bi = WEEKDAY_ORDER.indexOf(b.fields.wochentag?.key ?? '');
        return ai - bi;
      });
  }, [enrichedOeffnungszeiten, selectedFiliale]);

  const aktiveCount = useMemo(() => filialen.filter(f => f.fields.status?.key === 'aktiv').length, [filialen]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteFiliale = async () => {
    if (!deleteFiliale) return;
    await LivingAppsService.deleteFilialenEntry(deleteFiliale.record_id);
    if (selectedFiliale?.record_id === deleteFiliale.record_id) setSelectedFiliale(null);
    setDeleteFiliale(null);
    fetchAll();
  };

  const handleDeleteMa = async () => {
    if (!deleteMa) return;
    await LivingAppsService.deleteMitarbeiterEntry(deleteMa.record_id);
    setDeleteMa(null);
    fetchAll();
  };

  const handleDeleteOz = async () => {
    if (!deleteOz) return;
    await LivingAppsService.deleteOeffnungszeitenEntry(deleteOz.record_id);
    setDeleteOz(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard
          title="Filialen gesamt"
          value={String(filialen.length)}
          description={`${aktiveCount} aktiv`}
          icon={<IconBuildingStore size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mitarbeiter"
          value={String(mitarbeiter.length)}
          description="Insgesamt"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Öffnungszeiten"
          value={String(oeffnungszeiten.length)}
          description="Einträge gesamt"
          icon={<IconClock size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Master-Detail */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* ---- Filialliste (Master) ---- */}
        <div className="w-full lg:w-80 shrink-0 rounded-2xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="font-semibold text-sm text-foreground">Filialen</h2>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs gap-1"
              onClick={() => { setEditingFiliale(null); setFilialeDialogOpen(true); }}
            >
              <IconPlus size={13} className="shrink-0" />
              Neu
            </Button>
          </div>

          {filialen.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-center px-4">
              <IconBuildingStore size={32} className="text-muted-foreground" stroke={1.5} />
              <p className="text-sm text-muted-foreground">Noch keine Filialen</p>
              <Button size="sm" variant="outline" onClick={() => { setEditingFiliale(null); setFilialeDialogOpen(true); }}>
                <IconPlus size={13} className="mr-1" />Filiale anlegen
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border max-h-[520px] overflow-y-auto">
              {filialen.map(f => (
                <li
                  key={f.record_id}
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-accent/50 transition-colors ${selectedFiliale?.record_id === f.record_id ? 'bg-accent' : ''}`}
                  onClick={() => setSelectedFiliale(prev => prev?.record_id === f.record_id ? null : f)}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-sm truncate">{f.fields.name || 'Unbenannte Filiale'}</span>
                      {f.fields.status && (
                        <span className={`shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusColor(f.fields.status.key)}`}>
                          {f.fields.status.label}
                        </span>
                      )}
                    </div>
                    {(f.fields.strasse || f.fields.stadt) && (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {[f.fields.strasse, f.fields.hausnummer, f.fields.stadt].filter(Boolean).join(' ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      className="p-1.5 rounded-lg hover:bg-background transition-colors text-muted-foreground hover:text-foreground"
                      onClick={e => { e.stopPropagation(); setEditingFiliale(f); setFilialeDialogOpen(true); }}
                      title="Bearbeiten"
                    >
                      <IconPencil size={13} />
                    </button>
                    <button
                      className="p-1.5 rounded-lg hover:bg-background transition-colors text-muted-foreground hover:text-destructive"
                      onClick={e => { e.stopPropagation(); setDeleteFiliale(f); }}
                      title="Löschen"
                    >
                      <IconTrash size={13} />
                    </button>
                    <IconChevronRight size={14} className={`text-muted-foreground transition-transform ${selectedFiliale?.record_id === f.record_id ? 'rotate-90' : ''}`} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ---- Detail Panel ---- */}
        {selectedFiliale ? (
          <div className="flex-1 min-w-0 space-y-4">
            {/* Filiale Header */}
            <div className="rounded-2xl border border-border bg-card px-5 py-4">
              <div className="flex flex-wrap items-start gap-3 justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold text-lg text-foreground">{selectedFiliale.fields.name || 'Filiale'}</h2>
                    {selectedFiliale.fields.status && (
                      <Badge className={`${statusColor(selectedFiliale.fields.status.key)} border-0 text-xs`}>
                        {selectedFiliale.fields.status.label}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 mt-2">
                    {(selectedFiliale.fields.strasse || selectedFiliale.fields.stadt) && (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <IconMapPin size={13} className="shrink-0" />
                        <span className="truncate">{[selectedFiliale.fields.strasse, selectedFiliale.fields.hausnummer, selectedFiliale.fields.postleitzahl, selectedFiliale.fields.stadt].filter(Boolean).join(' ')}</span>
                      </span>
                    )}
                    {selectedFiliale.fields.telefon && (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <IconPhone size={13} className="shrink-0" />
                        <span>{selectedFiliale.fields.telefon}</span>
                      </span>
                    )}
                    {selectedFiliale.fields.email && (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <IconMail size={13} className="shrink-0" />
                        <span className="truncate">{selectedFiliale.fields.email}</span>
                      </span>
                    )}
                    {selectedFiliale.fields.eroefffnungsdatum && (
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <IconCalendar size={13} className="shrink-0" />
                        <span>Eröffnet {formatDate(selectedFiliale.fields.eroefffnungsdatum)}</span>
                      </span>
                    )}
                  </div>
                  {(selectedFiliale.fields.manager_vorname || selectedFiliale.fields.manager_nachname) && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Filialleitung: <span className="text-foreground font-medium">{[selectedFiliale.fields.manager_vorname, selectedFiliale.fields.manager_nachname].filter(Boolean).join(' ')}</span>
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  onClick={() => { setEditingFiliale(selectedFiliale); setFilialeDialogOpen(true); }}
                >
                  <IconPencil size={13} className="mr-1 shrink-0" />
                  Bearbeiten
                </Button>
              </div>
            </div>

            {/* Mitarbeiter & Öffnungszeiten side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mitarbeiter */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <h3 className="font-semibold text-sm flex items-center gap-1.5">
                    <IconUsers size={14} className="text-muted-foreground shrink-0" />
                    Mitarbeiter
                    <span className="text-xs text-muted-foreground font-normal">({filialeMitarbeiter.length})</span>
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs gap-1"
                    onClick={() => {
                      setEditingMa(null);
                      setMaDialogOpen(true);
                    }}
                  >
                    <IconPlus size={13} className="shrink-0" />
                    Neu
                  </Button>
                </div>
                {filialeMitarbeiter.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-2 text-center px-4">
                    <IconUsers size={28} className="text-muted-foreground" stroke={1.5} />
                    <p className="text-xs text-muted-foreground">Keine Mitarbeiter</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border max-h-64 overflow-y-auto">
                    {filialeMitarbeiter.map(m => (
                      <li key={m.record_id} className="flex items-center gap-3 px-4 py-2.5">
                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0 uppercase">
                          {(m.fields.vorname?.[0] ?? '') + (m.fields.nachname?.[0] ?? '')}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">{[m.fields.vorname, m.fields.nachname].filter(Boolean).join(' ') || '—'}</p>
                          <p className="text-xs text-muted-foreground truncate">{m.fields.position?.label ?? ''}{m.fields.beschaeftigungsart ? ` · ${m.fields.beschaeftigungsart.label}` : ''}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            onClick={() => { setEditingMa(m); setMaDialogOpen(true); }}
                            title="Bearbeiten"
                          >
                            <IconPencil size={13} />
                          </button>
                          <button
                            className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteMa(m)}
                            title="Löschen"
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Öffnungszeiten */}
              <div className="rounded-2xl border border-border bg-card overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <h3 className="font-semibold text-sm flex items-center gap-1.5">
                    <IconClock size={14} className="text-muted-foreground shrink-0" />
                    Öffnungszeiten
                    <span className="text-xs text-muted-foreground font-normal">({filialeOeffnungszeiten.length})</span>
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs gap-1"
                    onClick={() => {
                      setEditingOz(null);
                      setOzDialogOpen(true);
                    }}
                  >
                    <IconPlus size={13} className="shrink-0" />
                    Neu
                  </Button>
                </div>
                {filialeOeffnungszeiten.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-2 text-center px-4">
                    <IconClock size={28} className="text-muted-foreground" stroke={1.5} />
                    <p className="text-xs text-muted-foreground">Keine Öffnungszeiten</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-border max-h-64 overflow-y-auto">
                    {filialeOeffnungszeiten.map(o => (
                      <li key={o.record_id} className="flex items-center gap-3 px-4 py-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium">{o.fields.wochentag?.label ?? '—'}</span>
                            {o.fields.geschlossen ? (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-red-100 text-red-700">Geschlossen</span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {o.fields.oeffnungszeit && o.fields.schliesszeit
                                  ? `${o.fields.oeffnungszeit} – ${o.fields.schliesszeit}`
                                  : o.fields.oeffnungszeit || o.fields.schliesszeit || ''}
                              </span>
                            )}
                          </div>
                          {o.fields.sonderregelung && (
                            <p className="text-xs text-muted-foreground truncate mt-0.5">{o.fields.sonderregelung}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            onClick={() => { setEditingOz(o); setOzDialogOpen(true); }}
                            title="Bearbeiten"
                          >
                            <IconPencil size={13} />
                          </button>
                          <button
                            className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-destructive"
                            onClick={() => setDeleteOz(o)}
                            title="Löschen"
                          >
                            <IconTrash size={13} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-w-0 rounded-2xl border border-dashed border-border bg-card/50 flex flex-col items-center justify-center py-16 gap-3 text-center px-6">
            <IconBuildingStore size={40} className="text-muted-foreground" stroke={1.5} />
            <div>
              <p className="font-medium text-foreground">Filiale auswählen</p>
              <p className="text-sm text-muted-foreground mt-1">Wähle links eine Filiale aus, um Mitarbeiter und Öffnungszeiten zu sehen.</p>
            </div>
          </div>
        )}
      </div>

      {/* ---- Dialogs ---- */}
      <FilialenDialog
        open={filialeDialogOpen}
        onClose={() => { setFilialeDialogOpen(false); setEditingFiliale(null); }}
        onSubmit={async (fields) => {
          if (editingFiliale) {
            await LivingAppsService.updateFilialenEntry(editingFiliale.record_id, fields);
          } else {
            await LivingAppsService.createFilialenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editingFiliale?.fields}
        recordId={editingFiliale?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Filialen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Filialen']}
      />

      <MitarbeiterDialog
        open={maDialogOpen}
        onClose={() => { setMaDialogOpen(false); setEditingMa(null); }}
        onSubmit={async (fields) => {
          if (editingMa) {
            await LivingAppsService.updateMitarbeiterEntry(editingMa.record_id, fields);
          } else {
            const filialUrl = selectedFiliale
              ? createRecordUrl(APP_IDS.FILIALEN, selectedFiliale.record_id)
              : undefined;
            await LivingAppsService.createMitarbeiterEntry({ ...fields, filiale: filialUrl });
          }
          fetchAll();
        }}
        defaultValues={editingMa
          ? editingMa.fields
          : selectedFiliale
            ? { filiale: createRecordUrl(APP_IDS.FILIALEN, selectedFiliale.record_id) }
            : undefined
        }
        recordId={editingMa?.record_id}
        filialenList={filialen}
        enablePhotoScan={AI_PHOTO_SCAN['Mitarbeiter']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Mitarbeiter']}
      />

      <OeffnungszeitenDialog
        open={ozDialogOpen}
        onClose={() => { setOzDialogOpen(false); setEditingOz(null); }}
        onSubmit={async (fields) => {
          if (editingOz) {
            await LivingAppsService.updateOeffnungszeitenEntry(editingOz.record_id, fields);
          } else {
            const filialUrl = selectedFiliale
              ? createRecordUrl(APP_IDS.FILIALEN, selectedFiliale.record_id)
              : undefined;
            await LivingAppsService.createOeffnungszeitenEntry({ ...fields, filiale: filialUrl });
          }
          fetchAll();
        }}
        defaultValues={editingOz
          ? editingOz.fields
          : selectedFiliale
            ? { filiale: createRecordUrl(APP_IDS.FILIALEN, selectedFiliale.record_id) }
            : undefined
        }
        recordId={editingOz?.record_id}
        filialenList={filialen}
        enablePhotoScan={AI_PHOTO_SCAN['Oeffnungszeiten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Oeffnungszeiten']}
      />

      <ConfirmDialog
        open={!!deleteFiliale}
        title="Filiale löschen"
        description={`Soll „${deleteFiliale?.fields.name || 'diese Filiale'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteFiliale}
        onClose={() => setDeleteFiliale(null)}
      />

      <ConfirmDialog
        open={!!deleteMa}
        title="Mitarbeiter löschen"
        description={`Soll „${[deleteMa?.fields.vorname, deleteMa?.fields.nachname].filter(Boolean).join(' ') || 'dieser Mitarbeiter'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteMa}
        onClose={() => setDeleteMa(null)}
      />

      <ConfirmDialog
        open={!!deleteOz}
        title="Öffnungszeit löschen"
        description={`Soll der Eintrag für „${deleteOz?.fields.wochentag?.label || 'diesen Tag'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteOz}
        onClose={() => setDeleteOz(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <Skeleton className="w-full lg:w-80 h-64 rounded-2xl shrink-0" />
        <Skeleton className="flex-1 h-64 rounded-2xl" />
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte lade die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktiere den Support.</p>}
    </div>
  );
}
