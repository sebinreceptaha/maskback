# NER model karşılaştırması (2026-12-14)

| Model | Boyut | Sızan | Fazla maskeleme | Kişi | Kurum | Adres | ms/cümle |
|---|---|---|---|---|---|---|---|
| ekremcet/tiny-pii-tr | 14 MB | 14.3% | 1.5% | 24/25 | 2/9 | 5/5 | 1.9 |
| newmean-ai/pii-large | 15 MB | 6.6% | 2.7% | 23/25 | 7/9 | 5/5 | 21.3 |
| akdeniz27/bert-base-turkish-cased-ner-quantized | 186 MB | 4.4% | 2.0% | 25/25 | 9/9 | 0/5 | 5.4 |
| BERTurk (kişi, kurum) + ekremcet/tiny-pii-tr | 199 MB | 0.0% | 1.5% | 25/25 | 9/9 | 5/5 | - |
| BERTurk (kişi, kurum) + newmean-ai/pii-large | 200 MB | 0.0% | 2.7% | 25/25 | 9/9 | 5/5 | - |

- **Sızan:** kişisel veri karakterlerinden açıkta kalanların oranı. **Fazla maskeleme:** kişisel olmayan karakterlerden kapatılanların oranı.
- **Kişi / Kurum / Adres:** tamamı kapatılan varlık sayısı. Eşleşmede tür dikkate alınmaz.
- Test seti `data.ts`: 32 uydurma cümle, projeyi geliştirirken yazıldı. Küçüktür ve gerçek belgeleri temsil etmez; %0 sızma "hiç kaçırmaz" demek değildir.
- Süreler Node üzerinde ölçüldü, tarayıcı süresi değildir. newmean kendi motorunu, diğerleri onnxruntime-node kullanır; çalıştırmalar arasında değişir.
- `ekremcet/tiny-pii-tr` lisansı `bilge-community-1.0` olarak belirtilmiş, depoda lisans metni yok.

Çalıştırma: modelleri `bench/models/<depo adı>/` altına indirin, `node bench/run.ts`.
