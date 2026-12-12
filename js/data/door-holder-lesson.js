(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired;
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }

  // Nguồn: 4. SO DO DAU DAY/8.CUA TU.dwg, khung "磁力門叩與控制模組配線圖 / MAGETIC LOCK WIRING DIAGRAM".
  // Cách đấu và kịch bản theo 8. REPORT/CAU_HOI_BAI_6_CUA_TU.md đã trả lời (12/12/2026).
  // RM = Simplex 4090-9002 Relay IAM (catalogue 8.1 MODULE RM): 3 +IDNET, 4 −IDNET, 5 N.C., 6 COM, 7 N.O.
  var wires = [];
  var traceGroups = {
    bus: 'bus', supply: 'power', feed: 'power', feedLink: 'power',
    ret: 'relay', hold: 'relay', holdLink: 'relay'
  };
  function wire(from, to, code, branch, pole) {
    wires.push({ id: from + '>' + to, from: from, to: to, code: code, cableSpecified: true, branch: branch,
      traceGroup: traceGroups[branch], pole: pole, label: from + ' → ' + to });
  }
  ['+', '-'].forEach(function (sign, i) {
    wire('FACP:IDNet LA' + sign, 'DOM:LA' + sign, 'L', 'bus', i);
    wire('FACP:IDNet LB' + sign, 'DOM:LB' + sign, 'L', 'bus', i);
  });
  // Vòng Class A đi và về tại RM: hai dây dương chung cọc 3, hai dây âm chung cọc 4 (câu 3).
  wire('DOM:LA+', 'RM:3', 'L', 'bus', 0);
  wire('DOM:LB+', 'RM:3', 'L', 'bus', 0);
  wire('DOM:LA-', 'RM:4', 'L', 'bus', 1);
  wire('DOM:LB-', 'RM:4', 'L', 'bus', 1);
  // Nguồn R cấp cho cửa từ (câu 4: S cấp cho damper, R cấp cho cửa từ).
  wire('EPS:R+', 'DOM:R+', 'R', 'supply', 0);
  wire('EPS:R-', 'DOM:R-', 'R', 'supply', 1);
  // R+ cấp thẳng song song cho hai ER; R− đi qua tiếp điểm thường đóng 5–6 của RM rồi ra hai ER.
  wire('DOM:R+', 'ER1:+', 'R', 'feed', 0);
  wire('ER1:+', 'ER2:+', 'R', 'feedLink', 0);
  wire('DOM:R-', 'RM:5', 'R', 'ret', 1);
  wire('RM:6', 'ER1:-', 'R', 'hold', 1);
  wire('ER1:-', 'ER2:-', 'R', 'holdLink', 1);

  FA.doorHolderLesson = function (chapter) {
    return {
      id: 6, chapter: 2, chapterTitle: chapter, slug: 'magnetic-door-lock', sceneType: 'door_holder', cableCode: 'R', eolValue: 0,
      title: tr('6. Hít cửa từ cửa chống cháy 磁力門扣 ER/D (RM 4090-9002, NC 5–6)',
        '6. 防火門磁力門扣 ER/D 與控制模組 RM', '6. Fire Door Electromagnetic Holder ER/D (RM 4090-9002)'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9002 RM', 'ER/D × 2', '防火門'],
      sourceRef: '8.CUA TU.dwg · 磁力門叩與控制模組配線圖 · 8. REPORT / CAU_HOI_BAI_6_CUA_TU',
      summary: tr('Lúc bình thường, tiếp điểm thường đóng 5–6 của RM 4090-9002 cấp điện cho hai nam châm hít cửa ER/D, giữ hai cánh cửa chống cháy mở để người qua lại. Khi có cháy, FACP ra lệnh cho RM, tiếp điểm 5–6 hở, hai ER mất điện và bộ tự đóng kéo hai cánh đóng lại để ngăn khoang cháy.',
        '平時 RM 4090-9002 常閉接點 5–6 供電給兩只磁力門扣 ER/D，吸住兩扇防火門保持開啟供人員通行。火警時總機命令 RM 動作，5–6 斷開，ER 失電，自動關門器將兩扇門關閉以區劃防火區劃。',
        'In standby the normally closed contact 5–6 of the RM 4090-9002 powers both ER/D holders, keeping the two fire door leaves open for people to pass. On a fire alarm the FACP operates the RM, 5–6 opens, both holders release and the door closers shut both leaves to separate the fire compartments.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, panelLatched: false, doorPush: false,
        leafHeld1: false, leafHeld2: false, holderFired: false, coversOpen: false, holderTrace: 'all', holderFault: 'none' },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('doorPush', 'Đẩy cửa áp vào hít', '推門吸附於磁力門扣', 'Push the leaves onto the holders'),
        toggle('coversOpen', 'Mở nắp hít cửa / RM xem chân', '開蓋查看門扣及 RM 端子', 'Open holder and RM covers to see terminals'),
        { key: 'holderTrace', type: 'select', label: tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), options: [
          { value: 'all', label: tr('Tất cả dây', '全部線路', 'All wires') },
          { value: 'bus', label: tr('Vòng IDNet', 'IDNet 迴路', 'IDNet loop') },
          { value: 'power', label: tr('Nguồn R+ đến hai ER', 'R+ 電源至兩只 ER', 'R+ supply to both ERs') },
          { value: 'relay', label: tr('R− qua RM NC 5–6 đến hai ER', 'R− 經 RM 常閉 5–6 至兩只 ER', 'R− through RM NC 5–6 to both ERs') }
        ] },
        toggle('power24On', 'Nguồn EPS 24 VDC', 'EPS 24 VDC 電源', 'EPS 24 VDC output'),
        { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') },
        { key: 'holderFault', type: 'select', label: tr('Thử lỗi', '故障模擬', 'Fault test'), options: [
          { value: 'none', label: tr('Không lỗi', '無故障', 'No fault') },
          { value: 'eps', label: tr('Mất nguồn EPS', 'EPS 失電', 'EPS power lost') },
          { value: 'cutEr2', label: tr('Đứt dây ra ER#2', 'ER#2 線路斷線', 'Broken wire to ER#2') },
          { value: 'noWire', label: tr('Đấu nhầm sang 7 (NO)', '誤接至 7 (NO)', 'Miswired to 7 (NO)') }
        ] }
      ],
      terminalPairs: wires,
      specs: [
        'Domino GD40-25A-12P: LA+ LA− LB+ LB− R+ R−. EPS 24 VDC cấp R+/R−. Mã R là nguồn cho cửa từ (S là nguồn cho damper).',
        'RM 4090-9002 Relay IAM: 3 +IDNET, 4 −IDNET, 5 N.C., 6 COM, 7 N.O.; chân 1, 2, 8 để trống. Tiếp điểm C 2 A @ 24 VDC, thân nhựa đen, tấm gá thép mạ kẽm, lắp hộp vuông 4".',
        'Vòng IDNet Class A đi và về tại RM: LA+ và LB+ chung cọc 3, LA− và LB− chung cọc 4.',
        'Hít cửa từ 磁力門扣 ER/D × 2: nam châm tròn trên mặt âm tường, đế hít tròn trên cánh cửa. 24 VDC, chờ 0,05 A/cái, báo cháy 0 A (catalogue 3-45). Mất điện là nhả (fail-safe).',
        'Cửa chống cháy thép 1 giờ, khung 1800 × 2100, hai cánh 900, mở theo hướng thoát nạn, mỗi cánh một bộ tự đóng, có bộ chỉnh thứ tự đóng 順位器, tay gạt, biển "非本公司人員 請勿進入".',
        'Mạch ra ER không có EOL nên FACP không phát hiện được đứt dây ra ER.'
      ],
      sequence: [
        'Chờ: RM không tác động, tiếp điểm 5–6 (NC) đóng. R+ cấp thẳng cho ER#1 và ER#2, R− đi qua 5–6 rồi ra hai ER. Đẩy hai cánh áp vào nam châm, cửa được giữ mở cho người qua lại.',
        'Có cháy: FACP chốt tín hiệu cháy và ra lệnh cho RM qua IDNet. Tiếp điểm 5–6 hở, hai ER mất điện, bộ tự đóng kéo hai cánh đóng lại (順位器 cho cánh phụ bên trái đóng trước, cánh chính bên phải đóng sau) để ngăn khoang cháy.',
        'Tắt tín hiệu cháy rồi Reset tại FACP: RM trở về, 5–6 đóng lại, ER có điện nhưng cửa vẫn đóng cho đến khi người đẩy cánh áp lại vào hít.',
        'Mất nguồn EPS: cả hai ER mất điện, cửa tự đóng (an toàn khi mất điện), FACP báo lỗi nguồn.'
      ],
      notes: [
        'Không đấu nhầm sang chân 7 (NO): lúc chờ ER không có điện nên cửa không giữ mở được, khi cháy RM đóng 6–7 làm ER có điện, ngược nguyên tắc fail-safe.',
        'Dây vẽ theo quy tắc chung (docs/QUY_TAC_HIEN_THI_DAY_3D.md), Bài 12 là chuẩn. Đã bỏ khóa từ kiểm soát ra vào (câu 11).'
      ],
      goals: [
        { id: 'b6-hold', text: tr('Ở trạng thái chờ, đẩy hai cánh áp vào hít để cửa được giữ mở', '待機時推門吸附，使兩扇門保持開啟', 'In standby, push both leaves onto the holders so the door stays open'),
          check: function (s, sim) { return !!(sim.doorHolder && sim.doorHolder.standbyHeld); } },
        { id: 'b6-fire', text: tr('Báo cháy: RM hở 5–6, hai ER mất điện, hai cánh tự đóng', '火警：RM 斷開 5–6，兩只 ER 失電，兩扇門自動關閉', 'Fire alarm: RM opens 5–6, both ERs release and both leaves close'),
          check: function (s, sim) { return !!(sim.doorHolder && sim.doorHolder.releasedByFire); } },
        { id: 'b6-reset', text: tr('Reset tại FACP rồi đẩy cửa áp lại vào hít', '總機復歸後再推門吸附', 'Reset at the FACP, then push the leaves back onto the holders'),
          check: function (s, sim) { return !!(s.holderFired && sim.doorHolder && sim.doorHolder.standbyHeld); } }
      ]
    };
  };
})(window);
