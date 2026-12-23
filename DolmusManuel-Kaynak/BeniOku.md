# Dolmuş Şoförü • Manuel

Tek oyunculu, çevrimdışı 3B sürüş oyunu. İstanbul sahilinden esinlenilen güzergâh, fiyatlar ve araçlar oyun için kurgulandı.

## İlk sefer

Windows x64 üzerinde DolmusManuel.exe dosyasını aç. Uygulama Microsoft Edge WebView2 kullanır. DolmusManuel.html dosyası da WebGL destekli bir tarayıcıda doğrudan açılır.

Başla düğmesinden sonra Garaj bölümünden bir dolmuş seç. Harita düğmesi mevcut hattın duraklarını gösterir. Araç seçimi ve en iyi hasılat aynı cihazda saklanır.

1. İlk durakta E ile kapıyı aç. Yolcular binince tekrar E ile kapat.
2. Shift’e basılı tutup sağdaki H şemasında 1’e tıkla, kolu 1’e sürükle veya klavyeden 1’e bas.
3. W’ye bas ve gazı tutarken Shift’i bırak. Vitesleri kendin yükselt. Boş viteste gaz verince sadece devir yükselir.
4. Durmak için S ile frenle ve durmadan önce Shift’e bas. N’ye geçince debriyajı bırakabilirsin. Sarı çizgilerin içinde sağa yanaş ve E ile yolcu al. El kaldıran yolcuları yol kenarından da alabilirsin.
5. Gazsız kalkışta veya viteste debriyajsız duruşta motor stop edebilir. Yolcular şikâyet eder ve puan kaybedersin. Shift + T ile motoru çalıştır. Shift’i basılı tutarak 1. vitese geç, gaz ver ve debriyajı bırak.
6. Son durakta herkes indikten sonra kapıyı kapat. Sefer özeti açılır.

## Kontroller

| Tuş | İşlev |
| --- | --- |
| W / S | Gaz / Fren |
| A / D | Direksiyon |
| Shift | Debriyaj |
| 1, 2, 3, 4, 5, R, N | İleri vitesler, geri vites ve boş |
| T | Marş |
| Sağ tuş + fare hareketi | Kabinde etrafa bak. Bırakınca öne dönersin |
| E | Kapıyı aç veya kapat |
| H | Basılı tuttuğun sürece korna |
| C | Sürücü ve dış kamera arasında geçiş |
| Z / X / V | Sol sinyal, sağ sinyal, dörtlüler |
| Tab | İnecek yolcuların listesi |
| Boşluk | Sert fren |
| M / F / Esc | Ses, tam ekran, duraklatma |

## Derleme

Arşivi çıkardığın klasörde PowerShell ile çalıştır. Windows derlemesinde .NET Framework derleyicisi ve paketteki WebView2 bileşenleri kullanılır. npm ile Node.js gerekir.

```powershell
New-Item -ItemType Directory -Force outputs
Set-Location work
npm install
npm test
npm run build
Set-Location vites
node icon.cjs
.\compile.ps1
```

HTML sürümü için son iki komut gerekmez. Aşağıdaki ek testler Chrome’un Windows’taki standart konumunu kullanır.

```powershell
node build.cjs -test
node preview.cjs 1360 768 test.html manual.cjs
node preview.cjs 1440 810 ..\..\outputs\DolmusManuel.html smoke.cjs
```

## Dosyalar

route.js vites, debriyaj, yolcular ve trafik kurallarını, interior.js üç boyutlu kabini, cockpit.js ibreleri, aynaları ve direksiyonu yönetir. hands.js, sculpt.mjs ile üretilen el geometrisini hareket ettirir. Korna ve motor sesleri Web Audio ile çalışma anında hesaplanır. Test sürücüsü yalnızca service.cjs içindedir ve oyun paketine girmez.

Kapak ve yüzey dokuları bu proje içinde OpenAI ImageGen ile üretildi. İstemler Gorseller.txt dosyasında. Three.js ve WebView2 lisansları arşivde yer alır.
