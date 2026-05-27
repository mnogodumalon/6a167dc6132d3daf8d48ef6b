// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Filialen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    strasse?: string;
    name?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    standort?: GeoLocation; // { lat, long, info }
    telefon?: string;
    email?: string;
    webseite?: string;
    manager_vorname?: string;
    manager_nachname?: string;
    status?: LookupValue;
    eroefffnungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    notizen?: string;
  };
}

export interface Mitarbeiter {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    telefon_ma?: string;
    email_ma?: string;
    position?: LookupValue;
    beschaeftigungsart?: LookupValue;
    eintrittsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    austrittsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    filiale?: string; // applookup -> URL zu 'Filialen' Record
    notizen_ma?: string;
  };
}

export interface Oeffnungszeiten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    filiale?: string; // applookup -> URL zu 'Filialen' Record
    wochentag?: LookupValue;
    oeffnungszeit?: string;
    schliesszeit?: string;
    geschlossen?: boolean;
    sonderregelung?: string;
  };
}

export const APP_IDS = {
  FILIALEN: '6a167daa67eee9fc8b5ab214',
  MITARBEITER: '6a167daebcf278e8725b4811',
  OEFFNUNGSZEITEN: '6a167daf9b23f828f782c121',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'filialen': {
    status: [{ key: "aktiv", label: "Aktiv" }, { key: "inaktiv", label: "Inaktiv" }, { key: "in_planung", label: "In Planung" }],
  },
  'mitarbeiter': {
    position: [{ key: "servicekraft", label: "Servicekraft" }, { key: "schichtleitung", label: "Schichtleitung" }, { key: "filialleitung", label: "Filialleitung" }, { key: "kuechenhilfe", label: "Küchenhilfe" }, { key: "reinigungskraft", label: "Reinigungskraft" }, { key: "auszubildende_r", label: "Auszubildende/r" }, { key: "barista", label: "Barista" }],
    beschaeftigungsart: [{ key: "vollzeit", label: "Vollzeit" }, { key: "teilzeit", label: "Teilzeit" }, { key: "minijob", label: "Minijob" }, { key: "praktikum", label: "Praktikum" }],
  },
  'oeffnungszeiten': {
    wochentag: [{ key: "montag", label: "Montag" }, { key: "dienstag", label: "Dienstag" }, { key: "mittwoch", label: "Mittwoch" }, { key: "donnerstag", label: "Donnerstag" }, { key: "freitag", label: "Freitag" }, { key: "samstag", label: "Samstag" }, { key: "sonntag", label: "Sonntag" }, { key: "feiertag", label: "Feiertag" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'filialen': {
    'strasse': 'string/text',
    'name': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'standort': 'geo',
    'telefon': 'string/tel',
    'email': 'string/email',
    'webseite': 'string/url',
    'manager_vorname': 'string/text',
    'manager_nachname': 'string/text',
    'status': 'lookup/radio',
    'eroefffnungsdatum': 'date/date',
    'notizen': 'string/textarea',
  },
  'mitarbeiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'telefon_ma': 'string/tel',
    'email_ma': 'string/email',
    'position': 'lookup/select',
    'beschaeftigungsart': 'lookup/radio',
    'eintrittsdatum': 'date/date',
    'austrittsdatum': 'date/date',
    'filiale': 'applookup/select',
    'notizen_ma': 'string/textarea',
  },
  'oeffnungszeiten': {
    'filiale': 'applookup/select',
    'wochentag': 'lookup/select',
    'oeffnungszeit': 'string/text',
    'schliesszeit': 'string/text',
    'geschlossen': 'bool',
    'sonderregelung': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateFilialen = StripLookup<Filialen['fields']>;
export type CreateMitarbeiter = StripLookup<Mitarbeiter['fields']>;
export type CreateOeffnungszeiten = StripLookup<Oeffnungszeiten['fields']>;