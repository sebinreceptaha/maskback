import type { EntityType, Span } from './types'

const digits = (s: string) => [...s.replace(/\D/g, '')].map(Number)

function isTckn(s: string): boolean {
  const d = digits(s)
  const odd = d[0] + d[2] + d[4] + d[6] + d[8]
  const even = d[1] + d[3] + d[5] + d[7]
  const d10 = (((odd * 7 - even) % 10) + 10) % 10
  const d11 = d.slice(0, 10).reduce((a, b) => a + b, 0) % 10
  return d[9] === d10 && d[10] === d11
}

function isIban(s: string): boolean {
  const iban = s.replace(/ /g, '')
  if (iban.length < 15 || iban.length > 34) return false
  let rest = 0
  for (const ch of iban.slice(4) + iban.slice(0, 4)) {
    for (const d of String(parseInt(ch, 36))) rest = (rest * 10 + Number(d)) % 97
  }
  return rest === 1
}

function isCard(s: string): boolean {
  const d = digits(s).reverse()
  const sum = d.reduce((a, n, i) => a + (i % 2 ? (n * 2 > 9 ? n * 2 - 9 : n * 2) : n), 0)
  return sum % 10 === 0 && d.some((n) => n !== 0)
}

// Turkish tax number: check digit over the first nine digits.
function isVkn(s: string): boolean {
  const d = digits(s)
  if (d.length !== 10) return false
  let sum = 0
  for (let i = 1; i <= 9; i++) {
    const c = (d[9 - i] + i) % 10
    if (c) sum += (c * 2 ** i) % 9 || 9
  }
  return (10 - (sum % 10)) % 10 === d[9]
}

// Plates have 1, 2 or 3 letters followed by 4-5, 3-4 or 2-3 digits.
function isPlate(s: string): boolean {
  const letters = s.replace(/[\d\s]/g, '').length
  const count = s.replace(/\D/g, '').length - 2
  return [[4, 5], [3, 4], [2, 3]][letters - 1]?.includes(count) ?? false
}

// The greedy match may swallow uppercase words after the IBAN. Only drop trailing groups without digits:
// dropping digit groups until mod 97 holds would accept mistyped IBANs by chance.
function trimIban(s: string): string | null {
  for (let v = s; ; v = v.slice(0, v.lastIndexOf(' '))) {
    if (isIban(v)) return v
    if (!v.includes(' ') || /\d/.test(v.slice(v.lastIndexOf(' ')))) return null
  }
}

const check = (ok: (s: string) => boolean) => (s: string) => (ok(s) ? s : null)

// A regex with the `d` flag marks only its first group as the value; the rest is context.
const RULES: { type: EntityType; re: RegExp; validate?: (s: string) => string | null }[] = [
  { type: 'TCKN', re: /(?<!\d)[1-9]\d{10}(?!\d)/g, validate: check(isTckn) },
  { type: 'IBAN', re: /(?<![A-Z0-9])[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}(?![A-Za-z0-9])/gi, validate: trimIban },
  { type: 'KART', re: /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g, validate: check(isCard) },
  { type: 'EPOSTA', re: /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.\p{L}{2,}/gu },
  {
    type: 'TELEFON',
    re: /(?<![\d+])(?:(?:\+90|0)[ -]?\(?[2-5]\d{2}\)?|\(?5\d{2}\)?)[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}(?!\d)/g,
  },
  {
    type: 'VKN',
    re: /(?:verg[iıİI]\s+(?:k[iıİI]ml[iıİI]k\s+)?(?:no|numaras[iıİI])|vkn)\s*[:.-]?\s*(\d{10})(?!\d)/giud,
    validate: check(isVkn),
  },
  {
    type: 'PLAKA',
    re: /(?<![\p{L}\d])(?:0[1-9]|[1-7]\d|8[01])\s?[A-PR-VYZ]{1,3}\s?\d{2,5}(?![\p{L}\d])/gu,
    validate: check(isPlate),
  },
  {
    type: 'DOGUM',
    re: /(?:doğum\s+tar[iıİI]h(?:[iıİI]|[iıİI]m)|doğum|d\.\s?t\.|dob|born)\s*[:.-]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+(?:ocak|şubat|mart|n[iıİI]san|may[iıİI]s|haz[iıİI]ran|temmuz|ağustos|eylül|ek[iıİI]m|kas[iıİI]m|aral[iıİI]k)\s+\d{4})/giud,
  },
  {
    type: 'NUMARA',
    re: /(?:hesap|abone|müşter[iıİI]|pol[iıİI]çe|sözleşme|pasaport|ehl[iıİI]yet|dosya)\s*(?:numaras[iıİI]|numaram|numara|no|nu)\.?\s*[:.-]?\s*((?:[a-z]{1,2})?\d[\d -]{3,20}\d|[a-z]{1,2}\d{5,12})/giud,
  },
  {
    type: 'ANAHTAR',
    re: /(?<![A-Za-z0-9_-])(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{22,}|AKIA[0-9A-Z]{16})/g,
  },
]

// Second pass with line ends as spaces catches values that PDF layout wrapped. Offsets stay the same.
export function detectRules(text: string): Span[] {
  const spans = new Map<string, Span>()
  for (const view of [text, text.replace(/\n/g, ' ')]) {
    for (const { type, re, validate } of RULES) {
      for (const m of view.matchAll(re)) {
        const [value, at] = m.indices ? [m[1], m.indices[1]![0]] : [m[0], m.index]
        const match = validate ? validate(value) : value
        if (!match) continue
        const start = at
        const end = start + match.length
        spans.set(`${type}:${start}:${end}`, { start, end, type, value: text.slice(start, end), source: 'rule' })
      }
    }
  }
  return [...spans.values()]
}
