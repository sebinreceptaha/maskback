import { useEffect, useRef, useState } from 'react'
import { ENTITY_TYPES, TYPE_LABELS, type EntityType } from '../core/types'
import { opensUp } from './placement'

export function TypeSelect({ value, onChange }: { value: EntityType; onChange: (type: EntityType) => void }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [up, setUp] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const count = ENTITY_TYPES.length

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  function show() {
    setActive(ENTITY_TYPES.indexOf(value))
    setUp(opensUp(root.current, 340))
    setOpen(true)
  }

  function choose(type: EntityType) {
    onChange(type)
    setOpen(false)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) show()
      else setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : count - 1)) % count)
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault()
      choose(ENTITY_TYPES[active])
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <div className="select" ref={root}>
      <button
        type="button"
        className="select-button"
        aria-label={`Tür: ${TYPE_LABELS[value]}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        {TYPE_LABELS[value]}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <ul className={up ? 'select-list up' : 'select-list'} role="listbox" aria-label="Tür">
          {ENTITY_TYPES.map((type, i) => (
            <li
              key={type}
              role="option"
              aria-selected={type === value}
              className={i === active ? 'active' : undefined}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(type)}
            >
              {TYPE_LABELS[type]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
