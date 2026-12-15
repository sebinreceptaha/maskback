import { useEffect, useRef, useState } from 'react'
import type { Span } from '../core/types'
import type { ModelName, ScanRequest, WorkerMessage } from '../worker/protocol'

interface Result {
  text: string
  careful: boolean
  spans: Span[]
  failed: ModelName[]
}

export type Level = 'kesin' | 'dengeli' | 'genis'

// 'kesin' uses the rules only: the worker (and its models) is never asked.
export function useNer(text: string, level: Level) {
  const careful = level === 'genis'
  const off = level === 'kesin'
  const worker = useRef<Worker | null>(null)
  const sent = useRef({ id: 0, text: '', careful: false })
  const [result, setResult] = useState<Result | null>(null)
  const [progress, setProgress] = useState<{ model: ModelName; percent: number } | null>(null)
  const [crashed, setCrashed] = useState(false)

  useEffect(() => {
    const w = new Worker(new URL('../worker/ner.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === 'progress') setProgress(data.percent < 100 ? data : null)
      else if (data.id === sent.current.id) {
        setProgress(null)
        setResult({ ...sent.current, spans: data.spans, failed: data.failed })
      }
    }
    w.onerror = () => setCrashed(true)
    worker.current = w
    return () => w.terminate()
  }, [])

  useEffect(() => {
    if (off || !text.trim()) return
    const timer = setTimeout(() => {
      sent.current = { id: sent.current.id + 1, text, careful }
      worker.current?.postMessage(sent.current satisfies ScanRequest)
    }, 400)
    return () => clearTimeout(timer)
  }, [text, careful, off])

  // Offsets are only valid for the exact text that was scanned.
  const current = result?.text === text && result.careful === careful ? result : null
  return {
    spans: off ? [] : (current?.spans ?? []),
    failed: off ? [] : crashed ? (['small'] as ModelName[]) : (current?.failed ?? []),
    scanning: !off && !crashed && !!text.trim() && !current,
    progress,
  }
}
