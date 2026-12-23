(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: TT-2506068, sơ đồ 發電機 (IO + IM#1) và 緊急電源插座 (IM#2); cáp ổ cắm SC1 theo 3.Cable.dwg.
  var wire = Kit.wireList({ bus: 'bus', link: 'bus', start: 'start', run: 'run', fault: 'fault', outFault: 'fault', eolRun: 'run', eolFault: 'fault', eolOut: 'fault', mains: 'mains' });
  wire.loop();
  function dev(a, b, from) { wire(from[0], a, 'L', from[2] || 'link', 0); wire(from[1], b, 'L', from[2] || 'link', 1); }
  dev('IO:3', 'IO:4', ['DOM:LA+', 'DOM:LA-']); dev('IM1:1', 'IM1:2', ['IO:3', 'IO:4']); dev('IM2:1', 'IM2:2', ['IM1:1', 'IM1:2']);
  wire('IM2:1', 'DOM:LB+', 'L', 'link', 0); wire('IM2:2', 'DOM:LB-', 'L', 'link', 1);
  wire('IO:6', 'GEN:ST1', 'L1', 'start', 0); wire('IO:7', 'GEN:ST2', 'L1', 'start', 1);
  wire('IO:1', 'GEN:RN1', 'L1', 'run', 0); wire('IO:2', 'GEN:RN2', 'L1', 'run', 1);
  wire.free('GEN:RN1', 'EOL1:A', 'L1', 'eolRun', 0); wire.free('GEN:RN2', 'EOL1:B', 'L1', 'eolRun', 1);
  wire('IM1:4', 'GEN:FT1', 'L1', 'fault', 0); wire('IM1:3', 'GEN:FT2', 'L1', 'fault', 1);
  wire.free('GEN:FT1', 'EOL2:A', 'L1', 'eolFault', 0); wire.free('GEN:FT2', 'EOL2:B', 'L1', 'eolFault', 1);
  wire('IM2:4', 'OUTLET:FT1', 'L1', 'outFault', 0); wire('IM2:3', 'OUTLET:FT2', 'L1', 'outFault', 1);
  wire.free('OUTLET:FT1', 'EOL3:A', 'L1', 'eolOut', 0); wire.free('OUTLET:FT2', 'EOL3:B', 'L1', 'eolOut', 1);
  wire('GEN:L', 'OUTLET:L', 'SC1', 'mains', 0); wire('GEN:N', 'OUTLET:N', 'SC1', 'mains', 1); wire('GEN:PE', 'OUTLET:PE', 'SC1-PE', 'mains', 0);

  FA.generatorLesson = function (chapter) {
    return {
      id: 21, chapter: 6, chapterTitle: chapter, slug: 'generator-em-outlet', sceneType: 'generator_link', kit: true, cableCode: 'L1', eolValue: 0,
      title: tr('21. Máy phát điện 發電機 và ổ cắm khẩn cấp 緊急電源插座', '21. 發電機與緊急電源插座', '21. Generator 發電機 & Emergency Outlet 緊急電源插座'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', '4090-9001 IM × 2', '發電機盤', '緊急電源插座'], devices: ['generator-panel', 'emergency-outlet', '4081-eols', 'pbl-domino'],
      sourceRef: 'TT-2506068 · 發電機 / 緊急電源插座 · 3.Cable.dwg (SC1)',
      summary: tr('Khi có cháy, IO 4090-9118 đóng 6–7 để khởi động máy phát và nhận lại tín hiệu đang chạy ở 1–2. Hai IM 4090-9001 giám sát lỗi máy phát và lỗi ổ cắm khẩn cấp, là ổ cắm cấp điện cho dụng cụ của lính cứu hỏa.',
        '火警時 IO 4090-9118 閉合 6–7 啟動發電機，並由 1–2 接收運轉監視。兩只 IM 4090-9001 監視發電機故障與緊急電源插座故障；該插座供消防人員器具使用。',
        'On a fire alarm the IO 4090-9118 closes 6–7 to start the generator and gets the running signal back on 1–2. Two IM 4090-9001 supervise generator faults and faults of the emergency outlet that powers the firefighters\' tools.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, mainsLost: false, panelLatched: false, crank: 0, coversOpen: false, kitTrace: 'all', kitFault: 'none', ranOnce: false },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('mainsLost', 'Mất điện lưới', '市電中斷', 'Mains power lost'),
        toggle('coversOpen', 'Mở nắp tủ xem cọc', '開啟盤體端子蓋', 'Open terminal covers'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'IDNet qua IO, IM#1, IM#2', 'IDNet 經 IO、IM#1、IM#2', 'IDNet through IO, IM#1, IM#2'],
          ['start', 'IO 6–7 đến 啟動點', 'IO 6–7 至啟動點', 'IO 6–7 to 啟動點'], ['run', '運轉監視 về IO 1–2', '運轉監視至 IO 1–2', '運轉監視 to IO 1–2'],
          ['fault', 'Hai tín hiệu lỗi về IM', '兩組故障至 IM', 'Both fault signals to the IMs'], ['mains', 'Cáp nguồn SC1 đến ổ cắm', 'SC1 電源至插座', 'SC1 feeder to the outlet']]),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl,
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['gen', 'Máy phát không nổ máy', '發電機啟動失敗', 'Generator fails to start'],
          ['outlet', 'Aptomat ổ cắm khẩn cấp nhảy', '緊急電源插座斷路器跳脫', 'Emergency outlet breaker trips'],
          ['cut', 'Đứt dây 運轉監視', '運轉監視斷線', 'Broken 運轉監視 wire']])
      ],
      terminalPairs: wire.list,
      specs: [
        'IO 4090-9118: 3/4 IDNet; 6–7 đóng tiếp điểm khô sang 啟動點 của tủ máy phát; 1–2 nhận 運轉監視 với trở 6,8 kΩ.',
        'IM#1 4090-9001: 1/2 IDNet, 4–3 nhận 故障監視 của máy phát, trở 6,8 kΩ đặt tại tủ máy phát.',
        'IM#2 4090-9001: 1/2 IDNet, 4–3 nhận 電源插座故障 của ổ cắm khẩn cấp, trở 6,8 kΩ đặt tại hộp ổ cắm.',
        'Ổ cắm khẩn cấp: AC 110 V, 15 A, có tiếp địa, hộp có đèn đỏ phía trên. Cáp trục SC1 22 mm² × 2C và tiếp địa 8 mm².',
        'Hồ sơ không có tài liệu tủ máy phát nên không có số cọc. ST, RN, FT trong bài là tên chức năng ghi trên bản vẽ.'
      ], sequence: [
        'Chờ: có điện lưới, máy phát dừng ở chế độ tự động, ba đường giám sát đo 6,8 kΩ.',
        'Có cháy: FACP chốt ALARM và ra lệnh cho IO đóng 6–7, tủ máy phát nhận lệnh 啟動點 và đề máy.',
        'Máy nổ và ổn định điện áp: tiếp điểm 運轉監視 đóng, IO 1–2 báo về FACP là máy phát đang chạy.',
        'Mất điện lưới: bộ chuyển nguồn đưa điện máy phát ra ổ cắm khẩn cấp (và bơm, quạt hút khói, thang cứu hỏa). Lính cứu hỏa cắm dụng cụ vào ổ cắm ở mỗi tầng.',
        'Máy phát không nổ hoặc aptomat ổ cắm nhảy: IM#1 hoặc IM#2 báo lỗi về FACP để cử người xử lý ngay.',
        'Hết cháy và có điện lưới: Reset tại FACP, 6–7 hở, máy phát chạy không tải làm nguội rồi dừng.'
      ], notes: [
        'Bản thân máy phát cũng tự nổ khi mất điện lưới, không cần chờ lệnh báo cháy. Lệnh từ FACP để máy chạy sẵn trước khi mất điện.',
        'Không đưa điện từ FACP sang tủ máy phát qua IO 6–7: đây là tiếp điểm khô, tủ máy phát tự cấp điện điều khiển.'
      ],
      goals: [
        { id: 'b21-run', text: tr('Báo cháy: máy phát nổ máy và FACP nhận 運轉監視', '火警：發電機啟動且總機收到運轉監視', 'Fire alarm: the generator starts and the FACP receives 運轉監視'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.latched && sim.kit.runReported); } },
        { id: 'b21-fault', text: tr('Thử aptomat ổ cắm nhảy: IM#2 báo lỗi về FACP', '模擬插座斷路器跳脫：IM#2 回報故障', 'Trip the outlet breaker: IM#2 reports the fault'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.points.out.state === 'closed'); } },
        { id: 'b21-reset', text: tr('Có điện lưới, hết cháy, Reset tại FACP để máy phát dừng', '市電恢復、火警解除後於總機復歸，發電機停止', 'With mains back and the fire out, reset at the FACP so the generator stops'),
          check: function (s, sim) { return !!(s.ranOnce && sim.kit && !sim.kit.latched && !sim.kit.running && !s.mainsLost && s.kitFault === 'none'); } }
      ]
    };
  };
})(window);
