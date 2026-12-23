# Dolmuş Şoförü • iPhone

Üsküdar’dan Çengelköy’e uzanan kurgusal D34 hattında yolcu taşı. Garajda üç dolmuş var. Sefer yedi duraktan oluşuyor.

## iPhone’da açmak

1. Windows bilgisayarını ve iPhone’unu aynı ev ağına bağla. Bilgisayarda **iPhone-Oyna.exe** dosyasını aç.
2. Listeden ev ağına bağlı Wi-Fi veya Ethernet bağlantısını seç. iPhone’un Kamera uygulamasından QR kodunu okut. Bağlantıyı Safari’de aç.
3. Ekran yönü kilidini kapatıp telefonu yatay çevir. **Başla** ile garaja gir, dolmuşunu seçip **Sefere başla** düğmesine dokun.

QR kodu, açıcıdaki oyunun geçici yerel adresine gider. Bilgisayarda başka dosyalar sunulmaz. Bu adresi yalnızca güvendiğin kişilerle paylaş. Oyun yüklendikten sonra açıcı kapanabilir. Sayfayı yenilemek ya da yeniden açmak için açıcıyı tekrar çalıştır ve yeni kodu okut. Her ağ adresi ve bağlantı noktası için rekor ve araç seçimi Safari’de ayrı saklanabilir.

Bağlantı kurulmazsa iki cihazın aynı ağda olduğunu ve ağın cihazlar arası erişime izin verdiğini kontrol et. Misafir ağı bağlantıyı engelleyebilir. Windows bir ağ izni sorarsa yalnızca kendi güvendiğin özel ağını seç. Açıcı güvenlik duvarı ayarlarını kendisi değiştirmez.

## Oynamak

- **Kapı** ile durakta yolcu al. Yolcular binince **Kapat** düğmesine dokun.
- Solda debriyajı yukarı sürükleyip tut. Sağda H üzerinde 1’e dokun veya topuzu 1’e kaydır. P ile el frenini indir.
- Gazı yukarı çekip tutarken sol parmağınla debriyajı sarı bölgeden yavaşça aşağı indir. Gaz vermeden debriyajı tam bırakırsan motor stop eder. Debriyajı tekrar tutarak **Marş** düğmesine dokun.
- Direksiyon simidini yatay sürükle veya **Simit** düğmesinden yön oklarına geç. Ön camı sürükleyerek etrafa bak. Durak ismine dokunarak yolcu listesini aç.
- Vites büyütürken gazı bırak, debriyajı yukarı çek ve H üzerinde yeni vitesi seç. Durmak için debriyaj ve freni kullan.
- Telefonu dik tutarsan veya uygulama arka plana geçerse sefer duraklar.

## Kaynaktan derlemek

Node.js 22.12 veya üstü ile proje klasöründeki `work` dizininde şu komutları çalıştır.

```powershell
npm install
npm test
npm run build
.\mobil\mobil.ps1 -Check
```

HTML tek dosya halinde `outputs/DolmusMobil.html` yoluna yazılır. Son komut Windows ve .NET Framework gerektirir. Açıcıya HTML ile QRCoder bileşenini gömer, yerel bağlantıyı ve 404 yanıtını kontrol eder, `outputs/iPhone-Oyna.exe` dosyasını oluşturur. Tarayıcı oyunu WebGL, Web Audio ve güncel Safari gerektirir.

`npm run test:touch` Windows Chrome üzerinde dokunmatik denetimleri çalıştırır. Tarayıcı konumu `CHROME_PATH` ile değiştirilebilir. `npx playwright install webkit` ardından `npm run test:webkit` WebKit ile ekran yönünü, menüleri ve sürüşü kontrol eder. İsteğe bağlı `surus.cjs`, test derlemesi üzerinden 24 kare/sn hızında sessiz bir vites geçişi videosu kaydeder.

Three.js ve QRCoder için lisans metinleri pakettedir. Üç boyutlu eller, direksiyon, vites ve sürüş mantığı proje kaynaklarında bulunur. Oyun referans kaydının görüntülerini veya sesini yüklemez.

