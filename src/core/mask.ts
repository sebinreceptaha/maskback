import { ENTITY_TYPES, type Source, type Span, type Vault } from './types'

const PRIORITY: Record<Source, number> = { manual: 0, rule: 1, ner: 2 }

// Parts of `span` outside the kept spans, without the punctuation left at their edges.
function remainders(span: Span, kept: Span[]): Span[] {
  const parts: Span[] = []
  let from = span.start
  const push = (to: number) => {
    const raw = span.value.slice(from - span.start, to - span.start)
    const value = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    if (!value) return
    const start = from + raw.indexOf(value)
    parts.push({ ...span, start, end: start + value.length, value })
  }
  for (const k of [...kept].sort((a, b) => a.start - b.start)) {
    if (k.end <= from || k.start >= span.end) continue
    if (k.start > from) push(k.start)
    from = k.end
  }
  if (from === span.start) return [span]
  if (from < span.end) push(span.end)
  return parts
}

// A lower ranked span never wins an overlap, but what it covers beyond the winner stays masked.
export function mergeSpans(spans: Span[]): Span[] {
  const ranked = [...spans].sort(
    (a, b) => PRIORITY[a.source] - PRIORITY[b.source] || b.end - b.start - (a.end - a.start) || a.start - b.start,
  )
  const kept: Span[] = []
  for (const s of ranked) kept.push(...remainders(s, kept))
  return kept.sort((a, b) => a.start - b.start)
}

export const normalize = (value: string) => value.trim().replace(/\s+/g, ' ')

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function occurrences(text: string, span: Span): Span[] {
  const body = normalize(span.value).split(' ').map(escape).join('\\s+')
  const before = /^[\p{L}\p{N}]/u.test(span.value.trim()) ? '(?<![\\p{L}\\p{N}])' : ''
  const after = /[\p{L}\p{N}]$/u.test(span.value.trim()) ? '(?![\\p{L}\\p{N}])' : ''
  return [...text.matchAll(new RegExp(before + body + after, 'gu'))].map((m) => ({
    ...span,
    start: m.index,
    end: m.index + m[0].length,
    value: m[0],
  }))
}

// Every occurrence of each value, with overlaps resolved.
export function allSpans(text: string, spans: Span[]): Span[] {
  // The parts of a detected full name are masked too where they stand alone ("Yılmaz" after "Ahmet Yılmaz").
  const parts = spans
    .filter((s) => s.type === 'KISI' && normalize(s.value).includes(' '))
    .flatMap((s) => normalize(s.value).split(' ').filter((w) => w.length >= 3 && /^\p{L}+$/u.test(w)).map((w) => ({ ...s, value: w })))
  const wanted = [...spans, ...parts].filter((s) => normalize(s.value))
  return mergeSpans([...spans, ...wanted.flatMap((s) => occurrences(text, s))])
}

const lower = (s: string) => s.toLocaleLowerCase('tr')

// A first name or surname alone points to the one full name that contains it; if two full names
// contain it, it could be either person and keeps its own token.
function personAliases(all: Span[]): { aliases: Map<string, string>; names: Map<string, string> } {
  const names = new Map<string, string>()
  for (const s of all) if (s.type === 'KISI' && !names.has(normalize(s.value))) names.set(normalize(s.value), s.value)
  const full = [...names.keys()].filter((k) => k.includes(' '))
  const aliases = new Map<string, string>()
  for (const key of names.keys()) {
    if (key.includes(' ') || key.length < 3) continue
    const owners = full.filter((f) => f.split(' ').some((w) => lower(w) === lower(key)))
    if (owners.length === 1) aliases.set(key, owners[0])
  }
  return { aliases, names }
}

export function mask(text: string, spans: Span[]): { masked: string; vault: Vault } {
  return applyMask(text, allSpans(text, spans))
}

// `all`: final, non-overlapping spans in text order (see allSpans), minus the ones the user switched off.
export function applyMask(text: string, all: Span[]): { masked: string; vault: Vault } {
  const { aliases, names } = personAliases(all)
  const vault: Vault = {}
  const tokens = new Map<string, string>()
  const counts: Record<string, number> = {}
  let masked = ''
  let last = 0
  for (const s of all) {
    const own = normalize(s.value)
    const key = s.type === 'KISI' ? (aliases.get(own) ?? own) : own
    let token = tokens.get(key)
    if (!token) {
      do {
        counts[s.type] = (counts[s.type] ?? 0) + 1
        token = `[${s.type}_${counts[s.type]}]`
      } while (text.includes(token))
      tokens.set(key, token)
      vault[token] = s.type === 'KISI' ? (names.get(key) ?? s.value) : s.value
    }
    masked += text.slice(last, s.start) + token
    last = s.end
  }
  return { masked: masked + text.slice(last), vault }
}

// LLMs may rewrite [KISI_1] as [Kişi 1] or KISI\_1. Without brackets the underscore is required.
const TOKEN = /\\?\[\s*(\p{L}+)(?:\\?_|[ -])?(\d+)\s*\\?\]|(?<![\p{L}\p{N}_])(\p{L}+)\\?_(\d+)(?!\p{N})/gu

const fold = (s: string) =>
  s
    .replace(/[İı]/g, 'i')
    .replace(/[Şş]/g, 's')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .toUpperCase()

// `token` is set on parts that were a token in the reply; `known` tells whether the vault had it.
export interface RestoredPart {
  text: string
  token?: string
  known?: boolean
}

export function restore(reply: string, vault: Vault): { text: string; unknownTokens: string[]; parts: RestoredPart[] } {
  const unknown = new Set<string>()
  const parts: RestoredPart[] = []
  let last = 0
  for (const m of reply.matchAll(TOKEN)) {
    const type = fold(m[1] ?? m[3])
    if (!(ENTITY_TYPES as readonly string[]).includes(type)) continue
    const token = `[${type}_${Number(m[2] ?? m[4])}]`
    const known = Object.hasOwn(vault, token)
    if (!known) unknown.add(token)
    if (m.index > last) parts.push({ text: reply.slice(last, m.index) })
    parts.push({ text: known ? vault[token] : m[0], token, known })
    last = m.index + m[0].length
  }
  if (last < reply.length) parts.push({ text: reply.slice(last) })
  return { text: parts.map((p) => p.text).join(''), unknownTokens: [...unknown], parts }
}
