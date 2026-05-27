import type { EnrichedMitarbeiter, EnrichedOeffnungszeiten } from '@/types/enriched';
import type { Filialen, Mitarbeiter, Oeffnungszeiten } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface MitarbeiterMaps {
  filialenMap: Map<string, Filialen>;
}

export function enrichMitarbeiter(
  mitarbeiter: Mitarbeiter[],
  maps: MitarbeiterMaps
): EnrichedMitarbeiter[] {
  return mitarbeiter.map(r => ({
    ...r,
    filialeName: resolveDisplay(r.fields.filiale, maps.filialenMap, 'strasse'),
  }));
}

interface OeffnungszeitenMaps {
  filialenMap: Map<string, Filialen>;
}

export function enrichOeffnungszeiten(
  oeffnungszeiten: Oeffnungszeiten[],
  maps: OeffnungszeitenMaps
): EnrichedOeffnungszeiten[] {
  return oeffnungszeiten.map(r => ({
    ...r,
    filialeName: resolveDisplay(r.fields.filiale, maps.filialenMap, 'strasse'),
  }));
}
