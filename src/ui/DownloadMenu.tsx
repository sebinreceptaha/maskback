import { useEffect, useRef, useState } from 'react'
import { FORMATS, type Format } from '../export/export'
import { DownloadIcon, FileIcon } from './icons'
import { opensUp } from './placement'

export function DownloadMenu({ disabled, onPick }: { disabled: boolean; onPick: (format: Format) => void }) {
  const [open, setOpen] = useState(false)
  const [up, setUp] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="select" ref={root} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="with-icon" aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => {
          setUp(opensUp(root.current, 160))
          setOpen(!open)
        }}
      >
        <DownloadIcon />
        İndir
      </button>
      {open && (
        <ul className={up ? 'select-list start up' : 'select-list start'} role="menu">
          {FORMATS.map(({ id, label }) => (
            <li key={id} role="none">
              <button
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  onPick(id)
                  setOpen(false)
                }}
              >
                <FileIcon format={id} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
