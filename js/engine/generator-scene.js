/* Bài 21 · IO khởi động và nhận tín hiệu chạy của máy phát, IM#1 lỗi máy phát, IM#2 lỗi ổ cắm khẩn cấp.
 * Nguồn: TT-2506068 (發電機, 緊急電源插座). Số cọc tủ máy phát không có trong hồ sơ: dùng tên chức năng. */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;
  var CRANK = 3;

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.link;
    var latched = !!(s.fireInput || s.panelLatched), relay = latched && bus, startCmd = relay && !gap.start;
    var want = startCmd || !!s.mainsLost, crank = s.crank || 0, failed = f === 'gen' && want && crank >= CRANK;
    var running = want && crank >= CRANK && f !== 'gen';
    var next = want && crank < CRANK ? { id: 'crank-' + crank, ms: 700, set: { crank: crank + 1 } } : !want && crank ? { id: 'stop-' + crank, ms: 500, set: { crank: crank - 1 } } : null;
    var hot = (!s.mainsLost || running) && !gap.mains, trip = f === 'outlet', outlet = hot && !trip;
    var points = {
      run: Kit.supervised({ open: f === 'cut' || !!gap.run || !running && !!gap.eolRun, closed: running }),
      gen: Kit.supervised({ open: !!gap.fault || !failed && !!gap.eolFault, closed: failed }),
      out: Kit.supervised({ open: !!gap.outFault || !trip && !!gap.eolOut, closed: trip })
    };
    var runReported = bus && points.run.state === 'closed', sysState, text, issues = [];
    if (points.gen.state === 'closed') issues.push(L('IM#1: máy phát không nổ máy', 'IM#1：發電機故障', 'IM#1: generator failed to start'));
    if (points.out.state === 'closed') issues.push(L('IM#2: aptomat ổ cắm khẩn cấp nhảy', 'IM#2：緊急電源插座跳脫', 'IM#2: emergency outlet breaker tripped'));
    ['run', 'gen', 'out'].forEach(function (k, i) { if (points[k].state === 'open') issues.push(L('Hở mạch giám sát ', '監視線路開路 ', 'Open supervised circuit ') + ['IO 1–2', 'IM#1', 'IM#2'][i]); });
    var genText = running ? L('máy phát đang chạy', '發電機運轉中', 'generator running') : want && !failed ? L('máy phát đang đề', '發電機啟動中', 'generator cranking') : L('máy phát dừng', '發電機停止', 'generator stopped');
    if (!bus) { sysState = 'TROUBLE'; text = L('LỖI: Hở vòng IDNet · FACP không khởi động được máy phát.', '異常：IDNet 迴路開路 · 總機無法啟動發電機。', 'FAULT: IDNet loop open · the FACP cannot start the generator.'); }
    else if (latched) {
      sysState = 'ALARM';
      text = L('Báo cháy · IO đóng 6–7, ', '火警 · IO 閉合 6–7，', 'Fire alarm · the IO closed 6–7, ') + genText + (runReported ? L(', FACP đã nhận 運轉監視.', '，總機已收到運轉監視。', ', the FACP received 運轉監視.') : '.') + (issues.length ? ' ' + issues.join(' · ') + '.' : '');
      if (!s.fireInput) text += L(' Tín hiệu cháy đã tắt: bấm Reset tại FACP.', ' 火警輸入已解除：請於總機復歸。', ' Fire input cleared: press Reset at the FACP.');
    } else if (issues.length) { sysState = 'TROUBLE'; text = L('LỖI: ', '異常：', 'FAULT: ') + issues.join(' · ') + '.'; }
    else if (s.mainsLost || runReported) { sysState = 'SUPERVISORY'; text = (s.mainsLost ? L('Mất điện lưới · ', '市電中斷 · ', 'Mains lost · ') : '') + genText + (outlet ? L(', ổ cắm khẩn cấp có điện.', '，緊急電源插座有電。', ', the emergency outlet is live.') : L(', ổ cắm khẩn cấp chưa có điện.', '，緊急電源插座尚無電。', ', the emergency outlet has no power yet.')); }
    else { sysState = 'NORMAL'; text = L('Bình thường · có điện lưới, máy phát chờ, ba đường giám sát đo 6,8 kΩ.', '正常 · 市電供應，發電機待機，三組監視均為 6.8 kΩ。', 'Normal · mains on, generator on standby, all three supervised circuits read 6.8 kΩ.'); }
    function pt(name, p, on) { return part(name, p.ohms, p.state === 'open' ? 'TROUBLE' : p.state === 'closed' ? on : 'OK', p.state === 'open' ? 'trouble' : p.state === 'closed' ? (on === 'RUN' ? 'live' : 'trouble') : 'ok'); }
    return {
      state: { latched: latched, relay: relay, running: running, cranking: want && !running && !failed, failed: failed, runReported: runReported, outlet: outlet, trip: trip, hot: hot, mains: !s.mainsLost, points: points, cut: f === 'cut', next: next,
        relays: { IO: relay }, live: { GEN: running, OUTLET: outlet },
        branches: { bus: bus, link: bus, start: startCmd, run: bus && points.run.state !== 'open', eolRun: bus && points.run.state === 'normal', fault: bus && points.gen.state !== 'open', eolFault: bus && points.gen.state === 'normal', outFault: bus && points.out.state !== 'open', eolOut: bus && points.out.state === 'normal', mains: hot },
        latch: { panelLatched: latched, ranOnce: !!s.ranOnce || running && latched } },
      sysState: sysState, bannerText: text, loadActive: running, relayEnergized: relay, eolText: '6.8 kΩ × 3', dcV: 0,
      parts: [pt('IO 1–2 · 運轉監視', points.run, 'RUN'), pt('IM#1 · 故障監視', points.gen, 'FAULT'), pt('IM#2 · 電源插座故障', points.out, 'FAULT'),
        part(L('Máy phát', '發電機', 'Generator'), genText, running ? 'RUN' : failed ? 'FAIL' : want ? 'START' : 'STOP', running ? 'live' : failed ? 'trouble' : want ? 'live' : 'off'),
        part(L('Ổ cắm khẩn cấp', '緊急電源插座', 'Emergency outlet'), outlet ? 'AC 110 V' : '0 V', outlet ? 'ON' : 'OFF', outlet ? 'live' : 'off')],
      maths: [{ title: 'IO 1–2 / IM#1 / IM#2', formula: points.run.ohms + ' · ' + points.gen.ohms + ' · ' + points.out.ohms, note: L('6,8 kΩ là bình thường, ≈ 0 Ω là tiếp điểm đóng, ∞ là đứt dây', '6.8 kΩ 正常，≈ 0 Ω 接點閉合，∞ 斷線', '6.8 kΩ is normal, ≈ 0 Ω is contact closed, ∞ is a broken wire') },
        { title: 'SC1', formula: '22 mm² × 2C + 8 mm² PE', note: L('Ổ cắm khẩn cấp: AC 110 V, 15 A, có tiếp địa (Tiêu chuẩn PCCC Đài Loan, điều 191)', '緊急電源插座：AC 110 V、15 A、接地型 (設置標準第 191 條)', 'Emergency outlet: AC 110 V, 15 A, grounded (Taiwan fire standard, article 191)') }]
    };
  }

  FA.registerKitScene('generator_link', {
    modules: { IO: [-1.22, 2.50, 0.72], IM1: [-1.22, 1.46, 0.74], IM2: [-1.22, 0.55, 0.74] },
    titles: { GEN: [tr('Tủ máy phát', '發電機盤', 'Generator panel'), 'ST 啟動點 · RN 運轉 · FT 故障'], OUTLET: [tr('Ổ cắm khẩn cấp', '緊急電源插座', 'Emergency outlet'), 'AC 110 V · 15 A'], EOL1: ['EOL 6.8 kΩ', 'IO 1–2'], EOL2: ['EOL 6.8 kΩ', 'IM#1'], EOL3: ['EOL 6.8 kΩ', 'IM#2'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-']);
      var g = b.body(0.95, 2.05, 1.25, 1.65, 0xc7ced4, { id: 'gen', name: L('Tủ máy phát', '發電機盤', 'Generator panel'), title: L('Tủ máy phát 發電機盤 (ATS)', '發電機盤 (ATS)', 'Generator panel 發電機盤 (ATS)') });
      b.face(g, [k.running ? 'RUN 60 Hz' : k.cranking ? 'CRANK' : k.failed ? 'FAIL' : 'READY'], 0.46, 0.16, 0.08, 0.62, -0.02, { bg: '#0b1220', color: k.running ? '#86efac' : k.failed ? '#f87171' : '#fde68a' });
      [[0x22c55e, k.running, 'RUN'], [0xfacc15, k.cranking, 'START'], [0xef4444, k.failed, 'FAULT']].forEach(function (d, i) { b.lamp(g, 0.18, 0.36 - i * 0.16, 0, d[0], d[1], 0.03); b.tag(g, d[2], 0.38, 0.36 - i * 0.16, 0.03, 0.045); });
      b.strip('GEN', [['ST1', 'ST1'], ['ST2', 'ST2'], ['RN1', 'RN1'], ['RN2', 'RN2'], ['FT1', 'FT1'], ['FT2', 'FT2']], 0.42, 2.66, { side: 'r', pitch: 0.19, labelH: 0.042 });
      b.eol('EOL1', 6800, 0.78, 2.185, true); b.eol('EOL2', 6800, 0.78, 1.805, true);
      b.strip('GEN', ['L', 'N', 'PE'], 1.48, 1.72, { side: 'l', pitch: 0.17 });
      // Tổ máy phát
      var m = b.group(1.55, 0.42, -0.16); b.avoid(1.5, 0.42, 1.9, 0.85);
      b.box(m, [1.75, 0.10, 0.34], [0, -0.34, 0], 0x1f2937); b.box(m, [0.85, 0.50, 0.30], [-0.35, -0.03, 0], 0xca8a04, 0x713f12); b.cylX(m, 0.21, 0.50, 0.36, -0.06, 0, 0x94a3b8);
      b.cylX(m, 0.03, 0.4, -0.35, 0.28, 0, 0x4b5563); b.cylY(m, 0.03, 0.22, -0.55, 0.32, 0, 0x4b5563);
      var fan = b.box(m, [0.36, 0.05, 0.02], [-0.62, -0.04, 0.17], 0xe5e7eb); var fan2 = b.box(m, [0.05, 0.36, 0.02], [-0.62, -0.04, 0.17], 0xe5e7eb);
      if (k.running || k.cranking) [fan, fan2].forEach(function (o) { b.anim.spinners.push({ obj: o, axis: 'z', speed: k.running ? 0.4 : 0.1 }); });
      if (k.running) b.smoke(m, -0.55, 0.50, 0, 0xcbd5e1, 2);
      b.tag(m, L('Máy phát 發電機', '發電機', 'Generator 發電機') + (k.running ? ' · RUN' : ''), 0.30, 0.30, 0.18, 0.065, { color: k.running ? '#86efac' : '#f8fafc' });
      // Ổ cắm khẩn cấp: hộp đỏ, đèn đỏ phía trên, hai ổ có tiếp địa
      var o = b.body(3.45, 1.75, 1.15, 1.35, 0xb91c1c, { d: 0.18, id: 'outlet', name: L('Ổ cắm khẩn cấp', '緊急電源插座', 'Emergency outlet'), title: '緊急電源插座', titleGap: 0.26 });
      b.lamp(o, 0.1, 0.72, -0.05, 0xef4444, k.outlet, 0.06);
      [0.30, 0].forEach(function (y) { b.box(o, [0.34, 0.24, 0.03], [0.22, y, -0.01], 0xf8fafc, 0x7f1d1d); [-0.06, 0.06].forEach(function (x) { b.box(o, [0.022, 0.08, 0.01], [0.22 + x, y + 0.03, 0.012], 0x111827, false); }); b.cylZ(o, 0.02, 0.01, 0.22, y - 0.06, 0.012, 0x111827); });
      b.box(o, [0.16, 0.22, 0.05], [0.22, -0.34, 0], 0x1f2937); b.box(o, [0.05, 0.08, 0.05], [0.22, -0.34 + (k.trip ? -0.05 : 0.05), 0.04], k.trip ? 0xfacc15 : 0xf8fafc);
      b.tag(o, k.trip ? 'TRIP' : k.outlet ? 'AC 110 V' : '0 V', 0.22, -0.55, 0.06, 0.06, { color: k.outlet ? '#86efac' : '#fde68a' });
      b.strip('OUTLET', ['L', 'N', 'PE'], 2.98, 2.24, { side: 'r', pitch: 0.17 });
      b.strip('OUTLET', ['FT1', 'FT2'], 2.98, 1.52, { side: 'r', pitch: 0.17, labelH: 0.04 });
      b.eol('EOL3', 6800, 3.30, 1.435, true);
      b.tag(b.g, k.mains ? L('Điện lưới: có', '市電：正常', 'Mains: on') : L('Điện lưới: MẤT', '市電：中斷', 'Mains: LOST'), 3.5, 0.60, 0.05, 0.08, { color: k.mains ? '#86efac' : '#fca5a5' });
      if (k.cut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), 0.0, 2.42, 0.14, 0.06, { color: '#fecaca' });
    }
  });
})(window);
