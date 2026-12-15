import { useEffect, useRef, useState } from 'react'

export type PasswordMode = 'save' | 'load'

interface Props {
  mode: PasswordMode | null
  onSubmit: (password: string) => Promise<void>
  onClose: () => void
}

const MIN_LENGTH = 8

export function PasswordDialog({ mode, onSubmit, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (mode && !dialog.open) {
      setPassword('')
      setAgain('')
      setError('')
      dialog.showModal()
    }
    if (!mode && dialog.open) dialog.close()
  }, [mode])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (mode === 'save' && password.length < MIN_LENGTH) return setError(`Parola en az ${MIN_LENGTH} karakter olmalı.`)
    if (mode === 'save' && password !== again) return setError('Parolalar aynı değil.')
    setBusy(true)
    setError('')
    try {
      await onSubmit(password)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İşlem başarısız.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog ref={ref} className="info" aria-labelledby="password-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="password-form">
        <h2 id="password-title">{mode === 'save' ? 'Eşleme tablosunu kaydet' : 'Eşleme tablosunu yükle'}</h2>
        <p className="hint">
          {mode === 'save'
            ? 'Tablo, gerçek değerleri içerir. Parolayla şifrelenir; parolayı unutursanız dosya açılamaz.'
            : 'Kaydederken belirlediğiniz parolayı girin.'}
        </p>
        <input type="password" aria-label="Parola" placeholder="Parola" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        {mode === 'save' && (
          <input type="password" aria-label="Parolayı tekrarlayın" placeholder="Parolayı tekrarlayın" autoComplete="off" value={again} onChange={(e) => setAgain(e.target.value)} />
        )}
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="row">
          <button className="primary" disabled={busy || !password}>
            {busy ? 'Çalışıyor...' : mode === 'save' ? 'Kaydet' : 'Yükle'}
          </button>
          <button type="button" onClick={onClose}>
            Vazgeç
          </button>
        </div>
      </form>
    </dialog>
  )
}
