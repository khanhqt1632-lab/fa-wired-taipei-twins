(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: TT-2506068, sơ đồ 水池減水警報 (IM 4, 3 → tiếp điểm, 6,8 kΩ tại tiếp điểm); S4090-0001.
  var wire = Kit.wireList({ bus: 'bus', im: 'bus', sig: 'sig', sig2: 'sig', eol: 'eol' });
  wire.loop();
  wire('DOM:LA+', 'IM:1', 'L', 'im', 0); wire('DOM:LA-', 'IM:2', 'L', 'im', 1);
  wire('DOM:LB+', 'IM:1', 'L', 'im', 0); wire('DOM:LB-', 'IM:2', 'L', 'im', 1);
  wire('IM:4', 'FLOAT:1', 'L1', 'sig', 0); wire('IM:3', 'FLOAT:2', 'L1', 'sig2', 1);
  wire.free('FLOAT:1', 'EOL68:A', 'L1', 'eol', 0); wire.free('FLOAT:2', 'EOL68:B', 'L1', 'eol', 1);

  FA.tankLesson = function (chapter) {
    return {
      id: 8, chapter: 3, chapterTitle: chapter, slug: 'water-tank-low', sceneType: 'tank_low', kit: true, cableCode: 'L1', eolValue: 0,
      title: tr('8. Báo cạn bể nước chữa cháy 水池減水警報 (IM 4090-9001)', '8. 消防水池減水警報 (IM 4090-9001)', '8. Fire Water Tank Low-Level Signal 水池減水警報 (IM 4090-9001)'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9001 IM', '浮球開關'], devices: ['float-switch', '4081-eols', 'pbl-domino'],
      sourceRef: 'TT-2506068 · 水池減水警報 · S4090-0001',
      summary: tr('IM 4090-9001 giám sát tiếp điểm phao trong bể nước chữa cháy. Khi bơm chữa cháy hút nước đến mức cạn, phao đóng tiếp điểm và FACP báo SUPERVISORY để người trực cấp nước bổ sung.',
        'IM 4090-9001 監視消防水池浮球接點。消防泵浦抽水至低水位時，浮球接點閉合，總機顯示 SUPERVISORY，通知值班人員補水。',
        'The IM 4090-9001 supervises the float contact in the fire water tank. When the fire pump draws the tank down to the low point, the float closes its contact and the FACP shows SUPERVISORY so the staff can refill it.'),
      defaults: { idnetOn: true, power24On: true, pumpRun: false, refill: false, level: 100, floatLow: false, panelLatched: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', lowSeen: false },
      controls: [
        toggle('pumpRun', 'Có cháy: bơm chữa cháy hút nước', '火警：消防泵浦抽水', 'Fire: the fire pump draws water'),
        toggle('refill', 'Mở van cấp bù nước', '開啟補水閥', 'Open the refill valve'),
        toggle('coversOpen', 'Mở nắp hộp nối phao xem cọc', '開啟浮球接線盒蓋查看端子', 'Open the float junction box to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'],
          ['sig', 'IM 4–3 đến phao', 'IM 4–3 至浮球', 'IM 4–3 to the float'], ['eol', 'Trở 6,8 kΩ tại phao', '浮球端 6.8 kΩ', '6.8 kΩ at the float']]),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl,
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['cut', 'Đứt dây ra phao', '至浮球斷線', 'Broken wire to the float'],
          ['noEol', 'Mất trở 6,8 kΩ', '6.8 kΩ 遺失', '6.8 kΩ missing'],
          ['short', 'Chập hai dây ra phao', '至浮球兩線短路', 'Shorted float wires']])
      ],
      terminalPairs: wire.list,
      specs: [
        'IM 4090-9001: 1 +IDNET, 2 −IDNET, 3 IN−, 4 IN+. Cọc 4 và 3 nối tiếp điểm báo cạn 水池減水警報 (TT-2506068, sơ đồ số 1).',
        'Trở cuối tuyến 6,8 kΩ ½ W mắc song song với tiếp điểm, đặt tại phao. Dây từ IM đến tiếp điểm dài tối đa 152 m (S4090-0001).',
        'Phao mức nước loại tiếp điểm khô, chọn chế độ đóng khi nước cạn. Hồ sơ dự án không ghi model.',
        'Mức báo cạn và mức nhả trong bài (25 % và 40 %) là giá trị minh họa; mức thật theo tính toán bể nước.'
      ], sequence: [
        'Chờ: bể đầy, tiếp điểm phao hở, IM đo được 6,8 kΩ. FACP bình thường.',
        'Có cháy: bơm chữa cháy (Bài 10) hút nước cấp cho sprinkler và họng nước, mực nước trong bể hạ dần.',
        'Nước cạn đến mức báo: phao đóng tiếp điểm, IM đo gần 0 Ω và gửi địa chỉ về FACP. Tủ hiện SUPERVISORY 水池減水警報, kêu còi giám sát để người trực đi cấp nước bổ sung.',
        'Bơm vẫn chạy: tín hiệu cạn nước không dừng bơm chữa cháy và không báo cháy.',
        'Cấp bù nước quá mức nhả, phao hở lại. Reset tại FACP để xóa SUPERVISORY.',
        'Đứt dây hoặc mất trở 6,8 kΩ: IM đo hở mạch, FACP báo TROUBLE và không còn thấy được tín hiệu cạn nước.'
      ], notes: [
        'Đặt trở 6,8 kΩ ở phao, không đặt trong hộp IM. Đặt ở IM thì đứt dây ra phao mà tủ vẫn báo bình thường.',
        'Bài này báo SUPERVISORY (giám sát thiết bị chữa cháy), không phải ALARM.'
      ],
      goals: [
        { id: 'b8-low', text: tr('Cho bơm hút nước đến mức cạn, FACP báo SUPERVISORY', '泵浦抽水至低水位，總機顯示 SUPERVISORY', 'Run the pump until the tank is low and the FACP shows SUPERVISORY'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.float && sim.kit.reported); } },
        { id: 'b8-cut', text: tr('Thử đứt dây ra phao: FACP báo TROUBLE', '模擬至浮球斷線：總機顯示 TROUBLE', 'Break the wire to the float: the FACP shows TROUBLE'),
          check: function (s, sim) { return !!(sim.kit && s.kitFault === 'cut' && sim.kit.point.state === 'open'); } },
        { id: 'b8-refill', text: tr('Dừng bơm, cấp bù nước rồi Reset tại FACP', '停止泵浦、補水後於總機復歸', 'Stop the pump, refill the tank and reset at the FACP'),
          check: function (s, sim) { return !!(s.lowSeen && sim.kit && !sim.kit.float && !sim.kit.reported && sim.kit.point.state === 'normal'); } }
      ]
    };
  };
})(window);
