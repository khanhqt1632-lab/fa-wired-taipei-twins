(function (root) {
  'use strict';
  var FA = root.FAWired;
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }

  // Project contact states are selected by the approved drawing revision.
  var closePin = '5', openPin = '7';
  var wires = [];
  var traceGroups = {
    bus: 'bus', supply: 'power', feed: 'power', common: 'power', close: 'power', open: 'power',
    linkCLOSE: 'power', linkCOM: 'power', linkOPEN: 'power',
    feedback: 'feedback', fbLink: 'feedback', eolValve: 'feedback',
    manual: 'station', indicator: 'station', park: 'station', eolPush: 'station'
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
  wire('DOM:S-', 'INLET:COM', 'S', 'common', 1);
  wire('IO:' + closePin, 'INLET:CLOSE', 'S', 'close', 0);
  wire('IO:' + openPin, 'INLET:OPEN', 'S', 'open', 0);
  ['CLOSE','COM','OPEN'].forEach(function (pin) {
    wire('INLET:' + pin, 'EXHAUST:' + pin, 'S', 'link' + pin, pin === 'COM' ? 1 : 0);
  });
  wire('EXHAUST:OPEN', 'PUSH:1', 'S', 'indicator', 0);
  wire('EXHAUST:COM', 'PUSH:2', 'S', 'indicator', 1);
  wire('EXHAUST:CLOSE', 'PUSH:PARK', 'S', 'park', 0);
  ['A','B'].forEach(function (pin, i) {
    wire('IO:' + (1+i), 'INLET:FB' + pin, 'L1', 'feedback', i);
    wire('INLET:FB' + pin, 'EXHAUST:FB' + pin, 'L1', 'fbLink', i);
    wire('INLET:FB' + pin, 'EOLV:' + pin, 'L1', 'eolValve', i);
    wire('IM:' + (4-i), 'PUSH:' + (3+i), 'L1', 'manual', i);
    wire('PUSH:' + (3+i), 'EOLP:' + pin, 'L1', 'eolPush', i);
  });

  FA.damperLesson = function (chapter) {
    return {
      id: 12, chapter: 4, chapterTitle: chapter, slug: 'dual-smoke-dampers', sceneType: 'dual_dampers', cableCode: 'S',
      title: tr('12. Van hút khói và van lấy gió khẩn cấp', '12. 緊急排煙與進風閘門', '12. Smoke exhaust and make-up air dampers'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', '4090-9001 IM', 'SY-M-01UL', 'SY-P-001', '進風防火閘門', '排煙閘門'],
      sourceRef: '6.1 DAMPER.dwg · 8. REPORT / CAU_HOI_BAI_12_DAMPER',
      summary: tr('Thử lệnh cháy từ tủ hoặc nút nhấn tại chỗ. Quan sát đường lệnh qua IO, phản hồi chung của hai van và tín hiệu nút nhấn qua IM.',
        '測試總機及現場手動啟動、IO 雙閘門共用回報及 IM 按鈕監視。', 'Test panel and manual activation, shared damper feedback via IO, and station supervision via IM.'),
      defaults: { power24On: true, idnetOn: true, fireInput: false, manualPress: false, panelLatched: false,
        inletJam: false, exhaustJam: false, coversOpen: false, damperTrace: 'all' },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('manualPress', 'Nhấn / nhả nút tại chỗ', '按下／放開現場按鈕', 'Press / release local station'),
        toggle('coversOpen', 'Mở nắp để xem chân đấu và EOL', '開蓋查看端子及終端電阻', 'Open covers to inspect terminals and EOLs'),
        { key: 'damperTrace', type: 'select', label: tr('Theo dõi dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), options: [
          { value: 'all', label: tr('Tất cả dây', '全部線路', 'All wires') },
          { value: 'bus', label: tr('Vòng IDNet', 'IDNet 迴路', 'IDNet loop') },
          { value: 'power', label: tr('Nguồn và lệnh Mở/Đóng', '電源及開關指令', 'Power and open/close commands') },
          { value: 'feedback', label: tr('Phản hồi vị trí van', '閘門位置回報', 'Damper position feedback') },
          { value: 'station', label: tr('Nút nhấn tại chỗ', '現場手動開關', 'Local station') }
        ] },
        toggle('power24On', 'Nguồn EPS 24 VDC', 'EPS 24 VDC 電源', 'EPS 24 VDC output'),
        { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') },
        toggle('inletJam', 'Kẹt van lấy gió ở vị trí đóng', '進風閘門卡在關位', 'Jam inlet damper closed'),
        toggle('exhaustJam', 'Kẹt van hút khói ở vị trí đóng', '排煙閘門卡在關位', 'Jam exhaust damper closed')
      ],
      terminalPairs: wires, closePin: closePin, openPin: openPin,
      specs: ['EPS lấy 110 VAC từ tòa nhà, có ắc quy dự phòng và cấp 24 VDC trên S+/S−.',
        'IO 1/2 giám sát hai tiếp điểm vị trí song song. IM 3/4 giám sát riêng tiếp điểm 3 COM–4 NO của nút nhấn. Mỗi mạch có một EOL 6,8 kΩ bên trong thiết bị.',
        'Hình dáng tham khảo catalogue Đài Loan: 上宜 SY-M-01UL (24 VDC), SY-P-001 và van có khoang động cơ. Số cọc và cách nối theo dự án.',
        'Hình dáng theo ảnh thực tế (DS-25001-2 / HINH ANH THU TE DAMPER): van âm tường, khung thép sơn kem, lá sách nằm ngang song song. Hộp điều khiển chạy hết bề rộng khung: van lấy gió 進風防火閘門 có hộp ở phía trên, van hút khói 排煙閘門 có hộp ở phía dưới. Nắp hộp có bảng tên, đèn báo đỏ, van lấy gió có thêm nút 按. Mở nắp sẽ thấy mô-tơ, cầu đấu vàng, rơ-le trên đế và module.'],
      sequence: ['Chờ: S+ qua IO 6–' + closePin + ' cấp Đóng, S− về COM. Khi cháy: IO 6–' + openPin + ' cấp Mở cho hai van và cấp điện nút nhấn ở 1/2.',
        'Ấn nút tại chỗ đóng 3–4 → IM → 4100ES → IO. Tủ giữ lệnh khi nhả nút. Bỏ tín hiệu kích hoạt rồi reset tại FACP.',
        'Chỉ cần một van tới vị trí mở, IO nhận phản hồi chung. Thử kẹt từng van rồi thử kẹt cả hai.'],
      notes: ['Dây Đóng tới cọc chờ riêng trong hộp nút nhấn. Cọc 5 NC của nút không tham gia mạch IM.', 'Các nét phản hồi không ghi mã cáp trong khung 6.1. Mô phỏng hiển thị L1 cho các nét này và chấm theo hai chân đấu.'],
      goals: [
        { id: 'damper-auto', text: tr('Thử báo cháy và mở cả hai van', '測試火警並開啟雙閘門', 'Open both dampers from a fire input'), check: function (s,sim) { return s.fireInput && sim.dampers.inlet && sim.dampers.exhaust; } },
        { id: 'damper-latch', text: tr('Nhấn rồi nhả nút và kiểm tra tủ giữ lệnh', '放開按鈕後確認總機保持命令', 'Release the manual station and verify the latch'), check: function (s,sim) { return s.manualInitiated && !s.manualPress && sim.dampers.command; } },
        { id: 'damper-feedback', text: tr('Xác nhận phản hồi khi một van bị kẹt', '單一閘門卡住時確認共用回報', 'Verify shared feedback with one damper jammed'), check: function (s,sim) { return !!s.inletJam !== !!s.exhaustJam && sim.dampers.reported && sim.dampers.inlet !== sim.dampers.exhaust; } }
      ]
    };
  };
})(window);
