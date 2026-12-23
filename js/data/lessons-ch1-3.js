(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  root.FAWired.LESSONS = root.FAWired.LESSONS || [];

  var CH1 = { vi: 'Chương 1: Cơ bản, Đầu báo & Cách ly', zh: '第1章：基礎盤面、探測器與隔離器', en: 'Ch 1: Basics, Sensors & Isolators' };
  var CH2 = { vi: 'Chương 2: Chuông đèn, Cửa từ & Thang máy (RM)', zh: '第2章：聲光警報、磁力門扣與電梯 (RM)', en: 'Ch 2: Notification, Mag-Lock & Elevator' };
  var CH3 = { vi: 'Chương 3: Hệ thống Nước, Sprinkler & Bơm', zh: '第3章：水池、撒水流水與消防泵浦', en: 'Ch 3: Water Tank, Sprinkler & Fire Pump' };

  function detectorLesson(heat) {
    var head = heat ? '4098-9733E' : '4098-9714';
    var variant = heat ? { vi: 'Nhiệt + CO (COA)', zh: '感熱 + CO (COA)', en: 'Heat + CO (COA)' } : { vi: 'Đế còi 4098-9794', zh: '4098-9794 蜂鳴器底座', en: '4098-9794 sounder base' };
    var conventional = heat ? 'CM-WS25L' : 'CM-WT32L';
    var pair = [];
    function connect(code, branch, from, to) {
      pair.push({ id: from + '>' + to, code: code, branch: branch, from: from, to: to });
    }
    ['+', '-'].forEach(function (sign) {
      var bus = 'IDNet' + sign;
      var l = sign === '+';
      connect('L', 'bus', 'FACP:IDNet LA' + sign, 'DOM:LA' + sign);
      connect('L', 'bus', 'DOM:LA' + sign, 'ADDR1:' + bus);
      connect('L', 'bus', 'ADDR1:' + bus, 'ADDR2:' + bus);
      var mmPin = 'MM:' + (l ? '3' : '4');
      connect('L', 'mm', 'ADDR2:' + bus, mmPin);
      connect('L', 'mm', mmPin, 'DOM:LB' + sign);
      connect('L', 'bus', 'DOM:LB' + sign, 'FACP:IDNet LB' + sign);
      connect('Z', 'z', 'FACP:Z' + sign, 'DOM:Z' + sign);
      connect('Z', 'z', 'DOM:Z' + sign, 'ADDR2:Z' + sign);
      connect('P', 'p', 'FACP:P' + sign, 'DOM:P' + sign);
      connect('P', 'p', 'DOM:P' + sign, 'MM:' + (l ? '1' : '2'));
      connect('L1', 'zone', 'MM:' + (l ? '7' : '8'), 'DET1:' + (l ? 'L1' : 'C1'));
      connect('L1', 'zone', 'DET1:' + (l ? 'L2' : 'C2'), 'DET2:' + (l ? 'L1' : 'C1'));
      connect('L1', 'zone', 'DET2:' + (l ? 'L2' : 'C2'), 'EOL:' + (l ? 'A' : 'B'));
    });
    return {
      id: heat ? 3 : 2, slug: heat ? 'zam-conventional' : 'smoke-co-sensor', chapter: 1, chapterTitle: CH1,
      title: heat ? { vi: '3. Đầu báo nhiệt địa chỉ, nhiệt + CO và đầu thường', zh: '3. 定址感熱、感熱加 CO 與傳統感熱', en: '3. Addressable Heat, Heat + CO & Conventional Heat' }
        : { vi: '2. Đầu báo khói địa chỉ, đế còi và đầu thường', zh: '2. 定址偵煙、蜂鳴器底座與傳統偵煙', en: '2. Addressable Smoke, Sounder Base & Conventional Smoke' },
      modules: [head, heat ? 'COA' : '4098-9794', conventional, '4090-9101 MM'],
      sourceRef: (heat ? '3.1 SO DO DAU DAY DAU BAO NHIET' : '3. SO DO DAU DAY DAU BAO KHOI') + '.dwg · 4 / 4.1 DAU BAO.pdf',
      cableCode: 'L1', eolValue: 3300, sceneType: 'detector_loop',
      detector: { heat: heat, head: head, variant: variant, conventional: conventional },
      summary: { vi: 'Theo dõi vòng Line L qua hai đầu địa chỉ và nhánh thường qua MM. Nguồn Z cấp cho thiết bị bổ sung, còn P cấp cho MM.', zh: '追蹤兩個定址探測器的 L 迴路與 MM 傳統支路。Z 為附加裝置供電，P 為 MM 供電。', en: 'Trace Line L through two addressable detectors and the conventional MM branch. Z supplies the accessory; P powers MM.' },
      defaults: { idnetOn: true, power24On: true, zOn: true, headFitted: true, eolFault: 'normal', detectorTest: 'none', mmConnected: true, detectorExploded: '' },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Vòng IDNet Line L', zh: 'IDNet L 迴路', en: 'Line L IDNet loop' } },
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn P+/P− cho MM', zh: 'MM 電源 P+/P−', en: 'MM supply P+/P−' } },
        { key: 'zOn', type: 'toggle', label: { vi: 'Nguồn Z+/Z− cho ' + variant.vi, zh: variant.zh + ' 電源 Z+/Z−', en: 'Z+/Z− supply for ' + variant.en } },
        { key: 'headFitted', type: 'toggle', label: { vi: 'Lắp đầu báo địa chỉ thứ nhất', zh: '裝上第一個定址探頭', en: 'Fit the first addressable head' } },
        { key: 'detectorTest', type: 'select', isAlarm: true, label: { vi: 'Thử tác động đầu báo', zh: '探測器動作測試', en: 'Detector activation test' }, options: [
          { value: 'none', label: { vi: 'Chờ', zh: '待機', en: 'Standby' } },
          { value: 'address', label: { vi: 'Đầu địa chỉ 1', zh: '定址探頭 1', en: 'Addressable detector 1' } },
          { value: 'accessory', label: heat ? { vi: 'Thử COA', zh: 'COA 測試', en: 'Test COA' } : variant },
          { value: 'zone', label: { vi: 'Đầu thường qua MM', zh: 'MM 傳統探測器', en: 'Conventional detector via MM' } }
        ] },
        { key: 'detectorExploded', type: 'select', label: { vi: 'Tách đầu báo để xem chân đế', zh: '拆下探頭查看底座', en: 'Separate a detector to inspect its base' }, options: [
          { value: '', label: { vi: 'Lắp đầy đủ', zh: '全部裝上', en: 'All fitted' } },
          { value: 'ADDR1', label: head },
          { value: 'ADDR2', label: variant },
          { value: 'DET1', label: conventional + ' · 1' },
          { value: 'DET2', label: conventional + ' · 2' }
        ] },
        { key: 'eolFault', type: 'select', label: { vi: 'Cuối tuyến L1', zh: 'L1 線末端', en: 'Line L1 end of line' }, options: [
          { value: 'normal', label: 'EOL 3,3 kΩ' },
          { value: 'open', label: { vi: 'Hở mạch', zh: '開路', en: 'Open circuit' } }
        ] }
      ],
      terminalPairs: pair,
      specs: [
        head + (heat ? ': đế chuẩn 4098-9792E · nhiệt cố định 57,2 °C / 68 °C, gia tăng 8,3 / 11,1 °C/phút.' : ': đế 4098-9792 · IDNet 2 dây · 7 mức nhạy 0,2–3,7 %/ft.'),
        heat ? 'Nhánh COA: Line L và Z+/Z− theo DWG. Bản vẽ không xác định model cụm nhiệt + CO.' : '4098-9794: đế còi piezo 88 dBA, 20 mA · dùng 24 VDC hoặc NAC tương thích theo catalogue · nhánh Z theo DWG.',
        conventional + (heat ? ': đầu nhiệt gia tăng thường Ø101 × 44 mm, 24 VDC / 30 mA.' : ': đầu khói quang thường Ø101 × 49 mm, 24 VDC / 25 mA.'),
        '4090-9101 MM Class B: 105 × 105 × 35 mm, một địa chỉ, nguồn 18,9–32 VDC. P vào 1/2, IDNet vào 3/4, L1/C1 ra 7/8. EOL 3,3 kΩ / 1 W.',
        'Đế Chung Mei đi kèm dùng các cọc L1/L2 và C1/C2. Đế Simplex dùng COMM±; đế còi 4098-9794 có thêm +V/−V nhận nhánh Z.'
      ],
      sequence: [
        'Từ FACP qua domino LA đến hai đầu báo địa chỉ, qua chân 3 (+) và 4 (−) của MM, rồi trở về domino LB và tủ.',
        'Cặp Z đi tới ' + variant.vi + '; cặp P đi tới chân 1/2 của MM.',
        'Đấu hai đầu thường lần lượt qua L1/C1 và L2/C2. Mắc EOL 3,3 kΩ giữa L2 và C2 ở đầu cuối.'
      ],
      notes: [
        'Nhấp vào đầu báo hoặc chọn Tách đầu báo để xem chân đế. EOL 3,3 kΩ chỉ thuộc tuyến thường L1. Địa chỉ DIP đặt trên đế TrueAlarm.',
        heat ? 'Catalogue 4.2 là đầu dò rò khí Wizmart NB-701; không dùng để gán model cho cụm COA.' : 'Ký hiệu S 1 A và nhánh Z lấy từ DWG. Mô phỏng không gán số chân nhà sản xuất ngoài ký hiệu có trên bản vẽ.'
      ],
      goals: [
        { id: 'detector-live', text: { vi: 'Đưa cả vòng địa chỉ và nhánh MM về bình thường', zh: '使定址與 MM 迴路恢復正常', en: 'Bring addressable and MM circuits to normal' }, check: function (s, sim) { return sim.sysState === 'NORMAL'; } },
        { id: 'detector-alarm', text: { vi: 'Thử tác động đầu báo và nhận ALARM', zh: '測試探測器並接收火警', en: 'Test a detector and receive ALARM' }, check: function (s, sim) { return sim.sysState === 'ALARM'; } },
        { id: 'detector-trouble', text: { vi: 'Tháo đầu báo hoặc hở EOL để xem lỗi', zh: '拔除探頭或開路 EOL 以查看故障', en: 'Remove a head or open EOL to observe trouble' }, check: function (s, sim) { return sim.sysState === 'TROUBLE' && (!s.headFitted || s.eolFault === 'open'); } }
      ]
    };
  }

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
    detectorLesson(false),
    detectorLesson(true),
    root.FAWired.isolatorLesson(CH1),
    root.FAWired.sounderLesson(CH2),
    // Bài 6: js/data/door-holder-lesson.js (8.CUA TU.dwg, RM 4090-9002 NC 5–6, 2 × ER/D)
    root.FAWired.doorHolderLesson(CH2),
    root.FAWired.elevatorLesson(CH2),
    root.FAWired.tankLesson(CH3),
    root.FAWired.alarmValveLesson(CH3),
    // Lesson 10 is defined in js/data/pump-lesson.js (4. SO DO DAU DAY PHONG BOM.dwg).
    root.FAWired.pumpLesson(CH3)
  ];

  root.FAWired.LESSONS = root.FAWired.LESSONS.concat(L1_10);
})(window);
