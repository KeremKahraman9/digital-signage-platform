freelance iş ilanı:
"Web Yazılım

HTML5 Android TV Yönetim Yazılımı – Teknik Mimari Özeti

Tizen (Samsung), webOS (LG), Android ve Windows cihazlarda çalışan HTML5 tabanlı, merkezi yönetilebilir Digital Signage yazılımı geliştiriyoruz.

Proje Kapsamı
	•	Tek codebase (TypeScript/HTML5) ile çoklu platform desteği
	•	Web tabanlı yönetim paneli (PWA) üzerinden içerik, playlist ve cihaz yönetimi
	•	Offline-first çalışan Player (cache + otomatik senkronizasyon)
	•	Schedule (zamanlama) motoru: gün, saat, tarih aralığı ve öncelik bazlı yayın
	•	Cihaz grubu / tekil cihaz hedefleme
	•	Gerçek zamanlı uzaktan komutlar (restart, force sync vb.)
	•	Heartbeat, log ve oynatma raporları (proof-of-play)

Teknik Yaklaşım
	•	Backend: REST API + WebSocket (komutlar)
	•	Storage: S3/MinIO tabanlı medya dağıtımı
	•	Player: HTML5 Core + platform adapter (Tizen / webOS / Android / Windows)
	•	Deterministik Schedule çakışma çözümü (priority bazlı)
	•	Self-healing mekanizmaları (video hata, render donması, network kopması)

Hedef

Sahada stabil çalışan, uzaktan yönetilebilir, ölçeklenebilir ve kurumsal seviyede bir Digital Signage Platformu oluşturmak."

--

ilk mesaj:
"Merhaba Hasan Bey,

İlanınızı inceledim, proje kapsamı ve teknik yaklaşım oldukça net. HTML5 tabanlı, çoklu platform Digital Signage sistemleri konusunda deneyimim var ve bu proje ile ilgileniyorum.

Uygun görürseniz detayları konuşmak isterim.

İyi çalışmalar"

--

müşteri ilk mesajı:
"Digital signage sistemlerinde deneyiminizi açar mısınız kerem bey"

--

cevap:
"Tabii Hasan Bey, Digital Signage özelinde mimari ve uygulama tarafındaki deneyimimi şu başlıklarla özetleyebilirim:

1. Çoklu Platform Yönetimi (Adapter Pattern): HTML5 Core üzerine inşa edilen ve platform bazlı API farklılıklarını (Tizen'in b2b API'leri, webOS'in filesystem limitleri vb.) yöneten 'Adapter' katmanları konusunda tecrübeliyim. Mevcut projemde de IPlatformAdapter yapısıyla Tizen, webOS ve Android için ortak bir player çekirdeği kullanıyorum.

2. Offline-First Yaklaşımı: Cihazların internet kesintilerinden etkilenmemesi için Service Worker ve IndexedDB/LocalStorage tabanlı 'Offline Cache Manager' mekanizmaları kuruyorum. Medya dosyalarının (video/image) arka planda indirilip doğrulanması ve disk yönetimini (storage cleanup) yönetiyorum.

3. Karmaşık Zamanlama (Scheduling): 'Deterministic Schedule' motoru geliştirme tecrübem var. Günlük/haftalık periyotlar, tarih aralıkları ve öncelik (priority) hiyerarşisine göre hangi içeriğin o saniyede ekranda olması gerektiğini hesaplayan, çakışmaları çözen algoritmalar tasarlıyorum.

4. Gerçek Zamanlı İzleme ve Kontrol: WebSocket (Socket.io) üzerinden anlık 'Remote Commands' (yeniden başlatma, ekran görüntüsü alma, içerik zorlama) ve cihaz sağlığını takip eden 'Heartbeat' servisleri kuruyorum.

5. Proof-of-Play (Oynatma Raporlama): Kurumsal reklam verenler için kritik olan, her bir içeriğin kaç saniye ve ne zaman oynatıldığını loglayıp, internet geldiğinde toplu olarak backend'e senkronize eden güvenilir raporlama yapıları oluşturuyorum.

Şu an üzerinde çalıştığım yapı da tam olarak sizin ilanınızdaki 'tek codebase - çoklu platform' ihtiyacına hizmet edecek şekilde kurgulanmış durumda. Teknik mimariyi daha detaylandırmamı isterseniz veya örnek bir akış üzerinden konuşabiliriz."