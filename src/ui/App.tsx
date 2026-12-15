import { useMemo, useState } from 'react'
import { allSpans, applyMask, normalize, restore } from '../core/mask'
import { detectRules } from '../core/rules'
import { download, type Format } from '../export/export'
import { extractText } from '../extract/extract'
import { DownloadMenu } from './DownloadMenu'
import { InfoDialog } from './InfoDialog'
import { Preview } from './Preview'
import { SelectionBar } from './SelectionBar'
import { VaultControls } from './VaultControls'
import { InfoIcon, MoonIcon, ShieldIcon, SunIcon, UploadIcon } from './icons'
import { TypeSelect } from './TypeSelect'
import { LevelSelect } from './LevelSelect'
import { RestoredView } from './RestoredView'
import { useNer, type Level } from './useNer'
import { useTheme } from './useTheme'
import type { EntityType, Span, Vault } from '../core/types'

export function App() {
  const [text, setText] = useState('')
  const [manual, setManual] = useState<{ value: string; type: EntityType }[]>([])
  const [disabled, setDisabled] = useState<Set<string>>(new Set())
  const [value, setValue] = useState('')
  const [type, setType] = useState<EntityType>('KISI')
  const [reply, setReply] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [level, setLevel] = useState<Level>('dengeli')
  // The table that belongs to what was copied; later edits must not renumber the tokens the LLM saw.
  const [sentVault, setSentVault] = useState<Vault | null>(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [selected, setSelected] = useState('')
  const [fileName, setFileName] = useState('maskeli-metin')
  const { theme, toggle: toggleTheme } = useTheme()
  const ner = useNer(text, level)

  const spans = useMemo<Span[]>(() => {
    const added = manual.flatMap((m) => {
      const start = text.indexOf(m.value)
      return start < 0 ? [] : [{ ...m, start, end: start + m.value.length, source: 'manual' as const }]
    })
    return [...added, ...detectRules(text), ...ner.spans]
  }, [text, manual, ner.spans])

  const all = useMemo(() => allSpans(text, spans), [text, spans])
  const { masked, vault } = applyMask(text, all.filter((s) => !disabled.has(normalize(s.value))))
  const activeVault = sentVault ?? vault
  const restored = restore(reply, activeVault)

  async function load(file: File) {
    setLoading(true)
    setFileName(file.name.replace(/\.[^.]*$/, '') + '-maskeli')
    setNotice('')
    setText('')
    setManual([])
    setDisabled(new Set())
    setReply('')
    setSentVault(null)
    try {
      const result = await extractText(file)
      setText(result.text)
      if (!result.text) setNotice(`${file.name}: metin bulunamadı. Taranmış PDF desteklenmiyor.`)
      else if (result.emptyPages) setNotice(`${file.name}: ${result.emptyPages} sayfada metin bulunamadı, bu sayfalar çıktıda yok.`)
      else if (file.name.toLowerCase().endsWith('.docx')) setNotice('Üstbilgi, altbilgi, dipnot ve yorumlar aktarılmaz.')
    } catch (error) {
      console.error(error)
      setNotice(`${file.name}: dosya okunamadı (bozuk, şifreli veya desteklenmeyen tür).`)
    } finally {
      setLoading(false)
    }
  }

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    input.value = ''
    if (file) await load(file)
  }

  function drop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && !loading) load(file)
  }

  function toggle(key: string) {
    const next = new Set(disabled)
    if (!next.delete(key)) next.add(key)
    setDisabled(next)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(masked)
    } catch {
      setNotice('Panoya kopyalanamadı. Metni kutudan seçip elle kopyalayın.')
      return
    }
    setSentVault(vault)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  function save(format: Format) {
    download(masked, format, fileName)
  }

  function addSelected(type: EntityType) {
    setManual([...manual, { value: selected, type }])
    setSelected('')
  }

  function add(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed || !text.includes(trimmed)) return
    setManual([...manual, { value: trimmed, type }])
    setValue('')
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo">
            <ShieldIcon />
          </span>
          <div>
            <h1>MaskBack</h1>
            <p>Paylaşmadan önce gizle, sonra geri çevir</p>
            <p className="disclaimer">Otomatik tarama hata yapabilir, çıktıyı kontrol edin.</p>
          </div>
        </div>
        <div className="actions">
          <button className="round" aria-label="Bilgi" title="Bilgi" onClick={() => setInfoOpen(true)}>
            <InfoIcon />
          </button>
          <button
            className="round"
            aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      <div className="columns">
        <div className="column">
          <h2 className="eyebrow">Paylaşmadan önce</h2>

          <section className="card">
            <h3>
              <span className="step">1</span>Metin
            </h3>
            <label
              className={dragging ? 'dropzone dragging' : 'dropzone'}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={drop}
            >
              <input id="file" type="file" accept=".pdf,.docx,.txt,.log,.md,.csv,.json,text/*" onChange={pick} disabled={loading} />
              <UploadIcon />
              <strong>Dosyayı buraya sürükle ya da tıklayıp seç</strong>
              <span>PDF, DOCX, TXT, log | cihazınızdan çıkmaz</span>
            </label>
            {loading && <p role="status" className="status">Dosya okunuyor...</p>}
            {notice && <p className="notice" role="status">{notice}</p>}
            <textarea
              aria-label="Metin"
              placeholder="Metni buraya yapıştırın"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setSentVault(null)
                setSelected('')
              }}
              onSelect={(e) => {
                const t = e.currentTarget
                const s = t.value.slice(t.selectionStart, t.selectionEnd).trim()
                setSelected(s.length >= 2 && s.length <= 200 ? s : '')
              }}
              disabled={loading}
            />
            <SelectionBar selected={selected} onAdd={addSelected} />
          </section>

          <section className="card">
            <h3>
              <span className="step">2</span>Tespitler
            </h3>
            <LevelSelect value={level} onChange={setLevel} />
            {ner.scanning && (
              <p role="status" className="status">
                {ner.progress ? `Model indiriliyor: %${Math.round(ner.progress.percent)}` : 'İsim, kurum ve adres taranıyor...'}
              </p>
            )}
            {ner.failed.includes('small') && (
              <p className="notice" role="status">İsim, kurum ve adres taraması yapılamadı. Bunları elle ekleyin.</p>
            )}
            {ner.failed.includes('careful') && (
              <p className="notice" role="status">Dikkatli tarama modeli yüklenemedi; bu modelin bulacakları eksik olabilir.</p>
            )}
            <Preview text={text} spans={all} off={disabled} onToggle={toggle} />
            {all.length > 0 ? (
              <p className="hint">Bir işarete tıklayarak o değerin maskelemesini kapatıp açabilirsiniz.</p>
            ) : (
              !ner.scanning && <p className="hint">Henüz tespit yok.</p>
            )}
            <form className="add" onSubmit={add}>
              <input aria-label="Maskelenecek ifade" placeholder="Elle eklemek için metinden bir ifade yazın" value={value} onChange={(e) => setValue(e.target.value)} />
              <TypeSelect value={type} onChange={setType} />
              <button>Ekle</button>
            </form>
          </section>

          <section className="card">
            <h3>
              <span className="step">3</span>Maskelenmiş metin
            </h3>
            <textarea
              id="masked"
              aria-label="Maskelenmiş metin"
              readOnly
              value={ner.scanning ? '' : masked}
              placeholder={ner.scanning ? 'Tarama sürüyor...' : 'Metin ekleyince maskelenmiş hâli burada görünür.'}
            />
            <div className="row">
              <button className="primary" onClick={copy} disabled={!masked || ner.scanning}>
                {copied ? 'Kopyalandı' : 'Kopyala'}
              </button>
              <DownloadMenu disabled={!masked || ner.scanning} onPick={save} />
            </div>
          </section>
        </div>

        <div className="column">
          <h2 className="eyebrow">Yanıt geldikten sonra</h2>

          <section className="card">
            <h3>
              <span className="step">4</span>Gelen yanıt
            </h3>
            <textarea id="reply" aria-label="Gelen yanıt" placeholder="Aldığınız yanıtı buraya yapıştırın. [KISI_1] gibi etiketler gerçek değerleriyle değişir." value={reply} onChange={(e) => setReply(e.target.value)} />
            <VaultControls vault={activeVault} busy={ner.scanning} onLoaded={setSentVault} />
          </section>

          <section className="card">
            <h3>
              <span className="step">5</span>Geri çevrilmiş metin
            </h3>
            <RestoredView parts={restored.parts} />
            {restored.unknownTokens.length > 0 && <p className="notice">Eşleşmeyen etiketler: {restored.unknownTokens.join(', ')}</p>}
            <p className="hint">
              Eşleme tablosunda {Object.keys(activeVault).length} kayıt var. Sayfayı yenilerseniz kaybolur; kaydedip sonra yükleyebilirsiniz.
            </p>
          </section>
        </div>
      </div>

      <InfoDialog open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  )
}
