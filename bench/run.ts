// Usage: node bench/run.ts   (models must be in bench/models)
import { env, pipeline } from '@huggingface/transformers'
import { createRedactor } from '@newmean-ai/pii'
import { readFile } from 'node:fs/promises'
import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { align } from '../src/ner/align.ts'
import { SAMPLES } from './data.ts'
import { parse, score, type Range } from './score.ts'

const MODELS = fileURLToPath(new URL('./models/', import.meta.url))
env.localModelPath = MODELS
env.allowRemoteModels = false

const NER_TAGS = ['PER', 'PERSON', 'PERSON_L2', 'ORG', 'ADDRESS', 'LOC']
const samples = SAMPLES.map(parse)

async function transformers(id: string, subfolder: string) {
  const run = await pipeline('token-classification', id, { dtype: 'q8', subfolder })
  return async (text: string) => {
    const tokens = (await run(text, { ignore_labels: [] })) as { word: string; entity: string }[]
    return align(text, tokens).filter((e) => NER_TAGS.includes(e.tag))
  }
}

async function newmean() {
  const redactor = await createRedactor({
    size: 'large',
    modelUrl: 'http://local/',
    cache: false,
    fetch: async (url) => new Response(await readFile(MODELS + 'newmean-ai/pii-large/' + new URL(String(url)).pathname.slice(1))),
  })
  return async (text: string) => (await redactor.detect(text)).filter((s) => NER_TAGS.includes(s.label))
}

const MODEL_LIST: { name: string; file: string; load: () => Promise<(text: string) => Promise<Range[]>> }[] = [
  {
    name: 'ekremcet/tiny-pii-tr',
    file: 'ekremcet/tiny-pii-tr/onnx/model_quantized.onnx',
    load: () => transformers('ekremcet/tiny-pii-tr', 'onnx'),
  },
  { name: 'newmean-ai/pii-large', file: 'newmean-ai/pii-large/onnx/model_q4e.onnx', load: newmean },
  {
    name: 'akdeniz27/bert-base-turkish-cased-ner-quantized',
    file: 'akdeniz27/bert-base-turkish-cased-ner-quantized/model_quantized.onnx',
    load: () => transformers('akdeniz27/bert-base-turkish-cased-ner-quantized', ''),
  },
]

const percent = (n: number) => (n * 100).toFixed(1) + '%'
const rows = ['| Model | Boyut | Sızan | Fazla maskeleme | Kişi | Kurum | Adres | ms/cümle |', '|---|---|---|---|---|---|---|---|']
const details: string[] = []
const byModel = new Map<string, Range[][]>()

function row(name: string, predictions: Range[][], size: string, ms: string) {
  const r = score(samples, predictions)
  const full = (t: keyof typeof r.found) => `${r.found[t].full}/${r.found[t].total}`
  rows.push(`| ${name} | ${size} | ${percent(r.leakedRate)} | ${percent(r.overMaskedRate)} | ${full('KISI')} | ${full('KURUM')} | ${full('ADRES')} | ${ms} |`)
}

for (const model of MODEL_LIST) {
  const detect = await model.load()
  await detect(samples[0].text)
  const predictions: Range[][] = []
  const started = performance.now()
  for (const s of samples) predictions.push(await detect(s.text))
  const ms = (performance.now() - started) / samples.length
  byModel.set(model.name, predictions)
  row(model.name, predictions, (statSync(MODELS + model.file).size / 1e6).toFixed(0) + ' MB', ms.toFixed(1))
  details.push(`\n## ${model.name}`)
  samples.forEach(({ text }, i) => {
    let masked = text
    for (const p of [...predictions[i]].sort((a, b) => b.start - a.start)) masked = masked.slice(0, p.start) + '[###]' + masked.slice(p.end)
    details.push(masked)
  })
}

// Union of two models' findings. BERTurk's LOC is left out: it marks bare city names and misses house numbers.
const bert = byModel.get('akdeniz27/bert-base-turkish-cased-ner-quantized') as (Range & { tag: string })[][]
for (const [other, size] of [['ekremcet/tiny-pii-tr', '199 MB'], ['newmean-ai/pii-large', '200 MB']]) {
  const union = byModel.get(other)!.map((p, i) => [...p, ...bert[i].filter((e) => e.tag !== 'LOC')])
  row(`BERTurk (kişi, kurum) + ${other}`, union, size, '-')
}

console.log(rows.join('\n'))
console.log(details.join('\n'))
