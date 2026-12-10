(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired;
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }

  // Nguồn: 4.1 SO DO DAU DAY ALARM VALVE.dwg (bản đã bỏ IM thứ hai, 10/12/2026).
  // Cách đấu và kịch bản theo 8. REPORT/CAU_HOI_BAI_9_ALARM_VALVE.md đã trả lời.
  var wires = [];
  var traceGroups = {
    bus: 'bus', supply: 'power', feed: 'power', bell: 'power', bellReturn: 'power',
    flowSw: 'flow', eolFlow: 'flow', gateSw: 'gate', eolGate: 'gate'
  };
  function wire(from, to, code, branch, pole) {
    wires.push({ id: from + '>' + to, from: from, to: to, code: code, cableSpecified: code !== 'L1', branch: branch,
      traceGroup: traceGroups[branch], pole: pole, label: from + ' → ' + to });
  }
  ['+', '-'].forEach(function (sign, i) {
    var io = 'IO:' + (3 + i), im = 'IM:' + (1 + i);
    wire('FACP:IDNet LA' + sign, 'DOM:LA' + sign, 'L', 'bus', i);
    wire('DOM:LA' + sign, io, 'L', 'bus', i);
    wire(io, im, 'L', 'bus', i);
    wire(im, 'DOM:LB' + sign, 'L', 'bus', i);
    wire('DOM:LB' + sign, 'FACP:IDNet LB' + sign, 'L', 'bus', i);
    wire('EPS:S' + sign, 'DOM:S' + sign, 'S', 'supply', i);
  });
  // Từ domino đổi sang tuyến MS cấp cho chuông (trả lời câu 7).
  wire('DOM:S+', 'IO:6', 'MS', 'feed', 0);
  wire('IO:7', 'BELL:+', 'MS', 'bell', 0);
  wire('DOM:S-', 'BELL:-', 'MS', 'bellReturn', 1);
  // Công tắc áp lực: IO 1/2 → + / −, EOL 6,8 kΩ trong hộp công tắc (câu 2).
  wire('IO:1', 'PS:+', 'L1', 'flowSw', 0);
  wire('IO:2', 'PS:-', 'L1', 'flowSw', 1);
  wire('PS:+', 'EOLF:A', 'L1', 'eolFlow', 0);
  wire('PS:-', 'EOLF:B', 'L1', 'eolFlow', 1);
  // Công tắc giám sát van chặn DOSY-2: IM 4 → COM, IM 3 → NO, EOL 6,8 kΩ trong hộp (câu 3).
  wire('IM:4', 'OSY:COM', 'L1', 'gateSw', 0);
  wire('IM:3', 'OSY:NO', 'L1', 'gateSw', 1);
  wire('OSY:COM', 'EOLG:A', 'L1', 'eolGate', 0);
  wire('OSY:NO', 'EOLG:B', 'L1', 'eolGate', 1);

  FA.alarmValveLesson = function (chapter) {
    return {
      id: 9, chapter: 3, chapterTitle: chapter, slug: 'sprinkler-waterflow', sceneType: 'alarm_valve', cableCode: 'MS',
      title: tr('9. Van báo động 流水檢知裝置, van chặn OS&Y và chuông',
        '9. 流水檢知裝置、制水閥與警鈴', '9. Alarm valve, OS&Y gate valve and alarm bell'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', '4090-9001 IM', 'PROTECTOR H100', 'TPS10X2', 'T-1425 + DOSY-2', 'CM-FB4'],
      sourceRef: '4.1 SO DO DAU DAY ALARM VALVE.dwg · 8. REPORT / CAU_HOI_BAI_9_ALARM_VALVE',
      summary: tr('Khi có cháy, tủ 4100ES đóng IO 6–7 cho chuông CM-FB4 kêu. Lửa làm vỡ đầu phun, nước chảy qua van báo động, công tắc áp lực báo về IO 1–2. Van chặn OS&Y bị đóng thì DOSY-2 báo lỗi về IM 3–4.',
        '火警時 4100ES 閉合 IO 6–7 使 CM-FB4 警鈴鳴響。撒水頭破裂放水，水流經流水檢知裝置，壓力開關回報 IO 1–2。制水閥被關閉時，DOSY-2 經 IM 3–4 回報異常。',
        'On a fire alarm the 4100ES closes IO 6–7 and the CM-FB4 bell rings. When a sprinkler bursts, water flows through the alarm valve and the pressure switch reports to IO 1–2. If the OS&Y gate valve is shut, DOSY-2 reports a fault through IM 3–4.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, headBroken: false, gateClosed: false,
        panelLatched: false, coversOpen: false, valveTrace: 'all' },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('headBroken', 'Lửa làm vỡ đầu phun', '火災使撒水頭破裂', 'Fire bursts the sprinkler head'),
        toggle('gateClosed', 'Đóng van chặn OS&Y', '關閉制水閥 OS&Y', 'Close the OS&Y gate valve'),
        toggle('coversOpen', 'Mở nắp để xem chân đấu và EOL', '開蓋查看端子及終端電阻', 'Open covers to inspect terminals and EOLs'),
        { key: 'valveTrace', type: 'select', label: tr('Theo dõi dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), options: [
          { value: 'all', label: tr('Tất cả dây', '全部線路', 'All wires') },
          { value: 'bus', label: tr('Vòng IDNet', 'IDNet 迴路', 'IDNet loop') },
          { value: 'power', label: tr('Nguồn S và chuông MS', 'S 電源與 MS 警鈴', 'S supply and MS bell') },
          { value: 'flow', label: tr('Công tắc áp lực', '壓力開關', 'Pressure switch') },
          { value: 'gate', label: tr('Giám sát van chặn', '制水閥監視', 'Gate valve supervision') }
        ] },
        toggle('power24On', 'Nguồn EPS 24 VDC', 'EPS 24 VDC 電源', 'EPS 24 VDC output'),
        { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') }
      ],
      terminalPairs: wires,
      specs: [
        'Domino GD40: L+ L− L+ L− S+ S−. EPS 24 VDC cấp S+/S−. Từ domino đổi sang tuyến MS (1,6 mm² × 2C) cấp cho chuông.',
        'IO 4090-9118: 3/4 IDNet, 6 COM nhận S+, 7 NO ra chuông (+), 1/2 giám sát công tắc áp lực.',
        'Chuông 蜂鳴器 / alarm bell Chung Mei CM-FB4: 24 VDC 40 mA, Ø102 mm, ≥ 90 dB. Cọc + / −.',
        'Công tắc áp lực 壓力開關 TYCO TPS10X2 (2 bộ SPDT, 4–8 psi). Cọc + / − theo bản vẽ, EOL 6,8 kΩ nằm trong hộp công tắc.',
        'Van chặn OS&Y DUYAR T-1425 + công tắc giám sát DOSY-2. IM 4 → COM, IM 3 → NO, EOL 6,8 kΩ trong hộp DOSY-2.',
        'Van báo động PROTECTOR Model H (H100-FF): 100 NB, mặt bích, lắp đứng, trim áp biến thiên có bình trễ RC-9.'
      ],
      sequence: [
        'Có cháy: FACP nhận tín hiệu cháy, IO đổi 6–7 từ NO sang đóng, chuông CM-FB4 kêu. Reset tại FACP.',
        'Lửa làm vỡ đầu phun: nước chảy qua van báo động, công tắc áp lực đổi NO → đóng, IO 1–2 báo có nước chảy (hệ thống đang chữa cháy).',
        'Chưa có cháy mà van chặn OS&Y bị đóng: DOSY-2 đóng COM–NO, IM 3–4 báo lỗi về FACP.',
        'Vỡ đầu phun khi van chặn đang đóng: áp lực giảm mà không có nước bù, công tắc áp lực tác động, IO 1–2 báo lỗi về FACP.'
      ],
      notes: [
        'IM chỉ giám sát, không điều khiển thiết bị.',
        'Dây vẽ theo quy tắc chung (docs/QUY_TAC_HIEN_THI_DAY_3D.md), Bài 12 là chuẩn.'
      ],
      goals: [
        { id: 'b9-bell', text: tr('Báo cháy tại FACP và cho chuông kêu qua IO 6–7', '總機火警並經 IO 6–7 鳴響警鈴', 'Ring the bell through IO 6–7 from a fire alarm'),
          check: function (s, sim) { return !!(s.fireInput && sim.alarmValve && sim.alarmValve.bell); } },
        { id: 'b9-flow', text: tr('Làm vỡ đầu phun, công tắc áp lực báo có nước chảy về IO 1–2', '撒水頭破裂，壓力開關回報 IO 1–2 流水', 'Burst a head and report waterflow to IO 1–2'),
          check: function (s, sim) { return !!(sim.alarmValve && sim.alarmValve.waterflow); } },
        { id: 'b9-gate', text: tr('Đóng van chặn OS&Y và xác nhận IM báo lỗi', '關閉制水閥並確認 IM 回報異常', 'Shut the gate valve and confirm the IM fault'),
          check: function (s, sim) { return !!(sim.alarmValve && sim.alarmValve.gateReported); } }
      ]
    };
  };
})(window);
