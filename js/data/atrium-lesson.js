(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Bài gộp 16 và 17 theo trả lời của anh KHANH: FACP → tủ trung tâm thông tầng (CP) → tủ hiện trường (LP) → hộp module (TB1–18) → thiết bị.
  // Nguồn: TT-2506068 sơ đồ 5 (FACP ↔ CP), 放水型系統配線架構圖 1010906 (CP ↔ LP ↔ TB1–18), catalogue NCC trong folder 17. Vùng mẫu: C1, 4F-1, tủ 1L.
  // CP: tủ trung tâm 4100ES thứ hai. TBA, TBB: hàng cọc TB1–8 và TB9–18 của hộp module.
  var wire = Kit.wireList({ bus: 'link', link: 'link', supply: 'link', mmPower: 'link', smoke: 'link', start: 'cp', cpFault: 'cp', cpRun: 'cp', eolFault: 'cp', eolRun: 'cp',
    sb1: 'sb', sb2: 'sb', sa: 'sb', sb3: 'sb', sb4: 'sb', box: 'sb', scn: 'power', scm: 'power', mmFeed: 'power', srpFeed: 'power',
    hornIn: 'horn', hornFeed: 'horn', hornCom: 'horn', horn: 'horn', fdIn: 'flame', fd1: 'flame', fd2: 'flame', eolFd: 'flame',
    solIn: 'valve', solNc: 'valve', solRet: 'valve', sol: 'valve', coil: 'valve', psIn: 'press', ps: 'press', eolPs: 'press', pump: 'pump' });
  function pair(a1, a2, b1, b2, code, branch) { wire(a1, b1, code, branch, 0); wire(a2, b2, code, branch, 1); }
  function inner(a1, a2, b1, b2, code, branch) { wire.free(a1, b1, code, branch, 0); wire.free(a2, b2, code, branch, 1); }
  // FACP và 4 điểm liên lạc với tủ trung tâm thông tầng
  wire.loop();
  pair('FACP:P+', 'FACP:P-', 'DOM:P+', 'DOM:P-', 'P', 'supply'); pair('DOM:P+', 'DOM:P-', 'MM1:1', 'MM1:2', 'P', 'mmPower');
  pair('DOM:LA+', 'DOM:LA-', 'IO1:3', 'IO1:4', 'L', 'link'); pair('IO1:3', 'IO1:4', 'MM1:3', 'MM1:4', 'L', 'link');
  pair('MM1:3', 'MM1:4', 'SD:IN+', 'SD:IN-', 'L', 'smoke'); pair('SD:OUT+', 'SD:OUT-', 'DOM:LB+', 'DOM:LB-', 'L', 'smoke');
  pair('IO1:6', 'IO1:7', 'CP:ST1', 'CP:ST2', 'L1', 'start');
  pair('IO1:1', 'IO1:2', 'CP:FT1', 'CP:FT2', 'L1', 'cpFault'); inner('CP:FT1', 'CP:FT2', 'EOL1:A', 'EOL1:B', 'L1', 'eolFault');
  pair('MM1:7', 'MM1:8', 'CP:RN1', 'CP:RN2', 'L1', 'cpRun'); inner('CP:RN1', 'CP:RN2', 'EOL2:A', 'EOL2:B', 'L1', 'eolRun');
  // Tủ trung tâm ↔ tủ hiện trường ↔ hộp module
  pair('CP:SB1+', 'CP:SB1-', 'LP:SB1+', 'LP:SB1-', 'SB', 'sb1'); pair('LP:SB2+', 'LP:SB2-', 'CP:SB2+', 'CP:SB2-', 'SB', 'sb2'); pair('CP:SA+', 'CP:SA-', 'LP:SA+', 'LP:SA-', 'SA', 'sa');
  pair('LP:SB3+', 'LP:SB3-', 'TBA:TB1', 'TBA:TB2', 'SB', 'sb3'); pair('TBA:TB3', 'TBA:TB4', 'LP:SB4+', 'LP:SB4-', 'SB', 'sb4');
  pair('LP:SCN+', 'LP:SCN-', 'TBA:TB5', 'TBA:TB6', 'SCN', 'scn'); pair('LP:SCM+', 'LP:SCM-', 'TBA:TB7', 'TBA:TB8', 'SCM', 'scm');
  pair('CP:PMP1', 'CP:PMP2', 'PUMP:RUN1', 'PUMP:RUN2', 'E-PUMP', 'pump');
  // Trong hộp module
  inner('TBA:TB1', 'TBA:TB2', 'MM2:3', 'MM2:4', 'SB', 'box'); inner('MM2:3', 'MM2:4', 'IO2:3', 'IO2:4', 'SB', 'box'); inner('IO2:3', 'IO2:4', 'RM2:3', 'RM2:4', 'SB', 'box');
  inner('RM2:3', 'RM2:4', 'SRP:IDNet+', 'SRP:IDNet-', 'SB', 'box'); inner('SRP:IDNet+', 'SRP:IDNet-', 'TBA:TB3', 'TBA:TB4', 'SB', 'box');
  inner('TBA:TB7', 'TBA:TB8', 'MM2:1', 'MM2:2', 'SCM', 'mmFeed'); inner('TBA:TB5', 'TBA:TB6', 'SRP:NAC IN+', 'SRP:NAC IN-', 'SCN', 'srpFeed');
  wire.free('SRP:NAC IN+', 'IO2:6', 'SCN', 'hornIn', 0); wire.free('IO2:7', 'TBB:TB9', 'SDH', 'hornFeed', 0); wire.free('SRP:NAC IN-', 'TBB:TB10', 'SCN', 'hornCom', 1);
  inner('MM2:7', 'MM2:8', 'TBB:TB11', 'TBB:TB12', 'SDD', 'fdIn');
  wire.free('SRP:NAC OUT+', 'RM2:5', 'SDR', 'solIn', 0); wire.free('RM2:6', 'TBB:TB15', 'SDR', 'solNc', 0); wire.free('SRP:NAC OUT-', 'TBB:TB16', 'SDR', 'solRet', 1);
  inner('IO2:1', 'IO2:2', 'TBB:TB17', 'TBB:TB18', 'SDP', 'psIn');
  // Thiết bị hiện trường
  pair('TBB:TB9', 'TBB:TB10', 'HORN:+', 'HORN:-', 'SDH', 'horn');
  pair('TBB:TB11', 'TBB:TB12', 'FD1:L', 'FD1:C', 'SDD', 'fd1'); pair('FD1:L', 'FD1:C', 'FD2:L', 'FD2:C', 'SDD', 'fd2'); inner('FD2:L', 'FD2:C', 'EOL3:A', 'EOL3:B', 'SDD', 'eolFd');
  pair('TBB:TB15', 'TBB:TB16', 'COIL:IN+', 'COIL:IN-', 'SDR', 'sol'); inner('COIL:OUT+', 'COIL:OUT-', 'SOL:+', 'SOL:-', 'SDR', 'coil');
  pair('TBB:TB17', 'TBB:TB18', 'PSW:C', 'PSW:NO', 'SDP', 'ps'); inner('PSW:C', 'PSW:NO', 'EOL4:A', 'EOL4:B', 'SDP', 'eolPs');

  FA.atriumLesson = function (chapter) {
    return {
      id: 16, numberLabel: '16–17', chapter: 5, chapterTitle: chapter, slug: 'atrium-panel-link', sceneType: 'atrium_system', kit: true, cableCode: 'SB', eolValue: 0,
      title: tr('16–17. Hệ xả nước thông tầng 放水型: từ FACP đến van xả', '16–17. 放水型撒水設備：由火警總機至一齊開放閥', '16–17. Atrium Water Discharge 放水型: from the FACP to the Deluge Valve'),
      modules: ['4100ES × 2', '4009-9201', '4090-9118 IO × 2', '4090-9101 MM × 2', '4090-9002 RM', '4090-9005 SRP', 'NITTAN PR2B-P-009', 'Protector H3'],
      devices: ['atrium-central-panel', 'atrium-local-panel', '4090-9005', '4098-9714', 'nittan-flame', 'parker-7321b', 'potter-ps10', 'deluge-zone', 'horn-strobe', '4081-eols', 'pbl-domino'],
      sourceRef: 'TT-2506068 #5 · 1010906 · 放水型資料 (C1 · 4F-1 · 1L)',
      summary: tr('Tủ báo cháy trung tâm nối với tủ trung tâm 放水型, rồi xuống tủ điều khiển hiện trường, hộp module TB1–18 và các thiết bị ở sảnh thông tầng. Nước chỉ tự xả khi có cả khói lẫn lửa, sau khi còi báo và đếm ngược 30 giây.',
        '火警總機連接放水型中央控制盤，再至現場操作盤、放水模組箱 TB1–18 與挑空區設備。須煙霧與火焰雙重確認，經警報與 30 秒倒數後才自動放水。',
        'The fire alarm panel links to the 放水型 central panel, then to the local control panel, the TB1–18 module box and the atrium devices. Water discharges automatically only with both smoke and flame, after a warning horn and a 30-second countdown.'),
      defaults: { idnetOn: true, power24On: true, flame: false, smoke: false, opMode: 'auto', ctrlRight: 'central', centralKey: false, localKey: false, stopKey: false, valveHand: false,
        atFlame: false, atSmoke: false, atManual: false, atCount: 30, atOpen: false, atStopped: false, panelLatched: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', faultSeen: false },
      resetState: { atFlame: false, atSmoke: false, atManual: false, atCount: 30, atOpen: false, atStopped: false },
      controls: [
        toggle('smoke', 'Khói tới đầu báo 4098-9714 trên vòng FACP', '煙霧到達火警迴路 4098-9714', 'Smoke at the 4098-9714 on the FACP loop'),
        toggle('flame', 'Lửa trong sảnh, đầu báo lửa NITTAN thấy', '挑空區火焰，NITTAN 火焰探測器動作', 'Flames in the atrium seen by the NITTAN detectors'),
        toggle('coversOpen', 'Mở cửa toàn bộ tủ và hộp thiết bị xem cọc', '開啟所有盤體與設備箱門查看端子', 'Open all cabinet and device doors to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['link', 'Vòng IDNet và nguồn P', '火警總機 IDNet 迴路與 P 電源', 'FACP IDNet loop and P supply'],
          ['cp', 'FACP ↔ tủ trung tâm', '火警總機 ↔ 中央控制盤', 'FACP ↔ central panel'],
          ['sb', 'Vòng SB/SA đến hộp module', 'SB/SA 迴路至模組箱', 'SB/SA loop to the module box'], ['power', 'Nguồn SCN, SCM', 'SCN、SCM 電源', 'SCN and SCM supplies'],
          ['flame', 'Đầu báo lửa (SDD, TB11–12)', '火焰探測器 (SDD，TB11–12)', 'Flame detectors (SDD, TB11–12)'], ['horn', 'Còi đèn (SDH, TB9–10)', '聲光警報 (SDH，TB9–10)', 'Horn strobe (SDH, TB9–10)'],
          ['valve', 'Van điện từ (SDR, TB15–16)', '電磁閥 (SDR，TB15–16)', 'Solenoid (SDR, TB15–16)'], ['press', 'Công tắc áp lực (SDP, TB17–18)', '壓力開關 (SDP，TB17–18)', 'Pressure switch (SDP, TB17–18)'],
          ['pump', 'Lệnh chạy bơm', '泵浦啟動', 'Pump start']]),
        toggle('stopKey', 'Phím 放水停止 (dừng xả)', '放水停止鍵', '放水停止 key (stop discharge)'),
        Kit.select('opMode', tr('Khóa Tự động / Tay', '自動 / 手動切換', 'Auto / Manual switch'), [['auto', 'Tự động 自動', '自動', 'Auto 自動'], ['manual', 'Tay 手動', '手動', 'Manual 手動']]),
        Kit.select('ctrlRight', tr('Quyền điều khiển 操作權', '操作權', 'Control right 操作權'), [['central', 'Tủ trung tâm 中央', '中央', 'Central panel 中央'], ['local', 'Tủ hiện trường 現場', '現場', 'Local panel 現場']]),
        toggle('centralKey', 'Phím xả vùng 1L tại tủ trung tâm', '中央控制盤 1L 放水鍵', 'Zone 1L discharge key at the central panel'),
        toggle('localKey', 'Phím xả vùng 1L tại tủ hiện trường', '現場操作盤 1L 放水鍵', 'Zone 1L discharge key at the local panel'),
        toggle('valveHand', 'Mở van bằng tay tại van xả', '現場手動開啟一齊開放閥', 'Open the deluge valve by hand'),
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['sb', 'Đứt một phía vòng SB', 'SB 迴路單側斷線', 'SB loop cut on one side'],
          ['flame', 'Đứt dây đầu báo lửa', '火焰探測器斷線', 'Broken flame detector wire'],
          ['sol', 'Đứt dây van điện từ', '電磁閥斷線', 'Broken solenoid wire'],
          ['run', 'Đứt dây 運轉監視 về MM1', '「運轉監視」至 MM1 斷線', 'Broken 運轉監視 wire to MM1']]),
        toggle('idnetOn', 'Vòng IDNet của FACP', '火警總機 IDNet 迴路', 'FACP IDNet loop'),
        Kit.resetControl
      ],
      terminalPairs: wire.list,
      specs: [
        'Hai tủ 4100ES đặt cạnh nhau ở 防災中心: bên trái là 火警受信總機, bên phải là 放水型中央控制盤 có 23 phím và đèn vùng. Vùng mẫu của bài là C1, 4F-1, tủ hiện trường 1L.',
        'FACP ↔ tủ trung tâm: IO1 6–7 → 啟動點; IO1 1–2 ← 故障 với trở 6,8 kΩ; MM1 4090-9101 7–8 ← 運轉監視 với trở 3,3 kΩ, nguồn MM1 ở 1/2 lấy Line P 24 VDC.',
        'Tủ trung tâm ↔ tủ hiện trường 4009-9201 (360 × 660 × 180 mm): cáp SB/SA 1,25 mm² × 2C có lưới chống nhiễu, vòng Class A, dài tối đa 750 m. Nguồn SCN và SCM 2,0 mm² × 2C FR, dài tối đa 100 m.',
        'Hộp module: TB1–2 SB vào, TB3–4 SB về, TB5–6 SCN, TB7–8 SCM, TB9–10 còi đèn SDH, TB11–12 đầu báo lửa SDD, TB13–14 nguồn cho đầu báo 4 dây (để trống), TB15–16 van điện từ SDR, TB17–18 công tắc áp lực SDP.',
        'Bên trong hộp: 4090-9101 (lửa), 4090-9118 (còi và áp lực), 4090-9005 SRP (kích van), 4090-9002 (tiếp điểm NC 5–6 cắt van khi bấm 放水停止).',
        'Thiết bị vùng 1L: 2 đầu báo lửa NITTAN PR2B-P-009, van điện từ Parker 7321B 24 VDC 16 W, công tắc áp lực Potter PS10, van xả Protector H3, đầu phun PROW090 × 4 và PROJ100 × 1.'
      ], sequence: [
        'Có khói ở sảnh: đầu báo 4098-9714 báo ALARM về FACP. IO1 đóng 6–7 báo 啟動點 sang tủ trung tâm. Đây là điều kiện 1, nước chưa xả.',
        'Đầu báo lửa NITTAN thấy lửa: 4090-9101 trong hộp module báo về tủ trung tâm qua vòng SB. Đây là điều kiện 2, còi đèn vùng 1L kêu.',
        'Đủ cả hai điều kiện và khóa ở Tự động: tủ đếm ngược 30 giây để mọi người rời sảnh. Bấm 放水停止 thì hủy xả.',
        'Hết đếm ngược: SRP 4090-9005 cấp 24 VDC qua RM 5–6 ra TB15–16, van điện từ Parker mở, van Protector H3 mở, nước ra các đầu phun hở.',
        'Áp lực nước đóng công tắc PS10, tín hiệu về TB17–18. Tủ trung tâm chạy bơm và đóng tiếp điểm 運轉監視, MM1 báo về FACP là nước đã xả.',
        'Xả tay: chọn quyền điều khiển 中央 hoặc 現場, rồi bấm phím vùng 1L tại đúng tủ đang giữ quyền. Tủ không giữ quyền thì phím bị khóa. Mất điện vẫn mở được van bằng tay tại chỗ.',
        'Dập tắt xong: bấm 放水停止, đóng van bằng tay, xả nước đọng trong ống, rồi Reset tủ trung tâm trước và FACP sau.',
        'Lỗi: đứt dây đầu báo lửa, van điện từ, công tắc áp lực hoặc vòng SB thì tủ trung tâm báo lỗi và đóng 故障, IO1 báo TROUBLE về FACP.'
      ], notes: [
        'Đầu phun là loại hở, không có bầu thủy tinh. Van mở là nước ra ở tất cả đầu phun của vùng.',
        'Bản 1010906 ghi dây SDR 1,6 mm², còn C1-F9-36 ghi 2,0 mm². Bài lấy 2,0 mm² theo bảng cáp 3.Cable.dwg.',
        'Đường điện thoại SAT 1,2 mm² × 8C giữa hai tủ có trên bản vẽ trục nhưng không vẽ trong bài, vì hồ sơ không ghi số cọc.'
      ],
      goals: [
        { id: 'b16-auto', text: tr('Cho cả khói và lửa, chờ đếm ngược xong: van mở, nước xả, MM1 báo 運轉監視 về FACP', '煙霧與火焰同時成立並倒數完畢：閥開啟放水，MM1 回報運轉監視', 'Give both smoke and flame and wait for the countdown: the valve opens, water flows and MM1 reports 運轉監視 to the FACP'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.auto && sim.kit.water && sim.kit.run); } },
        { id: 'b16-manual', text: tr('Chuyển quyền điều khiển rồi xả tay bằng phím vùng 1L tại tủ hiện trường', '移轉操作權後於現場操作盤按 1L 放水鍵', 'Transfer the control right, then discharge with the zone 1L key at the local panel'),
          check: function (s, sim) { return !!(sim.kit && s.ctrlRight === 'local' && s.localKey && sim.kit.water); } },
        { id: 'b16-fault', text: tr('Thử một lỗi để FACP báo TROUBLE, rồi trả về bình thường và Reset', '模擬故障使總機顯示 TROUBLE，再恢復並復歸', 'Try a fault so the FACP shows TROUBLE, then clear it and Reset'),
          check: function (s, sim) { return !!(s.faultSeen && sim.sysState === 'NORMAL'); } }
      ]
    };
  };
})(window);
