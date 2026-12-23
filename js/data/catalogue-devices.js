(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  root.FAWired.CATALOGUE_CATEGORIES = [
    { id: 'all', label: { vi: 'Tất cả thiết bị', zh: '全部設備', en: 'All Devices' } },
    { id: 'panel', label: { vi: 'Tủ Trung tâm & Nguồn', zh: '火警總機與電源', en: 'Panels & Power' } },
    { id: 'module', label: { vi: 'Module Địa chỉ 4090', zh: '4090 定址模組', en: '4090 Modules' } },
    { id: 'sensor', label: { vi: 'Đầu báo 4098 & EOL', zh: '4098 探測器與終端電阻', en: '4098 Sensors & EOL' } },
    { id: 'field', label: { vi: 'Hiện trường PCCC & Nước', zh: '現場水系統與消防箱', en: 'Field & Sprinkler' } },
    { id: 'deluge_co2', label: { vi: 'Xả nước Thông tầng & CO2', zh: '放水型與CO2滅火', en: 'Deluge & CO2' } },
    { id: 'pa', label: { vi: 'Truyền thanh Bosch PA', zh: 'Bosch 緊急廣播', en: 'Bosch PA & Phone' } },
    { id: 'em', label: { vi: 'Đèn Khẩn cấp & Vô tuyến', zh: '緊急照明與無線電', en: 'EM / EXIT & Radio' } }
  ];

  var NONE_EOL = { vi: 'Không dùng', zh: '無需使用', en: 'None' };

  var domino = {
    model: 'GD40-25A-12P', poles: 12, pitch: 12, length: 164, width: 30, height: 16.6, mounting: 152,
    rating: '25 A / 300 VAC'
  };
  root.FAWired.PBL_DOMINO = domino;
  var dominoDimensions = '164 × 30 × 16,6 mm';
  var dominoDimensionsEn = '164 × 30 × 16.6 mm';

  root.FAWired.CATALOGUE_DEVICES = [
    {
      id: '4100es', image: 'assets/devices/4100es.webp', model: 'Simplex 4100ES', brand: 'Simplex', category: 'panel',
      name: { vi: 'Tủ trung tâm báo cháy địa chỉ Simplex 4100ES', zh: 'Simplex 4100ES 智慧型火警受信總機', en: '4100ES Addressable Fire Alarm Control Panel' },
      specs: {
        vi: '120–240 VAC · ES-PS 4100-5401 · IDNet 2 (250 điểm/SLC) · tủ 3 khoang với khung card PDI và ngăn ắc quy dự phòng',
        zh: '120–240 VAC · ES-PS 4100-5401 · IDNet 2 (每 SLC 250 點) · 三機架、PDI 與底部電池隔間',
        en: '120–240 VAC · ES-PS 4100-5401 · IDNet 2 (250 points/SLC) · three-bay cabinet with PDI and a bottom battery compartment'
      },
      pinout: {
        vi: 'IDNet+ / IDNet- (18–12 AWG UTP, tối đa 1219m), NAC/IDNAC 29VDC, RUI+, RUI-, Aux 24V (2A)',
        zh: 'IDNet+ / IDNet- (18–12 AWG UTP, 最遠 1219m), NAC/IDNAC 29VDC, RUI+, RUI-, Aux 24V (2A)',
        en: 'IDNet+ / IDNet- (18–12 AWG UTP, max 1219m), NAC/IDNAC 29VDC, RUI+, RUI-, Aux 24V (2A)'
      },
      eol: { vi: '3.3 kΩ (trên card Zone 4100-5013)', zh: '3.3 kΩ (4100-5013 傳統迴路卡)', en: '3.3 kΩ (on 4100-5013 IDC card)' },
      source: '1. EQIUP 4100ES FACP.pdf (3-1–3-10)',
      lessonSlug: 'light-a-lamp'
    },
    {
      id: 'eps-cabinet', image: 'assets/devices/eps-cabinet.webp', model: 'SIMPLEX電源供應器 (Cheng-An)', brand: '承安實業 / Simplex', category: 'panel',
      name: { vi: 'Tủ nguồn phụ 24VDC & Ắc quy dự phòng (EPS)', zh: '自動充電蓄電池組及不斷電裝置', en: '24VDC Auxiliary Power Supply Cabinet (EPS)' },
      specs: {
        vi: '610×400×200 mm · Ắc quy 24V 4.5Ah · 2 ống nghe điện thoại chữa cháy · Ngõ ra 24VDC Bus (P/S/SS/R/G)',
        zh: '610×400×200 mm · 24V 4.5Ah 蓄電池組 · 附消防電話話筒二支 · 24VDC 電源輸出 (P/S/SS/R/G)',
        en: '610×400×200 mm · 24V 4.5Ah battery pack · 2 fire phone handsets · 24VDC Bus outputs (P/S/SS/R/G)'
      },
      pinout: {
        vi: 'AC Input -> Nguồn sạc tự động -> +24VDC / 0V (P, S, SS, R, G Line)',
        zh: 'AC 輸入 -> 自動充電電源模組 -> +24VDC / 0V (P, S, SS, R, G 線)',
        en: 'AC Input -> Auto-charging PSU -> +24VDC / 0V (P, S, SS, R, G Lines)'
      },
      eol: NONE_EOL,
      source: '1. Tủ báo cháy / SIMPLEX電源供應器 Host Panel.pdf',
      lessonSlug: 'horn-strobe'
    },
    {
      id: '4090-9001', image: 'assets/devices/4090-9001.webp', model: '4090-9001 (IM)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module giám sát ngõ vào địa chỉ (Supervised IAM)', zh: '監視模組 4090-9001 (IM)', en: 'Supervised Individual Addressable Module (IAM)' },
      specs: {
        vi: 'Cấp nguồn trực tiếp từ IDNet (0.8 mA standby, 1 địa chỉ) · Kích thước 40×44×32 mm · Đế âm đơn',
        zh: '由 IDNet 直接供電 (0.8 mA 待機, 1 個位址) · 尺寸 40×44×32 mm · 單聯接線盒安裝',
        en: 'IDNet loop-powered (0.8 mA standby, 1 address) · 40×44×32 mm · Single-gang box mount'
      },
      pinout: {
        vi: '1: +IDNET | 2: -IDNET | 3: IN- | 4: IN+ (mắc song song trở 6.8 kΩ tại tiếp điểm NO)',
        zh: '1: +IDNET | 2: -IDNET | 3: IN- | 4: IN+ (現場 NO 接點末端並聯 6.8 kΩ)',
        en: '1: +IDNET | 2: -IDNET | 3: IN- | 4: IN+ (parallel 6.8 kΩ EOL at field NO contact)'
      },
      eol: { vi: '6.8 kΩ 1/2W (4081-9004) hoặc 4.7 kΩ + 1.8 kΩ (T-Sense)', zh: '6.8 kΩ 1/2W (4081-9004) 或 4.7 kΩ + 1.8 kΩ (T-Sense)', en: '6.8 kΩ 1/2W (4081-9004) or 4.7 kΩ + 1.8 kΩ (T-Sense)' },
      source: '5. SIMPLEX-Datasheet / 4090-0001.pdf',
      lessonSlug: 'light-a-lamp'
    },
    {
      id: '4090-9002', image: 'assets/devices/4090-9002.webp', model: '4090-9002 (RM)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module điều khiển Rơ-le địa chỉ (Relay IAM)', zh: '控制模組 4090-9002 (RM)', en: 'Addressable Form-C Relay IAM' },
      specs: {
        vi: 'Nguồn lấy từ IDNet (1 địa chỉ) · Tiếp điểm C (SPDT) 2 A @ 24 VDC tải thuần, 1 A @ 24 VDC tải cảm, 0,5 A @ 120 VAC · 105 × 105 × 35 mm · vỏ nhựa đen, tấm gá thép mạ kẽm · lắp hộp vuông 4" · nắp 4090-9801 (116 mm) / 4090-9802 (109 mm)',
        zh: 'IDNet 供電 (1 個位址) · C 接點 (SPDT) 2 A @ 24 VDC 阻性、1 A @ 24 VDC 感性、0.5 A @ 120 VAC · 105 × 105 × 35 mm · 黑色塑膠外殼、鍍鋅鋼板安裝板 · 裝於 4" 方型盒 · 面板 4090-9801 (116 mm) / 4090-9802 (109 mm)',
        en: 'IDNet loop-powered (1 address) · Form C (SPDT) 2 A @ 24 VDC resistive, 1 A @ 24 VDC inductive, 0.5 A @ 120 VAC · 105 × 105 × 35 mm · black thermoplastic housing, galvanized mounting plate · 4" square box · trim 4090-9801 (116 mm) / 4090-9802 (109 mm)'
      },
      pinout: {
        vi: '3: +IDNET | 4: −IDNET | 5: N.C. (hít cửa từ ER/D) | 6: COM | 7: N.O. (còi đèn / thang máy) | 1, 2, 8: ô trống, không có cọc',
        zh: '3: +IDNET | 4: −IDNET | 5: N.C. (磁力門扣 ER/D) | 6: COM | 7: N.O. (聲光 / 電梯) | 1、2、8：空位，無端子',
        en: '3: +IDNET | 4: −IDNET | 5: N.C. (ER/D door holder) | 6: COM | 7: N.O. (horn-strobe / elevator) | 1, 2, 8: empty, no screw'
      },
      eol: NONE_EOL,
      source: 'DS-25001-2 · 8.1 MODULE RM.pdf (S4090-0002-6) · catalogue 3-77',
      lessonSlug: 'magnetic-door-lock'
    },
    {
      id: '4090-9101', image: 'assets/devices/4090-9101.webp', model: '4090-9101 (MM)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module chuyển đổi vùng đầu báo thường (Monitor ZAM)', zh: '傳統模組 / 訊號轉換模組 4090-9101 (MM)', en: 'Class B Monitor Zone Adapter Module (ZAM)' },
      specs: {
        vi: 'Class B · 105 × 105 × 35 mm · vỏ nhựa đen, tấm gá thép mạ kẽm · 18,9–32 VDC · 16 mA giám sát / 72 mA báo động tối đa @ 24 VDC · một địa chỉ IDNet/MAPNET II',
        zh: 'Class B · 105 × 105 × 35 mm · 黑色塑殼與鍍鋅鋼板 · 18.9–32 VDC · 24 VDC 時監視 16 mA / 警報 72 mA 最大 · 1 個 IDNet/MAPNET II 位址',
        en: 'Class B · 105 × 105 × 35 mm · black thermoplastic and galvanized mounting plate · 18.9–32 VDC · 16 mA supervisory / 72 mA alarm max at 24 VDC · one IDNet/MAPNET II address'
      },
      pinout: '1: +24V | 2: 0V | 3: +IDNET | 4: -IDNET | 5,6: Zone Pwr | 7: IDC+ (L1) | 8: IDC- (C1/C2)',
      eol: { vi: '3.3 kΩ 1W (4081-9002) tại đầu báo cuối tuyến', zh: '3.3 kΩ 1W (4081-9002) 裝於末端探測器', en: '3.3 kΩ 1W (4081-9002) at last detector' },
      source: '5. SIMPLEX-Datasheet / 4090-9106.pdf · S4090-0003-4 (4090-9101 Class B / 4090-9106 Class A)',
      lessonSlug: 'zam-conventional'
    },
    {
      id: '4090-9118', image: 'assets/devices/4090-9118.webp', model: '4090-9118 (IO)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module Giám sát & Điều khiển kết hợp (Relay IAM w/ T-Sense)', zh: '監視控制模組 4090-9118 (IO)', en: 'Relay IAM with Supervised T-Sense Input' },
      specs: {
        vi: 'Nguồn IDNet (1 địa chỉ, 2 điểm con) · Rơ-le 2A @ 30VDC / 0.5A @ 120VAC · 105×105×35 mm',
        zh: 'IDNet 直接供電 (1 位址含 2 子點) · 繼電器 2A @ 30VDC / 0.5A @ 120VAC · 105×105×35 mm',
        en: 'IDNet powered (1 address, 2 sub-points) · Relay 2A @ 30VDC / 0.5A @ 120VAC · 105×105×35 mm'
      },
      pinout: {
        vi: '1: MON+ | 2: MON- (6.8kΩ) | 3: +IDNET | 4: -IDNET | 5: N.C. | 6: COM | 7: N.O. | 8: Trống',
        zh: '1: MON+ | 2: MON- (6.8kΩ) | 3: +IDNET | 4: -IDNET | 5: N.C. | 6: COM | 7: N.O. | 8: 空腳',
        en: '1: MON+ | 2: MON- (6.8kΩ) | 3: +IDNET | 4: -IDNET | 5: N.C. | 6: COM | 7: N.O. | 8: Empty'
      },
      eol: { vi: '6,8 kΩ (TT-2506068) hoặc 4,7 kΩ + 1,8 kΩ · Bài 14 đặt 10 kΩ giữa L+ và L− trong tủ cửa', zh: '6.8 kΩ (TT-2506068) · 第14課在捲門控制盤內 L+ 與 L− 之間加裝 10 kΩ', en: '6.8 kΩ (TT-2506068) · Lesson 14 places 10 kΩ across L+ and L− inside the shutter panel' },
      source: '5. SIMPLEX-Datasheet / 4090-0007.pdf',
      lessonSlug: 'indoor-smoke-damper'
    },
    {
      id: '4090-9116', model: '4090-9116', brand: 'Simplex', category: 'module',
      name: { vi: 'Module cách ly ngắn mạch đường truyền IDNet', zh: 'IDNet 短路隔離模組 4090-9116', en: 'IDNet Communications Short-Circuit Isolator' },
      specs: {
        vi: 'Nguồn IDNet (1 địa chỉ) · Cách ly hai chiều tự động khi chập mạch hoặc chạm đất · Max 10Ω giữa 2 isolator',
        zh: 'IDNet 供電 (1 位址) · 短路或接地故障雙向自動隔離 · 兩隔離器間阻抗上限 10Ω',
        en: 'IDNet powered (1 address) · Bi-directional automatic short/earth isolation · Max 10Ω between isolators'
      },
      pinout: {
        vi: '3: +IDNET_A | 4: -IDNET_A | 7: +IDNET_B | 8: -IDNET_B | 1,2,5,6: Trống',
        zh: '3: +IDNET_A | 4: -IDNET_A | 7: +IDNET_B | 8: -IDNET_B | 1,2,5,6: 空腳',
        en: '3: +IDNET_A | 4: -IDNET_A | 7: +IDNET_B | 8: -IDNET_B | 1,2,5,6: Empty'
      },
      eol: NONE_EOL,
      source: '5. SIMPLEX-Datasheet / 4090-0005.pdf',
      lessonSlug: 'idnet-isolator'
    },
    {
      id: '4090-9117', model: '4090-9117', brand: 'Simplex', category: 'module',
      name: { vi: 'Module cách ly nguồn 24VDC điều khiển qua IDNet', zh: '24VDC 電源隔離模組 4090-9117', en: 'Addressable 24VDC Power Isolator' },
      specs: {
        vi: 'Đóng cắt cách ly hai chiều nguồn DC tối đa 2A @ 32VDC · Tự tiêu thụ 10mA @ 24V + IDNet',
        zh: '雙向電子開關隔離系統直流電源最大 2A @ 32VDC · 耗電 10mA @ 24V + IDNet',
        en: 'Bi-directional dual-port DC power isolation up to 2A @ 32VDC · 10mA @ 24V + IDNet'
      },
      pinout: '24VA+ / 24VA- | IDNet+ / IDNet- | 24VB+ / 24VB-',
      eol: NONE_EOL,
      source: '5. SIMPLEX-Datasheet / 4090-0006.pdf',
      lessonSlug: 'idnet-isolator'
    },
    {
      id: '4090-9007', model: '4090-9007 (SIGIAM)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module điều khiển mạch Chuông đèn / Loa có giám sát', zh: '訊號控制模組 4090-9007', en: 'IDNet Signal IAM (NAC / Speaker Control)' },
      specs: {
        vi: '24VDC NAC (0.5A) hoặc Loa 25V/70.7V (12.5W/35W) · Tiêu thụ 2 unit loads IDNet · Style Y/Z',
        zh: '24VDC NAC (0.5A) 或 25V/70.7V 廣播喇叭 (12.5W/35W) · 佔 2 個 IDNet 負載 · Style Y/Z',
        en: '24VDC NAC (0.5A) or 25V/70.7V Audio Speakers (12.5W/35W) · 2 IDNet unit loads · Style Y/Z'
      },
      pinout: 'LOOP (+,-,SHLD) | SIGNAL IN (-,+,SHLD) | RETURN (-,+) | SIGNAL OUT (-,+,SHLD)',
      eol: '10 kΩ 1/2W (4081-9008)',
      source: '5. SIMPLEX-Datasheet / 4090-0010.pdf',
      lessonSlug: 'horn-strobe'
    },
    {
      id: '4090-9120', model: '4090-9120 (6-PT)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module đa điểm 6 ngõ (4 vào T-Sense + 2 Rơ-le Form-C)', zh: '六點監視控制模組 4090-9120', en: 'Six Point I/O Module (4 Inputs / 2 Relays)' },
      specs: {
        vi: '24VDC (30mA max) + 1 địa chỉ IDNet (6 sub-points) · 2 Rơ-le 2A @ 30VDC',
        zh: '24VDC (最大 30mA) + 1 個 IDNet 位址 (6 子點) · 2 組 Form-C 繼電器 2A @ 30VDC',
        en: '24VDC (30mA max) + 1 IDNet address (6 sub-points) · 2 Form-C relays 2A @ 30VDC'
      },
      pinout: '+1,-1..+4,-4 | IDNet+,IDNet- | 24V,24VC | OUT1 (NC,COM,NO) | OUT2 (NC,COM,NO)',
      eol: { vi: '6.8 kΩ (đơn) hoặc 4.7kΩ + 1.8kΩ (T-Sense)', zh: '6.8 kΩ (單接點) 或 4.7kΩ + 1.8kΩ (T-Sense)', en: '6.8 kΩ (single) or 4.7kΩ + 1.8kΩ (T-Sense)' },
      source: '5. SIMPLEX-Datasheet / 4090-0009.pdf',
      lessonSlug: 'fire-pump'
    },
    {
      id: '4090-9008-9010', model: '4090-9008 / 9010', brand: 'Simplex', category: 'module',
      name: { vi: 'Module Rơ-le kép DPDT (9008) & Rơ-le dòng cao 8A (9010)', zh: '雙接點 / 8A 高電流控制模組', en: 'Dual Relay IAM (9008) & 8A Relay IAM (9010)' },
      specs: {
        vi: '9008: 2×Form C cầu chì 2A | 9010: 1 NO + 1 NC riêng 8A @ 250VAC/30VDC (3.5A cảm kháng)',
        zh: '9008：雙組 Form-C 附 2A 保險絲 | 9010：獨立 NO/NC 高電流 8A @ 250VAC/30VDC (電感性 3.5A)',
        en: '9008: Dual Form-C w/ 2A fuses | 9010: Separate NO & NC 8A @ 250VAC/30VDC (3.5A inductive)'
      },
      pinout: '9008: 2×(NO,C,NC) + COMM(-,+) | 9010: NO,NO,NC,NC + COMM(-,+)',
      eol: NONE_EOL,
      source: '5. SIMPLEX-Datasheet / S4090-0014 & S4090-0015',
      lessonSlug: 'multi-shutter-relays'
    },
    {
      id: '4098-9714', image: 'assets/devices/4098-9714.webp', model: '4098-9714 + 4098-9792', brand: 'Simplex', category: 'sensor',
      name: { vi: 'Đầu báo khói quang địa chỉ TrueAlarm & Đế chuẩn', zh: '定址式光電偵煙探測器 4098-9714', en: 'TrueAlarm Analog Photoelectric Smoke Sensor' },
      specs: {
        vi: 'IDNet 24–40VDC (400µA typ) · 7 mức nhạy (0.2%–3.7%/ft) · Ø124×54 mm · Nhựa Frost White',
        zh: 'IDNet 24–40VDC (400µA) · 7 段靈敏度 (0.2%–3.7%/ft) · Ø124×54 mm · 霧白色外殼',
        en: 'IDNet 24–40VDC (400µA typ) · 7 sensitivity levels (0.2%–3.7%/ft) · Ø124×54 mm · Frost White'
      },
      pinout: {
        vi: 'Đế 4098-9792: +COMM (IDNet+), −COMM (IDNet−) · Không cần nguồn phụ 24V',
        zh: '底座 4098-9792：+COM (IDNet+)、-COM (IDNet-) · 無需外接 24V 電源',
        en: '4098-9792 Base: +COM (IDNet+), -COM (IDNet-) · No external 24V needed'
      },
      eol: { vi: 'Không dùng (địa chỉ số)', zh: '無需使用 (數位定址)', en: 'None (digital addressable)' },
      source: '4. DAU BAO.pdf (3-101–3-105)',
      lessonSlug: 'smoke-co-sensor'
    },
    {
      id: '4098-9794', image: 'assets/devices/4098-9794.webp', model: '4098-9794 + 4098-9714', brand: 'Simplex', category: 'sensor',
      name: { vi: 'Đầu báo khói địa chỉ với đế còi', zh: '定址偵煙探測器及蜂鳴器底座', en: 'Addressable Smoke Detector with Sounder Base' },
      specs: '4098-9794 · piezo 88 dBA · 20 mA · 24 VDC / NAC',
      pinout: { vi: 'Line L cho IDNet; Z+/Z− cho đế còi theo DWG bài 2.', zh: 'L 為 IDNet，Z+/Z− 為蜂鳴器底座電源，依配線圖。', en: 'Line L for IDNet; Z+/Z− for the sounder supply per lesson 2 DWG.' },
      eol: NONE_EOL,
      source: '4.1 DAU BAO.pdf (3-187–3-190) · 3. SO DO DAU DAY DAU BAO KHOI.dwg',
      lessonSlug: 'smoke-co-sensor'
    },
    {
      id: '4098-9733', image: 'assets/devices/4098-9733.webp', model: '4098-9733E + 4098-9792E', brand: 'Simplex', category: 'sensor',
      name: { vi: 'Đầu báo nhiệt địa chỉ (Cố định 57.2°C/68°C & Gia tăng)', zh: '定址式差動/定溫探測器 4098-9733', en: 'TrueAlarm Analog Heat Sensor' },
      specs: {
        vi: 'IDNet 400µA · Chọn 135°F/155°F + ROR 15°F/20°F/phút · Ø124×60 mm',
        zh: 'IDNet 400µA · 可設定溫 135°F/155°F + 差動 15°F/20°F/min · Ø124×60 mm',
        en: 'IDNet 400µA · Selectable 135°F/155°F fixed + 15°F/20°F/min ROR · Ø124×60 mm'
      },
      pinout: {
        vi: 'Đế 4098-9792 (+COM, -COM) hoặc đế còi 4098-9794 (+COM,-COM,+S,-S)',
        zh: '4098-9792 標準底座 (+COM, -COM) 或 4098-9794 蜂鳴器底座 (+COM,-COM,+S,-S)',
        en: '4098-9792 Base (+COM, -COM) or 4098-9794 Sounder Base (+COM,-COM,+S,-S)'
      },
      eol: NONE_EOL,
      source: '4. DAU BAO.pdf (3-110–3-114)',
      lessonSlug: 'zam-conventional'
    },
    {
      id: 'cm-wt32l', image: 'assets/devices/cm-wt32l.webp', model: 'CM-WT32L', brand: 'Chung Mei', category: 'sensor',
      name: { vi: 'Đầu báo khói quang thường', zh: '傳統光電式偵煙探測器', en: 'Conventional Photoelectric Smoke Detector' },
      specs: 'Ø101 × 49 mm · 24 VDC / 25 mA',
      pinout: 'L1/C1 → L2/C2 · MM 4090-9101',
      eol: '3.3 kΩ · L1',
      source: '4. DAU BAO.pdf (3-118, 3-120) · 3. SO DO DAU DAY DAU BAO KHOI.dwg',
      lessonSlug: 'smoke-co-sensor'
    },
    {
      id: 'cm-ws25l', image: 'assets/devices/cm-ws25l.webp', model: 'CM-WS25L', brand: 'Chung Mei', category: 'sensor',
      name: { vi: 'Đầu báo nhiệt gia tăng thường', zh: '傳統差動式探測器', en: 'Conventional Rate-of-rise Heat Detector' },
      specs: 'Ø101 × 44 mm · 24 VDC / 30 mA',
      pinout: 'L1/C1 → L2/C2 · MM 4090-9101',
      eol: '3.3 kΩ · L1',
      source: '4. DAU BAO.pdf (3-118–3-119) · 3.1 SO DO DAU DAY DAU BAO NHIET.dwg',
      lessonSlug: 'zam-conventional'
    },
    {
      id: '4081-eols', image: 'assets/devices/4081-eols.webp', model: '4081-9002 / 9004 / 9008', brand: 'Simplex', category: 'sensor',
      name: { vi: 'Bộ điện trở cuối tuyến (EOL: 3.3kΩ, 6.8kΩ, 10kΩ, 4.7k+1.8kΩ)', zh: '終端電阻組 (3.3KΩ / 6.8KΩ / 10KΩ)', en: 'End-of-Line (EOL) Supervisory Resistors' },
      specs: '4081-9002: 3.3kΩ 1W (MM) | 4081-9004: 6.8kΩ 1/2W (IM/IO) | 4081-9008: 10kΩ 1/2W (NAC/Shutter)',
      pinout: {
        vi: 'Đấu song song tại thiết bị cuối tuyến để giám sát đứt dây (hở mạch) và chập mạch',
        zh: '並聯安裝於現場迴路最末端接點，全時監視線路開路與短路狀態',
        en: 'Wired in parallel at the furthest field contact to supervise open and short faults'
      },
      eol: { vi: 'Giá trị chuẩn 3.3kΩ / 6.8kΩ / 10kΩ', zh: '標準阻值 3.3kΩ / 6.8kΩ / 10kΩ', en: 'Standard 3.3kΩ / 6.8kΩ / 10kΩ values' },
      source: '5. SIMPLEX-Datasheet / 4090-0001..0010',
      lessonSlug: 'dual-smoke-dampers'
    },
    {
      id: 'combo-box', image: 'assets/devices/combo-box.webp', model: 'PBL · 4099-9004 · CM-FL1', brand: 'Simplex / Chung Mei', category: 'field',
      name: { vi: 'Hộp báo cháy tổng hợp PBL', zh: 'PBL 火警綜合盤', en: 'PBL Fire Alarm Combination Box' },
      specs: {
        vi: 'Hộp âm thép tấm 1,6 mm · tấm đế · domino GD40-25A-12P · tay kéo Simplex 4099-9004 · ổ điện thoại · đèn CM-FL1 24 VDC / 12 mA',
        zh: '1.6 mm 鋼板埋入式箱體 · 底板 · GD40-25A-12P 端子排 · Simplex 4099-9004 · 消防電話插孔 · CM-FL1 24 VDC / 12 mA',
        en: 'Recessed 1.6 mm steel housing · mounting plate · GD40-25A-12P terminal block · Simplex 4099-9004 · phone jack · CM-FL1 24 VDC / 12 mA'
      },
      pinout: { vi: 'Domino: cặp IDNet LA/LB và hai cặp nguồn F+/F−', zh: '端子排：IDNet LA/LB 及兩對 F+/F−', en: 'Terminal strip: IDNet LA/LB and two F+/F− supply pairs' },
      eol: { vi: 'Tay kéo địa chỉ dùng IDNet', zh: '手動發信機直接使用 IDNet', en: 'Addressable pull station on IDNet' },
      source: '1. EQIUP PBL (3-56–3-64) · 1. so do dau day PBL.dwg',
      lessonSlug: 'light-a-lamp'
    },
    {
      id: 'pbl-domino', image: 'assets/devices/pbl-domino.webp', model: domino.model, brand: 'Great Dragon Electrical', category: 'field',
      name: { vi: 'Domino PBL 12 cực, nắp trong suốt', zh: 'PBL 12 極端子台（透明蓋）', en: 'PBL 12-pole terminal block with clear cover' },
      specs: {
        vi: domino.rating + ' · bước 12 mm · ' + dominoDimensions + ' · tâm lỗ 152 mm · dây bện AWG 12–22 · vít M4',
        zh: domino.rating + ' · 間距 12 mm · ' + dominoDimensionsEn + ' · 孔距 152 mm · AWG 12–22 絞線 · M4 螺絲',
        en: domino.rating + ' · 12 mm pitch · ' + dominoDimensionsEn + ' · 152 mm mounting centers · AWG 12–22 stranded · M4 screws'
      },
      pinout: { vi: '12 cực độc lập · 2 đầu vít nối thông trên mỗi cực', zh: '12 個獨立極，每極兩個相通螺絲端', en: '12 independent poles, each with two connected screw terminals' },
      eol: NONE_EOL,
      source: '3. DOMINO.pdf (3-37)',
      lessonSlug: 'light-a-lamp'
    },
    {
      id: 'xckd2118n12', image: 'assets/devices/xckd2118n12.webp', model: 'XCKD2118N12', brand: 'Schneider Electric', category: 'field',
      name: { vi: 'Công tắc hành trình cần gạt con lăn', zh: '滾輪搖臂限位開關', en: 'Roller lever limit switch' },
      specs: { vi: 'Thân kim loại 30 × 30 × 73 mm · con lăn nhựa', zh: '金屬本體 30 × 30 × 73 mm · 塑膠滾輪', en: '30 × 30 × 73 mm metal body · plastic roller' },
      pinout: '13–14 NO · 21–22 NC', eol: '6.8 kΩ (13–14)',
      source: 'Schneider Electric · Limit Switches · 21-14 · Table 21.17', lessonSlug: 'multi-shutter-relays'
    },
    {
      id: 'ly2nj', image: 'assets/devices/ly2nj.webp', model: 'LY2NJ / PYF08A', brand: 'Omron', category: 'field',
      name: { vi: 'Rơ-le trung gian 8 chân và đế cắm', zh: '八腳中間繼電器與底座', en: 'Eight-pin relay and socket' },
      specs: 'LY2N-J DC24 · 24 VDC · DPDT · PYF08A',
      pinout: '13–14 (coil) · 1/5/9, 4/8/12 (NC/NO/COM)', eol: NONE_EOL,
      source: 'Omron LYJ · IC321GC-zh · Omron Common Sockets PYF08A', lessonSlug: 'multi-shutter-relays'
    },
    {
      id: 'c1-a6-03-01', image: 'assets/devices/c1-a6-03-01.webp', model: 'C1-A6-03-01', brand: '60A', category: 'field',
      name: { vi: 'Cụm cửa cuốn chống cháy và tủ điều khiển', zh: '防火鐵捲門與控制盤', en: 'Fire shutter and control cabinet' },
      specs: { vi: 'Tủ điều khiển 500 × 500 mm theo kích thước dự án', zh: '專案控制箱 500 × 500 mm', en: 'Project cabinet 500 × 500 mm' },
      pinout: 'L+/L− · DOWN NO/NC/COM · FB NO/COM', eol: '10 kΩ (L+/L−)',
      source: '7. CUA SAP.pdf · 2.SO DO DAU DAY CUA SAP.dwg', lessonSlug: 'parking-fire-shutter'
    },
    {
      id: 'sy-m-01ul', model: 'SY-M-01UL', image: 'assets/devices/sy-m-01ul.webp', brand: '上宜 Shang Yi', category: 'field',
      name: { vi: 'Bộ truyền động van · mẫu tham khảo', zh: '閘門驅動馬達 · 外形參考', en: 'Damper actuator · form reference' },
      specs: { vi: '24 VDC · mở và hồi vị bằng động cơ', zh: 'DC24V · 馬達開啟及復歸', en: '24 VDC · motorized opening and return' },
      pinout: '6.1 DAMPER · 關 / 共 / 開 · FB A/B', eol: 'IO · 6.8 kΩ',
      source: 'Shang Yi · SY-M-01UL', url: 'https://shang-yi.com.tw/index.php?id=23&tpl=products_info', lessonSlug: 'dual-smoke-dampers'
    },
    {
      id: 'sy-p-001', model: 'SY-P-001', image: 'assets/devices/sy-p-001.webp', brand: '上宜 Shang Yi', category: 'field',
      name: { vi: 'Nút mở van tại chỗ · mẫu tham khảo', zh: '排煙手動開關 · 外形參考', en: 'Manual station · form reference' },
      specs: { vi: 'Mặt nút 70 × 120 mm theo hình catalogue', zh: '型錄面板 70 × 120 mm', en: '70 × 120 mm faceplate in catalogue illustration' },
      pinout: '6.1 DAMPER · 1 (+) / 2 (−) / 3 COM / 4 NO / 5 NC', eol: 'IM · 6.8 kΩ',
      source: 'Shang Yi · SY-P-001', url: 'https://shang-yi.com.tw/index.php?id=23&tpl=products_info', lessonSlug: 'dual-smoke-dampers'
    },
    {
      id: 'sad-t8', model: 'SAD-T8', image: 'assets/devices/sad-t8.webp', brand: 'System Fan', category: 'field',
      name: { vi: 'Quạt hướng trục thân tròn (quạt hút khói / cấp khí bù)', zh: '圓筒軸流風機（排煙機 / 補風機）', en: 'Round-case axial fan (smoke exhaust / make-up air)' },
      specs: { vi: 'Truyền động trực tiếp · 3–4 kW · 4 cực · 380 V · 29 000–42 000 m³/h · 130–280 Pa · Ø800 · động cơ chịu nhiệt 250–300 °C / 2 h', zh: '直結傳動 · 3–4 kW · 4 極 · 380 V · 29 000–42 000 m³/h · 130–280 Pa · Ø800 · 耐熱馬達 250–300 °C / 2 h', en: 'Direct drive · 3–4 kW · 4-pole · 380 V · 29,000–42,000 m³/h · 130–280 Pa · Ø800 · fire-rated motor 250–300 °C / 2 h' },
      pinout: '3φ 380 V từ tủ điều khiển quạt', eol: '—',
      source: 'DS-25001-2 · FAN.pdf (SAD-TNo, tr. 21–23)', url: 'https://www.systemfan.vn', lessonSlug: 'smoke-exhaust-fan'
    },
    {
      id: 'fan-control-panel', model: '排煙風機控制盤', brand: '7. FAN.dwg', category: 'field',
      name: { vi: 'Tủ điều khiển quạt hút khói · mô hình minh họa', zh: '排煙風機控制盤 · 示意模型', en: 'Smoke fan control panel · illustrative model' },
      specs: { vi: 'Contactor, rơ-le nhiệt, công tắc Tay / Tắt / Tự động, đèn Chạy / Sự cố', zh: '接觸器、積熱電驛、手動/停止/自動切換開關、運轉/故障指示燈', en: 'Contactor, overload relay, Hand / Off / Auto selector, Run / Trip lamps' },
      pinout: '啟動點 START1/2 · 運轉監視 RUN1/2 · 故障監視 FLT1/2', eol: 'IO 1/2 · IM 3/4 · 6.8 kΩ trong tủ',
      source: '7. FAN.dwg · CAU_HOI_BAI_13_FAN.md', lessonSlug: 'smoke-exhaust-fan'
    },
    {
      id: 'cen-at-supply-diffuser', model: 'SAG 600×600 + OBD', brand: 'CEN-AT · Revit family', category: 'field',
      name: { vi: 'Miệng cấp gió vuông + van OBD (van lấy gió)', zh: '方形送風口 + OBD 對開風門 (進風)', en: 'Square supply diffuser + OBD (make-up air)' },
      specs: { vi: 'Mặt 600 mm nhôm trắng RAL 9010 · 4 hướng thổi · plenum tôn mạ kẽm 550 × 350 mm · cổ tròn bên hông · 100–600 m³/h', zh: '面板 600 mm 白色鋁 RAL 9010 · 四向出風 · 鍍鋅靜壓箱 550 × 350 mm · 側面圓形接口 · 100–600 m³/h', en: '600 mm white aluminium face RAL 9010 · 4-way throw · 550 × 350 mm galvanized plenum · round side collar · 100–600 m³/h' },
      pinout: 'SAG / OAG / RAG 600×600 + OBD', eol: '—',
      source: 'DS-25001-2 · CEN-AT-SUPPLY DIFFUSER.rfa', lessonSlug: 'dual-smoke-dampers'
    },
    {
      id: 'cen-at-egg-crate', model: 'SEG 600×800', brand: 'CEN-AT · Revit family', category: 'field',
      name: { vi: 'Cửa gió kiểu sọt trứng (van hút khói)', zh: '蛋格型風口 (排煙)', en: 'Egg-crate grille (smoke exhaust)' },
      specs: { vi: 'Ống gió 800 × 600 · mặt 850 × 650 · cổ 790 × 590 · lưới 26 × 20 ô. Các cỡ khác: 700 × 400, 600 × 600', zh: '風管 800 × 600 · 面板 850 × 650 · 頸部 790 × 590 · 26 × 20 格。其他：700 × 400、600 × 600', en: 'Duct 800 × 600 · face 850 × 650 · neck 790 × 590 · 26 × 20 cells. Other sizes: 700 × 400, 600 × 600' },
      pinout: 'SEG 600×800 / 400×700 / 600×600', eol: '—',
      source: 'DS-25001-2 · CEN-AT-EGG-CRATE GRILLE.rfa', lessonSlug: 'dual-smoke-dampers'
    },
    {
      id: 'evergush-ff', model: 'EVERGUSH FF-series', image: 'assets/devices/evergush-ff.webp', brand: 'EVERGUSH · Asia Automatic Pump', category: 'field',
      name: { vi: 'Cụm bơm chữa cháy + tủ điều khiển bơm', zh: '消防泵浦組 + 泵浦控制盤', en: 'Fire pump set + pump control panel' },
      specs: { vi: '50 Hz · bơm ly tâm XA-series 7,5–75 kW · bơm bù áp, bình áp · mặt tủ: đèn Run / Stop / Overload, vôn kế, ampe kế, công tắc Manual / Stop / Auto',
        zh: '50 Hz · XA 系列端吸離心泵 7.5–75 kW · 穩壓泵、壓力罐 · 盤面：Run／Stop／Overload 指示燈、電壓表、電流表、Manual／Stop／Auto 切換開關',
        en: '50 Hz · XA-series end-suction pump 7.5–75 kW · jockey pump, pressure tank · panel: Run / Stop / Overload lamps, voltmeter, ammeter, Manual / Stop / Auto selector' },
      pinout: '4. PHONG BOM · START1/2 · STOP1/2 (IO 6–7) · RUN · LOW (IO 1–2) · OVL · PWR (IM 3–4)', eol: '6.8 kΩ × 4 · trong tủ bơm / inside the panel',
      source: 'DS-25001-2 · PUMPSET.pdf', lessonSlug: 'fire-pump'
    },
    {
      id: 'protector-h100', model: 'PROTECTOR Model H · H100-FF', image: 'assets/devices/protector-h100.webp', brand: 'PROTECTOR 承弘', category: 'field',
      name: { vi: 'Van báo động 流水檢知裝置 (alarm valve)', zh: '流水檢知裝置 (自動警報逆止閥)', en: 'Alarm valve (water flow detector)' },
      specs: { vi: '100 NB · mặt bích ANSI 150 · lắp đứng · trim áp biến thiên + bình trễ RC-9 · 0,15–1,75 MPa', zh: '100 NB · ANSI 150 法蘭 · 垂直安裝 · 變壓配件 + 延遲室 RC-9 · 0.15–1.75 MPa', en: '100 NB · ANSI 150 flanges · vertical · variable-pressure trim + RC-9 retard chamber · 0.15–1.75 MPa' },
      pinout: { vi: 'Thiết bị thủy lực · công tắc áp lực gắn trên trim', zh: '水力設備 · 壓力開關裝於配件', en: 'Hydraulic device · pressure switch mounted on the trim' }, eol: '—',
      source: 'DS-25001-2 · ALARM VALVE.pdf (3-2, 3-10-4, 3-11)', lessonSlug: 'sprinkler-waterflow'
    },
    {
      id: 'tps10x2', model: 'TYCO TPS10X2', image: 'assets/devices/tps10x2.webp', brand: 'TYCO · Johnson Controls', category: 'field',
      name: { vi: 'Công tắc áp lực 壓力開關', zh: '壓力開關', en: 'Waterflow pressure switch' },
      specs: { vi: '2 bộ SPDT · tác động 4–8 psi · 10 A 125/250 VAC, 2,5 A 30 VDC · ren 1/2" NPT · IP66', zh: '雙 SPDT · 4–8 psi 動作 · 10 A 125/250 VAC、2.5 A 30 VDC · 1/2" NPT · IP66', en: 'Two SPDT sets · 4–8 psi · 10 A 125/250 VAC, 2.5 A 30 VDC · 1/2" NPT · IP66' },
      pinout: '4.1 ALARM VALVE · + / − → IO 1 / 2', eol: { vi: '6,8 kΩ trong hộp công tắc', zh: '6.8 kΩ 位於開關盒內', en: '6.8 kΩ inside the switch' },
      source: 'DS-25001-2 · PRESSURE SWITCH.pdf (TFP2110, 3-96…3-101)', lessonSlug: 'sprinkler-waterflow'
    },
    {
      id: 't-1425-dosy-2', model: 'DUYAR T-1425 + DOSY-2', image: 'assets/devices/t-1425-dosy-2.webp', brand: 'DUYAR', category: 'field',
      name: { vi: 'Van chặn OS&Y 制水閥 + công tắc giám sát DOSY-2', zh: '制水閥 OS&Y + 監視開關 DOSY-2', en: 'OS&Y gate valve + DOSY-2 supervisory switch' },
      specs: { vi: 'Ty van trồi (rising stem) DN65–200 · DOSY-2: 10 A 125/250 VAC, 2,5 A 24 VDC · UL/FM', zh: '明桿閘閥 DN65–200 · DOSY-2：10 A 125/250 VAC、2.5 A 24 VDC · UL/FM', en: 'Rising-stem gate valve DN65–200 · DOSY-2: 10 A 125/250 VAC, 2.5 A 24 VDC · UL/FM' },
      pinout: '4.1 ALARM VALVE · COM → IM 4 · NO → IM 3', eol: { vi: '6,8 kΩ trong hộp DOSY-2', zh: '6.8 kΩ 位於 DOSY-2 盒內', en: '6.8 kΩ inside DOSY-2' },
      source: 'DS-25001-2 · GATE VALVE.pdf', lessonSlug: 'sprinkler-waterflow'
    },
    {
      id: 'cm-fb4', model: 'Chung Mei CM-FB4', image: 'assets/devices/cm-fb4.webp', brand: '中美 Chung Mei', category: 'field',
      name: { vi: 'Chuông báo cháy (蜂鳴器 / alarm bell)', zh: '火警警鈴 (蜂鳴器)', en: 'Fire alarm bell (buzzer)' },
      specs: { vi: '24 VDC 40 mA · Ø102 mm · thép 1,8 mm · 340 g · ≥ 90 dB/m · đỏ', zh: '24 VDC 40 mA · Ø102 mm · 1.8 mm 鋼板 · 340 g · 90 dB/M 以上 · 紅色', en: '24 VDC 40 mA · Ø102 mm · 1.8 mm steel · 340 g · ≥ 90 dB/m · red' },
      pinout: '4.1 ALARM VALVE · + ← IO 7 · − ← DOM S− (MS)', eol: '—',
      source: 'DS-25001-2 · BUZZER.pdf (3-19)', lessonSlug: 'sprinkler-waterflow'
    },
    {
      id: 'er-d-holder', model: 'ER/D 磁力門扣', image: 'assets/devices/er-d-holder.webp', brand: '—', category: 'field',
      name: { vi: 'Hít cửa từ cửa chống cháy (nam châm ER + đế hít D)', zh: '防火門磁力門扣 (壁掛電磁鐵 ER + 門扇吸附座 D)', en: 'Fire door electromagnetic holder (wall magnet ER + door armature D)' },
      specs: {
        vi: '24 VDC · chờ 0,05 A/cái, báo cháy 0 A (catalogue 3-45) · mặt âm tường 80 × 130 mm, nam châm Ø64 nhô 40 mm, đế hít Ø60 trên tấm 60 × 60 nhô 30 mm · mất điện là nhả (fail-safe) · hình theo ảnh thực tế, chưa có model',
        zh: '24 VDC · 待機每只 0.05 A，火警 0 A (型錄 3-45) · 嵌入面板 80 × 130 mm，電磁鐵 Ø64 凸出 40 mm，吸附座 Ø60 (60 × 60 底板) 凸出 30 mm · 斷電即釋放 (fail-safe) · 依現場照片繪製，未指定型號',
        en: '24 VDC · 0.05 A each in standby, 0 A in alarm (catalogue 3-45) · flush plate 80 × 130 mm, Ø64 magnet projecting 40 mm, Ø60 armature on a 60 × 60 base projecting 30 mm · releases on power loss (fail-safe) · drawn from the site photo, no model specified'
      },
      pinout: { vi: '+ ← DOM R+ (song song ER#1, ER#2) · − ← RM 6 (COM), qua NC 5–6 về DOM R−', zh: '+ ← DOM R+ (ER#1、ER#2 並聯) · − ← RM 6 (COM)，經常閉 5–6 回 DOM R−', en: '+ ← DOM R+ (ER#1, ER#2 in parallel) · − ← RM 6 (COM), through NC 5–6 to DOM R−' },
      eol: NONE_EOL,
      source: '8.CUA TU.dwg · ER_D_HOLDER_de_xuat.dxf · 8. REPORT / CAU_HOI_BAI_6_CUA_TU', lessonSlug: 'magnetic-door-lock'
    },
    {
      id: 'fire-door-2leaf', model: '防火門 1800 × 2100', image: 'assets/devices/fire-door-2leaf.webp', brand: '—', category: 'field',
      name: { vi: 'Cửa chống cháy 1 giờ thường mở (常時開放式防火門)', zh: '常時開放式防火門 (1 小時)', en: 'Normally open 1-hour fire door' },
      specs: {
        vi: 'Thép 1 giờ · khung 1800 × 2100, hai cánh 900 · mở theo hướng thoát nạn · mỗi cánh một bộ tự đóng 門弓器, bộ chỉnh thứ tự đóng 順位器, tay gạt · biển "非本公司人員 請勿進入" · khi cháy tự đóng (建築技術規則 第76條)',
        zh: '1 小時鋼製 · 門框 1800 × 2100，雙扇各 900 · 朝避難方向開啟 · 每扇自動關門器、順位器、撥桿把手 · 「非本公司人員 請勿進入」標示 · 火警時自動關閉 (建築技術規則第 76 條)',
        en: '1-hour steel · 1800 × 2100 frame, two 900 leaves · opens toward the escape route · a closer on each leaf, sequence coordinator 順位器, lever handles · sign "非本公司人員 請勿進入" · closes automatically on fire (Building Technical Regulations art. 76)'
      },
      pinout: { vi: 'Không có cọc điện. ER/D giữ hai cánh mở, mất điện thì bộ tự đóng kéo cánh đóng.', zh: '無電氣端子。ER/D 吸住兩扇門，失電時關門器將門關閉。', en: 'No electrical terminals. The ER/D holders keep both leaves open; on power loss the closers shut them.' },
      eol: NONE_EOL,
      source: 'Site photo · 8. REPORT / CAU_HOI_BAI_6_CUA_TU (9, 10)', lessonSlug: 'magnetic-door-lock'
    },
    {
      id: 'pa-fmcp', image: 'assets/devices/pa-fmcp.webp', model: 'PLL-FMCP-TW + PLL-ZSP-TW', brand: 'Bosch', category: 'pa',
      name: { vi: 'Tủ điều khiển khẩn cấp và bộ chuyển mạch vùng loa', zh: '緊急廣播主機與迴路控制切換器', en: 'Emergency control panel and speaker zone switch panel' },
      specs: { vi: 'FMCP 4U, AC 110/220 V và DC 24 V · ZSP 2U, 16 mạch, tối đa 24 ZSP (384 mạch) · tải mỗi mạch 0,5–5 A', zh: 'FMCP 4U，AC 110/220 V 及 DC 24 V · ZSP 2U，16 迴路，最多 24 台 (384 迴路) · 每迴路 0.5–5 A', en: 'FMCP 4U, AC 110/220 V and DC 24 V · ZSP 2U, 16 circuits, up to 24 ZSPs (384 circuits) · 0.5–5 A per circuit' },
      pinout: { vi: 'FA1–FA16 / COM: tiếp điểm từ FACP | A, 0: vào từ ampli | S, 0, Z: ra loa', zh: 'FA1–FA16 / COM：受信總機接點 | A、0：擴大機輸入 | S、0、Z：喇叭輸出', en: 'FA1–FA16 / COM: contact from the FACP | A, 0: from the amplifier | S, 0, Z: to the speakers' },
      eol: NONE_EOL,
      source: 'DS-26005-1 p.38–47', lessonSlug: 'bosch-pa-override'
    },
    {
      id: 'pa-ad608', image: 'assets/devices/pa-ad608.webp', model: 'PRA-AD608', brand: 'Bosch', category: 'pa',
      name: { vi: 'Ampli PRAESENSA 600 W, 8 kênh (ảnh: PRA-AD604 cùng vỏ)', zh: 'PRAESENSA 擴大機 600 W 8 迴路 (照片為同外殼 PRA-AD604)', en: 'PRAESENSA 600 W 8-channel amplifier (photo: PRA-AD604, same housing)' },
      specs: { vi: '1U · tổng 600 W · ra 100 V hoặc 70 V · có sẵn kênh dự phòng · nguồn 48 VDC kép', zh: '1U · 總功率 600 W · 100 V 或 70 V 輸出 · 內含備援頻道 · 雙重 48 VDC 輸入', en: '1U · 600 W total · 100 V or 70 V output · built-in spare channel · dual 48 VDC inputs' },
      pinout: { vi: 'Mỗi kênh có ngõ ra A và B → cọc A, 0 của PLL-ZSP-TW', zh: '每頻道 A/B 輸出 → PLL-ZSP-TW 的 A、0', en: 'A and B outputs per channel → A, 0 on the PLL-ZSP-TW' },
      eol: NONE_EOL,
      source: 'DS-26005-1 p.74–78 (PRA-AD604) · Bosch PRA-AD608 datasheet', url: 'https://licensing.boschsecurity.com/publicaddress/praesensa/datasheets/PRA-AD608_Amplifier,_600W_8-channel.pdf', lessonSlug: 'bosch-pa-override'
    },
    {
      id: 'pa-mps3', image: 'assets/devices/pa-mps3.webp', model: 'PRA-MPS3', brand: 'Bosch', category: 'pa',
      name: { vi: 'Bộ nguồn đa năng cho hệ phát thanh', zh: '多功能電源供應器', en: 'Multifunction power supply' },
      specs: { vi: '2U · 3 ngõ 48 VDC cho 3 ampli · 1 ngõ 24 VDC · sạc một ắc quy 12 V, tối đa 230 Ah · switch Ethernet 6 cổng', zh: '2U · 3 組 48 VDC 供 3 台擴大機 · 1 組 24 VDC · 單顆 12 V 電池充電，最大 230 Ah · 6 埠乙太網路交換器', en: '2U · three 48 VDC outputs for 3 amplifiers · one 24 VDC output · charges one 12 V battery up to 230 Ah · 6-port Ethernet switch' },
      pinout: { vi: '48 VDC → PRA-AD608 | 12 V ← ắc quy | 8 ngõ vào, 8 rơ-le không điện áp', zh: '48 VDC → PRA-AD608 | 12 V ← 電池 | 8 組控制輸入、8 組無電壓繼電器', en: '48 VDC → PRA-AD608 | 12 V ← battery | 8 control inputs, 8 volt-free relays' },
      eol: NONE_EOL,
      source: 'DS-26005-1 p.85', url: 'https://licensing.boschsecurity.com/publicaddress/praesensa/datasheets/PRA-MPS3_Multifunction_power_supply,_large.pdf', lessonSlug: 'bosch-pa-override'
    },
    {
      id: 'pa-lbc14x0', image: 'assets/devices/pa-lbc14x0.webp', model: 'LBC 1400/10', brand: 'Bosch', category: 'pa',
      name: { vi: 'Chiết áp loa 12 W có rơ-le cưỡng bức', zh: '12 W 音量控制器 (含強制切換)', en: '12 W volume control with override' },
      specs: { vi: 'Đấu 3 dây hoặc 4 dây · có rơ-le 24 VDC (kiểu 4 dây) · khi có thông báo khẩn, loa kêu ở mức cao nhất', zh: '三線式或四線式 · 內含 24 VDC 繼電器 (四線式) · 緊急廣播時以最大音量播放', en: '3-wire or 4-wire · built-in 24 VDC relay (4-wire) · emergency calls play at full level' },
      pinout: { vi: 'Vào: 100V, 0V, E (P, +, − cho kiểu 4 dây) | Ra: 100V, 0V | cầu nối P, R, S, E', zh: '輸入：100V、0V、E (四線式另有 P、+、−) | 輸出：100V、0V | 跳線 P、R、S、E', en: 'In: 100V, 0V, E (P, +, − for 4-wire) | Out: 100V, 0V | links P, R, S, E' },
      eol: NONE_EOL,
      source: 'DS-26005-1 p.154–157', lessonSlug: 'bosch-pa-override'
    },
    {
      id: 'pa-lhm0606', image: 'assets/devices/pa-lhm0606.webp', model: 'LHM 0606/00', brand: 'Bosch', category: 'pa',
      name: { vi: 'Loa âm trần 6 W', zh: '6 W 天花揚聲器', en: '6 W ceiling loudspeaker' },
      specs: { vi: '6 W · biến áp 100 V, chọn đủ, nửa hoặc một phần tư công suất · lỗ trần Ø165 mm', zh: '6 W · 100 V 匹配變壓器，可選全、半或四分之一功率 · 開孔 Ø165 mm', en: '6 W · 100 V transformer with full, half or quarter power taps · Ø165 mm ceiling cut-out' },
      pinout: { vi: '100 V và 0 V, hai loa đấu song song', zh: '100 V 與 0 V，兩只並聯', en: '100 V and 0 V, two speakers in parallel' },
      eol: NONE_EOL,
      source: 'DS-26005-1 p.135', lessonSlug: 'bosch-pa-override'
    },
    {
      id: 'pa-rack', image: 'assets/devices/pa-rack.webp', model: 'RA1-41-750', brand: 'RADISTAR', category: 'pa',
      name: { vi: 'Tủ rack 19 inch 41U của hệ phát thanh', zh: '19 吋 41U 廣播機櫃', en: '19-inch 41U public address rack' },
      specs: { vi: 'Rộng 600 × sâu 750 × cao 1995 mm · 41U · cửa trước acrylic, cửa sau tháo được', zh: '寬 600 × 深 750 × 高 1995 mm · 41U · 壓克力前門、可拆式後門', en: '600 wide × 750 deep × 1995 high mm · 41U · acrylic front door, removable rear door' },
      pinout: { vi: 'Chứa FMCP, ZSP, AD608, MPS3, hộp nối 緊急／業務迴路切換接線箱 và ắc quy', zh: '內裝 FMCP、ZSP、AD608、MPS3、緊急／業務迴路切換接線箱及電池', en: 'Holds the FMCP, ZSP, AD608, MPS3, the 緊急／業務迴路切換接線箱 terminal box and batteries' },
      eol: NONE_EOL,
      source: '2. Tủ loa / 機櫃型錄 · 1131226', lessonSlug: 'bosch-pa-override'
    },
    {
      id: '4004r', model: 'Simplex 4004R · 4004-9302', brand: 'Simplex', category: 'panel',
      name: { vi: 'Tủ điều khiển xả khí CO₂', zh: '二氧化碳釋放控制盤', en: 'CO₂ release control panel' },
      specs: { vi: '4 IDC Class B · 2 NAC 2 A · 2 mạch xả RAC 2 A · 2 SPM · rơ-le phụ 2 A @ 30 VDC · trễ tự động 0–60 s, trễ tay 0–30 s', zh: '4 組 IDC Class B · 2 組 NAC 2 A · 2 組 RAC 2 A · 2 組 SPM · 輔助繼電器 2 A @ 30 VDC · 自動延遲 0–60 s、手動 0–30 s', en: '4 Class B IDCs · 2 NACs 2 A · 2 releasing circuits 2 A · 2 SPMs · auxiliary relays 2 A @ 30 VDC · automatic delay 0–60 s, manual 0–30 s' },
      pinout: { vi: '故障 / 警報 / 釋放 → 3 × 4090-9001. Catalogue không ghi số cọc', zh: '故障 / 警報 / 釋放 → 3 × 4090-9001，型錄無端子號', en: '故障 / 警報 / 釋放 → 3 × 4090-9001. No terminal numbers in the catalogue' }, eol: { vi: '3,3 kΩ (IDC, SPM) · 10 kΩ (NAC) · 6,8 kΩ (IM)', zh: '3.3 kΩ (IDC、SPM) · 10 kΩ (NAC) · 6.8 kΩ (IM)', en: '3.3 kΩ (IDC, SPM) · 10 kΩ (NAC) · 6.8 kΩ (IM)' },
      source: 'DS-25002-4 (3-1…3-7) · TT-2506068 #11', url: 'https://www.lifesafetycom.com/wp-content/uploads/2026/04/4004-9302-datasheet.pdf', lessonSlug: 'co2-suppression'
    },
    {
      id: '4090-9005', model: '4090-9005 (SRP)', brand: 'Simplex', category: 'module',
      name: { vi: 'Module kích và giám sát van điện từ', zh: '釋放監視模組', en: 'Suppression release peripheral' },
      specs: { vi: 'Nhận 24 VDC (SCN) và IDNet (SB) · cấp điện cho van điện từ khi có lệnh · giám sát cuộn dây · tối đa 2 A', zh: '接收 24 VDC (SCN) 與 IDNet (SB) · 依命令供電至電磁閥 · 監視線圈 · 最大 2 A', en: 'Takes 24 VDC (SCN) and IDNet (SB) · powers the solenoid on command · supervises the coil · 2 A maximum' },
      pinout: 'IDNet + / − | NAC IN + / − (SCN) | NAC OUT + / − → RM 5–6 → TB15–16', eol: { vi: 'Bộ giám sát cuộn dây 2081-9046 tại van', zh: '閥端 2081-9046 線圈監視模組', en: '2081-9046 coil supervisory module at the valve' },
      source: '1010906.pdf · manual 4090-9005', url: 'https://www.manualslib.com/manual/813204/Simplex-4010.html?page=5', lessonSlug: 'atrium-panel-link'
    },
    {
      id: 'nb701-gr2-u', model: 'NB701-GR2-U', image: 'assets/devices/nb701-gr2-u.webp', brand: 'Wizmart', category: 'sensor',
      name: { vi: 'Đầu dò rò khí gas', zh: '瓦斯漏氣檢知器', en: 'Gas leak detector' },
      specs: { vi: 'Đốt xúc tác · 12–24 VDC · 53 mA chờ / 90 mA báo ở 24 V · dưới 25 %LEL · ≥ 85 dB · Ø102 × 40,5 mm · 5 năm', zh: '接觸燃燒式 · 12–24 VDC · 24 V 待機 53 mA / 警報 90 mA · 低於 25 %LEL · ≥ 85 dB · Ø102 × 40.5 mm · 5 年', en: 'Catalytic · 12–24 VDC · 53 mA standby / 90 mA alarm at 24 V · below 25 %LEL · ≥ 85 dB · Ø102 × 40.5 mm · 5 years' },
      pinout: '−DC | +DC | ALARM1 ×2 | ALARM2 ×2 | TROUBLE ×2', eol: '6.8 kΩ · ALARM1',
      source: 'DS-25001-2 (3-143…3-145) · 9.HE THONG BAO CHAY GAS.dwg', lessonSlug: 'gas-leak-detector'
    },
    {
      id: 'horn-strobe', model: 'System Sensor L-Series', image: 'assets/devices/horn-strobe.webp', brand: 'System Sensor', category: 'field',
      name: { vi: 'Còi đèn báo cháy 聲光警報', zh: '聲光警報器', en: 'Horn strobe' },
      specs: { vi: 'Còi đèn trong nhà loại gắn tường và trần · 24 VDC · chọn mức sáng và âm lượng tại thiết bị', zh: '室內壁掛與吸頂式聲光警報 · 24 VDC · 亮度與音量可於設備設定', en: 'Indoor wall and ceiling horn strobe · 24 VDC · field-selectable candela and volume' },
      pinout: 'EPS + → RM 6 (COM), RM 7 (NO) → + | EPS − → −', eol: { vi: 'Không dùng trên nhánh RM', zh: 'RM 迴路無需電阻', en: 'None on the RM circuit' },
      source: 'DS-25001-2 (3-135…3-137) · TT-2506068', lessonSlug: 'horn-strobe'
    },
    {
      id: 'deluge-zone', model: 'PROTECTOR Model H3', image: 'assets/devices/deluge-zone.webp', brand: 'PROTECTOR', category: 'deluge_co2',
      name: { vi: 'Van xả 一齊開放閥', zh: '一齊開放閥', en: 'Deluge valve' },
      specs: { vi: 'Gang cầu · 1,4–17,5 bar · mặt bích ANSI 150 · lắp đứng hoặc ngang · xả bằng van điện từ hoặc bằng tay', zh: '球墨鑄鐵 · 1.4–17.5 bar · ANSI 150 法蘭 · 立式或臥式 · 電磁或手動開啟', en: 'Ductile iron · 1.4–17.5 bar · ANSI 150 flange · vertical or horizontal · opened by solenoid or by hand' },
      pinout: { vi: 'Thiết bị thủy lực, van điện từ và công tắc áp lực gắn ngoài', zh: '水力設備，外接電磁閥與壓力開關', en: 'Hydraulic device with external solenoid and pressure switch' }, eol: '—',
      source: '放水型撒水設備型錄 (3-14)', lessonSlug: 'atrium-panel-link'
    },
    {
      id: 'atrium-central-panel', model: '4100ES · 放水型中央控制盤', image: 'assets/devices/atrium-central-panel.webp', brand: 'Simplex', category: 'deluge_co2',
      name: { vi: 'Tủ trung tâm hệ xả nước thông tầng', zh: '放水型中央控制盤', en: 'Atrium discharge central panel' },
      specs: { vi: 'Đặt cạnh FACP ở 防災中心 · 23 phím và đèn vùng · AC 110–120 V hoặc 220–240 V', zh: '設於防災中心火警總機旁 · 23 組分區按鍵與燈 · AC 110–120 V 或 220–240 V', en: 'Next to the FACP in 防災中心 · 23 zone keys and lamps · AC 110–120 V or 220–240 V' },
      pinout: '啟動點 ← IO 6–7 | 故障 → IO 1–2 | 運轉監視 → MM 7–8', eol: '6.8 kΩ · 3.3 kΩ',
      source: '放水型撒水設備型錄 (3-1) · TT-2506068 #5', lessonSlug: 'atrium-panel-link'
    },
    {
      id: 'atrium-local-panel', model: '4009-9201', image: 'assets/devices/atrium-local-panel.webp', brand: '承安 / Simplex', category: 'deluge_co2',
      name: { vi: 'Tủ điều khiển hiện trường', zh: '放水型現場控制盤', en: 'Local discharge panel' },
      specs: { vi: '360 × 660 × 180 mm · 1–8 vùng · AC 110/220 V 300 W, 24 VDC 2 A · chuyển quyền trung tâm / hiện trường, phím xả và 放水停止', zh: '360 × 660 × 180 mm · 1–8 區 · AC 110/220 V 300 W、DC 24 V 2 A · 中央/現場切換、放水鍵、放水停止', en: '360 × 660 × 180 mm · 1–8 zones · AC 110/220 V 300 W, 24 VDC 2 A · central / local transfer, discharge keys and 放水停止' },
      pinout: 'SB / SA | SCN | SCM → TB1–8', eol: { vi: 'Không dùng', zh: '無需使用', en: 'None' },
      source: '放水型撒水設備型錄 (3-2)', lessonSlug: 'atrium-panel-link'
    },
    {
      id: 'nittan-flame', model: 'NITTAN PR2B-P-009', image: 'assets/devices/nittan-flame.webp', brand: 'NITTAN', category: 'deluge_co2',
      name: { vi: 'Đầu báo lửa hồng ngoại', zh: '紅外線式火焰探測器', en: 'Infrared flame detector' },
      specs: { vi: '24 VDC · 110 µA lúc giám sát · hai bước sóng hồng ngoại · tầm 25–35 m, góc 100° · −10…+50 °C', zh: 'DC 24 V · 監視 110 µA · 雙波長紅外線 · 距離 25–35 m、視角 100° · −10…+50 °C', en: '24 VDC · 110 µA standby · dual-band infrared · 25–35 m range, 100° view · −10…+50 °C' },
      pinout: 'L / C ← TB11 / TB12 (SDD)', eol: '3.3 kΩ',
      source: '放水型撒水設備型錄 (3-21)', lessonSlug: 'atrium-panel-link'
    },
    {
      id: 'parker-7321b', model: 'Parker 7321B', image: 'assets/devices/parker-7321b.webp', brand: 'Parker', category: 'deluge_co2',
      name: { vi: 'Van điện từ kích van xả', zh: '一齊開放閥啟動電磁閥', en: 'Deluge valve solenoid' },
      specs: { vi: '24 VDC · 16 W theo ví dụ đặt hàng · thường đóng · kiểu màng', zh: 'DC 24 V · 依訂購範例 16 W · 常閉 · 膜片式', en: '24 VDC · 16 W per the ordering example · normally closed · diaphragm type' },
      pinout: 'TB15 / TB16 (SDR) → 2081-9046 → + / −', eol: '2081-9046',
      source: '放水型撒水設備型錄 (3-3)', lessonSlug: 'atrium-panel-link'
    },
    {
      id: 'potter-ps10', model: 'Potter PS10', image: 'assets/devices/potter-ps10.webp', brand: 'Potter', category: 'deluge_co2',
      name: { vi: 'Công tắc áp lực báo có nước', zh: '放水壓力開關', en: 'Waterflow pressure switch' },
      specs: { vi: 'Tác động 4–8 psi, chỉnh 4–15 psi · SPDT 10,1 A 125/250 VAC, 2 A 30 VDC · tối đa 300 psi', zh: '4–8 psi 動作，可調 4–15 psi · SPDT 10.1 A 125/250 VAC、2 A 30 VDC · 最大 300 psi', en: 'Trips at 4–8 psi, adjustable 4–15 psi · SPDT 10.1 A 125/250 VAC, 2 A 30 VDC · 300 psi maximum' },
      pinout: 'C / NO → TB17 / TB18 (SDP)', eol: '6.8 kΩ',
      source: '放水型撒水設備型錄 (3-4)', lessonSlug: 'atrium-panel-link'
    },
    {
      id: '302-epm', model: 'Thermotech 302-EPM-135 / -194', image: 'assets/devices/302-epm.webp', brand: 'Thermotech', category: 'deluge_co2',
      name: { vi: 'Đầu báo nhiệt chống nổ', zh: '防爆定溫探測器', en: 'Explosion-proof heat detector' },
      specs: { vi: '135 °F (57 °C) và 194 °F (90 °C) · tiếp điểm thường hở', zh: '135 °F (57 °C) 與 194 °F (90 °C) · 常開接點', en: '135 °F (57 °C) and 194 °F (90 °C) · normally open contact' },
      pinout: '4004R IDC1 / IDC2', eol: '3.3 kΩ',
      source: 'DS-25002-4 (3-21)', lessonSlug: 'co2-suppression'
    },
    {
      id: 'sdef-bell', model: 'SANCTITY SDEF-PBD24-01', image: 'assets/devices/sdef-bell.webp', brand: '三左 Sanctity', category: 'deluge_co2',
      name: { vi: 'Chuông báo cháy chống nổ', zh: '防爆警鈴', en: 'Explosion-proof bell' },
      specs: { vi: '24 VDC, nguồn từ 500 mA trở lên · Ø126 × W175 × H167 mm · Ex d IIC T6', zh: 'DC 24 V，供電 500 mA 以上 · Ø126 × W175 × H167 mm · Ex d IIC T6', en: '24 VDC, supply of 500 mA or more · Ø126 × W175 × H167 mm · Ex d IIC T6' },
      pinout: '4004R NAC1 + / −', eol: '10 kΩ',
      source: 'DS-25002-4 (3-42)', lessonSlug: 'co2-suppression'
    },
    {
      id: 'co2-viking', model: 'Viking CO₂ HP · QRV-TD', image: 'assets/devices/co2-viking.webp', brand: 'Viking', category: 'deluge_co2',
      name: { vi: 'Dàn bình CO₂', zh: '二氧化碳鋼瓶組', en: 'CO₂ cylinder bank' },
      specs: { vi: '45 kg / 67,5 L mỗi bình · phòng dầu C1 159,1 kg, D1 278,9 kg · giám sát mất khí 876530 · ảnh minh họa trong catalogue', zh: '每支 45 kg / 67.5 L · C1 油室 159.1 kg、D1 278.9 kg · 876530 失壓監視 · 型錄參考圖', en: '45 kg / 67.5 L per cylinder · C1 oil room 159.1 kg, D1 278.9 kg · 876530 loss monitor · reference photo in the catalogue' },
      pinout: { vi: 'Mở bằng van điện từ VZ 887363 hoặc bằng tay', zh: '由電磁閥 VZ 887363 或手動開啟', en: 'Opened by the VZ 887363 solenoid or by hand' }, eol: '—',
      source: 'DS-25002-4 (3-77, 3-99)', lessonSlug: 'co2-suppression'
    },
    {
      id: 'co2-solenoid', model: 'Viking VZ 887363', image: 'assets/devices/co2-solenoid.webp', brand: 'Viking', category: 'deluge_co2',
      name: { vi: 'Van điện từ mở bình CO₂', zh: 'CO₂ 鋼瓶電磁閥', en: 'CO₂ cylinder solenoid' },
      specs: '24 VDC · 25 W · 1.04 A · IP54',
      pinout: '4004R RAC1 → 2081-9046 → + / −', eol: '2081-9046',
      source: 'DS-25002-4 (3-74)', lessonSlug: 'co2-suppression'
    },
    {
      id: 'sh-52e', model: 'SH-52E-AF / SH-52E-C', image: 'assets/devices/sh-52e.webp', brand: '仙暉', category: 'em',
      name: { vi: 'Đèn chiếu sáng khẩn cấp', zh: '緊急照明燈', en: 'Emergency light' },
      specs: { vi: 'AC 110/220 V 60 Hz · LED 3,64 W · NiMH 3,6 V 1200 mAh · sạc 48 h, sáng ≥ 90 phút · âm trần Ø175 × 30, gắn nổi Ø149 × 33 mm', zh: 'AC 110/220 V 60 Hz · LED 3.64 W · NiMH 3.6 V 1200 mAh · 充電 48 h、點亮 ≥ 90 分 · 嵌入 Ø175 × 30、明裝 Ø149 × 33 mm', en: 'AC 110/220 V 60 Hz · 3.64 W LED · NiMH 3.6 V 1200 mAh · 48 h charge, ≥ 90 min · recessed Ø175 × 30, surface Ø149 × 33 mm' },
      pinout: 'L | N | PE (EM 5.5 mm² × 2C + 2.0 mm²)', eol: { vi: 'Không dùng', zh: '無需使用', en: 'None' },
      source: 'DS-24008-4 (3-1…3-3)', lessonSlug: 'em-exit-radio'
    },
    {
      id: 'sh-201csh', model: 'SH-201CSH-EX-L / SH-201CSH-L', image: 'assets/devices/sh-201csh.webp', brand: '仙暉', category: 'em',
      name: { vi: 'Đèn lối ra và đèn chỉ hướng', zh: '出口標示燈與避難方向指示燈', en: 'Exit and direction signs' },
      specs: { vi: 'Cấp BH · AC 110/220 V · 2,8 W · 216 × 256 × 25 mm · NiCd 3,6 V 600 mAh · sạc 24 h, sáng ≥ 60 phút', zh: 'BH 級 · AC 110/220 V · 2.8 W · 216 × 256 × 25 mm · NiCd 3.6 V 600 mAh · 充電 24 h、≥ 60 分', en: 'BH grade · AC 110/220 V · 2.8 W · 216 × 256 × 25 mm · NiCd 3.6 V 600 mAh · 24 h charge, ≥ 60 min' },
      pinout: 'L | N | PE (EM 5.5 mm² × 2C + 2.0 mm²)', eol: { vi: 'Không dùng', zh: '無需使用', en: 'None' },
      source: 'DS-24008-4 (3-10)', lessonSlug: 'em-exit-radio'
    },
    {
      id: 'ls-radio', model: 'LS RFCX-FR 22D · HFC-FR 12D', image: 'assets/devices/ls-radio.webp', brand: 'LS', category: 'em',
      name: { vi: 'Cáp đồng trục rò sóng PCCC', zh: '洩波同軸電纜', en: 'Leaky coaxial cable' },
      specs: { vi: '50 Ω · 7/8" · dải 150 MHz · bộ chia DMSS PD-250-1556N 155 ± 6 MHz · tải cuối 10W-DL', zh: '50 Ω · 7/8" · 150 MHz 頻段 · 分配器 DMSS PD-250-1556N 155 ± 6 MHz · 終端 10W-DL', en: '50 Ω · 7/8" · 150 MHz band · DMSS PD-250-1556N divider 155 ± 6 MHz · 10W-DL termination' },
      pinout: { vi: 'Hộp đầu nối → bộ chia → cáp rò sóng → tải 50 Ω', zh: '端子箱 → 分配器 → 洩波電纜 → 50 Ω 終端', en: 'Terminal box → divider → leaky coax → 50 Ω load' }, eol: '50 Ω',
      source: 'DS-24009-3 (3-1, 3-12)', lessonSlug: 'em-exit-radio'
    },
    {
      id: 'radio-box', model: '屋外端子箱 (SUS)', image: 'assets/devices/radio-box.webp', brand: 'DMSS', category: 'em',
      name: { vi: 'Hộp đầu nối vô tuyến cho lính cứu hỏa', zh: '消防隊專用無線電端子箱', en: 'Fire service radio terminal box' },
      specs: { vi: 'Ngoài nhà: inox 2,0 mm, 338 × 280 × 170 mm, màu đỏ · trong hộp có tải cuối và 5 m cáp nối', zh: '屋外：SUS 2.0t、338 × 280 × 170 mm、紅色 · 內附終端阻抗與 5 m 射頻電纜', en: 'Outdoor: 2.0 mm stainless, 338 × 280 × 170 mm, red · termination and a 5 m RF cable inside' },
      pinout: 'RF 50 Ω', eol: { vi: 'Không dùng', zh: '無需使用', en: 'None' },
      source: 'DS-24009-3 (3-18)', lessonSlug: 'em-exit-radio'
    },
    {
      id: 'elevator-controller', model: '電梯控制盤', brand: '—', category: 'field',
      name: { vi: 'Tủ điều khiển thang máy', zh: '電梯控制盤', en: 'Elevator controller' },
      specs: { vi: 'Chưa có catalogue. Nhận tiếp điểm khô 6–7 của 4090-9002 để gọi thang về tầng lánh nạn', zh: '尚無型錄。接收 4090-9002 之 6–7 乾接點，召回至避難層', en: 'No catalogue yet. Takes the 6–7 dry contact of the 4090-9002 to recall the car to the exit floor' },
      pinout: '火警訊號 ← RM 6–7', eol: { vi: 'Không dùng', zh: '無需使用', en: 'None' },
      source: 'TT-2506068 · 建築物昇降設備規範 §2.15.5', url: 'https://www.nlma.gov.tw/uploads/files/164bc93489bf6b2af2c4600e420f10bd.pdf', lessonSlug: 'elevator-recall'
    },
    {
      id: 'float-switch', model: '浮球開關', brand: '—', category: 'field',
      name: { vi: 'Công tắc phao báo cạn bể', zh: '水池減水浮球開關', en: 'Low-level float switch' },
      specs: { vi: 'Chưa có catalogue. Bài giả định tiếp điểm khô thường hở, đóng khi nước cạn', zh: '尚無型錄。假設為常開乾接點，低水位時閉合', en: 'No catalogue yet. The lesson assumes a normally open dry contact that closes at low water' },
      pinout: 'IM 4–3 (IN+ / IN−)', eol: '6.8 kΩ',
      source: 'TT-2506068 · 水池減水警報', lessonSlug: 'water-tank-low'
    },
    {
      id: 'gas-lamp', model: '瓦斯漏氣表示燈', brand: '—', category: 'field',
      name: { vi: 'Đèn báo rò gas', zh: '瓦斯漏氣表示燈', en: 'Gas warning lamp' },
      specs: { vi: '24 VDC, màu vàng. Chưa có catalogue ghi mã hàng', zh: 'DC 24 V、黃色，尚無型錄型號', en: '24 VDC, yellow. No catalogue gives a model yet' },
      pinout: 'IO 7 → + | −DC → −', eol: { vi: 'Không dùng', zh: '無需使用', en: 'None' },
      source: '9.HE THONG BAO CHAY GAS.dwg', lessonSlug: 'gas-leak-detector'
    },
    {
      id: 'generator-panel', model: '發電機盤 / ATS', brand: '—', category: 'field',
      name: { vi: 'Tủ máy phát điện', zh: '發電機控制盤', en: 'Generator panel' },
      specs: { vi: 'Chưa có catalogue. Nhận lệnh khởi động, trả 運轉監視 và 故障監視 bằng tiếp điểm khô', zh: '尚無型錄。接收啟動命令，以乾接點回報運轉與故障', en: 'No catalogue yet. Takes the start command and returns running and fault as dry contacts' },
      pinout: '啟動點 ← IO 6–7 | 運轉監視 → IO 1–2 | 故障監視 → IM 4–3', eol: '6.8 kΩ × 2',
      source: 'TT-2506068 · Deep Sea DSE7320 (tham khảo)', url: 'https://www.deepseaelectronics.com/genset/auto-mains-utility-failure-control-modules/dse7320-mkii/downloads/datasheet/849', lessonSlug: 'generator-em-outlet'
    },
    {
      id: 'hydrant-cabinet', image: 'assets/devices/hydrant-cabinet.webp', model: '埋入式消防箱 E-TYPE', brand: '承安實業', category: 'field',
      name: { vi: 'Tủ chữa cháy tích hợp âm tường', zh: '埋入式綜合消防箱', en: 'Recessed combination hydrant cabinet' },
      specs: { vi: '800 × 1300 × 220 mm · thép 2,0 mm · 91 tủ (8 khu thương mại, 83 văn phòng) · ngăn trên trái: module và 端子排 · ngăn trên phải: NFB 1P × 2 và 2 ổ cắm · ngăn dưới: van, vòi và lăng phun', zh: '800 × 1300 × 220 mm · 2.0 mm 鋼板 · 91 只 (商場 8、辦公區 83) · 左上：模組與端子排 · 右上：NFB 1P × 2 與插座 2 只 · 下方：消防栓、水帶與瞄子', en: '800 × 1300 × 220 mm · 2.0 mm steel · 91 sets (8 retail, 83 office) · upper left: modules and 端子排 · upper right: NFB 1P × 2 and 2 outlets · lower: valves, hoses and nozzles' },
      pinout: { vi: 'Bản vẽ không ghi số cọc. Trong bài, 端子排 được đặt tên FT1, FT2, L, N, PE', zh: '圖面未標端子編號，課程以 FT1、FT2、L、N、PE 標示', en: 'The drawing gives no terminal numbers. The lesson names them FT1, FT2, L, N, PE' },
      eol: '6.8 kΩ',
      source: 'DS-24002-4 p.34', lessonSlug: 'generator-em-outlet'
    },
    {
      id: 'emergency-outlet', model: '緊急電源插座', brand: '—', category: 'field',
      name: { vi: 'Ổ cắm khẩn cấp cho lính cứu hỏa', zh: '緊急電源插座', en: 'Firefighters\' emergency outlet' },
      specs: { vi: 'Lắp trong tủ chữa cháy tích hợp E-TYPE · AC 110 V 15 A có tiếp địa · 2 ổ, NFB 1P × 2 · lắp cao 1–1,5 m · đèn đỏ phía trên · mạch riêng, theo điều 191 quy chuẩn thiết bị PCCC Đài Loan', zh: '裝於 E-TYPE 消防箱內 · AC 110 V 15 A 接地型 · 插座 2 只、NFB 1P × 2 · 高度 1–1.5 m · 上方紅色表示燈 · 專用回路 (設置標準第 191 條)', en: 'Inside the E-TYPE hydrant cabinet · AC 110 V 15 A grounded · 2 outlets, NFB 1P × 2 · mounted at 1–1.5 m · red lamp above · dedicated circuit, per article 191 of the Taiwan fire equipment standard' },
      pinout: '電源插座故障 → IM#2 4–3 | SC1 22 mm² × 2C + 8 mm²', eol: '6.8 kΩ',
      source: 'DS-24002-4 p.34 · TT-2506068 · 各類場所消防安全設備設置標準', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=D0120029', lessonSlug: 'generator-em-outlet'
    }
  ];
  // Match the installed equipment to its single catalogue record in every lesson.
  root.FAWired.lessonDevices = function (lesson) {
    var tags = lesson.modules.join(' ').toLowerCase();
    var models = new Set();
    if (lesson.sceneType !== 'em_exit' && !lesson.noFacp) models.add('4100es');
    var topo = root.FAWired.Stage3D.collectLessonTopology(lesson);
    topo.modules.forEach(function (module) { models.add(root.FAWired.StageModels.PIN_DEFS[module.type].model); });
    if (topo.eps) models.add('eps-cabinet');
    if (lesson.sceneType === 'pbl') models.add('combo-box');
    if (topo.fieldStrip || topo.other.length || lesson.detector ||
        ['pbl', 'multi_shutter', 'dual_dampers'].includes(lesson.sceneType)) models.add('pbl-domino');
    if (lesson.sceneType === 'dual_dampers' || lesson.eolValue || /shutter/.test(lesson.sceneType)) models.add('4081-eols');
    return root.FAWired.CATALOGUE_DEVICES.filter(function (dev) {
      return models.has(dev.id) || tags.includes(dev.id) || (lesson.devices || []).includes(dev.id);
    });
  };
})(window);
