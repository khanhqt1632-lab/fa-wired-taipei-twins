(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  root.FAWired.LESSONS = root.FAWired.LESSONS || [];

  var CH1 = { vi: 'Chương 1: Cơ bản, Đầu báo & Cách ly', zh: '第1章：基礎盤面、探測器與隔離器', en: 'Ch 1: Basics, Sensors & Isolators' };
  var CH2 = { vi: 'Chương 2: Chuông đèn, Cửa từ & Thang máy (RM)', zh: '第2章：聲光警報、磁力門扣與電梯 (RM)', en: 'Ch 2: Notification, Mag-Lock & Elevator' };
  var CH3 = { vi: 'Chương 3: Hệ thống Nước, Sprinkler & Bơm', zh: '第3章：水池、撒水流水與消防泵浦', en: 'Ch 3: Water Tank, Sprinkler & Fire Pump' };

  var L1_10 = [
    {
      id: 1, slug: 'light-a-lamp', chapter: 1, chapterTitle: CH1,
      title: { vi: '1. Hộp báo cháy tổng hợp PBL', zh: '1. PBL 火警綜合盤', en: '1. PBL Fire Alarm Combination Box' },
      modules: ['PBL', '4100ES', '4099-9004', 'CM-FL1'],
      sourceRef: '1. EQIUP 4100ES FACP · 1. EQIUP PBL · 3. DOMINO (3-37) · 1. so do dau day PBL.dwg',
      cableCode: 'F', sceneType: 'pbl',
      summary: {
        vi: 'Đấu cặp tín hiệu IDNet và cặp nguồn đèn qua domino GD40-25A-12P. Mở mặt hộp để xem cầu đấu và các đường dây bên trong.',
        zh: '透過 GD40-25A-12P 端子排連接 IDNet 與標示燈電源。打開面板查看端子與內部配線。',
        en: 'Connect the IDNet and lamp supply pairs through the GD40-25A-12P terminal block. Open the cover to inspect the terminals and internal wiring.'
      },
      defaults: { idnetOn: true, power24On: true, lampWireOn: false, mcpTriggered: false, phonePlugged: false, coverOpen: false, facpOpen: false, dominoLidLifted: true },
      controls: [
        { key: 'facpOpen', type: 'toggle', label: { vi: 'Mở tủ FACP 4100ES', zh: '打開 4100ES 火警總機', en: 'Open the 4100ES FACP' } },
        { key: 'coverOpen', type: 'toggle', label: { vi: 'Mở mặt hộp PBL', zh: '打開 PBL 面板', en: 'Open PBL cover' } },
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Đường truyền IDNet (cặp L+/L−)', zh: 'IDNet 通訊線 (L+/L−)', en: 'IDNet bus (L+/L− pair)' } },
        { key: 'lampWireOn', type: 'toggle', label: { vi: 'Nguồn đèn 24 VDC (cặp F+/F−)', zh: '24VDC 標示燈 (F+/F−)', en: '24 VDC lamp supply (F+/F− pair)' } },
        { key: 'mcpTriggered', type: 'toggle', label: { vi: 'Kéo tay báo cháy 4099-9004', zh: '拉下 4099-9004 手動發信機', en: 'Pull 4099-9004 alarm station' }, isAlarm: true },
        { key: 'phonePlugged', type: 'toggle', label: { vi: 'Cắm điện thoại PCCC', zh: '插入消防電話', en: 'Plug in firefighter phone' } },
        { key: 'dominoLidLifted', type: 'toggle', label: { vi: 'Nhấc nắp trong của domino', zh: '移開端子台透明蓋', en: 'Lift the terminal block cover' } }
      ],
      terminalPairs: [
        { id: 'la', from: 'FACP:IDNet LA±', to: 'DOMINO:LA±', code: 'L', label: 'LA+/LA− → domino', part: 'mcp', sourcePins: ['LA+', 'LA−'], contacts: ['L+', 'L−'], devicePins: ['LA+', 'LA−'], color: '#f97316', direction: -1 },
        { id: 'lb', from: 'FACP:IDNet LB±', to: 'DOMINO:LB±', code: 'L', label: 'LB+/LB− → domino', part: 'mcp', sourcePins: ['LB+', 'LB−'], contacts: ['L+', 'L−'], devicePins: ['LB+', 'LB−'], color: '#fbbf24', direction: 1 },
        { id: 'fa', from: 'FACP:F± (1)', to: 'DOMINO:F± (1)', code: 'F', label: 'F+/F− (1) → domino', part: 'lamp', sourcePins: ['F+', 'F−'], contacts: ['F+', 'F−'], devicePins: ['+', '−'], color: '#ef4444' },
        { id: 'fb', from: 'FACP:F± (2)', to: 'DOMINO:F± (2)', code: 'F', label: 'F+/F− (2) → domino', part: 'phone', sourcePins: ['F+', 'F−'], contacts: ['F+', 'F−'], devicePins: ['A', 'B'], color: '#38bdf8' }
      ],
      specs: [
        'FACP Simplex 4100ES · tủ ba khoang, CPU/ES-PS ở trên, khung card PDI và ngăn ắc quy dưới · IDNet 2 tối đa 250 địa chỉ/SLC.',
        'Hộp âm tường bằng thép tấm 1,6 mm · thân 550 × 250 × 120 mm · mặt 580 × 280 mm.',
        'Tấm đế 450 × 170 mm · domino GD40-25A-12P có nắp trong suốt, 12 cực, 2 vít mỗi cực · 25 A / 300 VAC · bước 12 mm.',
        'Tay kéo một tác động Simplex 4099-9004 dùng IDNet · đèn Chung Mei CM-FL1 24 VDC / 12 mA · ổ cắm điện thoại PCCC.'
      ],
      sequence: [
        'Line L theo hướng minh họa: LB từ FACP đến PBL, LA từ PBL về FACP. Giữ đúng cực +/−.',
        'Nguồn F+/F− cấp cho đèn vị trí CM-FL1. Kéo tay 4099-9004 để gửi báo cháy qua IDNet.',
        'Ngắt IDNet để quan sát trạng thái Trouble.'
      ],
      notes: [
        'Mỗi nhánh LA, LB hoặc F dùng hai cực riêng trên domino. Sơ đồ 2D có thể hiển thị từng lõi hoặc gộp theo cặp.',
        'Dùng 8 trong 12 cực cho bốn cặp dây của bài này. Vị trí cực trong mô phỏng minh họa thứ tự đấu vì DWG không ghi số cọc.'
      ],
      goals: [
        { id: 'pbl-lamp', text: { vi: 'Cấp nguồn để đèn CM-FL1 sáng', zh: '接通 CM-FL1 標示燈電源', en: 'Power the CM-FL1 lamp' }, check: function (s, sim) { return sim.loadActive; } },
        { id: 'pbl-alarm', text: { vi: 'Kéo tay báo cháy để tủ nhận báo động', zh: '操作手動發信機以觸發火警', en: 'Pull the station to report an alarm' }, check: function (s, sim) { return sim.sysState === 'ALARM'; } },
        { id: 'pbl-idnet', text: { vi: 'Ngắt IDNet để mô phỏng lỗi đường truyền', zh: '斷開 IDNet 以模擬通訊故障', en: 'Disconnect IDNet to simulate trouble' }, check: function (s, sim) { return sim.sysState === 'TROUBLE'; } }
      ]
    },
    {
      id: 2, slug: 'smoke-co-sensor', chapter: 1, chapterTitle: CH1,
      title: { vi: '2. Đầu báo khói 4098-9714 (2 dây) & Khói+CO (4 dây)', zh: '2. 定址偵煙探測器 (2線) 與一氧化碳複合型 (4線)', en: '2. Photo Smoke 4098-9714 (2-Wire) & Smoke+CO (4-Wire)' },
      modules: ['4098-9714', '4098-9792', 'Smoke+CO'],
      sourceRef: 'TT-2506068 #12 (p.14) · 4098-0019.pdf',
      cableCode: 'B', eolValue: 0, sceneType: 'smoke_co',
      summary: {
        vi: 'So sánh đầu báo khói thường chỉ dùng 2 dây IDNet (Line L) và đầu báo khói tích hợp CO cần thêm 2 dây nguồn 24VDC (Line P/B). Thử tháo đầu báo khỏi đế để xem mất truyền thông.',
        zh: '比較純 2 線式 IDNet 偵煙探測器與需額外 24VDC (P/B線) 之 CO 複合探測器，並測試拔除探測頭之斷線告警。',
        en: 'Compare 2-wire IDNet Smoke Sensor vs 4-wire Smoke+CO Sensor requiring 24VDC (Line P/B), plus head-removal trouble test.'
      },
      defaults: { idnetOn: true, power24On: true, auxCoPowerOn: false, smokeTest: false, coTest: false, headFitted: true },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet+ / IDNet- (Line L)', zh: 'IDNet 訊號線 (L)', en: 'IDNet Bus (Line L)' } },
        { key: 'auxCoPowerOn', type: 'toggle', label: { vi: 'Nguồn phụ 24VDC cho đầu CO (Line B/P)', zh: 'CO 探測器 24VDC 電源 (Line B/P)', en: '24VDC Aux Power for CO (Line B/P)' } },
        { key: 'headFitted', type: 'toggle', label: { vi: 'Lắp đầu báo vào đế 4098-9792', zh: '探測器本體已鎖入底座', en: 'Sensor Head Fitted on Base' } },
        { key: 'smokeTest', type: 'toggle', label: { vi: 'Thử khói (Smoke Chamber)', zh: '煙霧測試', en: 'Inject Test Smoke' }, isAlarm: true },
        { key: 'coTest', type: 'toggle', label: { vi: 'Thử khí CO (>70 ppm)', zh: '一氧化碳 CO 測試', en: 'Inject CO Gas' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FACP:IDNet+', to: 'BASE:+COM', code: 'L', label: 'IDNet+ -> Đế +COM' },
        { id: 'w2', from: 'FACP:IDNet-', to: 'BASE:-COM', code: 'L', label: 'IDNet- -> Đế -COM' },
        { id: 'w3', from: 'EPS:24V+', to: 'CO:24V+', code: 'B', label: 'Line B +24V -> Đầu CO (+)' },
        { id: 'w4', from: 'EPS:0V', to: 'CO:0V', code: 'B', label: 'Line B 0V -> Đầu CO (-)' }
      ],
      specs: [
        '4098-9714: IDNet 24–40VDC (400µA) · Không cần EOL · Địa chỉ DIP trên đế 4098-9792',
        'Đầu báo Khói + CO: 2 dây IDNet (1.25mm² HR) + 2 dây nguồn 24V (Line B 2.0mm² FR 840°C)'
      ],
      sequence: [
        'Đầu báo khói 4098-9714 giao tiếp hoàn toàn trên 2 dây IDNet, LED đỏ nháy khi tủ 4100ES quét địa chỉ.',
        'Đầu báo Khói+CO cần thêm nguồn 24VDC (Line B) để nuôi cell điện hóa CO.',
        'Khi xoay tháo đầu báo khỏi đế, tủ báo lỗi "MISSING / NO ANSWER" ngay lập tức.'
      ],
      notes: [
        'Theo bảng size cáp 1.FA, nguồn đầu báo Khói+CO (Line B) dùng cáp chống cháy FR 2.0mm² × 2C (840°C).',
        'Không cần mắc điện trở EOL trên vòng địa chỉ IDNet.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Cấp nguồn phụ 24VDC (Line B) cho đầu báo Khói+CO hoạt động', zh: '接通 Line B 24VDC 電源使 CO 複合探測器上線', en: 'Enable 24VDC Line B for Smoke+CO sensor' }, check: function (s) { return s.idnetOn && s.auxCoPowerOn && s.headFitted; } },
        { id: 'g2', text: { vi: 'Kích hoạt thử khói hoặc khí CO thành công', zh: '觸發煙霧或 CO 警報', en: 'Trigger Smoke or CO alarm' }, check: function (s) { return s.idnetOn && s.headFitted && (s.smokeTest || (s.coTest && s.auxCoPowerOn)); } },
        { id: 'g3', text: { vi: 'Tháo đầu báo khỏi đế để kiểm tra cảnh báo mất thiết bị', zh: '拔除探測頭測試斷線告警', en: 'Remove sensor head to verify missing trouble' }, check: function (s) { return s.idnetOn && !s.headFitted; } }
      ]
    },
    {
      id: 3, slug: 'zam-conventional', chapter: 1, chapterTitle: CH1,
      title: { vi: '3. Đầu báo nhiệt thường & Module vùng 4090-9101 (MM)', zh: '3. 傳統差動探測器與區域模組 4090-9101 (MM)', en: '3. Conventional Heat Detectors & 4090-9101 ZAM (MM)' },
      modules: ['4090-9101 MM', '3.3kΩ EOL'],
      sourceRef: 'TT-2506068 #10 (p.12) · 4090-0003.pdf',
      cableCode: 'L1', eolValue: 3300, sceneType: 'zam_zone',
      summary: {
        vi: 'Chuyển đổi tín hiệu nhóm đầu báo nhiệt gia tăng thường (L1-C1/C2) lên mạng địa chỉ IDNet thông qua Module 4090-9101 (MM) với nguồn 24V Line P và điện trở cuối tuyến 3.3kΩ.',
        zh: '透過 4090-9101 (MM) 將傳統差動探測器迴路 (L1/C2) 轉為 IDNet 定址訊號，需外接 P 線 24VDC 並於末端並聯 3.3kΩ 電阻。',
        en: 'Interface conventional heat detectors to IDNet via 4090-9101 (MM) with 24VDC P-Line and a 3.3kΩ EOL resistor.'
      },
      defaults: { idnetOn: true, power24On: true, heatTriggered: false, eolFault: 'normal' },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet+ / IDNet- (Chân 3, 4)', zh: 'IDNet 訊號線 (端子 3, 4)', en: 'IDNet SLC (Pins 3, 4)' } },
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn 24VDC Line P (Chân 1, 2)', zh: '24VDC 電源 P 線 (端子 1, 2)', en: '24VDC P-Line (Pins 1, 2)' } },
        { key: 'heatTriggered', type: 'toggle', label: { vi: 'Gia nhiệt đầu báo thường (L1-C1)', zh: '觸發傳統差動探測器', en: 'Trigger Conventional Heat Detector' }, isAlarm: true },
        { key: 'eolFault', type: 'select', label: { vi: 'Điện trở cuối tuyến 3.3kΩ', zh: '終端電阻 3.3kΩ 狀態', en: '3.3kΩ EOL State' }, options: [
          { value: 'normal', label: 'Chuẩn (3.3 kΩ)' },
          { value: 'open', label: 'Đứt dây (Hở mạch)' },
          { value: 'short', label: 'Chập dây (Ngắn mạch)' }
        ]}
      ],
      terminalPairs: [
        { id: 'w1', from: 'EPS:P+', to: 'MM:1(+24V)', code: 'P', label: 'Line P+ -> MM Chân 1' },
        { id: 'w2', from: 'EPS:P-', to: 'MM:2(0V)', code: 'P', label: 'Line P- -> MM Chân 2' },
        { id: 'w3', from: 'FACP:IDNet+', to: 'MM:3(+IDNET)', code: 'L', label: 'IDNet+ -> MM Chân 3' },
        { id: 'w4', from: 'FACP:IDNet-', to: 'MM:4(-IDNET)', code: 'L', label: 'IDNet- -> MM Chân 4' },
        { id: 'w5', from: 'MM:7(IDC+)', to: 'DET:L1', code: 'L1', label: 'MM Chân 7 -> Đầu báo L1' },
        { id: 'w6', from: 'MM:8(IDC-)', to: 'DET:C1', code: 'L1', label: 'MM Chân 8 -> Đầu báo C1/C2' }
      ],
      specs: [
        'Module: 4090-9101 (MM) · 8 chân ốc · Cần nguồn 24VDC (16mA bình thường / 72mA báo cháy)',
        'Ngõ ra vùng: Chân 7 (IDC+), Chân 8 (IDC-) · Cáp 1.2mm×2C HR (L1) · Tối đa 20 đầu báo',
        'EOL: 4081-9002 (3.3 kΩ 1W) mắc tại L1 và C2 của đầu báo cuối cùng'
      ],
      sequence: [
        '4090-9101 cấp áp DC cho tuyến đầu báo thường qua chân 7 và 8, giám sát dòng qua trở 3.3kΩ (≈7.2 mA).',
        'Khi đầu báo nhiệt tác động, tiếp điểm nội bộ đóng nối tắt L1-C1 -> Module báo ALARM về tủ 4100ES.',
        'Mất nguồn 24V (P-Line) hoặc đứt dây tuyến L1 sẽ khiến 4090-9101 báo TROUBLE.'
      ],
      notes: [
        'Khác với IM (4090-9001 dùng 6.8kΩ), module vùng thường MM (4090-9101) bắt buộc dùng trở 3.3kΩ và phải có nguồn 24VDC Line P.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Cấp đủ IDNet và nguồn 24V Line P cho 4090-9101', zh: '接通 IDNet 與 24V P 線電源', en: 'Power 4090-9101 with IDNet and 24V P-Line' }, check: function (s) { return s.idnetOn && s.power24On && s.eolFault === 'normal'; } },
        { id: 'g2', text: { vi: 'Kích hoạt đầu báo nhiệt thường báo cháy', zh: '觸發傳統差動探測器警報', en: 'Trigger conventional heat alarm' }, check: function (s) { return s.idnetOn && s.power24On && s.heatTriggered; } },
        { id: 'g3', text: { vi: 'Ngắt nguồn 24V Line P hoặc làm hở trở 3.3kΩ để kiểm tra báo lỗi', zh: '切斷 24V 電源或開路 3.3kΩ 測試故障', en: 'Test P-Line loss or 3.3kΩ open fault' }, check: function (s) { return !s.power24On || s.eolFault === 'open'; } }
      ]
    },
    {
      id: 4, slug: 'idnet-isolator', chapter: 1, chapterTitle: CH1,
      title: { vi: '4. Module cách ly ngắn mạch 4090-9116 & Cách ly nguồn 4090-9117', zh: '4. 短路隔離模組 4090-9116 與電源隔離模組 4090-9117', en: '4. IDNet Isolator 4090-9116 & Power Isolator 4090-9117' },
      modules: ['4090-9116', '4090-9117'],
      sourceRef: '4090-0005.pdf · 4090-0006.pdf',
      cableCode: 'L', eolValue: 0, sceneType: 'isolator',
      summary: {
        vi: 'Mô phỏng cơ chế bảo vệ nhánh IDNet khi xảy ra ngắn mạch trên nhánh B: Module 4090-9116 tự động mở công tắc cách ly nhánh lỗi, giữ nguyên nhánh A hoạt động bình thường.',
        zh: '模擬 B 分支發生短路時，4090-9116 自動切斷隔離故障分支，確保 A 分支設備正常運作不癱瘓。',
        en: 'Simulate Branch B short-circuit isolation: 4090-9116 opens Port B automatically so Branch A remains online.'
      },
      defaults: { idnetOn: true, power24On: true, branchBShort: false, isolatorEnabled: true },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Nguồn truyền thông IDNet Port A', zh: 'IDNet Port A 訊號', en: 'IDNet Port A Input' } },
        { key: 'isolatorEnabled', type: 'toggle', label: { vi: 'Kích hoạt bảo vệ cách ly 4090-9116', zh: '啟用 4090-9116 隔離保護', en: 'Enable 4090-9116 Isolation' } },
        { key: 'branchBShort', type: 'toggle', label: { vi: 'Gây ngắn mạch tại nhánh B (Port B)', zh: '模擬 Port B 分支短路', en: 'Inject Short-Circuit on Branch B' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FACP:IDNet+', to: 'ISO:3(+A)', code: 'L', label: 'IDNet+ -> Port A (3)' },
        { id: 'w2', from: 'FACP:IDNet-', to: 'ISO:4(-A)', code: 'L', label: 'IDNet- -> Port A (4)' },
        { id: 'w3', from: 'ISO:7(+B)', to: 'BRANCH_B:+', code: 'L', label: 'Port B (7) -> Nhánh B (+)' },
        { id: 'w4', from: 'ISO:8(-B)', to: 'BRANCH_B:-', code: 'L', label: 'Port B (8) -> Nhánh B (-)' }
      ],
      specs: [
        '4090-9116: 4 chân đấu (3:+A, 4:-A, 7:+B, 8:-B) · Giới hạn trở kháng tối đa 10Ω giữa 2 bộ cách ly',
        '4090-9117: Cách ly nguồn 24VDC hai chiều lên đến 2A @ 32VDC (24VA± / 24VB± / IDNet±)'
      ],
      sequence: [
        'Khi khởi động, 4090-9116 ở trạng thái mở cách ly rồi tự đóng nối Port A sang Port B khi tủ 4100ES ra lệnh.',
        'Nếu nhánh B bị chập dây, dòng tăng đột biến -> 4090-9116 ngắt Port B trong vài mili-giây, đèn LED sáng vàng báo cách ly.',
        'Nhánh A phía trước vẫn nhận tín hiệu đầu báo bình thường.'
      ],
      notes: [
        'Không vượt quá 10Ω (khoảng 238m dây 18 AWG) giữa hai module 4090-9116 liên tiếp.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Vận hành tuyến IDNet thông suốt qua Port A & B', zh: '維持 Port A/B 正常導通', en: 'Run normal IDNet across Port A & B' }, check: function (s) { return s.idnetOn && !s.branchBShort; } },
        { id: 'g2', text: { vi: 'Gây ngắn mạch nhánh B để quan sát 4090-9116 cô lập lỗi', zh: '模擬 Port B 短路觀察 4090-9116 自動隔離', en: 'Trigger Branch B short to observe isolation' }, check: function (s) { return s.idnetOn && s.branchBShort && s.isolatorEnabled; } },
        { id: 'g3', text: { vi: 'Khôi phục ngắn mạch nhánh B để tuyến tự kết nối lại', zh: '排除短路故障恢復連線', en: 'Clear Branch B short to restore loop' }, check: function (s) { return s.idnetOn && !s.branchBShort && s.isolatorEnabled; } }
      ]
    },
    {
      id: 5, slug: 'horn-strobe', chapter: 2, chapterTitle: CH2,
      title: { vi: '5. Chuông đèn chớp báo cháy 聲光警報 (Tiếp điểm NO 6-7)', zh: '5. 聲光警報與控制模組 4090-9002 (NO 6-7)', en: '5. Horn/Strobe Alarm (4090-9002 NO Contact 6-7)' },
      modules: ['4090-9002 RM', 'HRL / SSM24-6'],
      sourceRef: 'TT-2506068 #20 (p.22) · 4090-0002.pdf',
      cableCode: 'S', eolValue: 0, sceneType: 'horn_strobe',
      summary: {
        vi: 'Đấu nối còi đèn chớp 24VDC qua Module điều khiển 4090-9002 (RM). Tiếp điểm Common (6) nối dương nguồn EPS (+), tiếp điểm Thường Mở NO (7) cấp ra dương còi đèn.',
        zh: '透過 4090-9002 控制模組 (RM) 驅動 24VDC 聲光警報器：EPS 正極接 6(COM)，7(NO) 接警報器正極。',
        en: 'Wire 24VDC Horn/Strobes via 4090-9002 (RM): EPS+ to Pin 6 (COM), Pin 7 (NO) to Horn/Strobe+.'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false, wireNoOn: true },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet (Chân 3, 4)', zh: 'IDNet 訊號線 (3, 4)', en: 'IDNet SLC (Pins 3, 4)' } },
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn EPS 24VDC (Line S/SS)', zh: 'EPS 24VDC 電源 (S/SS)', en: 'EPS 24VDC Supply (S/SS)' } },
        { key: 'wireNoOn', type: 'toggle', label: { vi: 'Dây kích hoạt từ Chân 7 (NO)', zh: '7(NO) 輸出控制線', en: 'Pin 7 (NO) Output Wire' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Lệnh báo cháy kích Rơ-le 4090-9002', zh: '火警總機動作觸發繼電器', en: 'FACP Activate Relay' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FACP:IDNet+', to: 'RM:3(+IDNET)', code: 'L', label: 'IDNet+ -> RM Chân 3' },
        { id: 'w2', from: 'FACP:IDNet-', to: 'RM:4(-IDNET)', code: 'L', label: 'IDNet- -> RM Chân 4' },
        { id: 'w3', from: 'EPS:S+', to: 'RM:6(COM)', code: 'S', label: 'EPS +24V -> RM Chân 6 (COM)' },
        { id: 'w4', from: 'RM:7(NO)', to: 'HORN:+', code: 'S', label: 'RM Chân 7 (NO) -> Còi đèn (+)' },
        { id: 'w5', from: 'EPS:0V', to: 'HORN:-', code: 'S', label: 'EPS 0V -> Còi đèn (-)' }
      ],
      specs: [
        '4090-9002 (RM): Tiếp điểm Form-C 2A @ 24VDC · Chân 5 (NC bỏ trống), 6 (COM), 7 (NO)',
        'Cáp nguồn: Line S / SS 2.0mm² × 2C FR (chống cháy 840°C)',
        'Lưu ý: Nếu dùng 4090-9007 (SIGIAM) điều khiển mạch NAC giám sát thì phải có trở 10kΩ cuối tuyến'
      ],
      sequence: [
        'Bình thường rơ-le 4090-9002 nhả, tiếp điểm 6-7 hở nên còi đèn không kêu.',
        'Khi tủ 4100ES có báo cháy, lệnh IDNet đóng rơ-le (6 nối 7) cấp 24VDC từ EPS làm còi hú và đèn chớp.'
      ],
      notes: [
        'Chân 5 (NC) không sử dụng trong bài toán chuông đèn báo cháy.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Đấu đủ nguồn EPS 24V và dây chân 7 (NO) ra còi đèn', zh: '完成 EPS 24V 與 7(NO) 控制線連接', en: 'Connect EPS 24V and Pin 7 (NO) wire' }, check: function (s) { return s.idnetOn && s.power24On && s.wireNoOn; } },
        { id: 'g2', text: { vi: 'Kích hoạt lệnh báo cháy làm còi đèn chớp hoạt động', zh: '觸發火警指令使聲光警報器作動', en: 'Activate FACP relay to sound horn & strobe' }, check: function (s) { return s.idnetOn && s.power24On && s.wireNoOn && s.relayActive; } },
        { id: 'g3', text: { vi: 'Tắt lệnh báo cháy để kiểm tra rơ-le tự nhả về trạng thái chờ', zh: '復歸火警確認繼電器釋放', en: 'Reset alarm to return relay to standby' }, check: function (s) { return s.idnetOn && s.power24On && !s.relayActive; } }
      ]
    },
    {
      id: 6, slug: 'magnetic-door-lock', chapter: 2, chapterTitle: CH2,
      title: { vi: '6. Khóa từ cửa thoát hiểm 磁力門扣 (Fail-Safe NC 6-5)', zh: '6. 磁力門扣與控制模組 4090-9002 (NC 6-5)', en: '6. Magnetic Door Holder ER_D (Fail-Safe NC 6-5)' },
      modules: ['4090-9002 RM', 'ER_D'],
      sourceRef: 'TT-2506068 #15 & #16 (pp.17–18)',
      cableCode: 'R', eolValue: 0, sceneType: 'mag_lock',
      summary: {
        vi: 'Nguyên lý Fail-Safe: Bình thường khóa từ luôn được cấp 24VDC qua cặp tiếp điểm Thường Đóng NC (6-5) để giữ cửa. Khi có cháy, rơ-le 4090-9002 tác động mở cặp 6-5, ngắt điện nhả cửa thoát hiểm.',
        zh: 'Fail-Safe 斷電開門原理：平時 24VDC 經 6(COM)-5(NC) 吸住門扣；火災時繼電器切換斷開 5(NC)，門扣釋放關閉防火門。',
        en: 'Fail-Safe NC wiring: 24VDC holds magnetic locks via 6(COM)-5(NC). On fire alarm, 4090-9002 breaks 6-5 to release doors.'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false, doorMode: 'dual' },
      controls: [
        { key: 'doorMode', type: 'select', label: { vi: 'Cấu hình cửa (1 hoặc 2 cánh)', zh: '門扣配置 (單門/雙門)', en: 'Door Configuration' }, options: [
          { value: 'dual', label: '2 Khóa từ song song (TT #15)' },
          { value: 'single', label: '1 Khóa từ đơn (TT #16)' }
        ]},
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn EPS 24VDC (Line R)', zh: 'EPS 24VDC 電源 (R 線)', en: 'EPS 24VDC Supply (R-Line)' } },
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet (Chân 3, 4)', zh: 'IDNet 訊號線 (3, 4)', en: 'IDNet SLC (Pins 3, 4)' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Báo cháy -> Ngắt điện nhả khóa từ', zh: '火警動作 -> 切斷門扣電源', en: 'Fire Alarm -> Release Doors' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FACP:IDNet+', to: 'RM:3(+IDNET)', code: 'L', label: 'IDNet+ -> RM Chân 3' },
        { id: 'w2', from: 'FACP:IDNet-', to: 'RM:4(-IDNET)', code: 'L', label: 'IDNet- -> RM Chân 4' },
        { id: 'w3', from: 'EPS:R+', to: 'RM:6(COM)', code: 'R', label: 'Line R +24V -> RM Chân 6 (COM)' },
        { id: 'w4', from: 'RM:5(NC)', to: 'ERD:+', code: 'R', label: 'RM Chân 5 (NC) -> ER_D (+)' },
        { id: 'w5', from: 'EPS:0V', to: 'ERD:-', code: 'R', label: 'Line R 0V -> ER_D (-)' }
      ],
      specs: [
        '4090-9002 (RM): Chân 6 (COM) nối +EPS, Chân 5 (NC) nối song song dương ER_D, Chân 7 (NO) bỏ trống',
        'Cáp nguồn: Line R 2.0mm² × 2C FR (840°C)'
      ],
      sequence: [
        'Bình thường: Rơ-le nghỉ -> Chân 6 nối Chân 5 (NC) -> Cuộn hút ER_D có điện 24VDC giữ cửa.',
        'Khi có cháy hoặc mất điện EPS: Mạch 6-5 hở -> ER_D mất điện -> Cửa tự đóng/nhả khóa an toàn.'
      ],
      notes: [
        'Tuyệt đối không đấu nhầm sang chân 7 (NO) vì sẽ làm khóa chỉ hút khi có cháy (ngược chuẩn an toàn PCCC).'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Đảm bảo khóa từ ER_D đang hút giữ cửa ở trạng thái bình thường (NC)', zh: '確認平時正常狀態下磁力門扣通電吸住', en: 'Verify magnetic locks energized in standby (NC)' }, check: function (s) { return s.power24On && !s.relayActive; } },
        { id: 'g2', text: { vi: 'Kích hoạt báo cháy làm rơ-le ngắt chân 5 (NC) để nhả cửa', zh: '觸發火警切斷 5(NC) 釋放門扣', en: 'Trigger alarm to break 5(NC) and release doors' }, check: function (s) { return s.idnetOn && s.relayActive; } },
        { id: 'g3', text: { vi: 'Chuyển đổi thử giữa cấu hình 1 cửa và 2 cửa song song', zh: '切換測試單門與雙門並聯配置', en: 'Switch between single and dual parallel doors' }, check: function (s) { return s.doorMode === 'single'; } }
      ]
    },
    {
      id: 7, slug: 'elevator-recall', chapter: 2, chapterTitle: CH2,
      title: { vi: '7. Liên động thu hồi thang máy 電梯 (Tiếp điểm khô NO 6-7)', zh: '7. 電梯迫降連動控制模組 4090-9002 (乾接點 NO)', en: '7. Elevator Emergency Recall (Dry Contact NO 6-7)' },
      modules: ['4090-9002 RM'],
      sourceRef: 'TT-2506068 #14 (p.16)',
      cableCode: 'L', eolValue: 0, sceneType: 'elevator',
      summary: {
        vi: 'Xuất tiếp điểm khô không điện áp (Voltage-free Dry Contact) từ chân 6 (COM) và 7 (NO) của module 4090-9002 sang tủ điều khiển thang máy để kích hoạt chế độ chạy về tầng lánh nạn.',
        zh: '由 4090-9002 模組 6(COM) 與 7(NO) 輸出無電壓乾接點至電梯控制盤，觸發火災迫降機制。',
        en: 'Provide a voltage-free NO dry contact from 4090-9002 Pins 6 & 7 to the elevator controller for fire recall.'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet (Chân 3, 4)', zh: 'IDNet 訊號線 (3, 4)', en: 'IDNet SLC (Pins 3, 4)' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Lệnh thu hồi thang máy (Chân 6-7)', zh: '觸發電梯迫降指令 (6-7 閉合)', en: 'Activate Elevator Recall (6-7 Close)' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FACP:IDNet+', to: 'RM:3(+IDNET)', code: 'L', label: 'IDNet+ -> RM Chân 3' },
        { id: 'w2', from: 'FACP:IDNet-', to: 'RM:4(-IDNET)', code: 'L', label: 'IDNet- -> RM Chân 4' },
        { id: 'w3', from: 'RM:6(COM)', to: 'ELEV:IN1', code: 'L', label: 'RM Chân 6 (COM) -> Tủ thang máy' },
        { id: 'w4', from: 'RM:7(NO)', to: 'ELEV:IN2', code: 'L', label: 'RM Chân 7 (NO) -> Tủ thang máy' }
      ],
      specs: [
        '4090-9002 (RM): Tiếp điểm khô hoàn toàn (không cấp nguồn 24V vào COM/NO)',
        'Không cần điện trở EOL trên tiếp điểm xuất ra tủ thang máy'
      ],
      sequence: [
        'Bình thường: Chân 6-7 hở, thang máy phục vụ các tầng bình thường.',
        'Khi đầu báo sảnh thang máy hoặc tổng đài kích hoạt: 4090-9002 đóng 6-7 -> Cabin tự động chạy thẳng về tầng 1/lánh nạn và mở cửa.'
      ],
      notes: [
        'Tuyệt đối không đấu nguồn 24VDC của báo cháy vào tiếp điểm này vì tủ thang máy tự cấp điện áp dò tín hiệu riêng.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Kết nối IDNet giữ thang máy ở chế độ phục vụ bình thường', zh: '維持正常連線與電梯一般運行', en: 'Keep elevator in normal service over IDNet' }, check: function (s) { return s.idnetOn && !s.relayActive; } },
        { id: 'g2', text: { vi: 'Kích hoạt rơ-le 4090-9002 đóng tiếp điểm 6-7 thu hồi thang máy về tầng 1', zh: '觸發 6-7 閉合迫降電梯至避難層', en: 'Close 6-7 dry contact to recall elevator' }, check: function (s) { return s.idnetOn && s.relayActive; } },
        { id: 'g3', text: { vi: 'Reset lệnh thu hồi đưa thang máy về trạng thái chờ', zh: '復歸迫降訊號', en: 'Reset recall command' }, check: function (s) { return s.idnetOn && !s.relayActive; } }
      ]
    },
    {
      id: 8, slug: 'water-tank-low', chapter: 3, chapterTitle: CH3,
      title: { vi: '8. Cảnh báo cạn bể nước PCCC 水池減水警報 (4090-9001)', zh: '8. 水池減水警報與監視模組 4090-9001', en: '8. Fire Water Tank Low-Level Alarm (4090-9001)' },
      modules: ['4090-9001 IM', '6.8kΩ EOL'],
      sourceRef: 'TT-2506068 #1 (p.3)',
      cableCode: 'L', eolValue: 6800, sceneType: 'water_tank',
      summary: {
        vi: 'Giám sát phao mức nước thấp tại bể nước chữa cháy bằng Module 4090-9001 (IM) với trở cuối tuyến 6.8kΩ. Mức nước tụt sẽ đóng tiếp điểm phao báo SUPERVISORY/ALARM.',
        zh: '透過 4090-9001 (IM) 與 6.8kΩ 終端電阻監視消防水池液位開關，低水位時閉合接點回報總機。',
        en: 'Monitor fire tank low-level float switch with 4090-9001 (IM) and 6.8kΩ parallel EOL.'
      },
      defaults: { idnetOn: true, power24On: true, tankLow: false, eolFault: 'normal' },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet (Chân 1, 2)', zh: 'IDNet 訊號線 (1, 2)', en: 'IDNet SLC (Pins 1, 2)' } },
        { key: 'tankLow', type: 'toggle', label: { vi: 'Mực nước bể PCCC thấp (Đóng phao)', zh: '模擬水池低水位 (浮球接點閉合)', en: 'Simulate Low Water Level' }, isAlarm: true },
        { key: 'eolFault', type: 'select', label: { vi: 'Trạng thái trở EOL 6.8kΩ', zh: '終端電阻 6.8kΩ 狀態', en: '6.8kΩ EOL State' }, options: [
          { value: 'normal', label: 'Chuẩn (6.8 kΩ)' },
          { value: 'open', label: 'Đứt dây phao (Hở mạch)' }
        ]}
      ],
      terminalPairs: [
        { id: 'w1', from: 'FACP:IDNet+', to: 'IM:1(+IDNET)', code: 'L', label: 'IDNet+ -> IM Chân 1' },
        { id: 'w2', from: 'FACP:IDNet-', to: 'IM:2(-IDNET)', code: 'L', label: 'IDNet- -> IM Chân 2' },
        { id: 'w3', from: 'IM:4(IN+)', to: 'FLOAT:1', code: 'L', label: 'IM Chân 4 -> Phao mức nước' },
        { id: 'w4', from: 'IM:3(IN-)', to: 'FLOAT:2', code: 'L', label: 'IM Chân 3 -> Phao mức nước' }
      ],
      specs: [
        '4090-9001 (IM): Không cần nguồn 24VDC ngoài · Trở EOL 6.8kΩ đặt tại hộp đấu nối phao'
      ],
      sequence: [
        'Bể đầy: Phao hở, dòng giám sát đi qua trở 6.8kΩ -> NORMAL.',
        'Bể cạn: Phao đóng tiếp điểm NO nối tắt 2 dây -> 4100ES hiển thị SUPERVISORY: Cạn bể nước.'
      ],
      notes: [
        'Đấu trở 6.8kΩ ngay tại tiếp điểm phao để phát hiện đứt dây dọc đường ống xuống bể.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Giám sát bể nước ở mức đầy bình thường', zh: '確認水池滿水正常監視狀態', en: 'Verify normal tank supervision' }, check: function (s) { return s.idnetOn && !s.tankLow && s.eolFault === 'normal'; } },
        { id: 'g2', text: { vi: 'Hạ mực nước bể để kích hoạt cảnh báo cạn bể', zh: '觸發低水位警報', en: 'Trigger low-water supervisory alarm' }, check: function (s) { return s.idnetOn && s.tankLow && s.eolFault === 'normal'; } },
        { id: 'g3', text: { vi: 'Kiểm tra lỗi đứt dây giám sát phao', zh: '測試浮球線路斷線故障', en: 'Test float switch open-circuit fault' }, check: function (s) { return s.idnetOn && s.eolFault === 'open'; } }
      ]
    },
    {
      id: 9, slug: 'sprinkler-waterflow', chapter: 3, chapterTitle: CH3,
      title: { vi: '9. Cụm van Sprinkler: Công tắc áp lực, Van chặn & Còi cục bộ', zh: '9. 流水檢知裝置：壓力開關、制水閥與蜂鳴器', en: '9. Sprinkler Waterflow, Tamper Valve & Buzzer' },
      modules: ['4090-9118 IO', '4090-9001 IM', 'PS10-1A'],
      sourceRef: 'TT-2506068 #9 (p.11)',
      cableCode: 'MS', eolValue: 6800, sceneType: 'sprinkler',
      summary: {
        vi: 'Giám sát 2 tín hiệu thủy lực (Công tắc áp lực dòng chảy PS10-1A vào 4090-9118, Công tắc van chặn OS&Y vào 4090-9001) và điều khiển còi báo cháy cục bộ MS_SR 24VDC qua chân 6-7 của 4090-9118.',
        zh: '同時監視壓力開關 (4090-9118 端子1-2) 與制水閥開關 (4090-9001 端子3-4)，並由 4090-9118 端子6-7 驅動現場蜂鳴器 MS_SR。',
        en: 'Monitor PS10-1A waterflow (4090-9118) & OS&Y tamper valve (4090-9001), plus drive local 24V buzzer MS_SR.'
      },
      defaults: { idnetOn: true, power24On: true, flowActive: false, valveTamper: false, buzzerRelay: false },
      controls: [
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn EPS 24VDC cho còi (Line SS)', zh: 'EPS 24VDC 蜂鳴器電源 (SS)', en: 'EPS 24V Supply for Buzzer' } },
        { key: 'flowActive', type: 'toggle', label: { vi: 'Mở đầu phun -> Tác động Công tắc áp lực PS10-1A', zh: '撒水頭動作 -> 壓力開關觸發', en: 'Waterflow Pressure Switch Trip' }, isAlarm: true },
        { key: 'valveTamper', type: 'toggle', label: { vi: 'Đóng nhầm Van chặn OS&Y (Tamper)', zh: '誤關制水閥監視開關', en: 'Close OS&Y Valve (Tamper)' }, isAlarm: true },
        { key: 'buzzerRelay', type: 'toggle', label: { vi: 'Kích còi cục bộ MS_SR (4090-9118 6-7)', zh: '啟動現場蜂鳴器 (6-7)', en: 'Sound Local Buzzer (6-7)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'IO:1(MON+)', to: 'PS10:NO', code: 'MS', label: 'IO (1,2) -> PS10-1A + 6.8kΩ' },
        { id: 'w2', from: 'IM:4(IN+)', to: 'TAMPER:NO', code: 'MS', label: 'IM (3,4) -> Van chặn + 6.8kΩ' },
        { id: 'w3', from: 'EPS:SS+', to: 'IO:6(COM)', code: 'SS', label: '+EPS -> IO Chân 6 (COM)' },
        { id: 'w4', from: 'IO:7(NO)', to: 'BUZZER:+', code: 'MS', label: 'IO Chân 7 (NO) -> Còi (+)' }
      ],
      specs: [
        'Cáp hiện trường: MS (1.2mm × 2C HR 380°C) · Cả PS10-1A và Van chặn đều dùng trở 6.8kΩ',
        'Còi cục bộ MS_SR: 24VDC 10mA từ EPS qua chân 6(COM)-7(NO) của 4090-9118'
      ],
      sequence: [
        'Khi đầu phun vỡ, nước chảy qua van báo động làm đóng PS10-1A -> 4090-9118 báo WATERFLOW ALARM.',
        'Tủ 4100ES ra lệnh đóng chân 6-7 trên chính module 4090-9118 đó để hú còi cục bộ tại tầng.',
        'Nếu ai đó vặn đóng van chặn nước, 4090-9001 báo SUPERVISORY TAMPER.'
      ],
      notes: [
        'Tận dụng module tích hợp 4090-9118 giúp tiết kiệm 1 module rời khi vừa giám sát công tắc áp lực vừa đóng còi tại chỗ.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Kích hoạt Công tắc áp lực dòng chảy PS10-1A', zh: '觸發流水壓力開關警報', en: 'Trip Waterflow Pressure Switch' }, check: function (s) { return s.idnetOn && s.flowActive; } },
        { id: 'g2', text: { vi: 'Kích hoạt còi cục bộ MS_SR kêu qua tiếp điểm 6-7', zh: '由 6-7 接點啟動現場蜂鳴器', en: 'Activate local buzzer via 6-7' }, check: function (s) { return s.power24On && s.buzzerRelay; } },
        { id: 'g3', text: { vi: 'Thử nghiệm đóng van chặn OS&Y để kiểm tra cảnh báo Tamper', zh: '關閉制水閥測試監視異常', en: 'Close OS&Y valve to test Tamper alert' }, check: function (s) { return s.idnetOn && s.valveTamper; } }
      ]
    },
    {
      id: 10, slug: 'fire-pump', chapter: 3, chapterTitle: CH3,
      title: { vi: '10. Tủ điều khiển Bơm PCCC 泵浦 (Ma trận 4 Module: 2×IO + 2×IM)', zh: '10. 消防泵浦控制與監視 (4顆模組：2×IO + 2×IM)', en: '10. Fire Pump Control & Monitoring (2×IO + 2×IM)' },
      modules: ['2× 4090-9118 IO', '2× 4090-9001 IM'],
      sourceRef: 'TT-2506068 #8 (p.10)',
      cableCode: 'SS', eolValue: 6800, sceneType: 'fire_pump',
      summary: {
        vi: 'Tủ bơm chữa cháy tiêu chuẩn Taipei Twins dùng tới 4 module Simplex (2×IO + 2×IM) để điều khiển 2 lệnh (Khởi động / Dừng bơm) và giám sát 4 trạng thái (Đang chạy, Cạn nước, Quá tải, Mất nguồn).',
        zh: '消防泵浦盤標準配線採用 2顆 4090-9118 (IO) 與 2顆 4090-9001 (IM)，涵蓋啟動、停止、運轉、缺水、過載與電源故障6組訊號。',
        en: 'Full 6-signal Fire Pump panel interface using 2× 4090-9118 (IO) and 2× 4090-9001 (IM) with 4× 6.8kΩ EOLs.'
      },
      defaults: { idnetOn: true, power24On: true, pumpStartCmd: false, pumpStopCmd: false, pumpRunning: false, lowWater: false, overload: false, powerFail: false },
      controls: [
        { key: 'pumpStartCmd', type: 'toggle', label: { vi: 'IO #1 (6-7): Lệnh Khởi động Bơm', zh: 'IO #1 (6-7): 泵浦啟動指令', en: 'IO #1 (6-7): Pump Start Command' }, isAlarm: true },
        { key: 'pumpRunning', type: 'toggle', label: { vi: 'IO #1 (1-2): Xác nhận Bơm đang chạy', zh: 'IO #1 (1-2): 泵浦運轉監視', en: 'IO #1 (1-2): Pump Run Feedback' } },
        { key: 'pumpStopCmd', type: 'toggle', label: { vi: 'IO #2 (6-7): Lệnh Dừng Bơm', zh: 'IO #2 (6-7): 泵浦停止指令', en: 'IO #2 (6-7): Pump Stop Command' } },
        { key: 'lowWater', type: 'toggle', label: { vi: 'IO #2 (1-2): Cảnh báo Cạn nước', zh: 'IO #2 (1-2): 缺水監視', en: 'IO #2 (1-2): Low Water Fault' }, isAlarm: true },
        { key: 'overload', type: 'toggle', label: { vi: 'IM #1 (3-4): Quá tải động cơ (Overload)', zh: 'IM #1 (3-4): 過載監視', en: 'IM #1 (3-4): Motor Overload' }, isAlarm: true },
        { key: 'powerFail', type: 'toggle', label: { vi: 'IM #2 (3-4): Mất nguồn tủ bơm', zh: 'IM #2 (3-4): 電源故障監視', en: 'IM #2 (3-4): Power Failure' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'IO1:6-7', to: 'PUMP:START', code: 'SS', label: 'IO#1 (6-7) -> Khởi động bơm' },
        { id: 'w2', from: 'IO1:1-2', to: 'PUMP:RUN', code: 'SS', label: 'IO#1 (1-2) -> Chạy + 6.8kΩ' },
        { id: 'w3', from: 'IO2:6-7', to: 'PUMP:STOP', code: 'SS', label: 'IO#2 (6-7) -> Dừng bơm' },
        { id: 'w4', from: 'IO2:1-2', to: 'PUMP:LOW', code: 'SS', label: 'IO#2 (1-2) -> Cạn nước + 6.8kΩ' },
        { id: 'w5', from: 'IM1:3-4', to: 'PUMP:OVL', code: 'SS', label: 'IM#1 (3-4) -> Quá tải + 6.8kΩ' },
        { id: 'w6', from: 'IM2:3-4', to: 'PUMP:PWR', code: 'SS', label: 'IM#2 (3-4) -> Mất nguồn + 6.8kΩ' }
      ],
      specs: [
        '4 địa chỉ IDNet liên tiếp: 2× 4090-9118 (IO) + 2× 4090-9001 (IM)',
        '4 ngõ vào giám sát đều là tiếp điểm khô có trở 6.8kΩ song song tại tủ bơm'
      ],
      sequence: [
        'Khi có cháy hoặc tụt áp đường ống, IO #1 đóng 6-7 kích bơm chạy; tiếp điểm phụ tủ bơm báo về IO #1 (1-2).',
        'Mọi lỗi Cạn nước / Quá tải / Mất nguồn được truyền độc lập về màn hình tủ 4100ES.'
      ],
      notes: [
        'Tất cả 4 module đấu chung 1 bus IDNet nhưng phải gán 4 địa chỉ DIP switch khác nhau.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Kích lệnh Khởi động Bơm (IO #1) và bật xác nhận Bơm đang chạy', zh: '啟動泵浦並確認運轉監視回報', en: 'Command Pump Start and confirm Run feedback' }, check: function (s) { return s.pumpStartCmd && s.pumpRunning && !s.pumpStopCmd; } },
        { id: 'g2', text: { vi: 'Thử nghiệm một cảnh báo sự cố bơm (Cạn nước / Quá tải / Mất nguồn)', zh: '測試任一泵浦異常監視 (缺水/過載/電源故障)', en: 'Simulate a pump fault (Low water / Overload / Power fail)' }, check: function (s) { return s.lowWater || s.overload || s.powerFail; } },
        { id: 'g3', text: { vi: 'Kích lệnh Dừng bơm qua IO #2 (6-7)', zh: '透過 IO #2 (6-7) 發出停止指令', en: 'Trigger Pump Stop via IO #2' }, check: function (s) { return s.pumpStopCmd; } }
      ]
    }
  ];

  root.FAWired.LESSONS = root.FAWired.LESSONS.concat(L1_10);
})(window);
