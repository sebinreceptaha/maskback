import type { Level } from './useNer'

const LEVELS: { id: Level; label: string; note: string }[] = [
  { id: 'kesin', label: 'Kesin', note: 'Yalnızca kurallar: TC, IBAN, e-posta, telefon gibi doğrulanabilen veriler. İsim ve kurum aranmaz.' },
  { id: 'dengeli', label: 'Dengeli', note: 'Kurallar ve küçük model. İlk kullanımda yaklaşık 15 MB indirir.' },
  { id: 'genis', label: 'Geniş', note: 'Ek bir model daha kişi ve kurum bulur. İlk kullanımda 186 MB indirir.' },
]

export function LevelSelect({ value, onChange }: { value: Level; onChange: (level: Level) => void }) {
  return (
    <div>
      <div className="levels" role="radiogroup" aria-label="Tarama düzeyi">
        {LEVELS.map(({ id, label }) => (
          <label key={id} className={id === value ? 'level on' : 'level'}>
            <input type="radio" name="level" checked={id === value} onChange={() => onChange(id)} />
            {label}
          </label>
        ))}
      </div>
      <p className="hint level-note">{LEVELS.find((l) => l.id === value)!.note}</p>
    </div>
  )
}
