# MaskBack

Bir metni ya da belgeyi paylaşmadan önce içindeki kişisel verileri etiketle gizler, yanıt
gelince geri çevirir. KVKK ve GDPR açısından üçüncü tarafa veri göndermeden çalışmak için.

Canlı demo: https://sebinreceptaha.github.io/maskback/

[English](#english)

## Nasıl kullanılır

1. Metni yapıştırın ya da PDF/DOCX/TXT/log dosyasını bırakın.
2. Kişisel veriler bulunup etiketle değiştirilir ("Ahmet Yılmaz" -> [KISI_1]).
3. Maskelenmiş metni paylaşın.
4. Gelen yanıtı yapıştırın; etiketler orijinal değerlere geri döner.

## Nasıl çalışır

Kimlik no, IBAN, kart no gibi veriler sabit kurallar ve sağlama algoritmalarıyla; isim, kurum,
adres gibi veriler tarayıcıda çalışan küçük modellerle bulunur. Aynı değer her yerde aynı
etiketi alır, böylece eşleme tutarlı kalır. Model karşılaştırması: [bench/README.md](bench/README.md).

## Verileriniz

Hiçbir metin ya da belge sunucuya gönderilmez; tespit de maskeleme de tarayıcınızda yapılır
(yalnızca model dosyaları indirilir). Eşleme tablosu isterseniz parolayla şifreli bir dosyaya
kaydedilir; parolayı unutursanız dosya açılamaz.

## Özellikler

- TC kimlik no, IBAN, kart no, telefon, e-posta, plaka gibi verileri bulur
- İsim, kurum, adresi üç tarama düzeyiyle bulur (Kesin / Dengeli / Geniş)
- Renkli önizlemede tespitleri tıklayarak kapatma, kaçan ifadeyi seçip elle maskeleme
- Maskelenmiş metni .txt, .md, .docx olarak indirme

## Sınırlar

- Taranmış (görüntü) PDF desteklenmez
- DOCX'te üstbilgi, altbilgi, dipnot ve yorumlar aktarılmaz
- Doğum tarihi, vergi no gibi numaralar yalnızca önlerinde bir etiket kelimesi varsa bulunur
- Otomatik tarama hata yapabilir; paylaşmadan önce çıktıyı kontrol edin

## Çalıştırma

```
npm install
npm run dev
```

Testler: `npm test` ve `npm run e2e`. Lisans: MIT.

---

## English

Hides personal data behind tokens before you share a text or document, then restores it when
a reply comes back. Built with KVKK and GDPR in mind.

Live demo: https://sebinreceptaha.github.io/maskback/

### How to use it

1. Paste the text, or drop a PDF/DOCX/TXT/log file.
2. Personal data is found and replaced with tokens ("Ahmet Yılmaz" -> [KISI_1]).
3. Share the masked text.
4. Paste the reply back in; tokens turn back into the original values.

### How it works

IDs, IBANs and card numbers are found with rules and checksums; names, organisations and
addresses are found with small models that run in the browser. The same value always gets the
same token, so the mapping stays consistent. Model comparison: [bench/README.md](bench/README.md).

### Your data

No text or document is sent to a server; detection and masking both happen in your browser
(only the model files are downloaded). The mapping table can optionally be saved to a
password-encrypted file; without the password it can't be opened.

### Features

- Finds Turkish ID numbers, IBANs, card numbers, phone numbers, e-mails, plates
- Finds names, organisations and addresses at three scan levels (Strict / Balanced / Wide)
- Colour preview: click a detection to turn it off, or select a missed phrase to mask it by hand
- Download the masked text as .txt, .md or .docx

### Limits

- Scanned (image) PDFs are not supported
- In DOCX files, headers, footers, footnotes and comments are not read
- Birth dates, tax numbers etc. are only found when a label precedes them
- Automatic scanning can make mistakes; check the output before sharing

### Running it

```
npm install
npm run dev
```

Tests: `npm test` and `npm run e2e`. License: MIT.
