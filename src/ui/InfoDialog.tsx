import { useEffect, useRef } from 'react'

export function InfoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="info" aria-labelledby="info-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <h2 id="info-title">MaskBack nedir?</h2>
      <p>
        Bir metni veya belgeyi başkasıyla paylaşmadan önce (bir servis, araç ya da kişi) içindeki kişisel verileri etiketle
        gizler. Yanıt gelince etiketleri orijinal değerlere geri çevirir.
      </p>

      <h3>Nasıl kullanılır</h3>
      <ol>
        <li>Dosya yükleyin (PDF, DOCX, TXT) veya metin yapıştırın.</li>
        <li>
          Renkli önizlemeyi kontrol edin: bir işarete tıklayarak maskelemeyi kapatın, kaçan bir ifadeyi metinde seçip
          &quot;Maskele&quot; deyin.
        </li>
        <li>Maskelenmiş metni kopyalayın veya .txt, .md, .docx olarak indirin.</li>
        <li>Gelen yanıtı sağdaki kutuya yapıştırın; gerçek değerler geri gelir.</li>
      </ol>

      <h3>Neleri maskeler</h3>
      <p>
        İsim, kurum, adres, TC kimlik no, vergi no, IBAN, kart no, e-posta, telefon, plaka, doğum tarihi, hesap/abone/poliçe/pasaport
        gibi numaralar ve API anahtarları. Aynı değer her yerde aynı etiketi alır; &quot;Ahmet Yılmaz&quot; bulununca tek başına
        geçen &quot;Ahmet&quot; da aynı etiketi alır. İsim, kurum ve adres için tarama düzeyi: &quot;Kesin&quot; yalnızca kuralları kullanır, &quot;Dengeli&quot; küçük modeli de ekler,
        &quot;Geniş&quot; ek bir model daha çalıştırır. Geri çevrilen değerler yanıtta yeşil vurgulanır.
      </p>

      <h3>Gizlilik</h3>
      <p>
        Metniniz cihazınızdan çıkmaz. Tarama modelleri huggingface.co adresinden indirilir ve tarayıcıda saklanır.
        Eşleme tablosu bellekte tutulur; sayfayı yenilerseniz kaybolur. Kaybolmasın isterseniz &quot;Tabloyu kaydet&quot; ile
        parolayla şifreli bir dosyaya alın, sonra &quot;Tabloyu yükle&quot; ile geri getirin. Parolayı unutursanız dosya açılamaz.
      </p>

      <h3>Sınırlar</h3>
      <ul>
        <li>Otomatik tarama hata yapabilir. Göndermeden önce çıktıyı kontrol edin.</li>
        <li>Doğum tarihi, vergi no ve numaralar yalnızca önlerinde &quot;doğum tarihi&quot;, &quot;vergi no&quot;, &quot;abone no&quot; gibi bir etiket varsa bulunur.</li>
        <li>Taranmış (görüntü) PDF desteklenmez.</li>
        <li>DOCX&apos;te üstbilgi, altbilgi, dipnot ve yorumlar aktarılmaz.</li>
      </ul>

      <div className="info-foot">
        <a href="https://github.com/sebinreceptaha/maskback" target="_blank" rel="noopener noreferrer">
          Projenin GitHub sayfası
        </a>
        <button className="primary" onClick={onClose} autoFocus>
          Kapat
        </button>
      </div>
    </dialog>
  )
}
