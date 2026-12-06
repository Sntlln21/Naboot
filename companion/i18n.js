/* Local interface translations. Product names, paths, and user file contents stay intact. */
(() => {
  'use strict';
  const localeRegistry = window.WOALocales;
  const languages = localeRegistry?.languages || Object.freeze({ en: 'English', fil: 'Filipino', es: 'Español', id: 'Bahasa Indonesia', 'zh-Hans': '简体中文' });
  const codes = ['fil', 'es', 'id', 'zh-Hans'];
  const catalog = new Map();
  const add = rows => rows.forEach(([english, ...translations]) => catalog.set(english, Object.fromEntries(codes.map((code, i) => [code, translations[i]]))));
  add([
    ['Skip to content','Lumaktaw sa nilalaman','Saltar al contenido','Lewati ke konten','跳转到内容'],
    ['Demo workspace','Demo na workspace','Espacio de demostración','Ruang kerja demo','演示工作区'],
    ['Home','Tahanan','Inicio','Beranda','首页'],
    ['Device','Device','Dispositivo','Perangkat','设备'],
    ['Boot Manager','Tagapamahala ng Boot','Gestor de arranque','Pengelola Boot','启动管理器'],
    ['Storage','Imbakan','Almacenamiento','Penyimpanan','存储'],
    ['Toolbox','Mga tool','Herramientas','Kotak Alat','工具箱'],
    ['Preferences','Mga kagustuhan','Preferencias','Preferensi','偏好设置'],
    ['Xiaomi Pad 5 with a white Windows logo on a black screen','Xiaomi Pad 5 na may puting logo ng Windows sa itim na screen','Xiaomi Pad 5 con un logotipo blanco de Windows sobre una pantalla negra','Xiaomi Pad 5 dengan logo Windows putih pada layar hitam','Xiaomi Pad 5 黑色屏幕上显示白色 Windows 徽标'],
    ['DUAL BOOT DEVICE','DUAL BOOT NA DEVICE','DISPOSITIVO DE ARRANQUE DUAL','PERANGKAT DUAL BOOT','双系统设备'],
    ['SAMPLE','HALIMBAWA','EJEMPLO','CONTOH','示例'],
    ['Sample','Halimbawa','Ejemplo','Contoh','示例'],
    ['GB RAM','GB RAM','GB de RAM','GB RAM','GB 内存'],
    ['Panel','Screen','Pantalla','Layar','屏幕'],
    ['Boot slot','Boot slot','Ranura de arranque','Slot boot','启动槽位'],
    ['Config export','Pag-export ng config','Exportación','Ekspor konfigurasi','配置导出'],
    ['Last boot backup','Huling backup ng boot','Última copia de arranque','Cadangan boot terakhir','上次启动备份'],
    ['Never','Hindi pa','Nunca','Belum pernah','从未'],
    ['Quick actions','Mabilis na mga aksyon','Acciones rápidas','Tindakan cepat','快捷操作'],
    ['Quickboot to Windows','Mabilis na boot sa Windows','Arranque rápido de Windows','Boot cepat ke Windows','快速启动 Windows'],
    ['Preview the modem, UEFI, and boot workflow','I-preview ang daloy ng modem, UEFI, at boot','Vista previa del flujo de módem, UEFI y arranque','Pratinjau alur modem, UEFI, dan boot','预览调制解调器、UEFI 和启动流程'],
    ['Export configuration','I-export ang configuration','Exportar configuración','Ekspor konfigurasi','导出配置'],
    ['Download your saved preferences as a JSON file','I-download ang na-save na kagustuhan bilang JSON file','Descarga tus preferencias guardadas como archivo JSON','Unduh preferensi tersimpan sebagai berkas JSON','将已保存的偏好设置下载为 JSON 文件'],
    ['Mount Windows','I-mount ang Windows','Montar Windows','Pasang Windows','挂载 Windows'],
    ['Try the Windows storage workflow in demo mode','Subukan ang daloy ng Windows storage sa demo mode','Prueba el flujo de almacenamiento de Windows en modo demo','Coba alur penyimpanan Windows dalam mode demo','在演示模式中体验 Windows 存储流程'],
    ['Not mounted','Hindi naka-mount','Sin montar','Belum dipasang','未挂载'],
    ['Support','Suporta','Soporte','Dukungan','支持'],
    ['Explore the WOA Project on GitHub','Tuklasin ang WOA Project sa GitHub','Explora WOA Project en GitHub','Jelajahi WOA Project di GitHub','在 GitHub 上了解 WOA Project'],
    ['Telegram community and support','Komunidad at suporta sa Telegram','Comunidad y soporte en Telegram','Komunitas dan dukungan Telegram','Telegram 社区与支持'],
    ['Recent activity','Kamakailang aktibidad','Actividad reciente','Aktivitas terbaru','最近活动'],
    ['Export','I-export','Exportar','Ekspor','导出'],
    ['Clear','Burahin','Borrar','Hapus','清除'],
    ['A fresh start','Bagong simula','Un nuevo comienzo','Awal yang baru','全新开始'],
    ['Your workspace activity will appear here.','Dito lilitaw ang aktibidad ng iyong workspace.','La actividad de tu espacio aparecerá aquí.','Aktivitas ruang kerja Anda akan muncul di sini.','工作区活动将显示在这里。'],
    ['Made for your Windows on ARM journey.','Para sa iyong paglalakbay sa Windows on ARM.','Para tu experiencia con Windows on ARM.','Untuk perjalanan Windows on ARM Anda.','为你的 Windows on ARM 之旅而打造。'],
    ['Your workspace is ready','Handa na ang iyong workspace','Tu espacio está listo','Ruang kerja Anda siap','工作区已就绪'],
    ['Actions and configuration changes appear here.','Dito lilitaw ang mga aksyon at pagbabago sa configuration.','Las acciones y cambios de configuración aparecen aquí.','Tindakan dan perubahan konfigurasi muncul di sini.','操作和配置更改将显示在这里。'],
    ['Make this workspace feel like yours. Device settings are saved for the demo.','Iangkop ang workspace sa iyo. Naka-save ang mga setting ng device para sa demo.','Personaliza este espacio. Los ajustes del dispositivo se guardan para la demo.','Sesuaikan ruang kerja ini. Pengaturan perangkat disimpan untuk demo.','按你的喜好设置工作区。设备设置将保存用于演示。'],
    ['Boot','Boot','Arranque','Boot','启动'],
    ['Quickboot','Mabilis na boot','Arranque rápido','Boot cepat','快速启动'],
    ['Boot straight into Windows after a reboot','Direktang mag-boot sa Windows pagkatapos mag-reboot','Iniciar Windows directamente tras reiniciar','Langsung boot ke Windows setelah memulai ulang','重新启动后直接进入 Windows'],
    ['Mounting','Pag-mount','Montaje','Pemasangan','挂载'],
    ['Mount the Windows partition automatically on Android','Awtomatikong i-mount ang Windows partition sa Android','Montar automáticamente la partición de Windows en Android','Pasang partisi Windows secara otomatis di Android','在 Android 中自动挂载 Windows 分区'],
    ['Rotation lock','Lock ng pag-ikot','Bloqueo de rotación','Kunci rotasi','旋转锁定'],
    ['Lock the display to landscape inside Windows','I-lock ang screen sa landscape sa loob ng Windows','Bloquear la pantalla en horizontal en Windows','Kunci layar ke lanskap di Windows','在 Windows 中将屏幕锁定为横向'],
    ['App settings','Mga setting ng app','Ajustes de la aplicación','Pengaturan aplikasi','应用设置'],
    ['Start on','Magsimula sa','Iniciar en','Mulai di','默认启动系统'],
    ['Confirm before flashing','Kumpirmahin bago mag-flash','Confirmar antes de flashear','Konfirmasi sebelum flashing','刷写前确认'],
    ['Ask before writing to a boot partition','Magtanong bago sumulat sa boot partition','Preguntar antes de escribir en una partición de arranque','Tanyakan sebelum menulis ke partisi boot','写入启动分区前询问'],
    ['Confirm before quickboot','Kumpirmahin bago ang mabilis na boot','Confirmar antes del arranque rápido','Konfirmasi sebelum boot cepat','快速启动前确认'],
    ['Show the quickboot dialog before rebooting','Ipakita ang dialog ng mabilis na boot bago mag-reboot','Mostrar el diálogo de arranque rápido antes de reiniciar','Tampilkan dialog boot cepat sebelum memulai ulang','重新启动前显示快速启动对话框'],
    ['Haptic feedback','Haptic feedback','Respuesta háptica','Umpan balik haptik','触觉反馈'],
    ['Vibrate on long tasks and confirmations','Mag-vibrate sa mahahabang gawain at pagkumpirma','Vibrar en tareas largas y confirmaciones','Getarkan pada tugas panjang dan konfirmasi','执行较长任务和确认时振动'],
    ['Language','Wika','Idioma','Bahasa','语言'],
    ['Choose the app language','Piliin ang wika ng app','Elige el idioma de la aplicación','Pilih bahasa aplikasi','选择应用语言'],
    ['English interface','Interface sa Ingles','Interfaz en inglés','Antarmuka bahasa Inggris','英语界面'],
    ['Advanced','Advanced','Avanzado','Lanjutan','高级'],
    ['Interface theme','Tema ng interface','Tema de la interfaz','Tema antarmuka','界面主题'],
    ['Choose the app appearance','Piliin ang hitsura ng app','Elige la apariencia de la aplicación','Pilih tampilan aplikasi','选择应用外观'],
    ['Light','Maliwanag','Claro','Terang','浅色'],
    ['Dark','Madilim','Oscuro','Gelap','深色'],
    ['System','Sistema','Sistema','Sistem','跟随系统'],
    ['Require confirmation for QS quickboot tile','Humingi ng kumpirmasyon para sa QS quickboot tile','Pedir confirmación en el acceso rápido de arranque','Minta konfirmasi untuk ubin boot cepat QS','快捷设置快速启动磁贴需要确认'],
    ['Ask before quickboot from Quick Settings','Magtanong bago ang mabilis na boot mula sa Quick Settings','Preguntar antes del arranque desde ajustes rápidos','Tanyakan sebelum boot cepat dari Pengaturan Cepat','从快捷设置快速启动前询问'],
    ['Require unlocked screen for quickboot','Humingi ng naka-unlock na screen bago ang mabilis na boot','Exigir pantalla desbloqueada para el arranque rápido','Wajibkan layar terbuka untuk boot cepat','快速启动需要解锁屏幕'],
    ['Unlock Android before starting quickboot','I-unlock ang Android bago simulan ang mabilis na boot','Desbloquear Android antes de iniciar el arranque rápido','Buka kunci Android sebelum boot cepat','开始快速启动前解锁 Android'],
    ['Mount Windows to /mnt instead of /sdcard','I-mount ang Windows sa /mnt sa halip na /sdcard','Montar Windows en /mnt en lugar de /sdcard','Pasang Windows ke /mnt, bukan /sdcard','将 Windows 挂载到 /mnt 而非 /sdcard'],
    ['Auto-unmount Windows','Awtomatikong i-unmount ang Windows','Desmontar Windows automáticamente','Lepas Windows otomatis','自动卸载 Windows'],
    ['Unmount before switching operating systems','I-unmount bago magpalit ng operating system','Desmontar antes de cambiar de sistema operativo','Lepas sebelum beralih sistem operasi','切换操作系统前卸载'],
    ['Disable checking for updates','Huwag suriin ang mga update','Desactivar búsqueda de actualizaciones','Nonaktifkan pemeriksaan pembaruan','禁用更新检查'],
    ['Turn off automatic app update checks','I-off ang awtomatikong pagsuri ng update ng app','Desactivar comprobaciones automáticas de actualizaciones','Matikan pemeriksaan pembaruan aplikasi otomatis','关闭应用自动更新检查'],
    ['Your configuration','Iyong configuration','Tu configuración','Konfigurasi Anda','你的配置'],
    ['Download preferences to a JSON file','I-download ang mga kagustuhan sa JSON file','Descargar preferencias a un archivo JSON','Unduh preferensi ke berkas JSON','将偏好设置下载为 JSON 文件'],
    ['Import configuration','I-import ang configuration','Importar configuración','Impor konfigurasi','导入配置'],
    ['Restore settings from an exported JSON file','Ibalik ang mga setting mula sa na-export na JSON file','Restaurar ajustes desde un archivo JSON exportado','Pulihkan pengaturan dari berkas JSON yang diekspor','从导出的 JSON 文件恢复设置'],
    ['Reset preferences','I-reset ang mga kagustuhan','Restablecer preferencias','Reset preferensi','重置偏好设置'],
    ['Return to the default workspace settings','Bumalik sa mga default na setting ng workspace','Volver a los ajustes predeterminados del espacio','Kembali ke pengaturan ruang kerja bawaan','恢复工作区默认设置'],
    ['Saved on this browser. Import a configuration to use your settings elsewhere.','Naka-save sa browser na ito. Mag-import ng configuration upang magamit ang iyong mga setting sa iba.','Guardado en este navegador. Importa una configuración para usar tus ajustes en otro lugar.','Disimpan di browser ini. Impor konfigurasi untuk menggunakan pengaturan di tempat lain.','保存在此浏览器中。可导入配置以在其他地方使用这些设置。'],
    ['Hardware preferences apply to this demo workspace.','Ang mga kagustuhan sa hardware ay para sa demo workspace na ito.','Las preferencias de hardware se aplican a este espacio de demostración.','Preferensi perangkat keras berlaku untuk ruang kerja demo ini.','硬件偏好设置适用于此演示工作区。'],
    ['Usage and mount status for Android and Windows.','Paggamit at mount status ng Android at Windows.','Uso y estado de montaje de Android y Windows.','Penggunaan dan status pemasangan Android dan Windows.','Android 和 Windows 的使用情况与挂载状态。'],
    ['Internal storage','Panloob na imbakan','Almacenamiento interno','Penyimpanan internal','内部存储'],
    ['used of 64 GB','nagamit mula sa 64 GB','usados de 64 GB','terpakai dari 64 GB','已用，共 64 GB'],
    ['free','libre','libres','tersedia','可用'],
    ['Demo available','Available sa demo','Disponible en demo','Tersedia di demo','演示可用'],
    ['Demo mounted','Naka-mount sa demo','Montado en demo','Terpasang di demo','演示已挂载'],
    ['Mounted in demo','Naka-mount sa demo','Montado en demo','Terpasang di demo','演示已挂载'],
    ['Windows partition','Windows partition','Partición de Windows','Partisi Windows','Windows 分区'],
    ['Partition details','Mga detalye ng partition','Detalles de la partición','Detail partisi','分区详情'],
    ['File system','File system','Sistema de archivos','Sistem berkas','文件系统'],
    ['Platform','Platform','Plataforma','Platform','平台'],
    ['Mount status','Mount status','Estado de montaje','Status pemasangan','挂载状态'],
    ['Mount path','Mount path','Ruta de montaje','Jalur pemasangan','挂载路径'],
    ['Usage figures are sample data. Windows mount status follows this demo workspace. Connecting real device storage requires the Android companion.','Halimbawang data ang paggamit. Sinusunod ng Windows mount status ang demo workspace. Kailangan ang Android companion upang ikonekta ang tunay na imbakan ng device.','Las cifras de uso son datos de ejemplo. El montaje de Windows sigue este espacio de demostración. Para conectar almacenamiento real se necesita la aplicación Android.','Angka penggunaan adalah data contoh. Status pemasangan Windows mengikuti ruang kerja demo ini. Penyimpanan perangkat nyata memerlukan aplikasi pendamping Android.','使用量为示例数据。Windows 挂载状态反映此演示工作区。连接真实设备存储需要 Android 配套应用。'],
    ['Switch between systems and access recovery options.','Magpalit ng sistema at buksan ang mga opsyon sa recovery.','Cambia de sistema y accede a las opciones de recuperación.','Beralih sistem dan akses opsi pemulihan.','切换系统并访问恢复选项。'],
    ['Primary boot','Pangunahing boot','Arranque principal','Boot utama','主要启动'],
    ['Boot to Windows','Mag-boot sa Windows','Iniciar Windows','Boot ke Windows','启动 Windows'],
    ['Windows 11 ARM64 · Primary boot path','Windows 11 ARM64 · Pangunahing boot path','Windows 11 ARM64 · Ruta de arranque principal','Windows 11 ARM64 · Jalur boot utama','Windows 11 ARM64 · 主要启动路径'],
    ['Backup boot','Alternatibong boot','Arranque alternativo','Boot cadangan','备用启动'],
    ['Backup Boot to Windows','Alternatibong boot sa Windows','Arranque alternativo de Windows','Boot cadangan ke Windows','备用启动 Windows'],
    ['Windows 11 ARM64 · Fallback boot path','Windows 11 ARM64 · Alternatibong boot path','Windows 11 ARM64 · Ruta de arranque alternativa','Windows 11 ARM64 · Jalur boot cadangan','Windows 11 ARM64 · 备用启动路径'],
    ['Backup Boot to Android','Alternatibong boot sa Android','Arranque alternativo de Android','Boot cadangan ke Android','备用启动 Android'],
    ['Android · Fallback boot path','Android · Alternatibong boot path','Android · Ruta de arranque alternativa','Android · Jalur boot cadangan','Android · 备用启动路径'],
    ['Recovery & power','Recovery at power','Recuperación y energía','Pemulihan dan daya','恢复与电源'],
    ['Boot to Fastboot','Mag-boot sa Fastboot','Iniciar Fastboot','Boot ke Fastboot','启动 Fastboot'],
    ['Enter bootloader mode','Pumasok sa bootloader mode','Entrar en modo bootloader','Masuk mode bootloader','进入引导加载程序模式'],
    ['Boot to Recovery','Mag-boot sa Recovery','Iniciar recuperación','Boot ke Pemulihan','启动恢复模式'],
    ['Access advanced maintenance','Buksan ang advanced na pagpapanatili','Acceder al mantenimiento avanzado','Akses pemeliharaan lanjutan','访问高级维护选项'],
    ['Power Off','I-off','Apagar','Matikan','关机'],
    ['Shut down the device','I-shut down ang device','Apagar el dispositivo','Matikan perangkat','关闭设备'],
    ['Backup Boot refers to an alternate boot entry, not a backup of personal files or partitions.','Ang Backup Boot ay alternatibong boot entry, hindi backup ng personal na file o partition.','El arranque alternativo es otra entrada de inicio, no una copia de archivos personales ni particiones.','Boot Cadangan adalah entri boot alternatif, bukan cadangan berkas pribadi atau partisi.','备用启动是另一启动入口，不是个人文件或分区的备份。'],
    ['Utilities for Windows on ARM and dual-boot devices.','Mga utility para sa Windows on ARM at dual-boot na device.','Utilidades para Windows on ARM y dispositivos de arranque dual.','Utilitas untuk Windows on ARM dan perangkat dual boot.','适用于 Windows on ARM 和双系统设备的实用工具。'],
    ['Utilities','Mga utility','Utilidades','Utilitas','实用工具'],
    ['STA Creator','Tagagawa ng STA','Creador de STA','Pembuat STA','STA 创建器'],
    ['Create startup task configurations','Gumawa ng configuration ng startup task','Crear configuraciones de tareas de inicio','Buat konfigurasi tugas startup','创建启动任务配置'],
    ['Dualboot Kernel Patcher','Patcher ng dual-boot kernel','Parcheador de kernel dual','Penambal Kernel Dualboot','双系统内核补丁工具'],
    ['Patch the kernel for compatible dual-boot configurations','I-patch ang kernel para sa katugmang dual-boot configuration','Parchear el kernel para configuraciones duales compatibles','Tambal kernel untuk konfigurasi dual boot yang kompatibel','为兼容的双系统配置修补内核'],
    ['Flash UEFI','I-flash ang UEFI','Flashear UEFI','Flash UEFI','刷写 UEFI'],
    ['Manage a compatible UEFI firmware image','Pamahalaan ang katugmang UEFI firmware image','Gestionar una imagen de firmware UEFI compatible','Kelola citra firmware UEFI yang kompatibel','管理兼容的 UEFI 固件镜像'],
    ['ARM Software','ARM software','Software ARM','Perangkat Lunak ARM','ARM 软件'],
    ['Browse Windows on ARM applications','Mag-browse ng mga app para sa Windows on ARM','Explorar aplicaciones de Windows on ARM','Jelajahi aplikasi Windows on ARM','浏览 Windows on ARM 应用'],
    ['Copy Atlas/ReviOS Files','Kopyahin ang Atlas/ReviOS files','Copiar archivos de Atlas/ReviOS','Salin Berkas Atlas/ReviOS','复制 Atlas/ReviOS 文件'],
    ['Transfer selected files to Windows storage','Ilipat ang napiling file sa imbakan ng Windows','Transferir archivos seleccionados al almacenamiento de Windows','Pindahkan berkas terpilih ke penyimpanan Windows','将所选文件传输到 Windows 存储'],
    ['USB Host Mode','USB Host mode','Modo host USB','Mode Host USB','USB 主机模式'],
    ['Toggle USB host configuration','I-toggle ang USB host configuration','Alternar configuración de host USB','Ubah konfigurasi host USB','切换 USB 主机配置'],
    ['Rotation Toggle','Pag-toggle ng pag-ikot','Alternar rotación','Pengalih Rotasi','旋转开关'],
    ['Toggle automatic rotation','I-toggle ang awtomatikong pag-ikot','Alternar rotación automática','Ubah rotasi otomatis','切换自动旋转'],
    ['Tablet Mode Toggle','Pag-toggle ng tablet mode','Alternar modo tableta','Pengalih Mode Tablet','平板模式开关'],
    ['Add a shortcut for switching Windows tablet mode','Magdagdag ng shortcut para sa Windows tablet mode','Añadir un acceso para cambiar el modo tableta de Windows','Tambah pintasan untuk mengganti mode tablet Windows','添加切换 Windows 平板模式的快捷方式'],
    ['Framework Installers','Mga framework installer','Instaladores de frameworks','Pemasang Framework','框架安装程序'],
    ['Add installers for common Windows ARM frameworks','Magdagdag ng installer para sa karaniwang Windows ARM framework','Añadir instaladores de frameworks comunes de Windows ARM','Tambah pemasang untuk framework Windows ARM umum','添加常用 Windows ARM 框架安装程序'],
    ['Edge / Defender Remover','Pang-alis ng Edge / Defender','Eliminar Edge / Defender','Penghapus Edge / Defender','Edge / Defender 移除工具'],
    ['Add optional removal scripts for Edge or Defender','Magdagdag ng opsyonal na script sa pag-alis ng Edge o Defender','Añadir scripts opcionales para eliminar Edge o Defender','Tambah skrip opsional penghapus Edge atau Defender','添加可选的 Edge 或 Defender 移除脚本'],
    ['Explore ARM resources, inspect firmware files, and preview device workflows. Operations marked Demo run in this workspace.','Tuklasin ang ARM resources, suriin ang firmware file, at i-preview ang mga daloy ng device. Ang mga aksyong may Demo ay sa workspace lang.','Explora recursos ARM, inspecciona firmware y previsualiza procesos. Las operaciones Demo se ejecutan en este espacio.','Jelajahi sumber ARM, periksa firmware, dan pratinjau alur perangkat. Operasi bertanda Demo berjalan di ruang kerja ini.','浏览 ARM 资源、检查固件文件并预览设备流程。标记为演示的操作仅在此工作区运行。'],
    ['Confirmation','Pagkumpirma','Confirmación','Konfirmasi','确认'],
    ['Cancel','Kanselahin','Cancelar','Batal','取消'],
    ['Simulate','Isimulate','Simular','Simulasikan','模拟'],
    ['Slide to boot','I-slide para mag-boot','Desliza para iniciar','Geser untuk boot','滑动以启动'],
    ['Release to boot','Bitawan para mag-boot','Suelta para iniciar','Lepaskan untuk boot','松开以启动'],
    ['Slide to confirm','I-slide para kumpirmahin','Desliza para confirmar','Geser untuk mengonfirmasi','滑动以确认'],
    ['Release to confirm','Bitawan para kumpirmahin','Suelta para confirmar','Lepaskan untuk mengonfirmasi','松开以确认'],
    ['Drag the arrow right, or press Enter or Space.','I-drag ang arrow pakanan, o pindutin ang Enter o Space.','Arrastra la flecha a la derecha o pulsa Enter o Space.','Seret panah ke kanan, atau tekan Enter atau Space.','将箭头向右拖动，或按 Enter 或 Space 键。'],
    ['Use a button instead','Gumamit na lang ng button','Usar un botón en su lugar','Gunakan tombol sebagai gantinya','改用按钮'],
    ['Close','Isara','Cerrar','Tutup','关闭'],
    ['CLOSE','ISARA','CERRAR','TUTUP','关闭'],
    ['YES','OO','SÍ','YA','是'],
    ['NO','HINDI','NO','TIDAK','否'],
    ['Import','I-import','Importar','Impor','导入'],
    ['Open site','Buksan ang site','Abrir sitio','Buka situs','打开网站'],
    ['Run demo','Patakbuhin ang demo','Ejecutar demo','Jalankan demo','运行演示'],
    ['No tools found','Walang nahanap na tool','No se encontraron herramientas','Tidak ada alat ditemukan','未找到工具'],
    ['Try a different name or clear the search.','Subukan ang ibang pangalan o burahin ang paghahanap.','Prueba otro nombre o borra la búsqueda.','Coba nama lain atau kosongkan pencarian.','请尝试其他名称或清除搜索。'],
    ['Find a tool…','Maghanap ng tool…','Buscar una herramienta…','Cari alat…','搜索工具…'],
    ['Search toolbox','Maghanap sa mga tool','Buscar en herramientas','Cari di kotak alat','搜索工具箱'],
    ['Open navigation menu','Buksan ang navigation menu','Abrir menú de navegación','Buka menu navigasi','打开导航菜单'],
    ['Main navigation','Pangunahing navigation','Navegación principal','Navigasi utama','主导航'],
    ['Start on system','Sistema sa pagsisimula','Sistema inicial','Sistem awal','默认启动系统'],
    ['Storage overview','Pangkalahatang imbakan','Resumen de almacenamiento','Ringkasan penyimpanan','存储概览'],
    ['Android storage usage','Paggamit ng Android storage','Uso de almacenamiento de Android','Penggunaan penyimpanan Android','Android 存储使用情况'],
    ['Windows storage usage','Paggamit ng Windows storage','Uso de almacenamiento de Windows','Penggunaan penyimpanan Windows','Windows 存储使用情况']
  ]);
  add([
    ['Create Switch to Android in C:\\sta?','Gumawa ng Switch to Android sa C:\\sta?','¿Crear Switch to Android en C:\\sta?','Buat Switch to Android di C:\\sta?','在 C:\\sta 中创建“切换到 Android”？'],
    ['Patch and flash the kernel? For Xiaomi Pad 5 only. Incompatible kernels may prevent booting.','I-patch at i-flash ang kernel? Para lamang sa Xiaomi Pad 5. Maaaring hindi mag-boot ang hindi katugmang kernel.','¿Parchear y flashear el kernel? Solo para Xiaomi Pad 5. Un kernel incompatible puede impedir el arranque.','Tambal dan flash kernel? Hanya untuk Xiaomi Pad 5. Kernel yang tidak kompatibel dapat menghalangi boot.','修补并刷写内核？仅适用于 Xiaomi Pad 5。不兼容的内核可能导致无法启动。'],
    ['Copy ARM software shortcuts to C:\\Toolbox?','Kopyahin ang mga shortcut ng ARM software sa C:\\Toolbox?','¿Copiar accesos de software ARM a C:\\Toolbox?','Salin pintasan perangkat lunak ARM ke C:\\Toolbox?','将 ARM 软件快捷方式复制到 C:\\Toolbox？'],
    ['Copy an AtlasOS or ReviOS playbook to C:\\Toolbox?','Kopyahin ang AtlasOS o ReviOS playbook sa C:\\Toolbox?','¿Copiar un playbook de AtlasOS o ReviOS a C:\\Toolbox?','Salin playbook AtlasOS atau ReviOS ke C:\\Toolbox?','将 AtlasOS 或 ReviOS 操作手册复制到 C:\\Toolbox？'],
    ['Copy USB Host Mode Control to C:\\Toolbox?','Kopyahin ang USB Host Mode Control sa C:\\Toolbox?','¿Copiar USB Host Mode Control a C:\\Toolbox?','Salin USB Host Mode Control ke C:\\Toolbox?','将 USB Host Mode Control 复制到 C:\\Toolbox？'],
    ['Copy QuickRotate to C:\\Toolbox?','Kopyahin ang QuickRotate sa C:\\Toolbox?','¿Copiar QuickRotate a C:\\Toolbox?','Salin QuickRotate ke C:\\Toolbox?','将 QuickRotate 复制到 C:\\Toolbox？'],
    ['Copy OptimizedTaskbarControl to C:\\Toolbox?','Kopyahin ang OptimizedTaskbarControl sa C:\\Toolbox?','¿Copiar OptimizedTaskbarControl a C:\\Toolbox?','Salin OptimizedTaskbarControl ke C:\\Toolbox?','将 OptimizedTaskbarControl 复制到 C:\\Toolbox？'],
    ['Download framework installers to C:\\Toolbox? Includes C++, DirectX, OpenGL, OpenAL, PhysX and XNA.','I-download ang mga framework installer sa C:\\Toolbox? Kasama ang C++, DirectX, OpenGL, OpenAL, PhysX at XNA.','¿Descargar instaladores de frameworks a C:\\Toolbox? Incluye C++, DirectX, OpenGL, OpenAL, PhysX y XNA.','Unduh pemasang framework ke C:\\Toolbox? Termasuk C++, DirectX, OpenGL, OpenAL, PhysX dan XNA.','将框架安装程序下载到 C:\\Toolbox？包括 C++、DirectX、OpenGL、OpenAL、PhysX 和 XNA。'],
    ['Copy Edge/Defender removal scripts to C:\\Toolbox? Running them may weaken device security.','Kopyahin ang mga script sa pag-alis ng Edge/Defender sa C:\\Toolbox? Maaaring humina ang seguridad ng device kapag pinatakbo.','¿Copiar scripts de eliminación de Edge/Defender a C:\\Toolbox? Ejecutarlos puede debilitar la seguridad del dispositivo.','Salin skrip penghapus Edge/Defender ke C:\\Toolbox? Menjalankannya dapat melemahkan keamanan perangkat.','将 Edge/Defender 移除脚本复制到 C:\\Toolbox？运行这些脚本可能降低设备安全性。'],
    ['Open the UEFI flashing tool? Only use firmware compatible with your device.','Buksan ang UEFI flashing tool? Gumamit lamang ng firmware na katugma ng iyong device.','¿Abrir la herramienta de flasheo UEFI? Usa solo firmware compatible con tu dispositivo.','Buka alat flashing UEFI? Gunakan hanya firmware yang kompatibel dengan perangkat Anda.','打开 UEFI 刷写工具？请仅使用与你的设备兼容的固件。'],
    ['Quickboot to Windows?','Mabilis na boot sa Windows?','¿Arranque rápido de Windows?','Boot cepat ke Windows?','快速启动 Windows？'],
    ['Uses the staged UEFI image. Check compatibility before booting.','Gagamitin ang inihandang UEFI image. Suriin ang compatibility bago mag-boot.','Usa la imagen UEFI preparada. Comprueba la compatibilidad antes de arrancar.','Menggunakan citra UEFI yang disiapkan. Periksa kompatibilitas sebelum boot.','使用已暂存的 UEFI 镜像。启动前请检查兼容性。'],
    ['Preview this boot action? The device will not restart.','I-preview ang boot action na ito? Hindi magre-restart ang device.','¿Previsualizar esta acción de arranque? El dispositivo no se reiniciará.','Pratinjau tindakan boot ini? Perangkat tidak akan memulai ulang.','预览此启动操作？设备不会重新启动。'],
    ['Open GitHub?','Buksan ang GitHub?','¿Abrir GitHub?','Buka GitHub?','打开 GitHub？'],
    ['Open Telegram?','Buksan ang Telegram?','¿Abrir Telegram?','Buka Telegram?','打开 Telegram？'],
    ['Opens the WOA-Project organization on GitHub.','Binubuksan ang WOA-Project organization sa GitHub.','Abre la organización WOA-Project en GitHub.','Membuka organisasi WOA-Project di GitHub.','打开 GitHub 上的 WOA-Project 组织。'],
    ['Opens the Xiaomi Pad 5 Windows on ARM community on Telegram.','Binubuksan ang komunidad ng Xiaomi Pad 5 Windows on ARM sa Telegram.','Abre la comunidad de Xiaomi Pad 5 Windows on ARM en Telegram.','Membuka komunitas Xiaomi Pad 5 Windows on ARM di Telegram.','打开 Telegram 上的 Xiaomi Pad 5 Windows on ARM 社区。'],
    ['Mount demo storage','I-mount ang demo storage','Montar almacenamiento demo','Pasang penyimpanan demo','挂载演示存储'],
    ['Unmount demo storage','I-unmount ang demo storage','Desmontar almacenamiento demo','Lepas penyimpanan demo','卸载演示存储'],
    ['Demo operation · no connected device will be modified.','Demo na aksyon · walang nakakonektang device na mababago.','Operación demo · no se modificará ningún dispositivo conectado.','Operasi demo · tidak ada perangkat terhubung yang diubah.','演示操作 · 不会修改任何已连接的设备。'],
    ['Demo operation progress','Progreso ng demo','Progreso de la operación demo','Progres operasi demo','演示操作进度'],
    ['Demo operation cancelled. Your device was unchanged.','Kinansela ang demo. Hindi nabago ang iyong device.','Operación demo cancelada. Tu dispositivo no cambió.','Operasi demo dibatalkan. Perangkat Anda tidak berubah.','演示操作已取消。设备未被更改。'],
    ['Demo completed. No hardware changes were made.','Tapos na ang demo. Walang nabagong hardware.','Demo completada. No se modificó el hardware.','Demo selesai. Tidak ada perubahan perangkat keras.','演示已完成。未更改任何硬件。'],
    ['Check demo boot configuration','Suriin ang demo boot configuration','Comprobar configuración de arranque demo','Periksa konfigurasi boot demo','检查演示启动配置'],
    ['Complete the demo transition','Tapusin ang demo transition','Completar la transición demo','Selesaikan transisi demo','完成演示切换'],
    ['Check sample Windows partition','Suriin ang halimbawang Windows partition','Comprobar partición de Windows de ejemplo','Periksa partisi Windows contoh','检查示例 Windows 分区'],
    ['Update demo mount state','I-update ang demo mount state','Actualizar estado de montaje demo','Perbarui status pemasangan demo','更新演示挂载状态'],
    ['Check demo workspace','Suriin ang demo workspace','Comprobar espacio de demostración','Periksa ruang kerja demo','检查演示工作区'],
    ['Prepare the simulated tool action','Ihanda ang simulated na aksyon ng tool','Preparar la acción simulada de la herramienta','Siapkan tindakan alat simulasi','准备模拟工具操作'],
    ['Complete without system changes','Tapusin nang walang pagbabago sa sistema','Completar sin cambios en el sistema','Selesaikan tanpa perubahan sistem','完成且不更改系统'],
    ['Inspect selected file metadata','Suriin ang metadata ng napiling file','Inspeccionar metadatos del archivo seleccionado','Periksa metadata berkas terpilih','检查所选文件元数据'],
    ['Preview the image staging step','I-preview ang paghahanda ng image','Previsualizar preparación de la imagen','Pratinjau langkah penyiapan citra','预览镜像暂存步骤'],
    ['Finish without writing to the device','Tapusin nang hindi sumusulat sa device','Finalizar sin escribir en el dispositivo','Selesaikan tanpa menulis ke perangkat','完成且不写入设备'],
    ['Power off demo','Demo ng pag-off','Demo de apagado','Demo mematikan daya','关机演示'],
    ['Configuration exported','Na-export ang configuration','Configuración exportada','Konfigurasi diekspor','配置已导出'],
    ['Downloaded your workspace preferences as JSON. This is not a boot image.','Na-download ang mga kagustuhan bilang JSON. Hindi ito boot image.','Se descargaron tus preferencias como JSON. No es una imagen de arranque.','Preferensi ruang kerja diunduh sebagai JSON. Ini bukan citra boot.','已将工作区偏好设置下载为 JSON。这不是启动镜像。'],
    ['Configuration downloaded.','Na-download ang configuration.','Configuración descargada.','Konfigurasi diunduh.','配置已下载。'],
    ['Configuration imported','Na-import ang configuration','Configuración importada','Konfigurasi diimpor','配置已导入'],
    ['Preferences loaded from a local JSON export.','Na-load ang mga kagustuhan mula sa lokal na JSON export.','Preferencias cargadas desde un archivo JSON local.','Preferensi dimuat dari ekspor JSON lokal.','已从本地 JSON 导出文件加载偏好设置。'],
    ['Configuration imported.','Na-import ang configuration.','Configuración importada.','Konfigurasi diimpor.','配置已导入。'],
    ['Import configuration?','I-import ang configuration?','¿Importar configuración?','Impor konfigurasi?','导入配置？'],
    ['Could not import configuration','Hindi ma-import ang configuration','No se pudo importar la configuración','Tidak dapat mengimpor konfigurasi','无法导入配置'],
    ['Choose a configuration smaller than 100 KB.','Pumili ng configuration na mas maliit sa 100 KB.','Elige una configuración de menos de 100 KB.','Pilih konfigurasi yang lebih kecil dari 100 KB.','请选择小于 100 KB 的配置文件。'],
    ['Choose a valid WOA Helper configuration object.','Pumili ng wastong WOA Helper configuration object.','Elige un objeto de configuración válido de WOA Helper.','Pilih objek konfigurasi WOA Helper yang valid.','请选择有效的 WOA Helper 配置对象。'],
    ['Choose a WOA Helper version 1 configuration export.','Pumili ng configuration export ng WOA Helper version 1.','Elige una configuración exportada de WOA Helper versión 1.','Pilih ekspor konfigurasi WOA Helper versi 1.','请选择 WOA Helper 第 1 版配置导出文件。'],
    ['This file is not valid JSON. Choose a configuration exported by WOA Helper.','Hindi wastong JSON ang file na ito. Pumili ng configuration na na-export ng WOA Helper.','Este archivo no es JSON válido. Elige una configuración exportada por WOA Helper.','Berkas ini bukan JSON yang valid. Pilih konfigurasi yang diekspor oleh WOA Helper.','此文件不是有效的 JSON。请选择由 WOA Helper 导出的配置。'],
    ['Reset preferences?','I-reset ang mga kagustuhan?','¿Restablecer preferencias?','Reset preferensi?','重置偏好设置？'],
    ['Restore default preferences and clear the demo mount, USB, and rotation states. Your activity history is kept.','Ibalik ang mga default at burahin ang demo mount, USB, at rotation state. Mananatili ang activity history.','Restaurar preferencias y borrar los estados demo de montaje, USB y rotación. Se conserva el historial.','Pulihkan preferensi bawaan dan hapus status demo pemasangan, USB, dan rotasi. Riwayat aktivitas tetap disimpan.','恢复默认偏好设置并清除演示挂载、USB 和旋转状态。活动记录将保留。'],
    ['Preferences reset','Na-reset ang mga kagustuhan','Preferencias restablecidas','Preferensi direset','偏好设置已重置'],
    ['Default workspace preferences restored.','Naibalik ang mga default na kagustuhan ng workspace.','Preferencias predeterminadas del espacio restauradas.','Preferensi ruang kerja bawaan dipulihkan.','已恢复工作区默认偏好设置。'],
    ['Preferences reset.','Na-reset ang mga kagustuhan.','Preferencias restablecidas.','Preferensi direset.','偏好设置已重置。'],
    ['Clear activity?','Burahin ang aktibidad?','¿Borrar actividad?','Hapus aktivitas?','清除活动记录？'],
    ['Clear activity','Burahin ang aktibidad','Borrar actividad','Hapus aktivitas','清除活动记录'],
    ['Remove the activity history stored in this browser.','Burahin ang activity history na naka-save sa browser na ito.','Eliminar el historial de actividad de este navegador.','Hapus riwayat aktivitas yang tersimpan di browser ini.','删除保存在此浏览器中的活动记录。'],
    ['Activity cleared.','Nabura ang aktibidad.','Actividad borrada.','Aktivitas dihapus.','活动记录已清除。'],
    ['Activity downloaded.','Na-download ang aktibidad.','Actividad descargada.','Aktivitas diunduh.','活动记录已下载。'],
    ['Preference updated','Na-update ang kagustuhan','Preferencia actualizada','Preferensi diperbarui','偏好设置已更新'],
    ['Default boot preference changed','Nabago ang default na boot preference','Preferencia de arranque predeterminada cambiada','Preferensi boot bawaan diubah','默认启动偏好已更改'],
    ['Language preference saved.','Na-save ang napiling wika.','Preferencia de idioma guardada.','Preferensi bahasa disimpan.','语言偏好已保存。'],
    ['Browser storage is unavailable. Changes will last for this session only.','Hindi magamit ang browser storage. Para sa session na ito lamang ang mga pagbabago.','El almacenamiento del navegador no está disponible. Los cambios durarán solo esta sesión.','Penyimpanan browser tidak tersedia. Perubahan hanya berlaku untuk sesi ini.','浏览器存储不可用。更改仅在当前会话中保留。'],
    ['Disabled','Naka-disable','Desactivado','Nonaktif','已禁用'],
    ['Enabled','Naka-enable','Activado','Aktif','已启用'],
    ['Demo enabled','Naka-enable sa demo','Activado en demo','Aktif di demo','演示已启用'],
    ['Automatic','Awtomatiko','Automático','Otomatis','自动'],
    ['Locked','Naka-lock','Bloqueado','Terkunci','已锁定'],
    ['Official Microsoft resources. Choose the ARM64 download where available and check the supported operating system.','Opisyal na Microsoft resources. Piliin ang ARM64 download kung mayroon at suriin ang suportadong operating system.','Recursos oficiales de Microsoft. Elige ARM64 cuando esté disponible y comprueba el sistema operativo compatible.','Sumber resmi Microsoft. Pilih unduhan ARM64 bila tersedia dan periksa sistem operasi yang didukung.','Microsoft 官方资源。请在可用时选择 ARM64 下载，并检查支持的操作系统。'],
    ['Windows on Arm overview','Pangkalahatang-ideya ng Windows on Arm','Introducción a Windows on Arm','Ringkasan Windows on Arm','Windows on Arm 概述'],
    ['Visual Studio for Arm64','Visual Studio para sa Arm64','Visual Studio para Arm64','Visual Studio untuk Arm64','Arm64 版 Visual Studio'],
    ['Build apps for Arm','Bumuo ng mga app para sa Arm','Crear aplicaciones para Arm','Buat aplikasi untuk Arm','为 Arm 构建应用'],
    ['Visual C++ Redistributable','Visual C++ Redistributable','Visual C++ Redistributable','Visual C++ Redistributable','Visual C++ 可再发行组件包'],
    ['.NET downloads','Mga download ng .NET','Descargas de .NET','Unduhan .NET','.NET 下载'],
    ['Windows App SDK','Windows App SDK','Windows App SDK','Windows App SDK','Windows App SDK'],
    ['Select an image file','Pumili ng image file','Selecciona un archivo de imagen','Pilih berkas citra','选择镜像文件'],
    ['Choose a non-empty .img or .bin file.','Pumili ng hindi bakanteng .img o .bin file.','Elige un archivo .img o .bin que no esté vacío.','Pilih berkas .img atau .bin yang tidak kosong.','请选择非空的 .img 或 .bin 文件。'],
    ['Inspect a local .img or .bin file, then preview the workflow. File inspection checks the name and size only; it cannot verify firmware compatibility. No file is uploaded or flashed.','Suriin ang lokal na .img o .bin file, saka i-preview ang daloy. Pangalan at laki lamang ang sinusuri; hindi nito nabeberipika ang compatibility. Walang ia-upload o i-flash.','Inspecciona un archivo local .img o .bin y previsualiza el proceso. Solo se revisan el nombre y el tamaño, no la compatibilidad. No se sube ni flashea ningún archivo.','Periksa berkas .img atau .bin lokal, lalu pratinjau alurnya. Pemeriksaan hanya memeriksa nama dan ukuran, bukan kompatibilitas firmware. Tidak ada berkas diunggah atau di-flash.','检查本地 .img 或 .bin 文件，然后预览流程。仅检查文件名和大小，无法验证固件兼容性。不会上传或刷写文件。'],
    ['Image metadata inspected','Nasuri ang image metadata','Metadatos de imagen inspeccionados','Metadata citra diperiksa','已检查镜像元数据'],
    ['Settings must be a JSON object.','Dapat JSON object ang mga setting.','Los ajustes deben ser un objeto JSON.','Pengaturan harus berupa objek JSON.','设置必须为 JSON 对象。'],
    ['Unknown theme.','Hindi kilalang tema.','Tema desconocido.','Tema tidak dikenal.','未知主题。'],
    ['Unknown default operating system.','Hindi kilalang default na operating system.','Sistema operativo predeterminado desconocido.','Sistem operasi bawaan tidak dikenal.','未知的默认操作系统。'],
    ['Unknown language.','Hindi kilalang wika.','Idioma desconocido.','Bahasa tidak dikenal.','未知语言。'],
    ['Unsupported language.','Hindi suportadong wika.','Idioma no compatible.','Bahasa tidak didukung.','不支持的语言。']
  ]);
  add([
    ['RAM','RAM','RAM','RAM','RAM'],
    ['6 GB','6 GB','6 GB','6 GB','6 GB'],
    ['Device status','Katayuan ng device','Estado del dispositivo','Status perangkat','设备状态'],
    ['Default system','Default na sistema','Sistema predeterminado','Sistem bawaan','默认系统'],
    ['Windows storage','Imbakan ng Windows','Almacenamiento de Windows','Penyimpanan Windows','Windows 存储'],
    ['Configuration','Configuration','Configuración','Konfigurasi','配置'],
    ['Architecture','Arkitektura','Arquitectura','Arsitektur','架构'],
    ['Device controls','Mga control ng device','Controles del dispositivo','Kontrol perangkat','设备控制'],
    ['Choose an operating system or manage your setup.','Pumili ng operating system o pamahalaan ang iyong setup.','Elige un sistema operativo o gestiona tu configuración.','Pilih sistem operasi atau kelola pengaturan Anda.','选择操作系统或管理你的配置。'],
    ['Boot to Android','Mag-boot sa Android','Iniciar Android','Boot ke Android','启动 Android'],
    ['Switch to Windows using quickboot','Lumipat sa Windows gamit ang mabilis na boot','Cambiar a Windows con arranque rápido','Beralih ke Windows menggunakan boot cepat','通过快速启动切换到 Windows'],
    ['Return to your Android installation','Bumalik sa iyong Android installation','Volver a tu instalación de Android','Kembali ke instalasi Android Anda','返回已安装的 Android 系统'],
    ['Windows partition access','Access sa Windows partition','Acceso a la partición de Windows','Akses partisi Windows','Windows 分区访问'],
    ['Download settings as a JSON file','I-download ang mga setting bilang JSON file','Descargar ajustes como archivo JSON','Unduh pengaturan sebagai berkas JSON','将设置下载为 JSON 文件'],
    ['Manage storage','Pamahalaan ang imbakan','Gestionar almacenamiento','Kelola penyimpanan','管理存储']
  ]);
  catalog.set('Default',{ fil:'Default', es:'Predeterminado', id:'Bawaan', 'zh-Hans':'默认' });
  let language = 'en';
  const dictionaryLanguage = () => localeRegistry?.dictionaryFor(language) || language;
  const pick = (fil, es, id, zh) => ({ fil, es, id, 'zh-Hans': zh })[dictionaryLanguage()];
  function translateExtended(text, dictionary) {
    const format = (key, values = {}) => (dictionary[key] || key).replace(/\{(\w+)\}/g, (token, name) => String(values[name] ?? token));
    let match;
    if ((match = text.match(/^(Demo destination: |Current destination: )(\/.*)$/))) return format(match[1].trim() + ' {path}', { path:match[2] });
    if ((match = text.match(/^Sample data: ([\d.]+) GB used of ([\d.]+) GB$/))) return format('Sample data: {used} GB used of {total} GB', { used:match[1], total:match[2] });
    if ((match = text.match(/^(Primary|Backup|Quick|Recovery|Power) boot to (Windows 11|Android|Fastboot|Recovery|Power Off)$/))) return format(match[1] + ' boot') + ' · ' + translateCore(match[2]);
    if ((match = text.match(/^Prepare the simulated (Windows 11|Android|Fastboot|Recovery|Power Off) boot path$/))) return format('Prepare the simulated {target} boot path', { target:translateCore(match[1]) });
    if ((match = text.match(/^(Prepare|Release) (\/storage\/emulated\/0\/Windows|\/mnt\/Windows)$/))) return format(match[1] + ' {path}', { path:match[2] });
    if ((match = text.match(/^(.+) cancelled$/))) return format('{action} cancelled', { action:translateCore(match[1]) });
    if ((match = text.match(/^(.+) completed in demo\.$/))) return format('{action} completed in demo.', { action:translateCore(match[1]) });
    if ((match = text.match(/^(.+) · (AtlasOS|ReviOS)$/))) return translateCore(match[1]) + ' · ' + match[2];
    if ((match = text.match(/^(Windows|Android) selected for demo configuration\.$/))) return format('{system} selected for demo configuration.', { system:match[1] });
    if ((match = text.match(/^(.+): (enabled|disabled) in demo configuration\.$/))) return format('{setting}: {status} in demo configuration.', { setting:translateCore(match[1]), status:format(match[2]) });
    if ((match = text.match(/^Replace your current preferences with “(.+)”\? Activity history is kept\.$/))) return format('Replace your current preferences with “{file}”? Activity history is kept.', { file:match[1] });
    if ((match = text.match(/^(.+) · ([\d.]+ (?:KB|MB)) · compatibility not verified$/))) return format('{file} · {size} · compatibility not verified', { file:match[1], size:match[2] });
    if ((match = text.match(/^(.+): file selected locally; no upload or compatibility validation\.$/))) return format('{action}: file selected locally; no upload or compatibility validation.', { action:translateCore(match[1]) });
    if ((match = text.match(/^Invalid value for “([^”]+)”\.$/))) return format('Invalid value for “{key}”.', { key:match[1] });
    if ((match = text.match(/^The configuration is missing “([^”]+)”\.$/))) return format('The configuration is missing “{key}”.', { key:match[1] });
    return text;
  }

  function translateCore(text) {
    const code = dictionaryLanguage();
    if (code === 'en') return text;
    const dictionary = localeRegistry?.translations[code] || {};
    const direct = (Object.hasOwn(dictionary,text) ? dictionary[text] : null) || catalog.get(text)?.[code];
    if (direct) return direct;
    if (text.includes('\n\n')) return text.split('\n\n').map(translateCore).join('\n\n');
    let match;
    if ((match = text.match(/^(Device|Storage|Boot Manager|Toolbox|Preferences)( · WOA Helper(?: Preview)?)$/))) return translateCore(match[1]) + match[2];
    if ((match = text.match(/^Bootloader: (Locked|Unlocked)$/))) return translateCore('Bootloader') + ': ' + translateCore(match[1]);
    if ((match = text.match(/^Flash (.+) to the active boot partition, then restart\.$/))) {
      const pattern = dictionary['Flash {path} to the active boot partition, then restart.'];
      if (pattern) return pattern.replace('{path}', () => match[1]);
    }
    if (!codes.includes(code)) return translateExtended(text,dictionary);
    if ((match = text.match(/^(Demo destination: |Current destination: )(\/.*)$/))) return pick('Destinasyon sa demo: ', 'Destino demo: ', 'Tujuan demo: ', '演示挂载位置：') + match[2];
    if ((match = text.match(/^Sample data: ([\d.]+) GB used of ([\d.]+) GB$/))) return pick(`Halimbawang data: ${match[1]} GB ang gamit sa ${match[2]} GB`, `Datos de ejemplo: ${match[1]} GB usados de ${match[2]} GB`, `Data contoh: ${match[1]} GB terpakai dari ${match[2]} GB`, `示例数据：已用 ${match[1]} GB，共 ${match[2]} GB`);
    if ((match = text.match(/^(Primary|Backup|Quick|Recovery|Power) boot to (Windows 11|Android|Fastboot|Recovery|Power Off)$/))) {
      const method = { Primary: pick('Pangunahing boot', 'Arranque principal', 'Boot utama', '主要启动'), Backup: pick('Alternatibong boot', 'Arranque alternativo', 'Boot cadangan', '备用启动'), Quick: pick('Mabilis na boot', 'Arranque rápido', 'Boot cepat', '快速启动'), Recovery: pick('Recovery boot', 'Arranque de recuperación', 'Boot pemulihan', '恢复启动'), Power: pick('Power boot', 'Arranque de energía', 'Boot daya', '电源启动') }[match[1]];
      const target = match[2] === 'Recovery' ? pick('Recovery', 'Recuperación', 'Pemulihan', '恢复模式') : match[2] === 'Power Off' ? translateCore('Power Off') : match[2];
      return pick(method + ' sa ' + target, method + ' a ' + target, method + ' ke ' + target, method + ' ' + target);
    }
    if ((match = text.match(/^Prepare the simulated (Windows 11|Android|Fastboot|Recovery|Power Off) boot path$/))) return pick('Ihanda ang simulated na boot path ng ' + match[1], 'Preparar la ruta de arranque simulada de ' + match[1], 'Siapkan jalur boot simulasi ' + match[1], '准备模拟 ' + match[1] + ' 启动路径');
    if ((match = text.match(/^(Prepare|Release) (\/storage\/emulated\/0\/Windows|\/mnt\/Windows)$/))) return (match[1] === 'Prepare' ? pick('Ihanda ang ', 'Preparar ', 'Siapkan ', '准备 ') : pick('Bitawan ang ', 'Liberar ', 'Lepaskan ', '释放 ')) + match[2];
    if ((match = text.match(/^(.+) cancelled$/))) return translateCore(match[1]) + pick(' — kinansela', ' — cancelado', ' — dibatalkan', ' — 已取消');
    if ((match = text.match(/^(.+) completed in demo\.$/))) return translateCore(match[1]) + pick(' — tapos na sa demo.', ' — completado en demo.', ' — selesai di demo.', ' — 已在演示中完成。');
    if ((match = text.match(/^(.+) · (AtlasOS|ReviOS)$/))) return translateCore(match[1]) + ' · ' + match[2];
    if ((match = text.match(/^(Windows|Android) selected for demo configuration\.$/))) return pick(match[1] + ' ang pinili para sa demo configuration.', match[1] + ' seleccionado para la configuración demo.', match[1] + ' dipilih untuk konfigurasi demo.', '已为演示配置选择 ' + match[1] + '。');
    if ((match = text.match(/^(.+): (enabled|disabled) in demo configuration\.$/))) return translateCore(match[1]) + ': ' + (match[2] === 'enabled' ? pick('naka-enable', 'activado', 'aktif', '已启用') : pick('naka-disable', 'desactivado', 'nonaktif', '已禁用')) + pick(' sa demo configuration.', ' en la configuración demo.', ' dalam konfigurasi demo.', '（演示配置）。');
    if ((match = text.match(/^Replace your current preferences with “(.+)”\? Activity history is kept\.$/))) return pick('Palitan ang mga kasalukuyang kagustuhan ng “' + match[1] + '”? Mananatili ang activity history.', '¿Reemplazar tus preferencias actuales por “' + match[1] + '”? Se conserva el historial.', 'Ganti preferensi saat ini dengan “' + match[1] + '”? Riwayat aktivitas tetap disimpan.', '使用“' + match[1] + '”替换当前偏好设置？活动记录将保留。');
    if ((match = text.match(/^(.+) · ([\d.]+ (?:KB|MB)) · compatibility not verified$/))) return match[1] + ' · ' + match[2] + ' · ' + pick('hindi nabeberipika ang compatibility', 'compatibilidad no verificada', 'kompatibilitas belum diverifikasi', '未验证兼容性');
    if ((match = text.match(/^(.+): file selected locally; no upload or compatibility validation\.$/))) return translateCore(match[1]) + pick(': lokal na file ang pinili; walang upload o compatibility validation.', ': archivo seleccionado localmente; sin subida ni validación de compatibilidad.', ': berkas dipilih secara lokal; tanpa unggahan atau validasi kompatibilitas.', '：已在本地选择文件，未上传或验证兼容性。');
    if ((match = text.match(/^Invalid value for “([^”]+)”\.$/))) return pick('Hindi wastong halaga para sa “' + match[1] + '”.', 'Valor no válido para “' + match[1] + '”.', 'Nilai tidak valid untuk “' + match[1] + '”.', '“' + match[1] + '”的值无效。');
    if ((match = text.match(/^The configuration is missing “([^”]+)”\.$/))) return pick('Kulang ang “' + match[1] + '” sa configuration.', 'Falta “' + match[1] + '” en la configuración.', 'Konfigurasi tidak memiliki “' + match[1] + '”.', '配置缺少“' + match[1] + '”。');
    return text;
  }
  function t(value) {
    const text = String(value);
    const trimmed = text.trim();
    if (!trimmed) return text;
    return text.slice(0, text.indexOf(trimmed)) + translateCore(trimmed) + text.slice(text.indexOf(trimmed) + trimmed.length);
  }
  const originals = new WeakMap();
  const attributeOriginals = new WeakMap();
  const attributeNames = ['aria-label', 'aria-valuetext', 'title', 'placeholder', 'alt'];
  const skipped = 'svg,symbol,script,style,option,textarea,[translate="no"],[data-no-translate]';
  function eligible(node) { return node.parentElement && !node.parentElement.closest(skipped); }
  function translateTextNode(node) {
    if (!eligible(node) || !node.data.trim()) return;
    const previous = originals.get(node);
    const source = previous && node.data === previous.output ? previous.source : node.data;
    const output = t(source);
    originals.set(node, { source, output });
    if (node.data !== output) node.data = output;
  }
  function translateAttributes(element) {
    if (element.closest(skipped)) return;
    let values = attributeOriginals.get(element);
    if (!values) { values = {}; attributeOriginals.set(element, values); }
    attributeNames.forEach(name => {
      if (!element.hasAttribute(name)) return;
      const current = element.getAttribute(name), previous = values[name];
      const source = previous && current === previous.output ? previous.source : current;
      const output = t(source);
      values[name] = { source, output };
      if (current !== output) element.setAttribute(name, output);
    });
  }
  function translateSubtree(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateTextNode(root); return; }
    if (root.nodeType !== 1 || root.closest(skipped)) return;
    translateAttributes(root);
    root.querySelectorAll('[aria-label],[aria-valuetext],[title],[placeholder],[alt]').forEach(translateAttributes);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateTextNode(node);
  }
  const root = document.getElementById('woa-ui');
  const skipLink = document.querySelector('.skip-link');
  const titleNode = document.querySelector('title');
  let initialized = false;
  const observer = new MutationObserver(records => {
    const added = new Set();
    const changedAttributes = new Set();
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.addedNodes) added.add(node);
      } else if (record.type === 'attributes') {
        changedAttributes.add(record.target);
      } else {
        added.add(record.target);
      }
    }
    function hasAddedAncestor(node) {
      for (let parent = node.parentNode; parent; parent = parent.parentNode) {
        if (added.has(parent)) return true;
      }
      return false;
    }
    // Translation changes text and ARIA labels itself. Observe application writes only.
    observer.disconnect();
    try {
      for (const node of added) {
        if (node.isConnected && !hasAddedAncestor(node)) translateSubtree(node);
      }
      for (const node of changedAttributes) {
        if (node.isConnected && !added.has(node) && !hasAddedAncestor(node)) translateAttributes(node);
      }
    } finally {
      observe();
    }
  });
  function observe() {
    const options = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributeNames };
    if (root) observer.observe(root, options);
    if (skipLink) observer.observe(skipLink, options);
    if (titleNode) observer.observe(titleNode, { subtree: true, childList: true, characterData: true });
  }
  function refresh() {
    observer.disconnect();
    translateSubtree(root);
    translateSubtree(skipLink);
    translateSubtree(titleNode);
    document.documentElement.lang = localeRegistry?.localeFor(language) || language;
    document.documentElement.dir = localeRegistry?.directionFor(language) || 'ltr';
    observe();
  }
  function sourceText(element) {
    if (!element) return '';
    if (element.nodeType === 3) {
      const saved = originals.get(element);
      return saved && element.data === saved.output ? saved.source : element.data;
    }
    let result = '';
    for (const child of element.childNodes) result += sourceText(child);
    return result;
  }
  function setLanguage(next) {
    const resolved = localeRegistry?.resolve(next) || (Object.hasOwn(languages, next) ? next : 'en');
    if (initialized && language === resolved) return;
    language = resolved;
    refresh();
    initialized = true;
  }
  window.WOAI18n = Object.freeze({ languages, setLanguage, t, sourceText });
  observe();
})();
