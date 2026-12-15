import { useState } from 'react'
import type { Vault } from '../core/types'
import { saveBlob } from '../export/export'
import { decryptVault, encryptVault } from '../vault/crypto'
import { PasswordDialog, type PasswordMode } from './PasswordDialog'

interface Props {
  vault: Vault
  busy: boolean
  onLoaded: (vault: Vault) => void
}

export function VaultControls({ vault, busy, onLoaded }: Props) {
  const [mode, setMode] = useState<PasswordMode | null>(null)
  const [file, setFile] = useState('')
  const empty = Object.keys(vault).length === 0

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const chosen = input.files?.[0]
    input.value = ''
    if (!chosen) return
    setFile(await chosen.text())
    setMode('load')
  }

  async function submit(password: string) {
    if (mode === 'save') {
      saveBlob(new Blob([await encryptVault(vault, password)], { type: 'application/json' }), 'eslesme-tablosu.json')
    } else {
      onLoaded(await decryptVault(file, password))
    }
  }

  return (
    <>
      <div className="row">
        <button disabled={empty || busy} onClick={() => setMode('save')}>
          Tabloyu kaydet
        </button>
        <label className="button">
          <input type="file" accept=".json,application/json" onChange={pick} />
          Tabloyu yükle
        </label>
      </div>
      <PasswordDialog mode={mode} onSubmit={submit} onClose={() => setMode(null)} />
    </>
  )
}
