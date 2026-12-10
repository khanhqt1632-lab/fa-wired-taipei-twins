(function (root) {
  'use strict';
  var FA = root.FAWired;
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }

  // Board 6 of 6. DAMPER.dwg: one indoor smoke exhaust damper (閘門控制盤 關/共/開/移報×2)
  // and one manual switch (手動開關 COM/NO/NC). Pin roles follow the confirmed lesson 12 answers.
  var closePin = '5', openPin = '7';
  var wires = [];
  var traceGroups = {
    bus: 'bus', supply: 'power', feed: 'power', common: 'power', close: 'power', open: 'power',
    feedback: 'feedback', eolValve: 'feedback', manual: 'station', eolPush: 'station'
  };
  function wire(from, to, code, branch, pole) {
    wires.push({ id: from + '>' + to, from: from, to: to, code: code, cableSpecified: code !== 'L1', branch: branch, traceGroup: traceGroups[branch], pole: pole, label: from + ' → ' + to });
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
  wire('DOM:S+', 'IO:6', 'S', 'feed', 0);
  wire('DOM:S-', 'EXHAUST:COM', 'S', 'common', 1);
  wire('IO:' + closePin, 'EXHAUST:CLOSE', 'S', 'close', 0);
  wire('IO:' + openPin, 'EXHAUST:OPEN', 'S', 'open', 0);
  ['A', 'B'].forEach(function (pin, i) {
    wire('IO:' + (1 + i), 'EXHAUST:FB' + pin, 'L1', 'feedback', i);
    wire('EXHAUST:FB' + pin, 'EOLV:' + pin, 'L1', 'eolValve', i);
    wire('IM:' + (4 - i), 'PUSH:' + (3 + i), 'L1', 'manual', i);
    wire('PUSH:' + (3 + i), 'EOLP:' + pin, 'L1', 'eolPush', i);
  });

  FA.damper11Lesson = function (chapter) {
    return {
      id: 11, chapter: 4, chapterTitle: chapter, slug: 'indoor-smoke-damper', sceneType: 'dual_dampers', single: true, cableCode: 'S',
      title: tr('11. Van hút khói hành lang 室內排煙閘門 & Hộp mở tay', '11. 室內排煙閘門與手動開關', '11. Indoor smoke damper & manual switch'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', '4090-9001 IM', '閘門控制盤', '手動開關'],
      sourceRef: '6. DAMPER.dwg · Board 6',
      summary: tr('Một van hút khói gắn trần, hộp điều khiển chạy dọc cạnh dưới khung. IO điều khiển Đóng/Mở và nhận phản hồi hành trình. Hộp mở tay báo về IM để tủ phát lệnh.',
        '吊頂式室內排煙閘門，控制盤位於框底。IO 控制關／開並接收移報，手動開關經 IM 回報總機。',
        'A ceiling smoke damper with its control box along the bottom edge. The IO drives CLOSE/OPEN and reads the end switch; the manual switch reports through the IM.'),
      defaults: { power24On: true, idnetOn: true, fireInput: false, manualPress: false, panelLatched: false,
        exhaustJam: false, coversOpen: false, damperTrace: 'all' },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('manualPress', 'Nhấn / nhả hộp mở tay', '按下／放開手動開關', 'Press / release manual switch'),
        toggle('coversOpen', 'Mở nắp để xem chân đấu và EOL', '開蓋查看端子及終端電阻', 'Open covers to inspect terminals and EOLs'),
        { key: 'damperTrace', type: 'select', label: tr('Theo dõi dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), options: [
          { value: 'all', label: tr('Tất cả dây', '全部線路', 'All wires') },
          { value: 'bus', label: tr('Vòng IDNet', 'IDNet 迴路', 'IDNet loop') },
          { value: 'power', label: tr('Nguồn và lệnh Mở/Đóng', '電源及開關指令', 'Power and open/close commands') },
          { value: 'feedback', label: tr('Phản hồi vị trí van', '閘門位置回報', 'Damper position feedback') },
          { value: 'station', label: tr('Hộp mở tay', '手動開關', 'Manual switch') }
        ] },
        toggle('power24On', 'Nguồn EPS 24 VDC', 'EPS 24 VDC 電源', 'EPS 24 VDC output'),
        { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') },
        toggle('exhaustJam', 'Kẹt van ở vị trí đóng', '閘門卡在關位', 'Jam damper closed')
      ],
      terminalPairs: wires, closePin: closePin, openPin: openPin,
      specs: ['Domino GD40: L+ L− L+ L− S+ S− S+ S−. EPS 24 VDC cấp S+/S−.',
        'Hộp điều khiển van 閘門控制盤: 關 Đóng, 共 COM, 開 Mở và hai cọc 移報. EOL 6,8 kΩ nằm trong hộp, bắc qua hai cọc 移報.',
        'Hộp mở tay 手動開關: COM, NO, NC. IM 3/4 nối COM–NO, EOL 6,8 kΩ trong hộp. NC để trống.',
        'Hình dáng theo ảnh thực tế: van gắn trần, khung trắng, lá sách ngang. Hộp điều khiển chạy hết cạnh dưới khung.'],
      sequence: ['Chờ: S+ qua IO 6–' + closePin + ' cấp Đóng, S− về 共.',
        'Cháy: FACP ra lệnh, IO chuyển 6–' + openPin + ' cấp Mở. Van mở hết thì tiếp điểm 移報 đóng, IO 1/2 báo về tủ.',
        'Nhấn hộp mở tay: COM–NO đóng, IM báo về 4100ES, tủ ra lệnh Mở qua IO. Nhả tay tủ vẫn giữ lệnh, reset tại FACP.'],
      notes: ['Tên cọc lấy đúng chữ trên bản vẽ 6. DAMPER. Đường dây vẽ theo cách đấu đã xác nhận ở Bài 12.',
        'Dây vẽ theo quy tắc chung (docs/QUY_TAC_HIEN_THI_DAY_3D.md).'],
      goals: [
        { id: 'd11-auto', text: tr('Thử báo cháy và mở van', '測試火警並開啟閘門', 'Open the damper from a fire input'), check: function (s,sim) { return s.fireInput && sim.dampers.exhaust; } },
        { id: 'd11-manual', text: tr('Nhấn rồi nhả hộp mở tay và kiểm tra tủ giữ lệnh', '放開手動開關後確認總機保持命令', 'Release the manual switch and verify the latch'), check: function (s,sim) { return s.manualInitiated && !s.manualPress && sim.dampers.command; } },
        { id: 'd11-jam', text: tr('Kẹt van và xác nhận IO không nhận phản hồi', '閘門卡住時確認 IO 無回報', 'Jam the damper and verify no feedback'), check: function (s,sim) { return s.exhaustJam && sim.dampers.command && !sim.dampers.reported; } }
      ]
    };
  };
})(window);
