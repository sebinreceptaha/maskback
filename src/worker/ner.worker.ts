import { env, pipeline } from '@huggingface/transformers'
import { createRedactor } from '@newmean-ai/pii'
import ortMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url'
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'
import type { EntityType, Span } from '../core/types'
import { align, type Token } from '../ner/align'
import { chunk } from '../ner/chunk'
import type { ModelName, ScanRequest, WorkerMessage } from './protocol'

// Transformers.js would otherwise load the runtime from a CDN; serve it with the app.
env.backends.onnx.wasm!.wasmPaths = { mjs: ortMjs, wasm: ortWasm }
env.allowLocalModels = false

const BERT = 'akdeniz27/bert-base-turkish-cased-ner-quantized'
const BERT_REVISION = 'fb6a421c9d97b3370d19e84cad3af4cfcbda5274'

// LOC from BERT is ignored: it marks bare city names and leaves house numbers visible.
const TYPES: Record<string, EntityType> = { PERSON: 'KISI', PERSON_L2: 'KISI', PER: 'KISI', ORG: 'KURUM', ADDRESS: 'ADRES' }

const send = (message: WorkerMessage) => self.postMessage(message)

type Detect = (text: string) => Promise<{ start: number; end: number; tag: string }[]>

async function loadSmall(): Promise<Detect> {
  const redactor = await createRedactor({
    size: 'large',
    onProgress: (p) => send({ type: 'progress', model: 'small', percent: (100 * p.loaded) / p.total }),
  })
  return async (text) => (await redactor.detect(text)).map((s) => ({ start: s.start, end: s.end, tag: s.label }))
}

async function loadCareful(): Promise<Detect> {
  const run = await pipeline('token-classification', BERT, {
    dtype: 'q8',
    subfolder: '',
    revision: BERT_REVISION,
    progress_callback: (p) => {
      if (p.status === 'progress' && p.file.endsWith('.onnx')) send({ type: 'progress', model: 'careful', percent: p.progress })
    },
  })
  return async (text) => {
    const found = []
    for (const part of chunk(text)) {
      const tokens = (await run(part.text, { ignore_labels: [] })) as Token[]
      for (const e of align(part.text, tokens)) found.push({ ...e, start: e.start + part.offset, end: e.end + part.offset })
    }
    return found
  }
}

const loaders: Record<ModelName, () => Promise<Detect>> = { small: loadSmall, careful: loadCareful }
const loaded: Partial<Record<ModelName, Promise<Detect>>> = {}

async function scan({ id, text, careful }: ScanRequest) {
  const spans: Span[] = []
  const failed: ModelName[] = []
  for (const model of careful ? (['small', 'careful'] as const) : (['small'] as const)) {
    try {
      const detect = await (loaded[model] ??= loaders[model]())
      for (const { start, end, tag } of await detect(text)) {
        const type = TYPES[tag]
        if (type) spans.push({ start, end, type, value: text.slice(start, end), source: 'ner' })
      }
    } catch (error) {
      console.error(error)
      delete loaded[model]
      failed.push(model)
    }
  }
  send({ type: 'result', id, spans, failed })
}

// Only the newest text matters; older requests that are still waiting are dropped.
let waiting: ScanRequest | null = null
let busy = false

self.onmessage = async (event: MessageEvent<ScanRequest>) => {
  waiting = event.data
  if (busy) return
  busy = true
  while (waiting) {
    const request: ScanRequest = waiting
    waiting = null
    await scan(request)
  }
  busy = false
}
