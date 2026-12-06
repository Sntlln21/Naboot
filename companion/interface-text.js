/* Supplemental interface copy. Load after locales.js and before i18n.js/app.js.
 * Data only: no DOM mutation, persistence, bridge calls, or root-status inference.
 */
(() => {
  'use strict';
  const registry = window.WOALocales;
  if (!registry?.translations) return;
  const keys = [
    'Root access', 'No root access', 'Root access required',
    'Open the Android app to access your device.', 'Device not connected', 'Not available',
    'Unmount Windows', 'Mount destination', 'Saved on this browser.',
    'Device preferences require the Android app.', 'Android app required', 'Open Android app',
    'Refresh', 'Not connected', 'Tool opened.', 'Request sent to Android.', 'Back up boot image'
  ];
  const rows = {
    en: keys,
    ar: ['صلاحيات الروت','لا توجد صلاحيات روت','صلاحيات الروت مطلوبة','افتح تطبيق Android للوصول إلى جهازك.','الجهاز غير متصل','غير متاح','إلغاء تركيب Windows','مسار التركيب','محفوظ في هذا المتصفح.','تتطلب تفضيلات الجهاز تطبيق Android.','تطبيق Android مطلوب','فتح تطبيق Android','تحديث','غير متصل','تم فتح الأداة.','أُرسل الطلب إلى Android.','نسخ صورة الإقلاع احتياطيًا'],
    az: ['Root girişi','Root girişi yoxdur','Root girişi tələb olunur','Cihazınıza daxil olmaq üçün Android tətbiqini açın.','Cihaz qoşulmayıb','Əlçatan deyil','Windows-u ayır','Qoşulma təyinatı','Bu brauzerdə saxlanılıb.','Cihaz tərcihləri üçün Android tətbiqi lazımdır.','Android tətbiqi tələb olunur','Android tətbiqini aç','Yenilə','Qoşulmayıb','Alət açıldı.','Sorğu Android-ə göndərildi.','Yükləmə obrazının ehtiyat nüsxəsini yarat'],
    be: ['Root-доступ','Няма root-доступу','Патрабуецца root-доступ','Адкрыйце праграму Android для доступу да прылады.','Прылада не падключана','Недаступна','Адмантаваць Windows','Месца мантавання','Захавана ў гэтым браўзеры.','Для налад прылады патрэбна праграма Android.','Патрабуецца праграма Android','Адкрыць праграму Android','Абнавіць','Не падключана','Інструмент адкрыты.','Запыт адпраўлены ў Android.','Стварыць рэзервовую копію загрузачнага вобраза'],
    cs: ['Přístup root','Bez přístupu root','Je vyžadován přístup root','Pro přístup k zařízení otevřete aplikaci pro Android.','Zařízení není připojeno','Není k dispozici','Odpojit Windows','Cíl připojení','Uloženo v tomto prohlížeči.','Předvolby zařízení vyžadují aplikaci pro Android.','Je vyžadována aplikace pro Android','Otevřít aplikaci pro Android','Obnovit','Nepřipojeno','Nástroj byl otevřen.','Požadavek byl odeslán do Androidu.','Zálohovat spouštěcí obraz'],
    de: ['Root-Zugriff','Kein Root-Zugriff','Root-Zugriff erforderlich','Öffne die Android-App, um auf dein Gerät zuzugreifen.','Gerät nicht verbunden','Nicht verfügbar','Windows aushängen','Einhängeziel','In diesem Browser gespeichert.','Geräteeinstellungen erfordern die Android-App.','Android-App erforderlich','Android-App öffnen','Aktualisieren','Nicht verbunden','Werkzeug geöffnet.','Anfrage an Android gesendet.','Boot-Abbild sichern'],
    es: ['Acceso root','Sin acceso root','Se requiere acceso root','Abre la aplicación de Android para acceder a tu dispositivo.','Dispositivo no conectado','No disponible','Desmontar Windows','Destino de montaje','Guardado en este navegador.','Las preferencias del dispositivo requieren la aplicación de Android.','Se necesita la aplicación de Android','Abrir aplicación de Android','Actualizar','Sin conexión','Herramienta abierta.','Solicitud enviada a Android.','Crear copia de la imagen de arranque'],
    fa: ['دسترسی روت','بدون دسترسی روت','دسترسی روت لازم است','برای دسترسی به دستگاه، برنامهٔ Android را باز کنید.','دستگاه متصل نیست','در دسترس نیست','قطع اتصال Windows','مسیر اتصال','در این مرورگر ذخیره شده است.','تنظیمات دستگاه به برنامهٔ Android نیاز دارند.','برنامهٔ Android لازم است','باز کردن برنامهٔ Android','تازه‌سازی','متصل نیست','ابزار باز شد.','درخواست به Android فرستاده شد.','پشتیبان‌گیری از تصویر راه‌اندازی'],
    fr: ['Accès root','Aucun accès root','Accès root requis','Ouvrez l’application Android pour accéder à votre appareil.','Appareil non connecté','Indisponible','Démonter Windows','Destination du montage','Enregistré dans ce navigateur.','Les préférences de l’appareil nécessitent l’application Android.','Application Android requise','Ouvrir l’application Android','Actualiser','Non connecté','Outil ouvert.','Demande envoyée à Android.','Sauvegarder l’image de démarrage'],
    fil: ['Pahintulot sa root','Walang pahintulot sa root','Kailangan ng pahintulot sa root','Buksan ang Android app para ma-access ang iyong device.','Hindi nakakonekta ang device','Hindi available','I-unmount ang Windows','Destinasyon ng mount','Naka-save sa browser na ito.','Kailangan ang Android app para sa mga kagustuhan ng device.','Kailangan ang Android app','Buksan ang Android app','I-refresh','Hindi nakakonekta','Nabuksan ang tool.','Naipadala ang kahilingan sa Android.','I-back up ang boot image'],
    id: ['Akses root','Tidak ada akses root','Akses root diperlukan','Buka aplikasi Android untuk mengakses perangkat Anda.','Perangkat tidak terhubung','Tidak tersedia','Lepas Windows','Tujuan pemasangan','Disimpan di browser ini.','Preferensi perangkat memerlukan aplikasi Android.','Aplikasi Android diperlukan','Buka aplikasi Android','Segarkan','Tidak terhubung','Alat dibuka.','Permintaan dikirim ke Android.','Cadangkan citra boot'],
    ja: ['root 権限','root 権限なし','root 権限が必要です','デバイスにアクセスするには Android アプリを開いてください。','デバイスが接続されていません','利用できません','Windows をアンマウント','マウント先','このブラウザーに保存されています。','デバイスの設定には Android アプリが必要です。','Android アプリが必要です','Android アプリを開く','更新','未接続','ツールを開きました。','Android にリクエストを送信しました。','起動イメージをバックアップ'],
    ka: ['Root წვდომა','Root წვდომა არ არის','საჭიროა Root წვდომა','მოწყობილობაზე წვდომისთვის გახსენით Android აპი.','მოწყობილობა დაკავშირებული არ არის','მიუწვდომელია','Windows-ის მოხსნა','მიერთების დანიშნულება','შენახულია ამ ბრაუზერში.','მოწყობილობის პარამეტრებისთვის საჭიროა Android აპი.','საჭიროა Android აპი','Android აპის გახსნა','განახლება','არ არის დაკავშირებული','ხელსაწყო გაიხსნა.','მოთხოვნა გაიგზავნა Android-ში.','ჩატვირთვის იმიჯის სარეზერვო ასლის შექმნა'],
    ko: ['루트 권한','루트 권한 없음','루트 권한 필요','기기에 접근하려면 Android 앱을 여세요.','기기가 연결되지 않음','사용할 수 없음','Windows 마운트 해제','마운트 위치','이 브라우저에 저장됩니다.','기기 설정에는 Android 앱이 필요합니다.','Android 앱 필요','Android 앱 열기','새로고침','연결되지 않음','도구를 열었습니다.','Android에 요청을 보냈습니다.','부팅 이미지 백업'],
    ms: ['Akses root','Tiada akses root','Akses root diperlukan','Buka aplikasi Android untuk mengakses peranti anda.','Peranti tidak disambungkan','Tidak tersedia','Nyahlekap Windows','Destinasi lekapan','Disimpan dalam pelayar ini.','Keutamaan peranti memerlukan aplikasi Android.','Aplikasi Android diperlukan','Buka aplikasi Android','Muat semula','Tidak disambungkan','Alat dibuka.','Permintaan dihantar ke Android.','Sandarkan imej but'],
    nl: ['Roottoegang','Geen roottoegang','Roottoegang vereist','Open de Android-app om je apparaat te benaderen.','Apparaat niet verbonden','Niet beschikbaar','Windows ontkoppelen','Koppellocatie','Opgeslagen in deze browser.','Apparaatvoorkeuren vereisen de Android-app.','Android-app vereist','Android-app openen','Vernieuwen','Niet verbonden','Hulpmiddel geopend.','Verzoek naar Android verzonden.','Back-up van opstartimage maken'],
    pl: ['Dostęp root','Brak dostępu root','Wymagany dostęp root','Otwórz aplikację Android, aby uzyskać dostęp do urządzenia.','Urządzenie nie jest połączone','Niedostępne','Odmontuj Windows','Miejsce montowania','Zapisano w tej przeglądarce.','Preferencje urządzenia wymagają aplikacji Android.','Wymagana aplikacja Android','Otwórz aplikację Android','Odśwież','Brak połączenia','Otwarto narzędzie.','Wysłano żądanie do Androida.','Utwórz kopię obrazu rozruchowego'],
    pt: ['Acesso root','Sem acesso root','Acesso root necessário','Abra o aplicativo Android para acessar seu dispositivo.','Dispositivo não conectado','Indisponível','Desmontar Windows','Destino da montagem','Salvo neste navegador.','As preferências do dispositivo exigem o aplicativo Android.','Aplicativo Android necessário','Abrir aplicativo Android','Atualizar','Não conectado','Ferramenta aberta.','Solicitação enviada ao Android.','Fazer backup da imagem de inicialização'],
    ro: ['Acces root','Fără acces root','Este necesar accesul root','Deschide aplicația Android pentru a accesa dispozitivul.','Dispozitiv neconectat','Indisponibil','Demontează Windows','Destinația montării','Salvat în acest browser.','Preferințele dispozitivului necesită aplicația Android.','Este necesară aplicația Android','Deschide aplicația Android','Reîmprospătează','Neconectat','Instrumentul a fost deschis.','Cerere trimisă către Android.','Creează o copie a imaginii de pornire'],
    ru: ['Root-доступ','Нет root-доступа','Требуется root-доступ','Откройте приложение Android для доступа к устройству.','Устройство не подключено','Недоступно','Отключить Windows','Точка монтирования','Сохранено в этом браузере.','Для настроек устройства требуется приложение Android.','Требуется приложение Android','Открыть приложение Android','Обновить','Не подключено','Инструмент открыт.','Запрос отправлен в Android.','Создать резервную копию загрузочного образа'],
    th: ['สิทธิ์รูท','ไม่มีสิทธิ์รูท','ต้องใช้สิทธิ์รูท','เปิดแอป Android เพื่อเข้าถึงอุปกรณ์ของคุณ','ไม่ได้เชื่อมต่ออุปกรณ์','ไม่พร้อมใช้งาน','ยกเลิกการเมานต์ Windows','ตำแหน่งเมานต์','บันทึกไว้ในเบราว์เซอร์นี้','การตั้งค่าอุปกรณ์ต้องใช้แอป Android','ต้องใช้แอป Android','เปิดแอป Android','รีเฟรช','ไม่ได้เชื่อมต่อ','เปิดเครื่องมือแล้ว','ส่งคำขอไปยัง Android แล้ว','สำรองอิมเมจบูต'],
    tr: ['Root erişimi','Root erişimi yok','Root erişimi gerekli','Cihazınıza erişmek için Android uygulamasını açın.','Cihaz bağlı değil','Kullanılamıyor','Windows bağlantısını kaldır','Bağlama konumu','Bu tarayıcıda kaydedildi.','Cihaz tercihleri Android uygulamasını gerektirir.','Android uygulaması gerekli','Android uygulamasını aç','Yenile','Bağlı değil','Araç açıldı.','İstek Android’e gönderildi.','Önyükleme görüntüsünü yedekle'],
    uk: ['Root-доступ','Немає root-доступу','Потрібен root-доступ','Відкрийте застосунок Android для доступу до пристрою.','Пристрій не підключено','Недоступно','Відмонтувати Windows','Точка монтування','Збережено в цьому браузері.','Налаштування пристрою потребують застосунку Android.','Потрібен застосунок Android','Відкрити застосунок Android','Оновити','Не підключено','Інструмент відкрито.','Запит надіслано до Android.','Створити резервну копію завантажувального образу'],
    vi: ['Quyền root','Không có quyền root','Cần quyền root','Mở ứng dụng Android để truy cập thiết bị.','Thiết bị chưa kết nối','Không khả dụng','Ngắt gắn Windows','Vị trí gắn','Đã lưu trong trình duyệt này.','Tùy chọn thiết bị cần ứng dụng Android.','Cần ứng dụng Android','Mở ứng dụng Android','Làm mới','Chưa kết nối','Đã mở công cụ.','Đã gửi yêu cầu đến Android.','Sao lưu ảnh khởi động'],
    'zh-Hans': ['Root 权限','无 Root 权限','需要 Root 权限','打开 Android 应用以访问你的设备。','设备未连接','不可用','卸载 Windows','挂载位置','已保存在此浏览器中。','设备偏好设置需要 Android 应用。','需要 Android 应用','打开 Android 应用','刷新','未连接','工具已打开。','已向 Android 发送请求。','备份启动镜像'],
    'zh-Hant': ['Root 權限','無 Root 權限','需要 Root 權限','開啟 Android 應用程式以存取你的裝置。','裝置未連線','無法使用','卸載 Windows','掛載位置','已儲存在此瀏覽器中。','裝置偏好設定需要 Android 應用程式。','需要 Android 應用程式','開啟 Android 應用程式','重新整理','未連線','工具已開啟。','已向 Android 傳送要求。','備份開機映像']
  };
  const dialogKeys = ['Apply this action to this device?', 'Connecting to device…', 'Android app', 'Windows utility'];
  const dialogRows = {
    en: dialogKeys,
    ar: ['تطبيق هذا الإجراء على هذا الجهاز؟','جارٍ الاتصال بالجهاز…','تطبيق Android','أداة Windows'],
    az: ['Bu əməliyyat bu cihaza tətbiq edilsin?','Cihaza qoşulur…','Android tətbiqi','Windows köməkçi proqramı'],
    be: ['Ужыць гэтае дзеянне да гэтай прылады?','Падключэнне да прылады…','Праграма Android','Утыліта Windows'],
    cs: ['Provést tuto akci na tomto zařízení?','Připojování k zařízení…','Aplikace pro Android','Nástroj Windows'],
    de: ['Diese Aktion auf diesem Gerät ausführen?','Verbindung mit dem Gerät wird hergestellt…','Android-App','Windows-Dienstprogramm'],
    es: ['¿Aplicar esta acción a este dispositivo?','Conectando al dispositivo…','Aplicación de Android','Utilidad de Windows'],
    fa: ['این اقدام روی این دستگاه اعمال شود؟','در حال اتصال به دستگاه…','برنامهٔ Android','ابزار Windows'],
    fr: ['Appliquer cette action à cet appareil ?','Connexion à l’appareil…','Application Android','Utilitaire Windows'],
    fil: ['Ilapat ang aksyong ito sa device na ito?','Kumokonekta sa device…','App para sa Android','Utility para sa Windows'],
    id: ['Terapkan tindakan ini pada perangkat ini?','Menghubungkan ke perangkat…','Aplikasi Android','Utilitas Windows'],
    ja: ['このデバイスでこの操作を実行しますか？','デバイスに接続しています…','Android アプリ','Windows ユーティリティ'],
    ka: ['ეს მოქმედება ამ მოწყობილობაზე შესრულდეს?','მოწყობილობასთან დაკავშირება…','Android აპი','Windows-ის უტილიტა'],
    ko: ['이 기기에 이 작업을 적용할까요?','기기에 연결하는 중…','Android 앱','Windows 유틸리티'],
    ms: ['Laksanakan tindakan ini pada peranti ini?','Menyambung ke peranti…','Aplikasi Android','Utiliti Windows'],
    nl: ['Deze actie op dit apparaat uitvoeren?','Verbinding maken met apparaat…','Android-app','Windows-hulpprogramma'],
    pl: ['Zastosować tę akcję na tym urządzeniu?','Łączenie z urządzeniem…','Aplikacja Android','Narzędzie Windows'],
    pt: ['Aplicar esta ação a este dispositivo?','Conectando ao dispositivo…','Aplicativo Android','Utilitário do Windows'],
    ro: ['Aplici această acțiune pe acest dispozitiv?','Conectare la dispozitiv…','Aplicație Android','Utilitar Windows'],
    ru: ['Выполнить это действие на этом устройстве?','Подключение к устройству…','Приложение Android','Утилита Windows'],
    th: ['ใช้การดำเนินการนี้กับอุปกรณ์นี้หรือไม่?','กำลังเชื่อมต่อกับอุปกรณ์…','แอป Android','ยูทิลิตี Windows'],
    tr: ['Bu işlem bu cihaza uygulansın mı?','Cihaza bağlanılıyor…','Android uygulaması','Windows yardımcı programı'],
    uk: ['Виконати цю дію на цьому пристрої?','Підключення до пристрою…','Застосунок Android','Утиліта Windows'],
    vi: ['Áp dụng thao tác này cho thiết bị này?','Đang kết nối với thiết bị…','Ứng dụng Android','Tiện ích Windows'],
    'zh-Hans': ['将此操作应用于此设备？','正在连接设备…','Android 应用','Windows 实用工具'],
    'zh-Hant': ['要將此操作套用到此裝置嗎？','正在連線至裝置…','Android 應用程式','Windows 工具程式']
  };
  const aliases = Object.freeze({
    'Mount demo storage': 'Mount Windows',
    'Unmount demo storage': 'Unmount Windows',
    'Try the Windows storage workflow in demo mode': 'Open the Android app to access your device.',
    'Hardware preferences apply to this demo workspace.': 'Device preferences require the Android app.',
    'Saved on this browser. Import a configuration to use your settings elsewhere.': 'Saved on this browser.'
  });
  const mountLabels = {
    en:'Mount Windows', ar:'تركيب Windows', az:'Windows-u qoş', be:'Прымантаваць Windows',
    cs:'Připojit Windows', de:'Windows einhängen', es:'Montar Windows', fa:'اتصال Windows',
    fr:'Monter Windows', fil:'I-mount ang Windows', id:'Pasang Windows', ja:'Windows をマウント',
    ka:'Windows-ის მიერთება', ko:'Windows 마운트', ms:'Lekap Windows', nl:'Windows koppelen',
    pl:'Zamontuj Windows', pt:'Montar Windows', ro:'Montează Windows', ru:'Подключить Windows',
    th:'เมานต์ Windows', tr:'Windows’u bağla', uk:'Змонтувати Windows', vi:'Gắn Windows',
    'zh-Hans':'挂载 Windows', 'zh-Hant':'掛載 Windows'
  };
  const grantedLabels = {"en":"Root access granted","ar":"تم منح صلاحيات الروت","az":"Root girişi verildi","be":"Root-доступ прадастаўлены","cs":"Přístup root udělen","de":"Root-Zugriff gewährt","es":"Acceso root concedido","fa":"دسترسی روت اعطا شد","fr":"Accès root accordé","fil":"Pinayagan ang root access","id":"Akses root diberikan","ja":"root 権限が許可されました","ka":"Root წვდომა მინიჭებულია","ko":"루트 권한이 부여됨","ms":"Akses root diberikan","nl":"Roottoegang verleend","pl":"Przyznano dostęp root","pt":"Acesso root concedido","ro":"Acces root acordat","ru":"Root-доступ предоставлен","th":"ได้รับสิทธิ์รูทแล้ว","tr":"Root erişimi verildi","uk":"Root-доступ надано","vi":"Đã cấp quyền root","zh-Hans":"已授予 Root 权限","zh-Hant":"已授予 Root 權限"};
  for (const [code, values] of Object.entries(rows)) {
    if (values.length !== keys.length) throw new Error('Incomplete supplemental interface copy: ' + code);
    const dictionary = registry.translations[code] ||= {};
    keys.forEach((key, index) => { dictionary[key] = values[index]; });
    if (dialogRows[code]?.length !== dialogKeys.length) throw new Error('Incomplete supplemental dialog copy: ' + code);
    dialogKeys.forEach((key, index) => { dictionary[key] = dialogRows[code][index]; });
    dictionary['Root access granted'] = grantedLabels[code];
    dictionary.Telegram = 'Telegram';
    dictionary['Mount Windows'] ||= mountLabels[code];
    const destination = dictionary['Mount destination'];
    const separator = ['ja','zh-Hans','zh-Hant'].includes(code) ? '：' : ': ';
    dictionary['Mount destination:'] = destination + separator.trimEnd();
    dictionary['Mount destination: '] = destination + separator;
    dictionary['Mount destination: {path}'] = destination + separator + '{path}';
    for (const path of ['/mnt/Windows','/storage/emulated/0/Windows']) dictionary['Mount destination: ' + path] = destination + separator + path;
    for (const [oldKey, cleanKey] of Object.entries(aliases)) {
      if (dictionary[cleanKey]) dictionary[oldKey] = dictionary[cleanKey];
    }
  }
  const permissionKeys = ['Permissions','Storage permission','Access shared files and boot backups.','Granted','Not granted','Open the Android app to manage storage permission.'];
  const permissionRows = {
    en: permissionKeys,
    ar: ['الأذونات','إذن التخزين','الوصول إلى الملفات المشتركة ونسخ الإقلاع الاحتياطية.','ممنوح','غير ممنوح','افتح تطبيق Android لإدارة إذن التخزين.'],
    az: ['İcazələr','Yaddaş icazəsi','Paylaşılan fayllara və açılış ehtiyat nüsxələrinə giriş.','İcazə verilib','İcazə verilməyib','Yaddaş icazəsini idarə etmək üçün Android tətbiqini açın.'],
    be: ['Дазволы','Дазвол на сховішча','Доступ да агульных файлаў і рэзервовых копій загрузкі.','Дазволена','Не дазволена','Адкрыйце праграму Android, каб кіраваць дазволам на сховішча.'],
    cs: ['Oprávnění','Přístup k úložišti','Přístup ke sdíleným souborům a zálohám spouštění.','Povoleno','Nepovoleno','Otevřete aplikaci Android a spravujte přístup k úložišti.'],
    de: ['Berechtigungen','Speicherzugriff','Zugriff auf gemeinsame Dateien und Boot-Backups.','Erteilt','Nicht erteilt','Öffne die Android-App, um den Speicherzugriff zu verwalten.'],
    es: ['Permisos','Permiso de almacenamiento','Accede a archivos compartidos y copias de arranque.','Concedido','No concedido','Abre la aplicación de Android para gestionar el permiso de almacenamiento.'],
    fa: ['مجوزها','مجوز ذخیره‌سازی','دسترسی به فایل‌های مشترک و پشتیبان‌های راه‌اندازی.','داده شده','داده نشده','برای مدیریت مجوز ذخیره‌سازی، برنامهٔ Android را باز کنید.'],
    fr: ['Autorisations','Accès au stockage','Accès aux fichiers partagés et aux sauvegardes de démarrage.','Autorisé','Non autorisé','Ouvrez l’application Android pour gérer l’accès au stockage.'],
    fil: ['Mga pahintulot','Pahintulot sa storage','I-access ang mga shared file at backup ng boot.','Pinayagan','Hindi pinayagan','Buksan ang Android app para pamahalaan ang pahintulot sa storage.'],
    id: ['Izin','Izin penyimpanan','Akses file bersama dan cadangan boot.','Diizinkan','Belum diizinkan','Buka aplikasi Android untuk mengelola izin penyimpanan.'],
    ja: ['権限','ストレージ権限','共有ファイルと起動バックアップにアクセスします。','許可済み','未許可','ストレージ権限を管理するには Android アプリを開いてください。'],
    ka: ['ნებართვები','საცავზე წვდომა','წვდომა საერთო ფაილებსა და ჩატვირთვის სარეზერვო ასლებზე.','ნებადართულია','არ არის ნებადართული','საცავზე წვდომის სამართავად გახსენით Android აპი.'],
    ko: ['권한','저장소 권한','공유 파일과 부팅 백업에 접근합니다.','허용됨','허용되지 않음','저장소 권한을 관리하려면 Android 앱을 여세요.'],
    ms: ['Kebenaran','Kebenaran storan','Akses fail kongsi dan sandaran but.','Dibenarkan','Belum dibenarkan','Buka aplikasi Android untuk mengurus kebenaran storan.'],
    nl: ['Machtigingen','Opslagtoegang','Toegang tot gedeelde bestanden en opstartback-ups.','Toegestaan','Niet toegestaan','Open de Android-app om opslagtoegang te beheren.'],
    pl: ['Uprawnienia','Dostęp do pamięci','Dostęp do współdzielonych plików i kopii rozruchowych.','Przyznano','Nie przyznano','Otwórz aplikację Android, aby zarządzać dostępem do pamięci.'],
    pt: ['Permissões','Permissão de armazenamento','Acesse arquivos compartilhados e backups de inicialização.','Concedida','Não concedida','Abra o aplicativo Android para gerenciar a permissão de armazenamento.'],
    ro: ['Permisiuni','Acces la stocare','Accesează fișierele partajate și copiile de pornire.','Acordat','Neacordat','Deschide aplicația Android pentru a gestiona accesul la stocare.'],
    ru: ['Разрешения','Доступ к хранилищу','Доступ к общим файлам и резервным копиям загрузки.','Предоставлен','Не предоставлен','Откройте приложение Android для управления доступом к хранилищу.'],
    th: ['สิทธิ์การเข้าถึง','สิทธิ์พื้นที่เก็บข้อมูล','เข้าถึงไฟล์ที่แชร์และข้อมูลสำรองการบูต','อนุญาตแล้ว','ยังไม่ได้อนุญาต','เปิดแอป Android เพื่อจัดการสิทธิ์พื้นที่เก็บข้อมูล'],
    tr: ['İzinler','Depolama izni','Paylaşılan dosyalara ve önyükleme yedeklerine erişin.','Verildi','Verilmedi','Depolama iznini yönetmek için Android uygulamasını açın.'],
    uk: ['Дозволи','Доступ до сховища','Доступ до спільних файлів і резервних копій завантаження.','Надано','Не надано','Відкрийте застосунок Android, щоб керувати доступом до сховища.'],
    vi: ['Quyền truy cập','Quyền lưu trữ','Truy cập tệp dùng chung và bản sao lưu khởi động.','Đã cấp','Chưa cấp','Mở ứng dụng Android để quản lý quyền lưu trữ.'],
    'zh-Hans': ['权限','存储权限','访问共享文件和启动备份。','已授权','未授权','打开 Android 应用以管理存储权限。'],
    'zh-Hant': ['權限','儲存空間權限','存取共用檔案與開機備份。','已授權','未授權','開啟 Android 應用程式以管理儲存空間權限。']
  };
  for (const [code, values] of Object.entries(permissionRows)) {
    if (values.length !== permissionKeys.length) throw new Error('Incomplete permission copy: ' + code);
    const dictionary = registry.translations[code] ||= {};
    permissionKeys.forEach((key, index) => { dictionary[key] = values[index]; });
  }
  // Optional source-copy helper for callers. This does not change the translation engine.
  window.WOANoDemoCopy = Object.freeze({ aliases, cleanEnglish: text => aliases[text] || text });
  const confirmationTranslations = [
    ["ar","تأكيد إقلاع Windows","اختر شريط تمرير أو زر تأكيد","تمرير","زر"],
    ["az","Windows yüklənməsinin təsdiqi","Sürüşdürmə və ya təsdiq düyməsini seçin","Sürüşdürmə","Düymə"],
    ["be","Пацвярджэнне запуску Windows","Выберыце паўзунок або кнопку пацвярджэння","Паўзунок","Кнопка"],
    ["bn","Windows বুট নিশ্চিতকরণ","স্লাইডার বা নিশ্চিতকরণ বোতাম বেছে নিন","স্লাইড","বোতাম"],
    ["cs","Potvrzení spuštění Windows","Vyberte posuvník nebo potvrzovací tlačítko","Posuvník","Tlačítko"],
    ["de","Windows-Start bestätigen","Wähle einen Schieberegler oder eine Bestätigungstaste","Schieben","Taste"],
    ["el","Επιβεβαίωση εκκίνησης Windows","Επιλέξτε ρυθμιστικό ή κουμπί επιβεβαίωσης","Σύρσιμο","Κουμπί"],
    ["es","Confirmación de arranque de Windows","Elige un deslizador o un botón de confirmación","Deslizar","Botón"],
    ["fa","تأیید راه‌اندازی Windows","نوار لغزنده یا دکمهٔ تأیید را انتخاب کنید","کشیدن","دکمه"],
    ["fil","Pagkumpirma sa pag-boot ng Windows","Pumili ng slider o button sa pagkumpirma","I-slide","Button"],
    ["fr","Confirmation du démarrage de Windows","Choisissez un curseur ou un bouton de confirmation","Glisser","Bouton"],
    ["he","אישור אתחול Windows","בחירת מחוון החלקה או כפתור אישור","החלקה","כפתור"],
    ["hi","Windows बूट की पुष्टि","स्लाइडर या पुष्टि बटन चुनें","स्लाइड","बटन"],
    ["id","Konfirmasi boot Windows","Pilih penggeser atau tombol konfirmasi","Geser","Tombol"],
    ["it","Conferma avvio di Windows","Scegli un cursore o un pulsante di conferma","Scorri","Pulsante"],
    ["ja","Windows 起動の確認","スライダーまたは確認ボタンを選択","スライド","ボタン"],
    ["ka","Windows-ის ჩატვირთვის დადასტურება","აირჩიეთ სლაიდერი ან დადასტურების ღილაკი","გასრიალება","ღილაკი"],
    ["ko","Windows 부팅 확인","슬라이더 또는 확인 버튼을 선택하세요","밀기","버튼"],
    ["ms","Pengesahan but Windows","Pilih peluncur atau butang pengesahan","Leret","Butang"],
    ["nl","Opstarten van Windows bevestigen","Kies een schuifregelaar of een bevestigingsknop","Schuiven","Knop"],
    ["pl","Potwierdzenie uruchomienia Windows","Wybierz suwak lub przycisk potwierdzenia","Przesuń","Przycisk"],
    ["pt","Confirmação de arranque do Windows","Escolha um controlo deslizante ou um botão de confirmação","Deslizar","Botão"],
    ["ro","Confirmarea pornirii Windows","Alegeți un glisor sau un buton de confirmare","Glisare","Buton"],
    ["ru","Подтверждение загрузки Windows","Выберите ползунок или кнопку подтверждения","Сдвиг","Кнопка"],
    ["sv","Bekräfta Windows-start","Välj ett reglage eller en bekräftelseknapp","Dra","Knapp"],
    ["th","ยืนยันการบูต Windows","เลือกตัวเลื่อนหรือปุ่มยืนยัน","เลื่อน","ปุ่ม"],
    ["tr","Windows açılış onayı","Kaydırıcı veya onay düğmesi seçin","Kaydır","Düğme"],
    ["uk","Підтвердження запуску Windows","Виберіть повзунок або кнопку підтвердження","Повзунок","Кнопка"],
    ["vi","Xác nhận khởi động Windows","Chọn thanh trượt hoặc nút xác nhận","Trượt","Nút"],
    ["zh-Hans","Windows 启动确认","选择滑动或按钮确认","滑动","按钮"],
    ["zh-Hant","Windows 啟動確認","選擇滑動或按鈕確認","滑動","按鈕"]
  ];
  for (const [code, title, description, slide, button] of confirmationTranslations) {
    const dictionary = registry.translations[code] ?? (registry.translations[code] = {});
    Object.assign(dictionary, {
      'Windows boot confirmation': title,
      'Choose a slider or a confirmation button': description,
      'Slide': slide,
      'Button': button
    });
  }

})();
