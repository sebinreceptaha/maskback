import { Fragment, useMemo } from 'react'
import { preview } from '../core/preview'
import { TYPE_LABELS, type Span } from '../core/types'

interface Props {
  text: string
  spans: Span[]
  off: Set<string>
  onToggle: (key: string) => void
}

export function Preview({ text, spans, off, onToggle }: Props) {
  const parts = useMemo(() => preview(text, spans, off), [text, spans, off])
  if (!spans.length) return null
  return (
    <div className="preview" aria-label="Önizleme">
      {parts.map((p, i) =>
        p.state ? (
          <mark
            key={i}
            className={`t-${p.type} ${p.state}`}
            title={`${TYPE_LABELS[p.type!]}: tıklayınca ${p.state === 'off' ? 'maskele' : 'maskelemeyi kapat'}`}
            onClick={() => onToggle(p.key!)}
          >
            {p.text}
          </mark>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </div>
  )
}
