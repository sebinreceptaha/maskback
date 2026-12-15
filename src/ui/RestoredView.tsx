import type { RestoredPart } from '../core/mask'

export function RestoredView({ parts }: { parts: RestoredPart[] }) {
  return (
    <div className="restored" id="restored" role="textbox" aria-readonly="true" aria-label="Geri çevrilmiş metin" tabIndex={0}>
      {parts.length === 0 ? (
        <span className="placeholder">Yanıtı yapıştırınca geri çevrilmiş hâli burada görünür.</span>
      ) : (
        parts.map((p, i) =>
          p.token ? (
            <mark key={i} className={p.known ? 'back' : 'unknown'} title={p.known ? `${p.token} yerine geldi` : `${p.token} tabloda yok`}>
              {p.text}
            </mark>
          ) : (
            p.text
          ),
        )
      )}
    </div>
  )
}
