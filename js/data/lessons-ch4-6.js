(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  root.FAWired.LESSONS = root.FAWired.LESSONS || [];

  var CH4 = { vi: 'Chương 4: Hút khói, Van gió & Cửa cuốn chống cháy', zh: '第4章：排煙閘門、排煙機與防火鐵捲門', en: 'Ch 4: Smoke Dampers, Fans & Fire Shutters' };
  var CH5 = { vi: 'Chương 5: Xả nước Thông tầng & Khí CO2', zh: '第5章：放水型撒水系統與 CO2 滅火', en: 'Ch 5: Atrium Deluge & CO2 Suppression' };
  var CH6 = { vi: 'Chương 6: Bosch PA, Rò Gas, Máy phát & Đèn EXIT', zh: '第6章：Bosch 廣播、瓦斯檢知、發電機與避難燈', en: 'Ch 6: Bosch PA, Gas, Generator & EM/EXIT' };

  function towerWires() {
    var wires = [];
    function pair(id, from, to, code, branch, pole) {
      wires.push({ id: id, from: from, to: to, code: code, branch: branch, pole: pole, label: from + ' → ' + to });
    }
    ['LA', 'LB'].forEach(function (leg) {
      ['+', '-'].forEach(function (sign, pole) {
        var pin = leg + sign;
        pair('src' + pin, 'FACP:IDNet ' + pin, 'DOM:' + pin, 'L', leg, pole);
        pair('bus' + pin, 'DOM:' + pin, 'IO:' + (3 + pole), 'L', leg, pole);
      });
    });
    pair('eps+', 'EPS:S+', 'DOM:S+', 'S', 'supply', 0);
    pair('eps-', 'EPS:S-', 'DOM:S-', 'S', 'supply', 1);
    pair('common', 'DOM:S+', 'IO:6', 'S', 'feed', 0);
    pair('k1+', 'IO:7', 'K1:13', 'S', 'feed', 0);
    pair('k1-', 'DOM:S-', 'K1:14', 'S', 'feed', 1);
    pair('k2+', 'K1:13', 'K2:13', 'S', 'extension', 0);
    pair('k2-', 'K1:14', 'K2:14', 'S', 'extension', 1);
    [1, 2].forEach(function (i) {
      pair('dryA' + i, 'K' + i + ':8', 'PANEL' + i + ':L+', 'L1', 'contact' + i, 0);
      pair('dryB' + i, 'K' + i + ':12', 'PANEL' + i + ':L-', 'L1', 'contact' + i, 1);
      pair('r10a' + i, 'PANEL' + i + ':L+', 'R10_' + i + ':A', 'L1', 'input' + i, 0);
      pair('r10b' + i, 'PANEL' + i + ':L-', 'R10_' + i + ':B', 'L1', 'input' + i, 1);
      pair('down' + i, 'PANEL' + i + ':DOWN NO', 'LIMIT' + i + ':IN1', 'L1', 'motor' + i, 0);
      pair('com' + i, 'PANEL' + i + ':DOWN COM', 'LIMIT' + i + ':IN2', 'L1', 'motor' + i, 1);
      pair('posA' + i, 'LIMIT' + i + ':14', 'R68_' + i + ':A', 'L1', 'limit' + i, 0);
      pair('posB' + i, 'LIMIT' + i + ':13', 'R68_' + i + ':B', 'L1', 'limit' + i, 1);
    });
    pair('return1', 'LIMIT1:14', 'IO:1', 'L1', 'feedback', 0);
    pair('return2', 'LIMIT1:13', 'IO:2', 'L1', 'feedback', 1);
    return wires;
  }

  var L11_22 = [
    {
      id: 11, slug: 'indoor-smoke-damper', chapter: 4, chapterTitle: CH4,
      title: { vi: '11. Van hút khói hành lang 室內排煙閘門 & Hộp mở tay', zh: '11. 室內排煙閘門與手動開關配線', en: '11. Indoor Smoke Damper & Manual Actuator' },
      modules: ['4090-9118 IO', '4090-9001 IM', 'S-Line 24V'],
      sourceRef: 'TT-2506068 #6 (p.8)',
      cableCode: 'S', eolValue: 6800, sceneType: 'smoke_damper',
      summary: {
        vi: 'Điều khiển đóng/mở động cơ van hút khói bằng nguồn 24VDC (Line S) qua chân 6(COM), 5(NC - Đóng 關), 7(NO - Mở 開) của 4090-9118, đấu song song với Hộp mở tay 5 chân và giám sát hành trình.',
        zh: '使用 4090-9118 端子 6(COM) 切換 S 線 24VDC 至閘門 關(5-NC)/開(7-NO)，並與手動開關(4腳NO)並聯開啟，同時回報閘門與手動開關狀態。',
        en: 'Control 24V damper motor Close(5-NC)/Open(7-NO) in parallel with Manual Actuator, plus monitor both feedback switches.'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false, manualOpen: false },
      controls: [
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn 24VDC Line S (Cấp chung +S / -S)', zh: 'S 線 24VDC 電源 (+S / -S)', en: '24VDC S-Line Supply' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Lệnh mở van tự động từ 4100ES (Chân 7 NO)', zh: '總機連動開啟排煙閘門 (7-NO)', en: 'FACP Open Damper (Pin 7 NO)' }, isAlarm: true },
        { key: 'manualOpen', type: 'toggle', label: { vi: 'Nhấn Hộp mở tay tại chỗ (Chân 4 NO)', zh: '按下現場手動開關開啟閘門', en: 'Press Manual Damper Actuator' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'EPS:S+', to: 'IO:6(COM)', code: 'S', label: '+S -> IO Chân 6 (COM) & Tay mở (1/3)' },
        { id: 'w2', from: 'IO:5(NC)', to: 'DAMPER:CLOSE', code: 'S', label: 'IO Chân 5 (NC) -> Van 關 (Đóng)' },
        { id: 'w3', from: 'IO:7(NO)', to: 'DAMPER:OPEN', code: 'S', label: 'IO Chân 7 (NO) -> Van 開 (Mở)' },
        { id: 'w4', from: 'IO:1-2', to: 'DAMPER:FB', code: 'S', label: 'IO (1-2) -> Van 移報 + 6.8kΩ' },
        { id: 'w5', from: 'IM:3-4', to: 'MANUAL:FB', code: 'S', label: 'IM (3-4) -> Hộp tay + 6.8kΩ' }
      ],
      specs: [
        'Van gió: 5 chân (共 Common-, 關 Close, 開 Open, 移報 ×2) · Cáp nguồn Line S 2.0mm² FR',
        'Hộp mở tay: Chân 1(+), 2(-), 3(COM nối tắt 1+), 4(NO nối song song với IO chân 7 về Mở 開)'
      ],
      sequence: [
        'Bình thường: Chân 6 nối 5 (NC) cấp +24V vào chân 關 giữ van đóng kín.',
        'Khi cháy hoặc nhấn hộp mở tay: Chân 7 (NO) hoặc chân 4 hộp tay cấp +24V vào chân 開 mở lá van.',
        'Khi van mở hết hành trình, tiếp điểm 移報 đóng báo về 4090-9118 (1-2).'
      ],
      notes: [
        'Mạch mở tay đấu song song vào dây Mở (開) nên kể cả khi mất tín hiệu tủ trung tâm, nhân viên vẫn mở được van bằng hộp tay.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Giữ van hút khói đóng ở trạng thái chờ (6-5 NC)', zh: '確認平時閘門保持關閉 (6-5 NC)', en: 'Verify damper stays closed in standby (6-5 NC)' }, check: function (s) { return s.power24On && !s.relayActive && !s.manualOpen; } },
        { id: 'g2', text: { vi: 'Mở van hút khói bằng lệnh tự động từ 4100ES', zh: '由火警總機連動開啟排煙閘門', en: 'Open damper via FACP command' }, check: function (s) { return s.power24On && s.relayActive; } },
        { id: 'g3', text: { vi: 'Thử mở van bằng Hộp mở tay tại chỗ (khi tắt lệnh tự động)', zh: '關閉連動，改用現場手動開關開啟閘門', en: 'Open damper via Manual Actuator' }, check: function (s) { return s.power24On && !s.relayActive && s.manualOpen; } }
      ]
    },
    {
      id: 12, slug: 'dual-smoke-dampers', chapter: 4, chapterTitle: CH4,
      title: { vi: '12. Van hút khói & Cấp gió (Lỗi mắc 2 trở 6.8kΩ song song)', zh: '12. 緊急排煙&進風閘門 (雙電阻並聯錯誤解析)', en: '12. Dual Smoke & Make-up Dampers (Single EOL Rule)' },
      modules: ['4090-9118 IO', '4090-9001 IM', 'NCC Redline'],
      sourceRef: 'TT-2506068 #17 (p.19) · NCC FA p.13',
      cableCode: 'S', eolValue: 6800, sceneType: 'dual_dampers',
      summary: {
        vi: 'Bài học kinh điển từ bản vẽ NCC FA p.13: Hai van (Hút khói + Cấp gió) đấu song song vào 1 cặp chân giám sát 1-2 của 4090-9118. Nếu lắp nhầm 2 điện trở 6.8kΩ ở cả 2 van sẽ thành 3.4kΩ gây báo lỗi giả!',
        zh: '工程現場常見錯誤：排煙與進風雙閘門並聯接回 4090-9118 (1-2) 時，整條迴路只能於末端保留「單一」6.8kΩ 電阻，若裝兩顆會變成 3.4kΩ 造成誤報。',
        en: 'Classic field mistake from NCC FA p.13: Two parallel dampers share ONE 6.8kΩ EOL on 4090-9118 Pins 1-2. Fitting two 6.8kΩ resistors yields 3.4kΩ and causes a fault!'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false, eolCount: 'one' },
      controls: [
        { key: 'eolCount', type: 'select', label: { vi: 'Số lượng điện trở 6.8kΩ trên mạch 移報', zh: '移報迴路 6.8kΩ 電阻數量', en: '6.8kΩ EOL Count on Loop' }, options: [
          { value: 'one', label: '1 trở 6.8kΩ tại van cuối (ĐÚNG - 6.8 kΩ)' },
          { value: 'two', label: '2 trở 6.8kΩ song song ở cả 2 van (SAI - 3.4 kΩ)' }
        ]},
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn điều khiển (24VDC / 110V Line S)', zh: 'S 線控制電源', en: 'S-Line Control Power' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Mở đồng thời cả 2 van (Hút khói + Cấp gió)', zh: '同時開啟排煙與進風閘門', en: 'Open Both Dampers' }, isAlarm: true }
      ],
      terminalPairs: [
        { id: 'w1', from: 'IO:7(NO)', to: 'DAMPERS:OPEN', code: 'S', label: 'IO (7) -> Mở cả 2 van' },
        { id: 'w2', from: 'IO:1-2', to: 'DAMPER1:FB', code: 'S', label: 'IO (1-2) -> 移報 Van 1 -> Van 2' }
      ],
      specs: [
        'Bản vẽ TT-2506068 p.19 vẽ nhầm 2 block 6.8kΩ; bản vẽ NCC FA p.13 đã gạch đỏ bỏ bớt 1 trở.',
        'Công thức song song: R_total = (6.8k × 6.8k) / (6.8k + 6.8k) = 3.4 kΩ (sai ngưỡng giám sát của IM/IO!).'
      ],
      sequence: [
        'Khi chỉ có 1 trở 6.8kΩ ở van cuối: Tổng trở = 6.8kΩ -> Trạng thái NORMAL.',
        'Nếu đấu 2 trở 6.8kΩ song song: Tổng trở tụt còn 3.4kΩ -> Module hiểu nhầm là sụt áp/chập mạch nhẹ.'
      ],
      notes: [
        'Luôn kiểm tra bằng đồng hồ VOM đo trở tại chân 1-2 của module trước khi đấu vào (phải đọc đúng ≈ 6.8 kΩ).'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Thử chọn "2 trở 6.8kΩ song song" để quan sát lỗi tụt tổng trở còn 3.4kΩ', zh: '切換為「2顆並聯」觀察電阻降至 3.4kΩ 異常', en: 'Select 2 parallel EOLs to observe 3.4kΩ fault' }, check: function (s) { return s.eolCount === 'two'; } },
        { id: 'g2', text: { vi: 'Sửa lại đúng 1 trở 6.8kΩ duy nhất tại van cuối tuyến', zh: '修正為僅保留末端 1 顆 6.8kΩ', en: 'Fix to single 6.8kΩ EOL at last damper' }, check: function (s) { return s.eolCount === 'one'; } },
        { id: 'g3', text: { vi: 'Mở đồng thời cả 2 van Hút khói & Cấp gió', zh: '同時開啟排煙與進風雙閘門', en: 'Open both dampers simultaneously' }, check: function (s) { return s.power24On && s.relayActive && s.eolCount === 'one'; } }
      ]
    },
    {
      id: 13, slug: 'smoke-exhaust-fan', chapter: 4, chapterTitle: CH4,
      title: { vi: '13. Quạt hút khói 排煙機 & Chu trình trễ 5–10 giây', zh: '13. 室內/緊急排煙機與 5~10 秒延遲啟動', en: '13. Smoke Exhaust Fan & 5–10s Interlock Delay' },
      modules: ['4090-9118 IO', '4090-9001 IM', '排煙.odp'],
      sourceRef: 'TT-2506068 #7, #18 · 排煙.odp',
      cableCode: 'SS', eolValue: 6800, sceneType: 'exhaust_fan',
      summary: {
        vi: 'Theo tài liệu nguyên lý hệ thống gió (排煙.odp): Sau khi đầu báo/nút nhấn kích mở Van hút khói và Van gió, tủ 4100ES hoặc tủ quạt sẽ đếm trễ 5–10 giây trước khi đóng 4090-9118 (6-7) khởi động Quạt hút khói.',
        zh: '依據排煙動作流程：探測器或手動開關先開啟排煙閘門，經 5~10 秒延時計時後，再透過 4090-9118 (6-7) 啟動排煙風機並監視運轉與故障。',
        en: 'Per Smoke Control sequence: Open dampers first, wait 5–10s delay timer, then start Exhaust Fan via 4090-9118 (6-7).'
      },
      defaults: { idnetOn: true, power24On: true, damperOpen: false, delayDone: false, fanStartCmd: false, fanFault: false },
      controls: [
        { key: 'damperOpen', type: 'toggle', label: { vi: 'Bước 1: Mở Van hút khói trước', zh: '步驟1：先開啟排煙閘門', en: 'Step 1: Open Smoke Damper' }, isAlarm: true },
        { key: 'delayDone', type: 'toggle', label: { vi: 'Bước 2: Hết thời gian trễ 5–10 giây', zh: '步驟2：5~10秒延時計時完成', en: 'Step 2: 5–10s Timer Elapsed' } },
        { key: 'fanStartCmd', type: 'toggle', label: { vi: 'Bước 3: Đóng 4090-9118 (6-7) Khởi động Quạt', zh: '步驟3：4090-9118 (6-7) 啟動風機', en: 'Step 3: Start Fan (6-7)' }, isAlarm: true },
        { key: 'fanFault', type: 'toggle', label: { vi: 'Lỗi tủ quạt (4090-9001 IM 3-4)', zh: '風機故障監視 (IM 3-4)', en: 'Fan Trip Fault (IM 3-4)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'IO:6-7', to: 'MCC:START', code: 'SS', label: 'IO (6-7) -> Khởi động Quạt' },
        { id: 'w2', from: 'IO:1-2', to: 'MCC:RUN', code: 'SS', label: 'IO (1-2) -> Chạy + 6.8kΩ' },
        { id: 'w3', from: 'IM:3-4', to: 'MCC:FAULT', code: 'SS', label: 'IM (3-4) -> Lỗi + 6.8kΩ' }
      ],
      specs: [
        '4090-9118 (IO): 6-7 Khởi động quạt (tiếp điểm khô) | 1-2 Giám sát chạy (6.8kΩ)',
        '4090-9001 (IM): 3-4 Giám sát lỗi quá tải/mất pha tủ MCC (6.8kΩ)'
      ],
      sequence: [
        '1. Đầu báo vùng hút khói hoặc công tắc tay tác động -> Mở van hút khói & cửa sập ngăn khói.',
        '2. Bộ định thời trễ 5–10 giây đảm bảo van gió đã mở hoàn toàn (tránh móp ống gió).',
        '3. Đóng 4090-9118 (6-7) chạy quạt và nhận phản hồi chạy về (1-2).'
      ],
      notes: [
        'Không khởi động quạt công suất lớn khi van gió chưa mở.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Thực hiện đúng trình tự: Mở van -> Hết trễ 5–10s -> Chạy quạt', zh: '依序執行：開閘門 -> 延時完成 -> 啟動風機', en: 'Follow sequence: Open damper -> Timer -> Start fan' }, check: function (s) { return s.damperOpen && s.delayDone && s.fanStartCmd && !s.fanFault; } },
        { id: 'g2', text: { vi: 'Thử kích hoạt lỗi tủ quạt (4090-9001 IM)', zh: '模擬風機故障訊號回報', en: 'Simulate MCC fan fault on 4090-9001' }, check: function (s) { return s.fanFault; } },
        { id: 'g3', text: { vi: 'Khắc phục lỗi để quạt vận hành ổn định', zh: '排除故障恢復正常排煙', en: 'Clear fault for normal exhaust' }, check: function (s) { return s.fanStartCmd && !s.fanFault; } }
      ]
    },
    {
      id: 14, slug: 'parking-fire-shutter', chapter: 4, chapterTitle: CH4,
      title: { vi: '14. Cửa cuốn chống cháy tầng hầm', zh: '14. 停車場防火鐵捲門', en: '14. Parking Fire Shutter' },
      modules: ['4100ES FACP', '4090-9118 IO', '4090-9101 MM', 'XCKD2118N12', '2 × CM-WS25L', 'C1-A6-03-01'],
      sourceRef: '2.SO DO DAU DAY CUA SAP.dwg · Schneider Limit Switches, 21-14 (bảng 21.17)',
      cableCode: 'L1', sceneType: 'fire_shutter',
      summary: {
        vi: 'Hai đầu báo thường qua MM báo cháy về 4100ES. Tủ phát lệnh qua IO để hạ cửa cuốn, rồi nhận tín hiệu vị trí từ công tắc hành trình.',
        zh: '兩只傳統探測器經 MM 將火警送至 4100ES。IO 發出捲門下降命令，並接收定位開關回報。',
        en: 'Two conventional detectors report through the MM to the 4100ES. The IO sends the shutter descent command and reads the limit switch.'
      },
      defaults: { idnetOn: true, power24On: true, localDetectorAlarm: false, shutterDescendCmd: false, shutterClosedPos: false, showDetectorTerminals: false, shutterPanelOpen: false },
      controls: [
        { key: 'facpOpen', type: 'toggle', label: { vi: 'Mở tủ 4100ES', zh: '開啟 4100ES', en: 'Open 4100ES' } },
        { key: 'shutterPanelOpen', type: 'toggle', label: { vi: 'Mở tủ điều khiển cửa', zh: '開啟捲門控制盤', en: 'Open shutter control cabinet' } },
        { key: 'showDetectorTerminals', type: 'toggle', label: { vi: 'Tháo đầu báo để xem chân đế', zh: '拆下探測器查看底座', en: 'Expose detector bases' } },
        { key: 'localDetectorAlarm', type: 'toggle', label: { vi: 'Thử báo cháy từ đầu báo tầng hầm', zh: '停車場探測器火警測試', en: 'Trip parking detector' }, isAlarm: true },
        { key: 'shutterDescendCmd', type: 'toggle', label: { vi: 'Phát lệnh hạ cửa từ FACP', zh: 'FACP 發出下降命令', en: 'Send descent command from FACP' }, isAlarm: true },
        { key: 'shutterClosedPos', type: 'toggle', label: { vi: 'Thử tác động công tắc hành trình', zh: '測試定位開關', en: 'Test the limit switch' } }
      ],
      terminalPairs: [
        ['la1', 'FACP:IDNet+', 'IO:3', 'L', 'idnet'],
        ['la2', 'FACP:IDNet-', 'IO:4', 'L', 'idnet'],
        ['l1', 'IO:3', 'MM:3', 'L', 'idnet'],
        ['l2', 'IO:4', 'MM:4', 'L', 'idnet'],
        ['p1', 'FACP:P+', 'MM:1', 'P', 'power'],
        ['p2', 'FACP:P-', 'MM:2', 'P', 'power'],
        ['c1', 'IO:6', 'SHUTTER:L+', 'L1', 'command'],
        ['c2', 'IO:7', 'SHUTTER:L-', 'L1', 'command'],
        ['c3', 'SHUTTER:L+', 'EOL10:A', 'L1', 'command'],
        ['c4', 'SHUTTER:L-', 'EOL10:B', 'L1', 'command'],
        ['m1', 'SHUTTER:DOWN NO', 'MOTOR:DOWN', 'L1', 'motor'],
        ['m2', 'SHUTTER:DOWN COM', 'MOTOR:COM', 'L1', 'motor'],
        ['f1', 'LIMIT:14', 'IO:1', 'L1', 'feedback'],
        ['f2', 'LIMIT:13', 'IO:2', 'L1', 'feedback'],
        ['f3', 'LIMIT:14', 'EOL68:A', 'L1', 'feedback'],
        ['f4', 'LIMIT:13', 'EOL68:B', 'L1', 'feedback'],
        ['z1', 'MM:7', 'DET1:L1', 'L1', 'zone'],
        ['z2', 'MM:8', 'DET1:C1', 'L1', 'zone'],
        ['z3', 'DET1:L2', 'DET2:L1', 'L1', 'zone'],
        ['z4', 'DET1:C2', 'DET2:C1', 'L1', 'zone'],
        ['z5', 'DET2:L2', 'EOL33:A', 'L1', 'zone'],
        ['z6', 'DET2:C2', 'EOL33:B', 'L1', 'zone']
      ].map(function (row) {
        return { id: row[0], from: row[1], to: row[2], code: row[3], branch: row[4], pole: ['c2', 'c4', 'm2', 'f2', 'f4'].indexOf(row[0]) >= 0 ? 1 : undefined, label: row[1] + ' → ' + row[2] };
      }),
      specs: [
        'IDNet đi từ 4100ES đến IO 3/4 và MM 3/4. Nguồn 24 VDC Line P cấp cho MM 1/2.',
        'IO 6 (COM) / 7 (NO) nối L+ / L− của tủ cửa. Điện trở 10 kΩ đấu song song trực tiếp vào L+ / L− bên trong tủ cửa. Ngõ Hạ NO/COM nối cụm cửa.',
        'IO 1–2 giám sát tiếp điểm thường mở 13–14 của công tắc hành trình. Điện trở 6,8 kΩ bắc qua 13–14 tại công tắc.',
        'Schneider XCKD2118N12 · thân kim loại 30 × 30 × 73 mm · cần gạt con lăn nhựa · một tiếp điểm NO 13–14 và một tiếp điểm NC 21–22.',
        'MM 7–8 giám sát hai đầu báo nhiệt CM-WS25L. Điện trở 3,3 kΩ bắc qua L2–C2 ở đầu báo thứ hai.'
      ],
      sequence: [
        '1. Tác động một đầu báo thường để MM báo cháy về 4100ES, hoặc phát lệnh trực tiếp tại 4100ES.',
        '2. IO đóng tiếp điểm 6–7. Tủ cửa nhận lệnh L+/L− và kích cặp tiếp điểm hạ NO–COM nối sang cụm cửa.',
        '3. Khi cửa hạ hết, công tắc hành trình tác động, kết thúc chuyển động mô phỏng và đóng 13–14 để phản hồi về IO 1–2.'
      ],
      notes: [
        'Cụm nút Lên / Dừng / Xuống đặt bên hông cửa và để trống dây. Cọc FB NO/COM trên tủ cửa cũng để trống theo DWG.',
        'DWG thể hiện chức năng vị trí. XCKD2118N12 là mẫu tham chiếu từ catalogue để dựng mô hình 3D và minh họa ký hiệu cọc.',
        'Mở tủ cửa để xem điện trở 10 kΩ. Điện trở 6,8 kΩ nằm cạnh công tắc hành trình. Điện trở 3,3 kΩ nằm phía trên đầu báo thứ hai.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Đầu báo tầng hầm báo về MM', zh: '停車場探測器經 MM 回報', en: 'Report detector alarm through MM' }, check: function (s, sim) { return sim.shutterState.detectorAlarm; } },
        { id: 'g2', text: { vi: 'IO phát lệnh hạ cửa qua 6–7', zh: 'IO 由 6–7 發出下降命令', en: 'Command descent through IO 6–7' }, check: function (s, sim) { return sim.shutterState.branches.command; } },
        { id: 'g3', text: { vi: 'IO nhận tín hiệu cửa đã hạ qua 1–2', zh: 'IO 由 1–2 接收定位訊號', en: 'Read closed limit through IO 1–2' }, check: function (s, sim) { return sim.loadActive; } }
      ]
    },
    {
      id: 15, slug: 'multi-shutter-relays', chapter: 4, chapterTitle: CH4,
      title: { vi: '15. Hai cửa sập tháp qua rơ-le 24 VDC', zh: '15. 塔樓雙防火捲門與 24 VDC 繼電器', en: '15. Twin tower shutters with 24 VDC relays' },
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', '2 × LY2NJ', '2 × XCKD2118N12'],
      sourceRef: '2.1 SO DO DAU DAY CUA SAP THAP.dwg',
      cableCode: 'S', sceneType: 'multi_shutter',
      summary: {
        vi: 'Lần theo vòng IDNet từ 4100ES qua domino tới IO. Tiếp điểm IO chuyển nguồn EPS Line S tới hai cuộn rơ-le song song. Mỗi tủ cửa có một ngõ hạ và một cụm định vị riêng.',
        zh: '追蹤 4100ES 經端子台至 IO 的 IDNet 迴路。IO 接點切換 EPS 的 S 線，驅動兩只並聯線圈。每樘門各有下降輸出及定位接點。',
        en: 'Trace the 4100ES IDNet loop through the terminal block to the IO. The IO switches the EPS S supply to two parallel relay coils. Each shutter has its own descent output and position contact.'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false, shutterPanelOpen: false, relayOpen1: false, relayOpen2: false, closed1: false, closed2: false },
      controls: [
        { key: 'facpOpen', type: 'toggle', label: { vi: 'Mở tủ 4100ES', zh: '開啟 4100ES', en: 'Open 4100ES' } },
        { key: 'shutterPanelOpen', type: 'toggle', label: { vi: 'Mở hai tủ điều khiển cửa', zh: '開啟兩只捲門盤', en: 'Open both shutter cabinets' } },
        { key: 'relayOpen1', type: 'toggle', label: { vi: 'Mở hộp và tách rơ-le K1', zh: '打開 K1 盒並拆看繼電器', en: 'Open K1 and separate relay from socket' } },
        { key: 'relayOpen2', type: 'toggle', label: { vi: 'Mở hộp và tách rơ-le K2', zh: '打開 K2 盒並拆看繼電器', en: 'Open K2 and separate relay from socket' } },
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn EPS 24 VDC · Line S', zh: 'EPS 24 VDC · S 線', en: 'EPS 24 VDC · S line' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Thử báo cháy tại 4100ES', zh: '總機連動雙門下降', en: 'Test fire alarm at the 4100ES' }, isAlarm: true }
      ],
      terminalPairs: towerWires(),
      specs: [
        'Nguồn chờ đi từ S+ qua IO 6–7 tới chân 13 của K1 rồi K2. S− đi thẳng tới chân 14 của K1 rồi K2.',
        'Ở mỗi tủ cửa, K:8 nối L+, K:12 nối L−. Điện trở 10 kΩ nằm trong tủ, bắc qua L+/L−.',
        'DOWN NO/COM nối hai cọc chờ của hộp 定位. Mỗi hộp chứa công tắc hành trình và điện trở 6,8 kΩ. Bản vẽ 2.1 kéo cặp phản hồi từ hộp cửa 1 về IO 1–2.'
      ],
      sequence: [
        'Chờ: IO thông 6–7, hai cuộn 13–14 có điện. Cặp 4–12 đóng, 8–12 hở.',
        'Báo cháy: FACP ra lệnh, IO chuyển sang 5–7. K1/K2 mất điện, 8–12 đóng vào L+/L− và hai cửa hạ đồng thời.',
        'Cuối hành trình: từng cửa tác động công tắc tại ray. IO nhận phản hồi cửa 1 và truyền về FACP.'
      ],
      notes: [
        'Số chân và trạng thái đóng/hở trong bài thể hiện trình tự vận hành ở mục 5 của phiếu trả lời.',
        'Nhấn mở từng hộp K để xem thân, đế và các dây. Thao tác tách là chế độ quan sát. Nút Lên/Dừng/Xuống đặt bên mỗi cửa và để trống dây.'
      ],
      goals: [
        { id: 'tower-standby', text: { vi: 'Kiểm tra K1/K2 có điện ở chế độ chờ', zh: '確認待機時兩線圈帶電', en: 'Verify both coils energized in standby' }, check: function (s, sim) { return sim.tower.doors.every(function (d) { return d.coil; }); } },
        { id: 'tower-release', text: { vi: 'Báo cháy và hạ đồng thời hai cửa qua 8–12', zh: '火警釋放繼電器並連動雙門', en: 'Release both relays on alarm to lower both doors' }, check: function (s, sim) { return s.relayActive && sim.tower.doors.every(function (d) { return d.command && (d.moving || d.closed); }); } },
        { id: 'tower-return', text: { vi: 'Nhận phản hồi cửa 1 tại 4100ES qua IO 1–2', zh: '確認總機接收門一定位回報', en: 'Receive shutter 1 feedback at 4100ES via IO 1–2' }, check: function (s, sim) { return sim.tower.reported; } }
      ]
    },
    {
      id: 16, slug: 'atrium-panel-link', chapter: 5, chapterTitle: CH5,
      title: { vi: '16. Liên động Tủ điều khiển Xả nước Thông tầng 放水型控制盤', zh: '16. 放水型設備控制盤與 4090-9118 連動接線', en: '16. Atrium Water-Discharge Panel Interlock (4090-9118)' },
      modules: ['4090-9118 IO', '放水型控制盤'],
      sourceRef: 'TT-2506068 #5 (p.7)',
      cableCode: 'L', eolValue: 6800, sceneType: 'atrium_panel',
      summary: {
        vi: 'Kết nối giữa Tủ trung tâm báo cháy 4100ES (qua 4090-9118 IO) và Tủ điều khiển Xả nước Thông tầng (cao >10m): Xuất tiếp điểm khô (6-7) vào chân 啟動點 và giám sát chạy (1-2 + 6.8kΩ) từ chân 運轉監視.',
        zh: '連接主火警總機 (4090-9118) 與放水型撒水控制盤：6-7 乾接點接至盤內「啟動點」，1-2 (6.8kΩ) 監視「運轉監視」。',
        en: 'Interlock main 4100ES (via 4090-9118) to Atrium Deluge Control Panel: 6-7 Start dry contact + 1-2 Run feedback (6.8kΩ).'
      },
      defaults: { idnetOn: true, power24On: true, startTrigger: false, panelRunning: false },
      controls: [
        { key: 'idnetOn', type: 'toggle', label: { vi: 'Bus IDNet từ 4100ES (Chân 3, 4)', zh: 'IDNet 訊號線 (3, 4)', en: 'IDNet SLC from 4100ES' } },
        { key: 'startTrigger', type: 'toggle', label: { vi: 'Xuất lệnh 啟動點 (Chân 6-7)', zh: '觸發放水盤啟動點 (6-7)', en: 'Trigger Panel Start (6-7)' }, isAlarm: true },
        { key: 'panelRunning', type: 'toggle', label: { vi: 'Tủ xả nước báo 運轉監視 (Chân 1-2)', zh: '放水盤運轉監視回報 (1-2)', en: 'Panel Running Feedback (1-2)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'IO:6-7', to: 'ATRIUM:START', code: 'L', label: 'IO (6-7) -> 啟動點 (Start)' },
        { id: 'w2', from: 'IO:1-2', to: 'ATRIUM:RUN', code: 'L', label: 'IO (1-2) -> 運轉監視 + 6.8kΩ' }
      ],
      specs: [
        'Tủ Xả nước Thông tầng: Nguồn chính AC 220V · Acquy dự phòng 24V 7.2Ah · Giao tiếp thuần tiếp điểm khô với 4090-9118.'
      ],
      sequence: [
        'Khi hệ thống báo cháy tòa nhà phát hiện cháy tại sảnh thông tầng (>10m), 4090-9118 đóng 6-7 gửi điều kiện 1 sang tủ Xả nước.',
        'Khi tủ Xả nước kích hoạt phun, tiếp điểm 運轉監視 đóng báo ngược về 4100ES.'
      ],
      notes: [
        'Cặp chân 6-7 là tiếp điểm khô không điện áp.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Đóng tiếp điểm 6-7 gửi lệnh kích hoạt sang Tủ Xả nước', zh: '閉合 6-7 觸發放水盤啟動點', en: 'Close 6-7 to trigger Atrium panel' }, check: function (s) { return s.idnetOn && s.startTrigger; } },
        { id: 'g2', text: { vi: 'Xác nhận trạng thái 運轉監視 về 4100ES', zh: '確認運轉監視訊號回報', en: 'Confirm panel running feedback' }, check: function (s) { return s.idnetOn && s.panelRunning; } },
        { id: 'g3', text: { vi: 'Reset về chế độ giám sát bình thường', zh: '復歸系統狀態', en: 'Reset to normal monitoring' }, check: function (s) { return s.idnetOn && !s.startTrigger && !s.panelRunning; } }
      ]
    },
    {
      id: 17, slug: 'atrium-deluge-zone', chapter: 5, chapterTitle: CH5,
      title: { vi: '17. Hộp Module Xả nước Thông tầng 放水模組箱, Lửa IR3 & Van tràn ngập', zh: '17. 放水模組箱 (4090-9005 SRP)、火焰感知器與一齊開放閥', en: '17. Atrium Deluge Box (4090-9005 SRP), IR3 Flame & Deluge Valve' },
      modules: ['4090-9005 SRP', '4090-9101', '4090-9118', 'RFD-3000'],
      sourceRef: 'SIMPLEX 放水型系統配線架構圖 1010906.pdf',
      cableCode: 'SCN', eolValue: 6800, sceneType: 'deluge_zone',
      summary: {
        vi: 'Mô phỏng trọn vẹn mạch bên trong Hộp Module vùng (放水模組箱, TB 1~18): Cần đủ điều kiện AND (Đầu báo khói + Đầu báo lửa hồng ngoại IR3 RFD-3000), không nhấn Dừng khẩn (放水停止) -> 4090-9005 (SRP) mở van điện từ (SDR) phun nước từ đầu phun hở!',
        zh: '模擬放水模組箱 (TB 1~18) 內部邏輯：須滿足「火警感知器 AND 紅外線火焰感知器」且未按「放水停止」，4090-9005 (SRP) 才以 SCN 24V 電源開啟電磁閥放水。',
        en: 'Full Deluge Zone Module Box (TB 1~18): Requires Smoke AND IR3 Flame (AND-gate) without Abort to energize 4090-9005 SRP solenoid and spray water!'
      },
      defaults: { idnetOn: true, power24On: true, smokeCond: false, flameIr3: false, abortStop: false, pressureConfirm: false },
      controls: [
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn Van điện từ SCN (2.0mm×2C FR)', zh: '電磁閥 24V 電源 SCN (2.0mm FR)', en: 'Solenoid 24V Power (SCN)' } },
        { key: 'smokeCond', type: 'toggle', label: { vi: 'Điều kiện 1: Đầu báo khói tác động', zh: '條件1：煙霧感知器作動', en: 'Condition 1: Smoke Detected' }, isAlarm: true },
        { key: 'flameIr3', type: 'toggle', label: { vi: 'Điều kiện 2: Đầu báo lửa IR3 (SDD / TB 11-12)', zh: '條件2：火焰感知器 IR3 作動 (SDD)', en: 'Condition 2: IR3 Flame Detected (SDD)' }, isAlarm: true },
        { key: 'abortStop', type: 'toggle', label: { vi: 'Nhấn 放水停止 (Tạm dừng xả nước tại 現場操作盤)', zh: '按下「放水停止」緊急中止按鈕', en: 'Press Abort / Stop (放水停止)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'TB11-12', to: 'IR3:FLAME', code: 'SDD', label: 'SDD (1.6mm HR) -> Đầu báo lửa IR3' },
        { id: 'w2', from: 'TB13-14', to: 'SOLENOID:COIL', code: 'SDR', label: 'SDR (1.6mm HR) -> Van điện từ (4090-9005)' },
        { id: 'w3', from: 'TB17-18', to: 'PS:NO', code: 'SDP', label: 'SDP (1.6mm HR) -> Công tắc áp lực + 6.8kΩ' },
        { id: 'w4', from: 'TB7-8', to: 'BUZZER:24V', code: 'SDH', label: 'SDH (1.6mm HR) -> Còi cảnh báo xả' }
      ],
      specs: [
        'Cáp kiến trúc: SB (IDNet Class A 1.25mm²), SCM (Nguồn Module), SCN (Nguồn Van 2.0mm FR max 100m), SDR (Van max 50m)',
        '4090-9005 (SRP): Giám sát cuộn coil van điện từ liên tục và kích mở khi thỏa mãn logic AND'
      ],
      sequence: [
        '1. Khói tác động VÀ Lửa IR3 (RFD-3000) tác động (Cổng AND) -> Hú còi cảnh báo vùng (SDH).',
        '2. Nếu không ai nhấn nút Abort (放水停止), 4090-9005 (SRP) cấp 24V (SCN -> SDR) mở van điện từ.',
        '3. Van tràn ngập (一齊開放閥) mở, nước phun qua đầu phun hở (PROC) và Công tắc áp lực (SDP) báo xác nhận.'
      ],
      notes: [
        'Đầu phun thông tầng là loại hở (Open Nozzle), không có bầu thủy tinh, hoàn toàn phụ thuộc van điện từ 4090-9005.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Thử kích hoạt chỉ 1 điều kiện (Khói hoặc Lửa) -> Van CHƯA được phép xả', zh: '僅觸發單一條件確認電磁閥不會誤放水', en: 'Trigger single detector -> verify deluge stays held' }, check: function (s) { return (s.smokeCond ^ s.flameIr3) === 1; } },
        { id: 'g2', text: { vi: 'Kích hoạt ĐỦ cả Khói AND Lửa IR3 để mở Van điện từ phun nước', zh: '同時觸發煙霧與火焰 (AND) 啟動電磁閥放水', en: 'Trigger Smoke AND IR3 Flame to discharge water' }, check: function (s) { return s.power24On && s.smokeCond && s.flameIr3 && !s.abortStop; } },
        { id: 'g3', text: { vi: 'Nhấn nút 放水停止 (Abort) để ngắt van điện từ khẩn cấp', zh: '按下「放水停止」中止放水', en: 'Press Abort (放水停止) to stop discharge' }, check: function (s) { return s.smokeCond && s.flameIr3 && s.abortStop; } }
      ]
    },
    {
      id: 18, slug: 'co2-suppression', chapter: 5, chapterTitle: CH5,
      title: { vi: '18. Hệ thống Chữa cháy Khí CO2: Tủ 4004R & 3× 4090-9001 (IM)', zh: '18. CO2 氣體滅火系統：4004R 主機與 3× 4090-9001 移報', en: '18. CO2 Suppression (Simplex 4004R & 3× 4090-9001)' },
      modules: ['4004R', '3× 4090-9001 IM', '302-EPM'],
      sourceRef: 'TT-2506068 #11 (p.13) · DS-25002-4',
      cableCode: 'L', eolValue: 6800, sceneType: 'co2_system',
      summary: {
        vi: 'Tủ xả khí độc lập Simplex 4004R (2 vùng đầu báo nhiệt phòng nổ 135°F & 194°F Cross-Zone) truyền 3 trạng thái tách biệt (Lỗi 故障 / Báo động 警報 / Đã xả khí 釋放) về 4100ES qua 3 module 4090-9001 (mỗi module 1 trở 6.8kΩ).',
        zh: 'CO2 滅火控制主機 4004R 透過 3 顆 4090-9001 (IM) 各自並聯 6.8kΩ 電阻，將「故障 / 警報 / 釋放」三組乾接點獨立回報火警總機。',
        en: 'Simplex 4004R Cross-Zone CO2 panel reports Fault, Pre-Alarm, and Gas Released via 3 dedicated 4090-9001 (IM) modules.'
      },
      defaults: { idnetOn: true, power24On: true, zone1Heat: false, zone2Heat: false, co2Fault: false },
      controls: [
        { key: 'zone1Heat', type: 'toggle', label: { vi: 'Vùng 1: Đầu báo 135°F (Báo động 警報)', zh: '第1迴路 135℉ 感知器 (警報)', en: 'Zone 1: 135°F Heat (Pre-Alarm)' }, isAlarm: true },
        { key: 'zone2Heat', type: 'toggle', label: { vi: 'Vùng 2: Đầu báo 194°F -> Đủ Cross-Zone Xả CO2 (釋放)', zh: '第2迴路 194℉ 感知器 -> Cross-Zone 釋放 CO2', en: 'Zone 2: 194°F Heat -> Release CO2' }, isAlarm: true },
        { key: 'co2Fault', type: 'toggle', label: { vi: 'Lỗi áp suất thấp bình CO2 / Tủ 4004R (故障)', zh: 'CO2 鋼瓶低壓洩漏 / 系統故障', en: 'CO2 Low Pressure / Panel Fault' } }
      ],
      terminalPairs: [
        { id: 'w1', from: '4004R:FAULT', to: 'IM1:3-4', code: 'L', label: 'IM#1 (3-4) -> 故障 + 6.8kΩ' },
        { id: 'w2', from: '4004R:ALARM', to: 'IM2:3-4', code: 'L', label: 'IM#2 (3-4) -> 警報 + 6.8kΩ' },
        { id: 'w3', from: '4004R:RELEASE', to: 'IM3:3-4', code: 'L', label: 'IM#3 (3-4) -> 釋放 + 6.8kΩ' }
      ],
      specs: [
        '3 × 4090-9001 (IM) · 3 × 6.8 kΩ EOL · Không dùng nguồn 24V ngoài cho 3 IM',
        'Đầu báo phòng nổ Thermotech 302-EPM-135 (57°C) & 302-EPM-194 (90°C) + Công tắc áp suất thấp Viking 876530'
      ],
      sequence: [
        '1. Vùng 1 tác động -> 4004R hú còi cảnh báo sơ tán & đóng IM #2 (警報).',
        '2. Vùng 2 tác động (đủ 2 vùng Cross-Zone) -> 4004R kích van chai CO2 & đóng IM #3 (釋放) báo về trung tâm.'
      ],
      notes: [
        'Tất cả 3 trạng thái đều phải tách thành 3 địa chỉ 4090-9001 riêng biệt để phòng trực PCCC biết chính xác khí đã xả hay mới báo động.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Kích hoạt Vùng 1 để xem IM #2 (警報) báo động trước xả', zh: '觸發單區感知器確認 IM #2 警報回報', en: 'Trigger Zone 1 for IM #2 Pre-Alarm' }, check: function (s) { return s.zone1Heat && !s.zone2Heat; } },
        { id: 'g2', text: { vi: 'Kích hoạt thêm Vùng 2 (Cross-Zone) để xả khí CO2 & báo IM #3 (釋放)', zh: '雙區同時作動釋放 CO2 並觸發 IM #3', en: 'Trigger Zone 2 for Cross-Zone CO2 Release' }, check: function (s) { return s.zone1Heat && s.zone2Heat; } },
        { id: 'g3', text: { vi: 'Thử nghiệm lỗi áp suất thấp CO2 trên IM #1 (故障)', zh: '測試 IM #1 系統故障訊號', en: 'Test IM #1 Fault supervision' }, check: function (s) { return s.co2Fault; } }
      ]
    },
    {
      id: 19, slug: 'bosch-pa-override', chapter: 6, chapterTitle: CH6,
      title: { vi: '19. Tủ Truyền thanh Bosch PRAESENSA & Cưỡng bức Loa 3 dây 100V', zh: '19. Bosch PRAESENSA 廣播與 100V 三線式音量衰減器強制切替', en: '19. Bosch PRAESENSA PA & 3-Wire 100V Override' },
      modules: ['PLL-FMCP-TW', 'PLL-ZSP-TW', 'PRA-AD608'],
      sourceRef: '2. Tủ loa / 1131226 · DS-26005-1',
      cableCode: 'PA', eolValue: 0, sceneType: 'bosch_pa',
      summary: {
        vi: 'Mô phỏng liên động từ Báo cháy sang Bosch PA: Tiếp điểm khô FA kích vào ngõ 24VDC (<2mA, >240ms) của PLL-ZSP-TW, tự động cắt nhạc nền BGM, cấp 100V lên dây Z cưỡng bức chiết áp LBC14x0 để phát âm lượng tối đa, và thử chuyển đổi dự phòng 600W trên PRA-AD608.',
        zh: '模擬火警移報觸發 Bosch PLL-ZSP-TW (24VDC <2mA)，切斷背景音樂並將 100V 緊急訊號送入三線式 Z 端強制最大音量廣播，並測試 PRA-AD608 內建 600W 備援功放切換。',
        en: 'FA trigger into Bosch PLL-ZSP-TW overrides BGM, drives 100V onto 3-wire attenuator terminal Z, and tests PRA-AD608 600W spare failover.'
      },
      defaults: { idnetOn: true, power24On: true, faTrigger: false, volLevel: 'muted', ampFault: false },
      controls: [
        { key: 'volLevel', type: 'select', label: { vi: 'Núm vặn Chiết áp tại phòng (LBC14x0)', zh: '現場音量衰減器旋鈕 (LBC14x0)', en: 'Wall Volume Attenuator' }, options: [
          { value: 'muted', label: 'Đang vặn nhỏ / Tắt (0% BGM)' },
          { value: 'half', label: 'Đang bật 50% BGM' }
        ]},
        { key: 'faTrigger', type: 'toggle', label: { vi: 'Tín hiệu Báo cháy kích PLL-ZSP-TW (火警移報)', zh: '火警移報觸發緊急廣播', en: 'FA Trigger to PLL-ZSP-TW' }, isAlarm: true },
        { key: 'ampFault', type: 'toggle', label: { vi: 'Giả lập lỗi kênh Amp chính (Chuyển 600W Dự phòng)', zh: '模擬主功放故障 (自動切換 600W 備援)', en: 'Simulate Main Amp Fault (600W Spare)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FA:RELAY', to: 'ZSP:FA_IN', code: 'L', label: 'Tiếp điểm FA -> PLL-ZSP-TW' },
        { id: 'w2', from: 'ZSP:S(100V)', to: 'ATT:S', code: 'PA', label: 'S (100V) -> Chiết áp S' },
        { id: 'w3', from: 'ZSP:0(COM)', to: 'ATT:0', code: 'PA', label: '0 (COM) -> Chiết áp 0' },
        { id: 'w4', from: 'ZSP:Z(OVR)', to: 'ATT:Z', code: 'PA', label: 'Z (Cưỡng bức) -> Chiết áp Z' }
      ],
      specs: [
        'Bosch PRA-AD608: 600W Class-D + sẵn 1 kênh 600W dự phòng nóng bên trong · Nguồn 48VDC từ PRA-MPS3',
        'Cáp loa: PA 1.6mm × 2C/3C HR (380°C) · Loa 100V LHM0606/00 (6W / 1.67 kΩ)'
      ],
      sequence: [
        'Bình thường: Dây Z không có điện 100V, người dùng chỉnh âm lượng nhạc nền qua chiết áp.',
        'Khi có cháy: PLL-ZSP-TW đóng 100V vào dây Z -> Rơ-le trong chiết áp nối tắt thẳng vào loa 6W bất chấp núm vặn đang tắt!'
      ],
      notes: [
        'Mỗi bộ khuếch đại PRA-AD604/608 đã tích hợp sẵn 1 kênh 600W dự phòng, tự chuyển đổi dưới 1 giây khi có lỗi.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Vặn chiết áp về Tắt (0%) rồi kích Báo cháy để thấy dây Z cưỡng bức loa kêu 100%', zh: '將衰減器關至無聲後觸發火警，觀察 Z 線強制滿音量輸出', en: 'Mute attenuator then trigger FA to verify Z-wire 100% override' }, check: function (s) { return s.volLevel === 'muted' && s.faTrigger; } },
        { id: 'g2', text: { vi: 'Thử lỗi kênh Amp chính để xem PRA-AD608 tự chuyển sang kênh 600W dự phòng', zh: '測試 PRA-AD608 主功放故障自動切換備援通道', en: 'Test PRA-AD608 automatic 600W spare failover' }, check: function (s) { return s.ampFault; } },
        { id: 'g3', text: { vi: 'Khôi phục lỗi Amp và tắt báo cháy', zh: '復歸廣播系統', en: 'Restore normal BGM state' }, check: function (s) { return !s.ampFault && !s.faTrigger; } }
      ]
    },
    {
      id: 20, slug: 'gas-leak-detector', chapter: 6, chapterTitle: CH6,
      title: { vi: '20. Đầu báo rò rỉ khí Gas 瓦斯漏氣檢知器 & Đèn chớp (Line G)', zh: '20. 瓦斯漏氣檢知器與表示燈配線 (4090-9118 / G 線)', en: '20. Gas Leak Detector & Warning Lamp (G-Line)' },
      modules: ['4090-9118 IO', 'Gas Detector'],
      sourceRef: 'TT-2506068 #3 (p.5)',
      cableCode: 'G', eolValue: 6800, sceneType: 'gas_detector',
      summary: {
        vi: 'Đấu nối đầu báo rò khí Gas 24VDC (Line G): Cấp nguồn liên tục vào DC+/DC-, giám sát tiếp điểm ALARM 1 qua 4090-9118 (1-2 + 6.8kΩ) và cấp nguồn đèn chớp cảnh báo rò Gas qua chân 6(COM)-7(NO).',
        zh: '瓦斯漏氣檢知器接 G 線 24VDC 電源，ALARM 1 接點 (6.8kΩ) 接入 4090-9118 (1-2)，並由 6-7 驅動瓦斯表示燈閃爍。',
        en: 'Wire 24V Gas Detector on G-Line: ALARM 1 (6.8kΩ) to 4090-9118 (1-2), and drive Gas Flasher Lamp via 6-7.'
      },
      defaults: { idnetOn: true, power24On: true, gasLeak: false, lampRelay: false },
      controls: [
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn 24VDC Line G (2.0mm² FR)', zh: 'G 線 24VDC 電源', en: '24VDC G-Line Power' } },
        { key: 'gasLeak', type: 'toggle', label: { vi: 'Rò rỉ khí Gas -> Đóng ALARM 1', zh: '模擬瓦斯洩漏 (ALARM 1 閉合)', en: 'Simulate Gas Leak (ALARM 1)' }, isAlarm: true },
        { key: 'lampRelay', type: 'toggle', label: { vi: 'Kích đèn chớp 瓦斯探測器表示燈 (6-7)', zh: '點亮瓦斯漏氣表示燈 (6-7)', en: 'Activate Gas Warning Lamp (6-7)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'EPS:G+', to: 'GAS:DC+', code: 'G', label: 'G+ -> Đầu báo DC+ & IO (6)' },
        { id: 'w2', from: 'IO:1-2', to: 'GAS:ALARM1', code: 'F', label: 'IO (1-2) -> ALARM 1 + 6.8kΩ (1.6*2)' },
        { id: 'w3', from: 'IO:7(NO)', to: 'GASLAMP:+', code: 'G', label: 'IO (7) -> Đèn Gas (+)' }
      ],
      specs: [
        'Cầu đấu đầu báo Gas: DC-, DC+, ALARM 1 (2 chân), ALARM 2, TROUBLE · Cáp nguồn G 2.0mm² FR, tín hiệu 1.6mm×2C HR'
      ],
      sequence: [
        'Khi nồng độ Gas vượt ngưỡng, tiếp điểm ALARM 1 đóng báo về 4090-9118 (1-2).',
        '4100ES kích chân 6-7 làm đèn chớp ngoài hành lang sáng cảnh báo.'
      ],
      notes: [
        'Điện trở 6.8kΩ đấu trực tiếp lên 2 ốc ALARM 1 tại đầu báo Gas.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Cấp nguồn Line G ổn định cho đầu báo Gas', zh: '接通 G 線電源使檢知器正常監視', en: 'Power Gas detector on G-Line' }, check: function (s) { return s.power24On && s.idnetOn; } },
        { id: 'g2', text: { vi: 'Kích hoạt rò rỉ khí Gas (ALARM 1)', zh: '觸發瓦斯洩漏警報', en: 'Trigger Gas Leak ALARM 1' }, check: function (s) { return s.power24On && s.gasLeak; } },
        { id: 'g3', text: { vi: 'Bật đèn chớp cảnh báo Gas qua chân 6-7', zh: '由 6-7 點亮瓦斯表示燈', en: 'Activate Gas lamp via 6-7' }, check: function (s) { return s.power24On && s.lampRelay; } }
      ]
    },
    {
      id: 21, slug: 'generator-em-outlet', chapter: 6, chapterTitle: CH6,
      title: { vi: '21. Máy phát điện dự phòng 發電機 & Ổ cắm khẩn cấp 緊急電源插座', zh: '21. 緊急發電機連動與緊急電源插座故障監視', en: '21. Emergency Generator & Emergency Power Outlet' },
      modules: ['4090-9118 IO', '2× 4090-9001 IM', 'SC1 22mm²'],
      sourceRef: 'TT-2506068 #13 (p.15) & #19 (p.21)',
      cableCode: 'SC1', eolValue: 6800, sceneType: 'generator',
      summary: {
        vi: 'Liên động khởi động Máy phát điện (4090-9118: 6-7 啟動點, 1-2 運轉監視) + giám sát lỗi máy phát (IM #1) và giám sát CB tủ Ổ cắm khẩn cấp SC1 22mm² FR (IM #2).',
        zh: '4090-9118 控制與監視緊急發電機啟動/運轉，搭配 2 顆 4090-9001 分別監視發電機故障與緊急電源插座異常。',
        en: 'Command & monitor Emergency Generator (IO + IM #1) and supervise Emergency Power Outlet breaker fault (IM #2).'
      },
      defaults: { idnetOn: true, power24On: true, genStart: false, genRun: false, genFault: false, outletFault: false },
      controls: [
        { key: 'genStart', type: 'toggle', label: { vi: 'Lệnh gọi Máy phát điện (IO 6-7)', zh: '發電機啟動指令 (IO 6-7)', en: 'Generator Start (IO 6-7)' }, isAlarm: true },
        { key: 'genRun', type: 'toggle', label: { vi: 'Xác nhận Máy phát đang chạy (IO 1-2)', zh: '發電機運轉監視 (IO 1-2)', en: 'Generator Running (IO 1-2)' } },
        { key: 'genFault', type: 'toggle', label: { vi: 'Lỗi Máy phát điện (IM #1 3-4)', zh: '發電機故障監視 (IM #1)', en: 'Generator Fault (IM #1)' } },
        { key: 'outletFault', type: 'toggle', label: { vi: 'Lỗi Ổ cắm khẩn cấp SC1 (IM #2 3-4)', zh: '緊急電源插座故障 (IM #2)', en: 'Emergency Outlet Fault (IM #2)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'IO:6-7', to: 'GEN:START', code: 'L', label: 'IO (6-7) -> 啟動點 Máy phát' },
        { id: 'w2', from: 'IO:1-2', to: 'GEN:RUN', code: 'L', label: 'IO (1-2) -> 運轉監視 + 6.8kΩ' },
        { id: 'w3', from: 'IM1:3-4', to: 'GEN:FAULT', code: 'L', label: 'IM#1 (3-4) -> Lỗi MPĐ + 6.8kΩ' },
        { id: 'w4', from: 'IM2:3-4', to: 'OUTLET:FAULT', code: 'L', label: 'IM#2 (3-4) -> Lỗi Ổ cắm + 6.8kΩ' }
      ],
      specs: [
        'Cáp trục Ổ cắm khẩn cấp SC1: 22.0mm² × 2C + 8.0mm² tiếp địa FR 840°C (0.849 Ω/km)'
      ],
      sequence: [
        'Khi có cháy hoặc mất lưới, 4090-9118 đóng 6-7 gọi máy phát chạy và xác nhận trạng thái qua 1-2.',
        'Tủ 4100ES giám sát đồng thời lỗi máy phát và lỗi nguồn ổ cắm khẩn cấp 24/7.'
      ],
      notes: [
        'Tất cả 3 mạch giám sát đều dùng trở 6.8kΩ đặt tại tủ máy phát và tủ ổ cắm.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Gọi Máy phát điện chạy và xác nhận trạng thái Run', zh: '啟動發電機並確認運轉回報', en: 'Start generator and confirm Run feedback' }, check: function (s) { return s.genStart && s.genRun; } },
        { id: 'g2', text: { vi: 'Thử nghiệm lỗi Ổ cắm khẩn cấp (IM #2)', zh: '模擬緊急電源插座故障 (IM #2)', en: 'Simulate Emergency Outlet fault' }, check: function (s) { return s.outletFault; } },
        { id: 'g3', text: { vi: 'Thử nghiệm lỗi Máy phát điện (IM #1)', zh: '模擬發電機故障 (IM #1)', en: 'Simulate Generator fault' }, check: function (s) { return s.genFault; } }
      ]
    },
    {
      id: 22, slug: 'em-exit-radio', chapter: 6, chapterTitle: CH6,
      title: { vi: '22. Đèn Khẩn cấp SH-52E, Đèn EXIT BH & Vô tuyến PCCC LS', zh: '22. 緊急照明燈、避難標示燈 (BH) 與消防無線電輔助設備', en: '22. Emergency Light SH-52E, BH Exit Sign & Fire Radio' },
      modules: ['SH-52E', 'SH-201CSH', 'LS Radio'],
      sourceRef: 'DS-24008-4 · DS-24009-3 · Bảng cáp EM',
      cableCode: 'EM', eolValue: 0, sceneType: 'em_exit',
      summary: {
        vi: 'Mô phỏng mạch cấp nguồn AC cho Đèn khẩn cấp SH-52E và Đèn EXIT SH-201CSH bằng cáp PVC 5.5mm² + dây tiếp địa 2.0mm² (EM), kèm bộ khuếch đại Vô tuyến PCCC (LS). Thử ngắt điện lưới AC để đèn tự chuyển sang ắc quy dự phòng.',
        zh: '模擬緊急照明燈與避難標示燈 (EM 5.5mm² PVC + 2.0mm² 接地) 及消防無線電通訊輔助設備。切斷 AC 市電測試蓄電池自動點亮。',
        en: 'Simulate AC feed (EM 5.5mm² + 2.0mm² PE) to SH-52E Emergency Light, SH-201CSH Exit Sign & LS Fire Radio Repeater. Cut AC to test battery backup.'
      },
      defaults: { idnetOn: true, power24On: true, acMainsOn: true, peGroundOn: true, radioActive: true },
      controls: [
        { key: 'acMainsOn', type: 'toggle', label: { vi: 'Nguồn lưới AC (Cáp EM 5.5mm² × 2C)', zh: 'AC 市電供電 (EM 5.5mm²)', en: 'AC Mains Supply (EM 5.5mm²)' } },
        { key: 'peGroundOn', type: 'toggle', label: { vi: 'Dây tiếp địa an toàn (2.0mm² Xanh/Vàng)', zh: '接地線 (2.0mm² 綠黃線)', en: 'Safety Earth PE (2.0mm² G/Y)' } },
        { key: 'radioActive', type: 'toggle', label: { vi: 'Trạm lặp Vô tuyến PCCC tầng hầm (LS)', zh: '消防無線電通訊輔助設備 (LS)', en: 'Fire Radio Repeater (LS)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'DB:AC_L', to: 'EM:L', code: 'EM', label: 'EM 5.5mm² (+) -> Đèn KC & EXIT' },
        { id: 'w2', from: 'DB:AC_N', to: 'EM:N', code: 'EM', label: 'EM 5.5mm² (-) -> Đèn KC & EXIT' },
        { id: 'w3', from: 'DB:PE', to: 'EM:PE', code: 'EM', label: 'PE 2.0mm² (G/Y) -> Vỏ đèn' }
      ],
      specs: [
        'Cáp EM (Bảng size cáp): 5.5mm² × 2C PVC (+ Đỏ / - Trắng) + 2.0mm² × 1C Xanh/Vàng tiếp địa',
        'Đèn SH-52E / SH-201CSH: Đèn EXIT luôn sáng; Đèn khẩn cấp bật sáng LED công suất cao khi mất AC'
      ],
      sequence: [
        'Có điện AC: Mạch sạc nạp pin cho đèn khẩn cấp & EXIT, đèn EXIT sáng định hướng.',
        'Mất điện AC (sự cố cháy): Rơ-le nội bộ tự chuyển sang pin dự phòng, bật sáng đèn khẩn cấp SH-52E.'
      ],
      notes: [
        'Theo ý kiến thẩm duyệt DS-24008-4, bắt buộc phải thể hiện rõ dây tiếp địa vỏ đèn 2.0mm² xanh/vàng.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Đảm bảo cấp đủ nguồn AC và dây tiếp địa PE 2.0mm²', zh: '確認 AC 市電與 2.0mm² 接地線皆已連接', en: 'Connect AC mains and 2.0mm² PE ground' }, check: function (s) { return s.acMainsOn && s.peGroundOn; } },
        { id: 'g2', text: { vi: 'Ngắt điện lưới AC để kiểm tra Đèn khẩn cấp tự động bật sáng bằng pin', zh: '切斷 AC 市電測試緊急照明燈電池自動點亮', en: 'Cut AC mains to verify battery backup lighting' }, check: function (s) { return !s.acMainsOn && s.peGroundOn; } },
        { id: 'g3', text: { vi: 'Bật lại điện lưới AC và trạm Vô tuyến PCCC LS', zh: '恢復 AC 市電並開啟無線電輔助設備', en: 'Restore AC mains and LS Fire Radio' }, check: function (s) { return s.acMainsOn && s.radioActive; } }
      ]
    }
  ];

  root.FAWired.LESSONS = root.FAWired.LESSONS.concat(L11_22);
})(window);
