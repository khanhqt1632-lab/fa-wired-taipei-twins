(function (root) {
  'use strict';
  var FA = root.FAWired;
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }
  function option(value, vi, zh, en) { return { value: value, label: tr(vi, zh, en) }; }

  // Nguồn: 7. FAN.dwg (室內排煙機 / 緊急排煙機與監視/監視控制模組配線圖), hai bộ giống nhau trên một vòng IDNet.
  // Chân đấu và kịch bản theo 8. REPORT/CAU_HOI_BAI_13_FAN.md đã trả lời (10/12/2026):
  // FAN1 = quạt hút khói 排煙機, FAN2 = quạt cấp khí bù 補風機; bỏ EPS; EOL 6,8 kΩ trong tủ quạt;
  // một lệnh cháy đóng IO 6–7 của cả hai tủ cùng lúc, giữ đến khi reset tại FACP.
  var wires = [];
  var traceGroups = { bus: 'bus' };
  [1, 2].forEach(function (k) {
    traceGroups['start' + k] = 'start';
    traceGroups['run' + k] = 'run'; traceGroups['eolRun' + k] = 'run';
    traceGroups['fault' + k] = 'fault'; traceGroups['eolFault' + k] = 'fault';
  });
  function wire(from, to, code, branch, pole) {
    wires.push({ id: from + '>' + to, from: from, to: to, code: code, cableSpecified: code !== 'L1', branch: branch,
      traceGroup: traceGroups[branch], pole: pole, label: from + ' → ' + to });
  }
  // Vòng IDNet: FACP LA → domino → IO1 → IM1 → IO2 → IM2 → domino → FACP LB.
  ['+', '-'].forEach(function (sign, i) {
    wire('FACP:IDNet LA' + sign, 'DOM:LA' + sign, 'L', 'bus', i);
    wire('DOM:LA' + sign, 'IO1:' + (3 + i), 'L', 'bus', i);
    wire('IO1:' + (3 + i), 'IM1:' + (1 + i), 'L', 'bus', i);
    wire('IM1:' + (1 + i), 'IO2:' + (3 + i), 'L', 'bus', i);
    wire('IO2:' + (3 + i), 'IM2:' + (1 + i), 'L', 'bus', i);
    wire('IM2:' + (1 + i), 'DOM:LB' + sign, 'L', 'bus', i);
    wire('DOM:LB' + sign, 'FACP:IDNet LB' + sign, 'L', 'bus', i);
  });
  // Mỗi tủ quạt: IO 6–7 → 啟動點, IO 1/2 → 運轉監視, IM 4/3 → 故障監視. EOL 6,8 kΩ trên hàng cọc trong tủ.
  [1, 2].forEach(function (k) {
    var fan = 'FAN' + k;
    ['1', '2'].forEach(function (n, i) {
      var ab = i ? 'B' : 'A';
      wire('IO' + k + ':' + (6 + i), fan + ':START' + n, 'L1', 'start' + k, i);
      wire('IO' + k + ':' + (1 + i), fan + ':RUN' + n, 'L1', 'run' + k, i);
      wire(fan + ':RUN' + n, 'EOLR' + k + ':' + ab, 'L1', 'eolRun' + k, i);
      wire('IM' + k + ':' + (4 - i), fan + ':FLT' + n, 'L1', 'fault' + k, i);
      wire(fan + ':FLT' + n, 'EOLF' + k + ':' + ab, 'L1', 'eolFault' + k, i);
    });
  });

  function modeSelect(key, vi, zh, en) {
    return { key: key, type: 'select', label: tr(vi, zh, en), options: [
      option('auto', 'Tự động (theo FACP)', '自動（總機連動）', 'Auto (FACP)'),
      option('off', 'Tắt', '停止', 'Off'),
      option('hand', 'Tay (chạy tại tủ)', '手動（盤面啟動）', 'Hand (run at panel)')
    ] };
  }
  function units(sim) { return (sim && sim.fans && sim.fans.units) || []; }

  FA.fanLesson = function (chapter) {
    return {
      id: 13, chapter: 4, chapterTitle: chapter, slug: 'smoke-exhaust-fan', sceneType: 'fan_panel', cableCode: 'L1',
      title: tr('13. Quạt hút khói 排煙機 & Quạt cấp khí bù 補風機',
        '13. 排煙機與補風機（監視/監視控制模組）',
        '13. Smoke exhaust fan & make-up air fan'),
      modules: ['4100ES', 'GD40-25A-12P', '2 × 4090-9118 IO', '2 × 4090-9001 IM', '2 × 排煙風機控制盤', '2 × SAD-T8'],
      sourceRef: '7. FAN.dwg',
      summary: tr('Hai tủ điều khiển quạt nằm chung một vòng IDNet. Khi có cháy, 4100ES đóng tiếp điểm 6–7 của hai IO để chạy cả quạt hút khói và quạt cấp khí bù. IO 1/2 nhận phản hồi quạt chạy, IM 3/4 giám sát sự cố quạt.',
        '兩組風機控制盤位於同一 IDNet 迴路。火警時 4100ES 閉合兩只 IO 的 6–7 接點，同時啟動排煙機與補風機。IO 1/2 監視運轉，IM 3/4 監視故障。',
        'Two fan control panels share one IDNet loop. On a fire, the 4100ES closes 6–7 on both IOs to start the smoke exhaust fan and the make-up air fan. IO 1/2 reads the run contact and IM 3/4 supervises the fan fault contact.'),
      defaults: { idnetOn: true, fireInput: false, panelLatched: false, hoa1: 'auto', hoa2: 'auto', fanFault: 'none',
        coversOpen: false, fanTrace: 'all' },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        modeSelect('hoa1', 'Công tắc tủ quạt hút khói', '排煙機盤 手動/停止/自動', 'Exhaust fan panel selector'),
        toggle('coversOpen', 'Mở nắp tủ quạt để xem chân đấu và EOL', '開啟風機盤查看端子及終端電阻', 'Open fan panels to inspect terminals and EOLs'),
        { key: 'fanTrace', type: 'select', label: tr('Theo dõi dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), options: [
          option('all', 'Tất cả dây', '全部線路', 'All wires'),
          option('bus', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
          option('start', 'Lệnh chạy 啟動點 (IO 6–7)', '啟動點（IO 6–7）', 'Fan start (IO 6–7)'),
          option('run', 'Giám sát chạy 運轉監視 (IO 1/2)', '運轉監視（IO 1/2）', 'Run monitoring (IO 1/2)'),
          option('fault', 'Giám sát sự cố 故障監視 (IM 3/4)', '故障監視（IM 3/4）', 'Fault monitoring (IM 3/4)')
        ] },
        modeSelect('hoa2', 'Công tắc tủ quạt cấp khí bù', '補風機盤 手動/停止/自動', 'Make-up air fan panel selector'),
        { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') },
        { key: 'fanFault', type: 'select', label: tr('Giả lập sự cố', '模擬故障', 'Simulate a fault'), options: [
          option('none', 'Không có sự cố', '無故障', 'No fault'),
          option('trip1', 'Quạt hút khói: rơ-le nhiệt nhảy', '排煙機：積熱電驛跳脫', 'Exhaust fan: overload trip'),
          option('norun1', 'Quạt hút khói: có lệnh nhưng không chạy', '排煙機：有命令但未運轉', 'Exhaust fan: commanded but not running'),
          option('open1', 'Quạt hút khói: đứt dây giám sát chạy', '排煙機：運轉監視線斷線', 'Exhaust fan: run monitoring wire broken'),
          option('trip2', 'Quạt cấp khí bù: rơ-le nhiệt nhảy', '補風機：積熱電驛跳脫', 'Make-up fan: overload trip'),
          option('norun2', 'Quạt cấp khí bù: có lệnh nhưng không chạy', '補風機：有命令但未運轉', 'Make-up fan: commanded but not running'),
          option('open2', 'Quạt cấp khí bù: đứt dây giám sát sự cố', '補風機：故障監視線斷線', 'Make-up fan: fault monitoring wire broken')
        ] }
      ],
      terminalPairs: wires,
      specs: ['Domino GD40: LA+ LA− LB+ LB−. Vòng IDNet đi FACP LA → IO1 → IM1 → IO2 → IM2 → FACP LB. Bài này không dùng EPS.',
        'Tủ điều khiển quạt 排煙風機控制盤: START1/START2 啟動點 (lệnh chạy), RUN1/RUN2 運轉監視 (tiếp điểm NO của contactor), FLT1/FLT2 故障監視 (tiếp điểm NO của rơ-le nhiệt). Hai EOL 6,8 kΩ nằm trên hàng cọc trong tủ.',
        'IO 6 COM / 7 NO đóng tiếp điểm khô vào 啟動點, nguồn điều khiển do tủ quạt tự cấp. IO 1/2 đọc 6,8 kΩ khi quạt dừng, ≈ 0 Ω khi quạt chạy. IM 4/3 đọc 6,8 kΩ khi bình thường, ≈ 0 Ω khi quạt sự cố.',
        'Quạt System Fan SAD-T8: quạt hướng trục thân tròn, truyền động trực tiếp, 3–4 kW, 4 cực, 380 V, 29 000–42 000 m³/h, Ø800. Động cơ chống cháy 250–300 °C trong 2 giờ. Cáp động lực 3 pha chỉ vẽ minh họa, không tính điểm.'],
      sequence: ['Chờ: IO 6–7 hở, hai quạt dừng. IO 1/2 và IM 3/4 của mỗi tủ đều đọc 6,8 kΩ.',
        'Cháy: 4100ES đóng 6–7 của IO1 và IO2 cùng lúc. Tủ ở chế độ Tự động thì chạy quạt, contactor đóng RUN1–RUN2 và IO báo quạt chạy về FACP.',
        'Lệnh giữ đến khi reset tại FACP. Rơ-le nhiệt nhảy thì quạt dừng, FLT1–FLT2 đóng, IM báo sự cố. Có lệnh mà IO không nhận phản hồi chạy (tủ ở Tắt, contactor không hút) thì FACP báo sự cố.'],
      notes: ['Tên cọc tủ quạt đặt theo chữ trên bản vẽ 7. FAN: 啟動點, 運轉監視, 故障監視. Bản vẽ không ghi mã cáp: vòng IDNet vẽ Line L, ba tuyến tới tủ quạt vẽ Line L1.',
        'Dây vẽ theo quy tắc chung (docs/QUY_TAC_HIEN_THI_DAY_3D.md, chuẩn Bài 12).'],
      goals: [
        { id: 'b13-fan', text: tr('Báo cháy và xác nhận cả hai quạt chạy, IO nhận phản hồi', '火警啟動兩台風機並確認 IO 運轉回報', 'Start both fans from a fire input and confirm run feedback'),
          check: function (s, sim) { var u = units(sim); return !!s.fireInput && u.length === 2 && u.every(function (f) { return f.running && f.runReported; }); } },
        { id: 'b13-off', text: tr('Để một tủ quạt ở Tắt khi có lệnh và xác nhận FACP không nhận phản hồi chạy', '盤面切至停止，確認總機收不到運轉回報', 'Set a panel to Off during a command and confirm the missing run feedback'),
          check: function (s, sim) { return !!(sim.fans && sim.fans.command) && units(sim).some(function (f) { return f.mode === 'off' && !f.runReported && f.noFeedback; }); } },
        { id: 'b13-trip', text: tr('Cho rơ-le nhiệt nhảy và xác nhận IM báo sự cố quạt', '積熱電驛跳脫並確認 IM 回報故障', 'Trip a fan overload and confirm the IM fault report'),
          check: function (s, sim) { return units(sim).some(function (f) { return f.tripped && f.faultReported && !f.running; }); } }
      ]
    };
  };
})(window);
