export type Label = 'KISI' | 'KURUM' | 'ADRES'

export interface Range {
  start: number
  end: number
}

export interface Sample {
  text: string
  gold: (Range & { type: Label })[]
}

const LABELS: Record<string, Label> = { K: 'KISI', O: 'KURUM', A: 'ADRES' }

export function parse(marked: string): Sample {
  const gold: Sample['gold'] = []
  let text = ''
  let last = 0
  for (const m of marked.matchAll(/\{([KOA]):([^}]*)\}/g)) {
    text += marked.slice(last, m.index)
    gold.push({ start: text.length, end: text.length + m[2].length, type: LABELS[m[1]] })
    text += m[2]
    last = m.index + m[0].length
  }
  return { text: text + marked.slice(last), gold }
}

// For masking, what matters is which characters stay visible, so types are ignored in matching.
export function score(samples: Sample[], predictions: Range[][]) {
  const found: Record<Label, { full: number; total: number }> = {
    KISI: { full: 0, total: 0 },
    KURUM: { full: 0, total: 0 },
    ADRES: { full: 0, total: 0 },
  }
  let secret = 0
  let leaked = 0
  let plain = 0
  let overMasked = 0
  samples.forEach(({ text, gold }, i) => {
    const covered = (ranges: Range[], at: number) => ranges.some((r) => at >= r.start && at < r.end)
    const visible = (at: number) => /[\p{L}\p{N}]/u.test(text[at]) && !covered(predictions[i], at)
    for (const g of gold) {
      found[g.type].total++
      let missed = 0
      for (let at = g.start; at < g.end; at++) if (visible(at)) missed++
      if (!missed) found[g.type].full++
    }
    for (let at = 0; at < text.length; at++) {
      if (!/[\p{L}\p{N}]/u.test(text[at])) continue
      if (covered(gold, at)) {
        secret++
        if (!covered(predictions[i], at)) leaked++
      } else {
        plain++
        if (covered(predictions[i], at)) overMasked++
      }
    }
  })
  return { found, leakedRate: secret ? leaked / secret : 0, overMaskedRate: plain ? overMasked / plain : 0 }
}
