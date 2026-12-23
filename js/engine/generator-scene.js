/* Bài 21 · IO khởi động và nhận tín hiệu chạy của máy phát, IM#1 lỗi máy phát, IM#2 lỗi ổ cắm khẩn cấp.
 * Nguồn: TT-2506068 (發電機, 緊急電源插座); ổ cắm nằm trong tủ chữa cháy tích hợp E-TYPE 埋入式消防箱, DS-24002-4 trang 34. Số cọc tủ máy phát không có trong hồ sơ: dùng tên chức năng. */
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

  /* Tủ chữa cháy tích hợp E-TYPE (埋入式消防箱, DS-24002-4 trang 34): thân 800 × 1300 × 220 mm, thép 2,0 mm.
   * Ngăn trên bên trái: 火警燈, 指示燈, 電話插孔, 火警發信機, bên trong là tấm gá module và 端子排.
   * Ngăn trên bên phải: 緊急電源插座 110 V, bên trong có NFB 1P × 2 và hai ổ cắm. Ngăn dưới: 消防栓 / 出水口 / 水帶箱.
   * Ngăn trên vẽ cao hơn tỉ lệ thật để thấy rõ cọc. */
  function hydrantCabinet(b, k) {
    var X = 5.35, W = 2.50, cream = 0xe9e2cf, fin = { rough: 0.55, metal: 0.15 }, i;
    var frame = b.group(X, 1.70, 0);
    b.box(frame, [W + 0.12, 3.46, 0.03], [0, 0, -0.33], cream, 0x7c745f, fin);
    [-1, 1].forEach(function (d) { b.box(frame, [0.05, 3.46, 0.10], [d * (W / 2 + 0.035), 0, 0.06], cream, 0x7c745f, fin); b.box(frame, [W + 0.12, 0.05, 0.10], [0, d * 1.705, 0.06], cream, 0x7c745f, fin); });
    b.tag(b.g, L('Tủ chữa cháy tích hợp 埋入式消防箱 E-TYPE', '綜合消防箱 埋入式 E-TYPE', 'Integrated hydrant cabinet 埋入式消防箱 E-TYPE'), X, 3.54, 0.08, 0.075, { color: '#fbbf24' });
    b.detail('hydrant', frame, L('Tủ chữa cháy tích hợp', '綜合消防箱', 'Hydrant cabinet'), 4.0, W);
    // Ngăn trên trái: tổ hợp báo cháy, module và cầu đấu
    var a = b.body(4.80, 2.76, 1.40, 1.26, cream, { d: 0.28, finish: fin, pass: true, hinge: 'l', swing: 1.9, id: 'combo', name: L('Ngăn module', '模組箱室', 'Module compartment') });
    b.cylZ(a, 0.17, 0.05, -0.38, 0.12, 0, 0xe5e7eb, { metal: 0.6, rough: 0.3 }); var lamp = b.P.sphere(0.14, 0xdc2626, k.latched); lamp.scale.z = 0.7; lamp.position.set(-0.38, 0.12, 0.03); a.add(lamp); if (k.latched) b.blink(lamp, 5);
    b.lamp(a, -0.08, 0.20, 0, 0xef4444, true, 0.035); b.cylZ(a, 0.035, 0.03, -0.08, 0.0, 0, 0x111827);
    b.box(a, [0.40, 0.42, 0.05], [0.28, 0.12, 0], 0xb91c1c, 0x450a0a); b.box(a, [0.26, 0.12, 0.03], [0.28, 0.16, 0.035], 0xf8fafc); b.face(a, ['火警', 'FIRE'], 0.24, 0.13, 0.28, 0.02, 0.028, { bg: '#b91c1c', color: '#ffffff' });
    b.face(a, ['火警燈'], 0.28, 0.08, -0.38, -0.18, -0.012, { bg: '#e9e2cf', color: '#7f1d1d' }); b.face(a, ['電話插孔'], 0.24, 0.06, -0.08, -0.10, -0.012, { bg: '#e9e2cf' }); b.face(a, ['火警發信機'], 0.36, 0.08, 0.28, -0.18, -0.012, { bg: '#e9e2cf', color: '#7f1d1d' });
    b.face(a, ['緊急電話 · TEL'], 0.70, 0.10, -0.02, -0.46, -0.012, { bg: '#e9e2cf', color: '#1e3a8a' });
    b.box(a.cab, [1.26, 1.10, 0.02], [0, 0, -0.26], 0xb9c0c5, 0x6b7280, { metal: 0.5 });
    for (i = 0; i < 24; i++) b.cylZ(a.cab, 0.014, 0.006, -0.55 + (i % 8) * 0.157, 0.45 - Math.floor(i / 8) * 0.45, -0.246, 0x6b7280, { noEdge: true });
    // Tay nghe điện thoại nằm ở đáy ngăn.
    b.box(a.cab, [0.46, 0.06, 0.09], [-0.32, -0.53, -0.08], 0xf5f3ec, 0x9ca3af); [-0.53, -0.11].forEach(function (x) { b.box(a.cab, [0.10, 0.10, 0.11], [x, -0.52, -0.07], 0xf5f3ec, 0x9ca3af); });
    b.strip('OUTLET', ['FT1', 'FT2', 'L', 'N', 'PE'], 5.22, 3.14, { side: 'r', pitch: 0.18, labelH: 0.042 });
    b.eol('EOL3', 6800, 5.42, 3.05, true);
    b.avoid(X, 3.42, W, 0.06, 60); b.avoid(6.06, 2.76, 1.02, 1.2, 40);
    // Ngăn trên phải: ổ cắm khẩn cấp
    var o = b.body(6.06, 2.76, 1.06, 1.26, cream, { d: 0.28, finish: fin, hinge: 'r', id: 'outlet', name: L('Ổ cắm khẩn cấp', '緊急電源插座', 'Emergency outlet') });
    b.face(o, ['緊急電源插座', '110 V'], 0.66, 0.24, 0.06, 0.38, -0.012, { bg: '#e9e2cf', color: '#7f1d1d' });
    [-0.16, 0.28].forEach(function (x) { b.cylZ(o, 0.085, 0.03, x, 0.06, 0, 0xd1d5db, { metal: 0.6, rough: 0.3 }); b.lamp(o, x, 0.06, 0.02, 0xef4444, k.outlet, 0.065); });
    b.tag(o, k.trip ? 'TRIP' : k.outlet ? 'AC 110 V' : '0 V', 0.06, -0.28, 0.05, 0.06, { color: k.outlet ? '#86efac' : '#fde68a' });
    var pn = o.cab; b.box(pn, [0.96, 1.12, 0.02], [0, 0, -0.10], 0xf1ead8, 0x7c745f);
    [-0.24, 0.24].forEach(function (x) {
      b.cylZ(pn, 0.17, 0.03, x, 0.28, -0.075, 0x1f2937); b.cylZ(pn, 0.13, 0.012, x, 0.28, -0.056, 0xf8fafc);
      [-0.05, 0.05].forEach(function (dx) { b.box(pn, [0.018, 0.075, 0.01], [x + dx, 0.31, -0.046], 0x111827, false); }); b.cylZ(pn, 0.020, 0.01, x, 0.21, -0.046, 0x111827);
    });
    b.box(pn, [0.30, 0.34, 0.10], [-0.10, -0.26, -0.04], 0x1f2937); [-0.17, -0.03].forEach(function (x) { b.box(pn, [0.05, 0.10, 0.05], [x, -0.26 + (k.trip ? -0.06 : 0.06), 0.02], k.trip ? 0xfacc15 : 0xf8fafc); });
    if (b.open) { b.tag(pn, 'NFB 1P × 2' + (k.trip ? ' · TRIP' : ''), 0.08, -0.50, 0.04, 0.045, { color: k.trip ? '#fde68a' : '#f8fafc' }); b.tag(pn, k.outlet ? 'AC 110 V' : '0 V', 0, 0.52, 0.03, 0.045, { color: k.outlet ? '#86efac' : '#fde68a' }); }
    // Dây trong tủ từ cầu đấu qua vách sang NFB, đi phía sau mặt phẳng dây tín hiệu.
    [[2.78, 0xdc2626, 2.62], [2.60, 0xf8fafc, 2.50], [2.42, 0x65a30d, 2.36]].forEach(function (w) { b.box(b.g, [0.62, 0.020, 0.020], [5.56, w[0], -0.045], w[1], false); });
    // Ngăn dưới: van, cuộn vòi và lăng phun
    var h = b.body(X, 1.05, W, 2.08, cream, { d: 0.28, finish: fin, hinge: 'r', swing: 1.72, id: 'hose', name: L('Ngăn vòi chữa cháy', '水帶箱', 'Hose compartment') });
    b.face(h, ['消防栓', 'HYDRANT', '出水口', '水帶箱', 'HOSECABINET'], 1.35, 1.30, 0.05, 0.05, -0.012, { bg: '#e9e2cf', color: '#b91c1c' });
    var c = h.cab, brass = { metal: 0.7, rough: 0.3 };
    [[-0.80, 0.55, 0.13], [-0.80, -0.10, 0.17], [-0.80, -0.72, 0.17]].forEach(function (v) { b.cylX(c, v[2] * 0.42, 0.36, v[0] - 0.22, v[1], -0.12, 0xb91c1c); b.cylZ(c, v[2] * 0.62, 0.14, v[0], v[1], -0.10, 0xc99a3c, brass); b.cylZ(c, v[2], 0.03, v[0], v[1], 0.0, 0xdc2626); });
    [0.22, 0.86].forEach(function (x, n) { for (var q = 0; q < 6; q++) { var t = new THREE.Mesh(new THREE.TorusGeometry(0.09 + q * 0.035, 0.016, 8, 36), new THREE.MeshStandardMaterial({ color: q % 2 ? 0xe5e0d2 : 0xd3ccb9, roughness: 0.9 })); t.position.set(x, 0.42, -0.10 + 0.01 * n); c.add(t); } });
    [[0.20, 0.44], [0.86, 0.52]].forEach(function (n) { b.cylX(c, 0.045, n[1], n[0], -0.36, -0.08, 0xc99a3c, brass); b.cylX(c, 0.07, 0.10, n[0] - n[1] / 2, -0.36, -0.08, 0x1f2937); });
    for (i = 0; i < 4; i++) b.box(c, [0.12, 0.62, 0.10], [0.05 + i * 0.16, -0.70, -0.12], i % 2 ? 0xe5e0d2 : 0xd3ccb9, 0x9ca3af);
    if (b.open) { b.tag(c, L('Van 1.5" và 2.5" × 2', '1.5"、2.5" × 2 消防凡而', '1.5" and 2.5" × 2 valves'), -0.62, 0.86, 0.02, 0.05); b.tag(c, L('Vòi và lăng phun', '水帶與瞄子', 'Hoses and nozzles'), 0.55, 0.86, 0.02, 0.05); }
  }

  FA.registerKitScene('generator_link', {
    view: { cx: 1.45, cy: 1.62, w: 11.3, h: 4.15 },
    modules: { IO: [-1.22, 2.42, 0.82], IM1: [-1.22, 1.12, 0.80], IM2: [4.66, 2.72, 0.66] },
    titles: { GEN: [tr('Tủ máy phát', '發電機盤', 'Generator panel'), 'ST 啟動點 · RN 運轉 · FT 故障'], OUTLET: [tr('Cầu đấu trong tủ chữa cháy', '消防箱端子排', 'Hydrant cabinet terminals'), tr('Ổ cắm khẩn cấp AC 110 V', '緊急電源插座 AC 110 V', 'Emergency outlet AC 110 V')], EOL1: ['EOL 6.8 kΩ', 'IO 1–2'], EOL2: ['EOL 6.8 kΩ', 'IM#1'], EOL3: ['EOL 6.8 kΩ', 'IM#2'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-']);
      var g = b.body(0.95, 2.05, 1.25, 1.65, 0xc7ced4, { id: 'gen', name: L('Tủ máy phát', '發電機盤', 'Generator panel'), title: L('Tủ máy phát 發電機盤 (ATS)', '發電機盤 (ATS)', 'Generator panel 發電機盤 (ATS)') });
      b.face(g, [k.running ? 'RUN 60 Hz' : k.cranking ? 'CRANK' : k.failed ? 'FAIL' : 'READY'], 0.46, 0.16, 0.08, 0.62, -0.02, { bg: '#0b1220', color: k.running ? '#86efac' : k.failed ? '#f87171' : '#fde68a' });
      [[0x22c55e, k.running, 'RUN'], [0xfacc15, k.cranking, 'START'], [0xef4444, k.failed, 'FAULT']].forEach(function (d, i) { b.lamp(g, 0.18, 0.36 - i * 0.16, 0, d[0], d[1], 0.03); b.tag(g, d[2], 0.38, 0.36 - i * 0.16, 0.03, 0.045); });
      b.board(g.cab, 0.22, 0.48, 0.50, 0.46, 6); b.rail(g.cab, 0.10, -0.05, 0.60); [0, 1, 2].forEach(function (i) { b.box(g.cab, [0.13, 0.26, 0.10], [-0.08 + i * 0.17, -0.05, -0.05], 0x1f2937); }); b.box(g.cab, [0.40, 0.30, 0.10], [0.0, -0.55, -0.08], 0x374151);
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
      hydrantCabinet(b, k);
      b.tag(b.g, k.mains ? L('Điện lưới: có', '市電：正常', 'Mains: on') : L('Điện lưới: MẤT', '市電：中斷', 'Mains: LOST'), 1.5, -0.20, 0.05, 0.08, { color: k.mains ? '#86efac' : '#fca5a5' });
      if (k.cut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), 0.0, 2.42, 0.14, 0.06, { color: '#fecaca' });
    }
  });
})(window);
