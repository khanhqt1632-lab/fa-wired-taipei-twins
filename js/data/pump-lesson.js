(function (root) {
  'use strict';
  var FA = root.FAWired;
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }

  // Source: 4. SO DO DAU DAY PHONG BOM.dwg (revision 10/12/2026 09:44) and 8. REPORT/CAU_HOI_BAI_10_PHONG_BOM.md.
  // FACP LA± → domino → IO#1 → IO#2 → IM#1 → IM#2 → domino → FACP LB± (closed loop as drawn).
  // Pump panel terminals keep the drawing order, top to bottom; within each pair the drawing lands
  // IO 2 / IM 4 on the upper terminal (…1) and IO 1 / IM 3 on the lower one (…2).
  // START / STOP are IO 6 COM – 7 NO dry contacts without EOL. The four monitored contacts are NO with
  // a 6.8 kΩ EOL inside the pump control panel. No EPS: the panel supplies its own control voltage.
  var wires = [];
  var traceGroups = {
    bus: 'bus', start: 'command', stop: 'command',
    run: 'monitor', low: 'monitor', ovl: 'monitor', pwr: 'monitor',
    eolRun: 'monitor', eolLow: 'monitor', eolOvl: 'monitor', eolPwr: 'monitor'
  };
  function wire(from, to, code, branch, pole) {
    wires.push({ id: from + '>' + to, from: from, to: to, code: code, cableSpecified: code !== 'L1',
      branch: branch, traceGroup: traceGroups[branch], pole: pole, label: from + ' → ' + to });
  }
  ['+', '-'].forEach(function (sign, i) {
    wire('FACP:IDNet LA' + sign, 'DOM:LA' + sign, 'L', 'bus', i);
    wire('DOM:LA' + sign, 'IO1:' + (3 + i), 'L', 'bus', i);
    wire('IO1:' + (3 + i), 'IO2:' + (3 + i), 'L', 'bus', i);
    wire('IO2:' + (3 + i), 'IM1:' + (1 + i), 'L', 'bus', i);
    wire('IM1:' + (1 + i), 'IM2:' + (1 + i), 'L', 'bus', i);
    wire('IM2:' + (1 + i), 'DOM:LB' + sign, 'L', 'bus', i);
    wire('DOM:LB' + sign, 'FACP:IDNet LB' + sign, 'L', 'bus', i);
  });
  // [module, monitor pins (+, −), panel terminal, branch]
  wire('IO1:1', 'PUMP:RUN2', 'L1', 'run', 0);
  wire('IO1:2', 'PUMP:RUN1', 'L1', 'run', 1);
  wire('IO1:6', 'PUMP:START1', 'L1', 'start', 0);
  wire('IO1:7', 'PUMP:START2', 'L1', 'start', 1);
  wire('IO2:1', 'PUMP:LOW2', 'L1', 'low', 0);
  wire('IO2:2', 'PUMP:LOW1', 'L1', 'low', 1);
  wire('IO2:6', 'PUMP:STOP1', 'L1', 'stop', 0);
  wire('IO2:7', 'PUMP:STOP2', 'L1', 'stop', 1);
  wire('IM1:4', 'PUMP:OVL1', 'L1', 'ovl', 0);
  wire('IM1:3', 'PUMP:OVL2', 'L1', 'ovl', 1);
  wire('IM2:4', 'PUMP:PWR1', 'L1', 'pwr', 0);
  wire('IM2:3', 'PUMP:PWR2', 'L1', 'pwr', 1);
  [['RUN', 'eolRun'], ['LOW', 'eolLow'], ['OVL', 'eolOvl'], ['PWR', 'eolPwr']].forEach(function (p) {
    wire('PUMP:' + p[0] + '1', 'EOL' + p[0] + ':A', 'L1', p[1], 0);
    wire('PUMP:' + p[0] + '2', 'EOL' + p[0] + ':B', 'L1', p[1], 1);
  });

  var faultOptions = [
    { value: 'none', label: tr('Không có lỗi', '無異常', 'No fault') },
    { value: 'cut:run', label: tr('Đứt dây giám sát 運轉監視 (IO#1 1–2)', '運轉監視線斷線 (IO#1 1–2)', 'Cut the run monitor wire (IO#1 1–2)') },
    { value: 'cut:low', label: tr('Đứt dây giám sát 缺水監視 (IO#2 1–2)', '缺水監視線斷線 (IO#2 1–2)', 'Cut the low-water wire (IO#2 1–2)') },
    { value: 'cut:ovl', label: tr('Đứt dây giám sát 過載監視 (IM#1 3–4)', '過載監視線斷線 (IM#1 3–4)', 'Cut the overload wire (IM#1 3–4)') },
    { value: 'cut:pwr', label: tr('Đứt dây giám sát 電源故障 (IM#2 3–4)', '電源故障監視線斷線 (IM#2 3–4)', 'Cut the power-failure wire (IM#2 3–4)') },
    { value: 'eol:run', label: tr('Tháo EOL của 運轉監視', '拆除運轉監視終端電阻', 'Remove the run-monitor EOL') },
    { value: 'eol:low', label: tr('Tháo EOL của 缺水監視', '拆除缺水監視終端電阻', 'Remove the low-water EOL') },
    { value: 'eol:ovl', label: tr('Tháo EOL của 過載監視', '拆除過載監視終端電阻', 'Remove the overload EOL') },
    { value: 'eol:pwr', label: tr('Tháo EOL của 電源故障', '拆除電源故障終端電阻', 'Remove the power-failure EOL') }
  ];

  FA.pumpLesson = function (chapter) {
    return {
      id: 10, chapter: 3, chapterTitle: chapter, slug: 'fire-pump', sceneType: 'pump_room', cableCode: 'L',
      title: tr('10. Phòng bơm chữa cháy 消防泵浦 (2×IO + 2×IM)', '10. 消防泵浦室 (2×IO + 2×IM)', '10. Fire pump room 消防泵浦 (2×IO + 2×IM)'),
      modules: ['4100ES', 'GD40-25A-12P', '2× 4090-9118 IO', '2× 4090-9001 IM', 'EVERGUSH FF-series'],
      sourceRef: '4. SO DO DAU DAY PHONG BOM.dwg',
      summary: tr('Hai IO và hai IM nối vòng IDNet kín qua domino. IO#1 ra lệnh chạy bơm và nhận phản hồi bơm chạy, IO#2 ra lệnh dừng bơm và giám sát cạn nước. IM#1 giám sát quá tải, IM#2 giám sát mất nguồn. Module chỉ đóng tiếp điểm khô, tủ bơm tự cấp điện điều khiển.',
        '兩顆 IO 與兩顆 IM 經端子台串成封閉 IDNet 迴路。IO#1 啟動泵浦並監視運轉，IO#2 停止泵浦並監視缺水。IM#1 監視過載，IM#2 監視電源故障。模組只提供乾接點，控制電源由泵浦控制盤自備。',
        'Two IO and two IM modules sit on a closed IDNet loop through the terminal block. IO#1 starts the pump and reads the run contact, IO#2 stops the pump and reads low water. IM#1 supervises overload and IM#2 power failure. The modules only switch dry contacts; the pump panel supplies its own control voltage.'),
      defaults: { idnetOn: true, fireInput: false, panelLatched: false, stopCmd: false, panelMode: 'auto',
        lowWater: false, overload: false, powerFail: false, lineFault: 'none', coversOpen: false, pumpTrace: 'all' },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP (lệnh chạy bơm)', '總機火警輸入 (泵浦啟動)', 'FACP fire input (pump start)'),
        toggle('stopCmd', 'Lệnh dừng bơm từ FACP (IO#2 6–7)', '總機停止泵浦指令 (IO#2 6–7)', 'Pump stop from the FACP (IO#2 6–7)'),
        toggle('coversOpen', 'Mở nắp tủ bơm để xem cọc và EOL', '開啟泵浦控制盤查看端子及終端電阻', 'Open the pump panel to inspect terminals and EOLs'),
        { key: 'pumpTrace', type: 'select', label: tr('Theo dõi dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), options: [
          { value: 'all', label: tr('Tất cả dây', '全部線路', 'All wires') },
          { value: 'bus', label: tr('Vòng IDNet', 'IDNet 迴路', 'IDNet loop') },
          { value: 'command', label: tr('Lệnh chạy / dừng bơm', '泵浦啟動／停止指令', 'Pump start / stop commands') },
          { value: 'monitor', label: tr('Giám sát tủ bơm (EOL 6,8 kΩ)', '泵浦監視 (6.8 kΩ)', 'Pump supervision (6.8 kΩ EOL)') }
        ] },
        { key: 'panelMode', type: 'select', label: tr('Công tắc tủ bơm', '泵浦盤切換開關', 'Pump panel selector'), options: [
          { value: 'auto', label: tr('Auto (Tự động)', 'Auto 自動', 'Auto') },
          { value: 'manual', label: tr('Manual (Tay)', 'Manual 手動', 'Manual') },
          { value: 'stop', label: tr('Stop (Dừng)', 'Stop 停止', 'Stop') }
        ] },
        { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') },
        toggle('lowWater', 'Bể nước cạn (缺水)', '水池缺水', 'Tank low water (缺水)'),
        toggle('overload', 'Động cơ quá tải (過載)', '馬達過載', 'Motor overload (過載)'),
        toggle('powerFail', 'Mất nguồn tủ bơm (電源故障)', '泵浦盤電源故障', 'Pump panel power failure (電源故障)'),
        { key: 'lineFault', type: 'select', label: tr('Thử lỗi đường dây', '線路異常測試', 'Line fault test'), options: faultOptions },
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop')
      ],
      terminalPairs: wires,
      specs: ['Domino GD40: LA+ LA− LB+ LB−. Vòng IDNet kín: LA đi qua IO#1 → IO#2 → IM#1 → IM#2 rồi về LB. Bản vẽ không có EPS.',
        'Tủ bơm 12 cọc theo thứ tự bản vẽ: RUN 運轉監視, START 泵浦啟動, LOW 缺水監視, STOP 泵浦停止, OVL 過載監視, PWR 電源故障.',
        'START / STOP: IO 6 COM – 7 NO, tiếp điểm khô, không có EOL, chân 5 NC để trống.',
        'RUN, LOW (IO 1/2) và OVL, PWR (IM 4/3): tiếp điểm NO, EOL 6,8 kΩ bắc qua hai cọc bên trong tủ bơm. Bình thường đọc 6,8 kΩ, tác động đọc ≈ 0 Ω.',
        'Cụm bơm EVERGUSH FF-series (model theo thiết kế): bơm chính, bơm bù áp, bình áp và tủ điều khiển có đèn Run / Stop / Overload, công tắc Manual / Stop / Auto.'],
      sequence: ['Có cháy: FACP ra lệnh, IO#1 đóng 6–7 vào 泵浦啟動. Tủ bơm chỉ nhận lệnh khi công tắc ở Auto.',
        'Bơm chạy: tiếp điểm 運轉監視 đóng, IO#1 1–2 đọc ≈ 0 Ω, FACP hiện bơm đang chạy.',
        'Lệnh dừng: FACP đóng IO#2 6–7 vào 泵浦停止, tủ bơm dừng theo logic của tủ. Reset lệnh chạy tại FACP.',
        'Trong suốt quá trình, FACP theo dõi 缺水 (IO#2), 過載 (IM#1), 電源故障 (IM#2). Đứt dây hoặc mất EOL thì module đọc OPEN và báo sự cố.'],
      notes: ['Tên cọc tủ bơm đặt theo chữ trên bản vẽ, đã được xác nhận trong CAU_HOI_BAI_10_PHONG_BOM.md. Catalogue EVERGUSH không có sơ đồ cọc.',
        'Bản vẽ không ghi mã cáp: vòng IDNet vẽ mã L, dây ra tủ bơm vẽ L1 và chỉ chấm theo chân đấu.',
        'Module chỉ gửi tín hiệu cho tủ bơm, không mô phỏng quy trình chạy bơm của hệ chữa cháy.'],
      goals: [
        { id: 'b10-start', text: tr('Báo cháy và xác nhận bơm chạy về IO#1 1–2', '火警啟動泵浦並確認 IO#1 運轉回報', 'Start the pump from a fire input and confirm IO#1 run feedback'),
          check: function (s, sim) { return !!(sim.pumpRoom && sim.pumpRoom.startClosed && sim.pumpRoom.points.run.reported); } },
        { id: 'b10-auto', text: tr('Để tủ bơm ở Manual/Stop, báo cháy và thấy bơm không chạy', '泵浦盤非 Auto 時火警，確認泵浦不啟動', 'With the panel off Auto, raise a fire and see the pump stay off'),
          check: function (s, sim) { return !!(sim.pumpRoom && sim.pumpRoom.startClosed && s.panelMode !== 'auto' && !sim.pumpRoom.running); } },
        { id: 'b10-fault', text: tr('Thử một lỗi giám sát (cạn nước / quá tải / mất nguồn / đứt dây)', '測試一項監視異常 (缺水／過載／電源故障／斷線)', 'Test one supervised fault (low water / overload / power fail / open wire)'),
          check: function (s, sim) { return !!(sim.pumpRoom && (sim.pumpRoom.supervisory || sim.pumpRoom.openFault)); } }
      ]
    };
  };
})(window);
