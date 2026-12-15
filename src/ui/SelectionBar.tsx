import { useState } from 'react'
import type { EntityType } from '../core/types'
import { TypeSelect } from './TypeSelect'

export function SelectionBar({ selected, onAdd }: { selected: string; onAdd: (type: EntityType) => void }) {
  const [type, setType] = useState<EntityType>('KISI')
  if (!selected) return null
  const short = selected.length > 40 ? selected.slice(0, 40) + '...' : selected
  return (
    <div className="selection" role="group" aria-label="Seçimi maskele">
      <span className="hint">
        Seçili: <b>&quot;{short}&quot;</b>
      </span>
      <TypeSelect value={type} onChange={setType} />
      <button className="primary" onClick={() => onAdd(type)}>
        Maskele
      </button>
    </div>
  )
}
