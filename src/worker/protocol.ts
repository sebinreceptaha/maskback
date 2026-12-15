import type { Span } from '../core/types'

export interface ScanRequest {
  id: number
  text: string
  careful: boolean
}

export type ModelName = 'small' | 'careful'

export type WorkerMessage =
  | { type: 'progress'; model: ModelName; percent: number }
  | { type: 'result'; id: number; spans: Span[]; failed: ModelName[] }
