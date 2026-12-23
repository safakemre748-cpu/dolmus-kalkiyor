# Dolmuş Şoförü

İstanbul sahilinden esinlenen tek oyunculu bir sürüş oyunu. Hat, mesafeler, durak dizilişi, trafik, araç davranışı ve fiyatlar oyun için kurgulandı.

## Oynama

DolmusSoforu.exe dosyasını Windows x64 üzerinde aç. Microsoft Edge WebView2 çalışma zamanı gerekir. Alternatif olarak DolmusSoforu.html dosyasını WebGL destekli bir tarayıcıda açabilirsin. Oyun internet bağlantısı istemez. Direksiyon desteği tercihin ve en iyi hasılatın yerel olarak saklanır.

Seferin başında E ile kapıyı aç. Biniş bitince E ile kapat. Sarı durak çizgilerinin içinde sağa yanaş ve dur. Yolcu inip binerken araç hareket etmez. İneceği durağı kaçırdığın bir yolcu sonraki durakta inebilir. Yol kenarından el kaldıran yolcuları almak isteğe bağlıdır. Son durakta kapıyı kapattığında sefer özeti açılır.

| Tuş | İşlev |
| --- | --- |
| W / S | Gaz / Fren |
| A / D | Direksiyon |
| Boşluk | Sert fren |
| E | Kapıyı aç veya kapat |
| R | Dururken ileri ve geri vites arasında geçiş |
| K | Direksiyon desteğini aç veya kapat |
| C | Kamera değiştir |
| Tab | İnecek yolcuların listesini göster |
| Z / X | Sol veya sağ sinyal |
| V | Dörtlü flaşör |
| H | Korna |
| M / F | Ses / Tam ekran |
| Esc | Duraklat veya devam et |

## Kaynaktan çalıştırma

Windows, Node.js 22 veya üzeri ve npm kullanılabilir. PowerShell ile arşivin açıldığı klasörde aşağıdaki komutları çalıştır.

```powershell
New-Item -ItemType Directory -Force outputs
Set-Location work
npm install
npm test
npm run build
Set-Location hat
node icon.cjs
.\compile.ps1
```

Windows derlemesi sistemdeki .NET Framework 4 derleyicisini ve paketteki x64 WebView2 dosyalarını kullanır. HTML sürümü için son iki komut gerekmez.

Tarayıcı testi için work/hat klasöründe aşağıdaki komutları çalıştır. preview.cjs, Google Chrome'un standart Windows konumunu kullanır.

```powershell
node build.cjs -test
node preview.cjs 1280 720 test.html journey.cjs
node preview.cjs 1280 720 ..\..\outputs\DolmusSoforu.html roadtest.cjs
```

## İçerikler

Sürücü koltuğunda eller ve bilekler direksiyonla birlikte hareket eder. El geometrisini derleme sırasında sculpt.mjs oluşturur. Kabin, kapak, sahil manzarası ve yüzey dokuları bu oyun çalışması sırasında OpenAI ImageGen ile üretildi. İstemler Gorseller.txt dosyasında. Araçlar, yol, çevre, göstergeler ve yolcu hareketleri Three.js kullanır. Sesler Web Audio ile oluşturulur. Three.js lisansı ve WebView2 bildirimleri pakete eklendi.
