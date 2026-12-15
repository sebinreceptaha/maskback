export const ENTITY_TYPES = [
  'KISI',
  'KURUM',
  'ADRES',
  'TCKN',
  'VKN',
  'IBAN',
  'KART',
  'EPOSTA',
  'TELEFON',
  'PLAKA',
  'DOGUM',
  'NUMARA',
  'ANAHTAR',
] as const

export type EntityType = (typeof ENTITY_TYPES)[number]
export type Source = 'manual' | 'rule' | 'ner'

export interface Span {
  start: number
  end: number
  type: EntityType
  value: string
  source: Source
}

export type Vault = Record<string, string>

// Shown in the interface; the tokens in masked text stay ASCII so LLMs are less likely to alter them.
export const TYPE_LABELS: Record<EntityType, string> = {
  KISI: 'KİŞİ',
  KURUM: 'KURUM',
  ADRES: 'ADRES',
  TCKN: 'TCKN',
  VKN: 'VKN',
  IBAN: 'IBAN',
  KART: 'KART',
  EPOSTA: 'E-POSTA',
  TELEFON: 'TELEFON',
  PLAKA: 'PLAKA',
  DOGUM: 'DOĞUM TARİHİ',
  NUMARA: 'NUMARA',
  ANAHTAR: 'ANAHTAR',
}
