import type { Mitarbeiter, Oeffnungszeiten } from './app';

export type EnrichedMitarbeiter = Mitarbeiter & {
  filialeName: string;
};

export type EnrichedOeffnungszeiten = Oeffnungszeiten & {
  filialeName: string;
};
