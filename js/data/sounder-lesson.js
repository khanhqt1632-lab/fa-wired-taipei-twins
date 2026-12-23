(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: TT-2506068, sơ đồ 聲光警報 (RM 6 ← EPS +, 7 → ba còi đèn song song); mã dây SS, AB theo 3.Cable.dwg.
  var wire = Kit.wireList({ bus: 'bus', rm: 'bus', supply: 'power', feed: 'power', ctrl: 'ctrl', link1: 'ctrl', link2: 'ctrl', ret: 'ret', ret1: 'ret', ret2: 'ret' });
  wire.loop();
  wire('DOM:LA+', 'RM:3', 'L', 'rm', 0); wire('DOM:LA-', 'RM:4', 'L', 'rm', 1);
  wire('DOM:LB+', 'RM:3', 'L', 'rm', 0); wire('DOM:LB-', 'RM:4', 'L', 'rm', 1);
  wire.pair('EPS:SS', 'DOM:SS', 'SS', 'supply');
  wire('DOM:SS+', 'RM:6', 'SS', 'feed', 0);
  wire('RM:7', 'AV1:+', 'AB', 'ctrl', 0); wire('AV1:+', 'AV2:+', 'AB', 'link1', 0); wire('AV2:+', 'AV3:+', 'AB', 'link2', 0);
  wire('DOM:SS-', 'AV1:-', 'AB', 'ret', 1); wire('AV1:-', 'AV2:-', 'AB', 'ret1', 1); wire('AV2:-', 'AV3:-', 'AB', 'ret2', 1);

  FA.sounderLesson = function (chapter) {
    return {
      id: 5, chapter: 2, chapterTitle: chapter, slug: 'horn-strobe', sceneType: 'sounder_strobes', kit: true, cableCode: 'SS', eolValue: 0,
      title: tr('5. Còi đèn báo cháy 聲光警報 (RM 4090-9002, NO 6–7)', '5. 聲光警報與控制模組 RM 4090-9002 (NO 6–7)', '5. Horn Strobes 聲光警報 (RM 4090-9002, NO 6–7)'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9002 RM', 'EPS 24 VDC', 'System Sensor L-Series × 3'], devices: ['horn-strobe', 'pbl-domino'],
      sourceRef: 'TT-2506068 · 聲光警報 · DS-25001-2 (3-135–3-138)',
      summary: tr('RM 4090-9002 đóng ngắt nguồn 24 VDC từ EPS cho ba còi đèn mắc song song. Lúc chờ tiếp điểm 6–7 hở nên còi đèn không có điện. Khi có cháy, FACP ra lệnh cho RM đóng 6–7, cả ba còi đèn kêu và chớp cùng lúc.',
        'RM 4090-9002 控制 EPS 24 VDC 供應三只並聯聲光警報。待機時 6–7 開路，聲光無電；火警時總機命令 RM 閉合 6–7，三只聲光同時鳴響與閃光。',
        'The RM 4090-9002 switches 24 VDC from the EPS to three horn strobes in parallel. In standby contact 6–7 is open and they have no power. On a fire alarm the FACP closes 6–7 and all three sound and flash together.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, panelLatched: false, silence: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', firedOnce: false },
      resetState: { silence: false },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('silence', 'Tắt âm tại FACP', '總機靜音', 'Silence at the FACP'),
        toggle('coversOpen', 'Mở cửa tủ EPS và mặt còi đèn xem cọc', '開啟 EPS 箱門與聲光面蓋查看端子', 'Open the EPS door and horn strobe fronts to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'],
          ['power', 'EPS + đến RM 6 (COM)', 'EPS + 至 RM 6 (COM)', 'EPS + to RM 6 (COM)'],
          ['ctrl', 'RM 7 (NO) đến ba còi đèn', 'RM 7 (NO) 至三只聲光', 'RM 7 (NO) to the horn strobes'],
          ['ret', 'Dây − đến ba còi đèn', '− 線至三只聲光', '− wire to the horn strobes']]),
        toggle('power24On', 'Nguồn EPS 24 VDC', 'EPS 24 VDC 電源', 'EPS 24 VDC output'),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl,
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['cut', 'Đứt dây giữa còi đèn #1 và #2', '#1 與 #2 之間斷線', 'Broken wire between #1 and #2'],
          ['nc', 'Đấu nhầm sang 5 (NC)', '誤接至 5 (NC)', 'Miswired to 5 (NC)']])
      ],
      terminalPairs: wire.list,
      specs: [
        'Domino GD40-25A-12P: LA+ LA− LB+ LB− SS+ SS−. EPS 24 VDC cấp nguồn còi đèn theo Line SS (2,0 mm² FR); dây điều khiển từ RM ra còi đèn là Line AB (1,6 mm² HR) theo 3.Cable.dwg.',
        'RM 4090-9002 Relay IAM: 3 +IDNET, 4 −IDNET, 5 N.C., 6 COM, 7 N.O.; chân 1, 2, 8 để trống. Tiếp điểm 2 A @ 24 VDC.',
        'Ba 聲光警報 System Sensor L-Series (P2RL đỏ, 24 VDC) mắc song song, mỗi cái hai cọc + và −. Dòng thực tế tra theo mức candela và âm lượng cài trên máy.',
        'Mạch còi đèn đi qua tiếp điểm RM nên không có điện trở EOL. FACP không phát hiện được đứt dây ra còi đèn.'
      ], sequence: [
        'Chờ: RM không tác động, tiếp điểm 6–7 (NO) hở, ba còi đèn không có điện. FACP giám sát địa chỉ RM qua IDNet.',
        'Có cháy: FACP nhận báo cháy (đầu báo hoặc nút nhấn), chốt ALARM và ra lệnh RM của vùng đó. Tiếp điểm 6–7 đóng, +24 V đi từ EPS qua 6–7 đến ba còi đèn; còi kêu, đèn chớp cùng lúc.',
        'Bấm tắt âm tại FACP: RM nhả, còi và đèn tắt nhưng tủ vẫn ở ALARM. Có báo cháy mới thì kêu lại.',
        'Hết cháy, Reset tại FACP: RM về trạng thái chờ, 6–7 hở.',
        'Mất nguồn EPS: FACP báo TROUBLE nguồn; nếu có cháy lúc này RM vẫn đóng nhưng còi đèn không kêu.'
      ], notes: [
        'Phải lấy điện ra ở chân 7 (NO). Đấu nhầm chân 5 (NC) thì còi đèn kêu suốt lúc bình thường và tắt khi có cháy.',
        'Dây − đi thẳng từ domino đến ba còi đèn, không qua RM. Nối tiếp từng máy (vào cọc máy này rồi sang máy kế), không rẽ nhánh giữa đường.'
      ],
      goals: [
        { id: 'b5-alarm', text: tr('Báo cháy: RM đóng 6–7, cả ba còi đèn kêu và chớp', '火警：RM 閉合 6–7，三只聲光同時動作', 'Fire alarm: RM closes 6–7 and all three horn strobes operate'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.latched && sim.kit.on.every(Boolean)); } },
        { id: 'b5-cut', text: tr('Thử đứt dây sau còi đèn #1 khi đang báo cháy: xem cái nào không kêu', '火警中模擬 #1 後斷線，觀察未動作之聲光', 'Break the wire after #1 during an alarm and see which ones stay silent'),
          check: function (s, sim) { return !!(sim.kit && s.kitFault === 'cut' && sim.kit.on[0] && !sim.kit.on[1]); } },
        { id: 'b5-reset', text: tr('Tắt tín hiệu cháy, Reset tại FACP để còi đèn dừng', '解除火警輸入並於總機復歸，聲光停止', 'Clear the fire input and reset at the FACP to stop the horn strobes'),
          check: function (s, sim) { return !!(s.firedOnce && sim.kit && !sim.kit.latched && s.kitFault === 'none' && !sim.kit.on.some(Boolean)); } }
      ]
    };
  };
})(window);
