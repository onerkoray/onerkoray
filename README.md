# Koray Öner

<!-- project-logo -->
<img src="brand/logo.svg" alt="Koray Öner logo" width="72">

Türkiye'de maaş, vergi, SGK ve emeklilik hesaplarını yapan, her rakamı testle sabitlenmiş araçlar ve onları anlatan yazılar yayımlıyorum ([korayoner.dev](https://korayoner.dev)). Uluslararası kurumların Türkiye verilerini kaynağı, lisansı ve revizyon geçmişiyle derleyen ikinci bir site de yürütüyorum ([veri.korayoner.dev](https://veri.korayoner.dev)). Hesap motoru ayrı bir paket olarak açık kaynak. Üçüncü proje veritabanı tarafında: üretim verisini KVKK'ya uygun test verisine çeviren açık kaynak [CloakDB](https://github.com/onerkoray/cloakdb).

[korayoner.dev](https://korayoner.dev) · [veri.korayoner.dev](https://veri.korayoner.dev) · [Hakkımda](https://korayoner.dev/hakkimda/) · [In English](https://korayoner.dev/en/) · [Yayınlar (DOI)](https://korayoner.dev/yayinlar/) · [ORCID 0009-0005-8730-3577](https://orcid.org/0009-0005-8730-3577)

## Neden her rakamın bir testi var

Bir hesaplama aracındaki hata ses çıkarmaz. SGK tavanını ya da bir vergi dilimini yanlış girerseniz sayfa yine açılır, tablo yine düzgün görünür; yalnızca sonuç yanlıştır ve bunu kimse fark etmez.

Bu yüzden sitede her yasal parametrenin tek bir kaynağı var. Araçlardaki ve yazılardaki rakamlar o kaynaktan, motor üzerinden yeniden hesaplanıp testle sabitleniyor. Kanun değişip parametre güncellendiğinde eski rakamı taşıyan test kırılıyor, sayfa sessizce eskimiyor.

Bunu öğrenmenin bedeli de oldu: Eylül 2026'da testi olmayan 17 yazıya test yazdım, beşinde toplam altı yanlış ya da tutarsız rakam çıktı. O günden beri testi olmayan yazı yayına girmiyor.

## Bir örnek: maaş neden Temmuz'da artıyor?

Brüt 60.000 TL, 2026, hiç zam yok. Net her ay aynı olmaz:

```js
const Bordro = require("hesap-cekirdegi/bordro/motor.js");

Bordro.hesaplaYil(60000, 2026).aylar.map((a) => Math.round(a.net));
// [47357, 47357, 47357, 46657, 44807, 44807, 45133, 45650, 42640, 42640, 42640, 42640]
```

| Ay | Ne oluyor | Net |
|---|---|---:|
| Ocak – Mart | Birikmiş matrah %15 diliminde | 47.357 TL |
| Nisan | Matrah 190.000 TL'yi geçiyor, ayın bir kısmı %20'den | 46.657 TL |
| Mayıs – Haziran | Tamamı %20 diliminde | 44.807 TL |
| Temmuz | Asgari ücret istisnası büyüyor (4.211 → 4.538 TL) | 45.133 TL |
| Ağustos | Matrah 400.000 TL'yi geçip %27'ye giriyor, ama istisna 5.615 TL'ye çıktığı için net yine artıyor | 45.650 TL |
| Eylül – Aralık | Tamamı %27 diliminde | 42.640 TL |

Yıllık toplam net 539.685 TL. Bordrosunda Eylül'de 3.000 TL düşüş gören biri için cevap bu tabloda; [Maaşım neden düştü?](https://korayoner.dev/makaleler/maasim-neden-dustu/) yazısı aynı hesabı daha uzun anlatıyor.

## Nasıl kurulu

- **Tek kaynak.** Asgari ücret, SGK taban ve tavanı, vergi dilimleri, istisnalar: hepsi tek bir parametre dosyasında, resmî kaynağıyla. Aynı değerin ikinci bir kopyası CI'da kırmızı.
- **Motor ve test.** Bordro, kıdem, emeklilik, rapor parası, kira geliri ve kredi hesapları bağımlılıksız JavaScript; aynı kod tarayıcıda ve Node.js'te çalışıyor.
- **Her değişiklikte iki yüzü aşkın kontrol.** Mülga maddeye atıf, süresi geçmiş tarihli iddia, birbirine fazla benzeyen sayfa, bozuk yapısal veri: hepsi yayından önce yakalanıyor.
- **Statik site.** Çatı (framework) yok, derleme adımı yok. Python ve Node üreteçleri sayfaları içerik manifestinden yazıyor.
- **İz bırakmayan bağlantı.** Hesaplar tarayıcıda yapılıyor. Paylaşılabilir hesap bağlantısı girdiyi adresin `#` kısmında tutuyor; sorgu dizesi kurulmuyor. Ayrıntı [gizlilik](https://korayoner.dev/gizlilik/) sayfasında.
- **Düzeltmeler açık.** Bulunan hatalar tarihiyle [yayın ilkeleri](https://korayoner.dev/yayin-ilkeleri/) sayfasındaki düzeltme günlüğüne yazılıyor.

## veri.korayoner.dev

[veri.korayoner.dev](https://veri.korayoner.dev): BIS, Dünya Bankası, OECD, Eurostat ve ILO'nun Türkiye serileri (67 seri), her biri kaynağı, birimi, çekildiği gün ve lisansıyla.

- **Lisans kapısı.** Bir kurumun verisi, resmî kullanım şartı okunup kanıt adresi kayda yazılmadan yayımlanmıyor. Seri izni kurumunkini yalnız daraltabilir.
- **Revizyon geçmişi.** Veri hattı her gece çalışıyor ve her commit o günün vintage'ı: bir gözlemin ilk açıklanan değeri ve her düzeltmesi `git log` ile okunuyor.
- **Açık API.** `/api/v1` altında statik JSON (izinliyse CSV); v1'de alan silinmez, yalnız eklenir.
- **Okuma araçları.** Panorama, veri gezgini ve emsal ülkelerle karşılaştırma; görünüm durumu adresin `#` kısmında.
- **Yığın.** Python veri hattı (uv, pytest, ruff), Astro + Observable Plot, üç tarayıcı motorunda uçtan uca test.

## CloakDB

[CloakDB](https://github.com/onerkoray/cloakdb), üretim veritabanının staging ve geliştirme ortamları için maskelenmiş bir kopyasını çıkarıyor: PostgreSQL, MySQL, MariaDB ve SQL Server. Neosync'in modelini (bağlantılar → işler → çalıştırmalar) ticari ve operasyonel veriye uyarlıyor.

- **İlişkiler bozulmuyor.** Kodlar biçim koruyan şifrelemeyle (FF1) birebir karıştırılıyor; aynı değer her tabloda aynı sahte değere dönüşüyor, yabancı anahtarlar tutuyor.
- **Anlam korunuyor.** Fiyatlar ürün anahtarıyla aynı oranda kayıyor, tarihler sipariş anahtarıyla birlikte kayıyor: marjlar ve teslim süreleri birebir kalıyor.
- **Eşleştirme tablosu yok.** Her çalıştırma geçici bir anahtarla yapılıyor ve imzalı bir sonuç belgesi bırakıyor; yeniden tanımlama riski ölçülüyor.
- **Kurumsal akış.** Roller, dört göz onayı, şema değişikliği tespiti, zamanlama, sentetik veri, maskeli önizleme, WebAssembly eklentileri. İnternetsiz çalışan tek bir 15 MB dosya; Rust.
- **Tarayıcıda deneme.** Kural motoru WebAssembly'ye derlenmiş hâlde: [cloakdb.korayoner.dev](https://cloakdb.korayoner.dev).

## Depolar

| Depo | Ne |
|---|---|
| [hesap-cekirdegi](https://github.com/onerkoray/hesap-cekirdegi) | Sitedeki araçların altında çalışan hesap motoru. [npm](https://www.npmjs.com/package/hesap-cekirdegi)'de, MIT lisanslı. |
| [onerkoray.github.io](https://github.com/onerkoray/onerkoray.github.io) | korayoner.dev'in kaynağı: sayfalar, üreteçler, testler ve CI. |
| [veri-korayoner](https://github.com/onerkoray/veri-korayoner) | veri.korayoner.dev'in kaynağı: veri hattı, lisans kaydı, statik API ve site. |
| [cloakdb](https://github.com/onerkoray/cloakdb) | Test verisi platformu: maskeleme, alt küme, imzalı kayıt. Rust, Apache-2.0. |

```bash
npm install hesap-cekirdegi
npm test --prefix node_modules/hesap-cekirdegi
```

## Araçlardan birkaçı

| Araç | Sorduğu soru |
|---|---|
| [Brüt Net Maaş](https://korayoner.dev/maas-hesaplama/) | 12 ayın neti, dilim geçişleri ve istisnayla |
| [Bordro Denetimi](https://korayoner.dev/bordro-denetim/) | Bordromdaki rakamlar doğru mu? |
| [Ne Zaman Emekli Olurum?](https://korayoner.dev/ne-zaman-emekli-olurum/) | EYT, 1999–2008 ve 2008 sonrası; borçlanmanın etkisi |
| [Kıdem ve İhbar Tazminatı](https://korayoner.dev/kidem-tazminati-hesaplama/) | Tavan ve damga vergisiyle |
| [Rapor Parası](https://korayoner.dev/rapor-parasi-hesaplama/) | Hastalık, iş kazası ve doğum raporunda SGK ödeneği |
| [Dilim Kayması](https://korayoner.dev/dilim-kaymasi-hesaplama/) | Vergi dilimleri enflasyonun gerisinde kalınca ne kadar fazla vergi ödüyorum? |
| [Kira Geliri Vergisi](https://korayoner.dev/kira-geliri-vergisi-hesaplama/) | İstisna, beyan sınırı, götürü ve gerçek gider |
| [Engelli Araç ÖTV İstisnası](https://korayoner.dev/engelli-arac-otv-istisnasi-hesaplama/) | Uygunluk, fiyat sınırı, yerli katkı, on yıl kuralı |

Hepsi: [korayoner.dev/araclar](https://korayoner.dev/araclar/) (60'tan fazla).

## Son yazılar

- [SGK kapsamı 1,5 milyon azaldı mı? Ağustos 2026](https://korayoner.dev/makaleler/sgk-kapsami-agustos-2026/)
- [SGK'ya devlet katkısı kalktı: ne değişti?](https://korayoner.dev/makaleler/sgk-devlet-katkisi-kalkti/)
- [Ocak 2027 zammı en düşük emekli aylığına yansır mı?](https://korayoner.dev/makaleler/en-dusuk-emekli-ayligi-ocak-2027/)
- [Torba yasa 2026–2027: ne var, ne yok](https://korayoner.dev/makaleler/torba-yasa-ne-var-ne-yok/)
- [Doğum parası ne kadar? 24 haftalık iznin hesabı](https://korayoner.dev/makaleler/dogum-parasi-ne-kadar/)
- [Yılın en düşük maaşı hangi ay?](https://korayoner.dev/makaleler/yilin-en-dusuk-maasi-hangi-ay/)

Hepsi: [korayoner.dev/makaleler](https://korayoner.dev/makaleler/)

## Yayımlanmış çalışmalar

Zenodo'da, açık erişimli, DOI'li:

- [Endekslemenin Aritmetiği: Türkiye'de Ücret Vergisi Tarifesinde Dilim Kayması](https://doi.org/10.5281/zenodo.22818390)
- [Ücret Üzerindeki Zorunlu Yükün Biçimi: Türkiye'de Vergi Kamasının Prim Tavanında Kırılması](https://doi.org/10.5281/zenodo.22819021)
- [Türkiye'de Emekliliğin Finansal Matematiği](https://doi.org/10.5281/zenodo.22819909)
- [Akış ve Stok: BES Devlet Katkısının Efektif Getirisi ve 2026 İndiriminin Ufuk Etkisi](https://doi.org/10.5281/zenodo.22852165)
- [Faiz Oranı Değişimlerinin Banka Kârlılığı ve Kredi Büyümesine Etkisi](https://doi.org/10.5281/zenodo.22852342)
- [OECD Verileriyle Türkiye Ekonomisinin Finansal Haritası](https://doi.org/10.5281/zenodo.22819842)
- [Yüksek Enflasyon Ortamında Sermaye Yapısı Kararları ve Finansal Kaldıracın Ölçümü](https://doi.org/10.5281/zenodo.22972368)
- [Gelişmekte Olan Hisse Senedi Piyasalarında Yatırımcı Duyarlılığı ve Arbitraj Sınırları](https://doi.org/10.5281/zenodo.22972569)

## Şu sıralar (Kasım 2026)

- 2027'ye geçiş: asgari ücret ve vergi tarifesi açıklandığı gün bütün araçların aynı saatte 2027'ye geçmesi için prova.
- veri.korayoner.dev'e yeni kurumlar: her biri lisans kapısından geçtikçe.
- CloakDB: istemci sertifikalı TLS ve sentetik veride UNIQUE/CHECK kısıtları.

## In English

I build tested calculators for Turkish payroll, income tax, social security and pensions, and write the articles that explain the rules behind them. The site is in Turkish; there is a short [English overview](https://korayoner.dev/en/). A second site, [veri.korayoner.dev](https://veri.korayoner.dev), compiles Turkey series from BIS, the World Bank, OECD, Eurostat and ILO with source, licence and revision history, behind a licence gate.

Every legal parameter lives in a single source file, and every number in the tools and articles is recomputed by the engine and pinned by a test, so a rate that changes in law breaks a test instead of silently going stale. The engine is published as [`hesap-cekirdegi`](https://www.npmjs.com/package/hesap-cekirdegi): dependency-free, no build step, MIT.

[CloakDB](https://github.com/onerkoray/cloakdb) is an open-source test data platform: masked, subsetted, foreign-key-consistent copies of PostgreSQL, MySQL, MariaDB and SQL Server databases, with signed run records and four-eyes approval. Written in Rust, runs offline; the policy engine also runs in the browser at [cloakdb.korayoner.dev](https://cloakdb.korayoner.dev).

## İletişim

Hata bildirimi, öneri ya da iş birliği için: iletisim@korayoner.dev

[ORCID](https://orcid.org/0009-0005-8730-3577) · [SSRN](https://ssrn.com/author=13261728) · [RePEc](https://ideas.repec.org/f/pko1242.html) · [Web of Science](https://www.webofscience.com/wos/author/record/RJD-0222-2026) · [OSF](https://osf.io/7y3tn/) · [Figshare](https://figshare.com/authors/Koray_ner/26062677) · [LinkedIn](https://www.linkedin.com/in/korayoner/)
