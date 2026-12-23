/* Bài 19 · FACP kích tủ phát thanh khẩn cấp Bosch, đường loa 3 dây S/0/Z qua chiết áp LBC 14x0.
 * Hình thiết bị theo DS-26005-1 (PLL-FMCP-TW, PLL-ZSP-TW trang 38–47; PRA-AD608 trang 74; PRA-MPS3 trang 85; LHM 0606/00 trang 135;
 * LBC 14x0 trang 154–157), rack RADISTAR RA1-41-750 và trang sản phẩm Bosch. */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;
  var LEVEL = { muted: 0, half: 50, full: 100 };

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.rm;
    var latched = !!(s.fireInput || s.panelLatched), relay = latched && bus, emergency = relay && !gap.fa && f !== 'fa';
    var program = !gap.amp, zOpen = !!gap.zed || f === 'z', spare = f === 'amp', knob = LEVEL[s.volLevel] || 0;
    var lineOk = program && !gap.line && !gap.com, zVolt = emergency && !zOpen && program ? 100 : 0;
    var volt = !lineOk ? 0 : zVolt ? 100 : knob, one = gap.out ? 0 : volt, two = gap.link ? 0 : one, broken = Object.keys(gap).some(function (g) { return gap[g]; });
    var sysState, text, cls;
    var spareText = L(' Một kênh ampli hỏng, PRA-AD608 đã chuyển sang kênh dự phòng.', ' 擴大機一通道故障，PRA-AD608 已切至備援通道。', ' One amplifier channel failed and the PRA-AD608 switched to its spare channel.');
    if (!bus) { sysState = 'TROUBLE'; text = L('LỖI: Hở vòng IDNet · FACP không kích được tủ phát thanh.', '異常：IDNet 迴路開路 · 總機無法觸發廣播。', 'FAULT: IDNet loop open · the FACP cannot trigger the PA.'); }
    else if (latched) {
      sysState = 'ALARM';
      text = !emergency ? L('Báo cháy · RM đã đóng 6–7 nhưng ZSP không nhận được tín hiệu, loa vẫn ở chế độ nhạc nền!', '火警 · RM 已閉合 6–7，但 ZSP 未收到訊號，喇叭仍為背景音樂！', 'Fire alarm · the RM closed 6–7 but the ZSP got no signal and the speakers stay on background music!')
        : volt === 100 && one && two ? L('Báo cháy · dây Z lên 100 V, hai loa phát câu thông báo cháy ở mức cao nhất.', '火警 · Z 線升至 100 V，兩只喇叭以全音量播放火警語音。', 'Fire alarm · the Z wire goes to 100 V and both speakers play the fire message at full level.')
        : L('Báo cháy · dây Z không có điện, loa chỉ còn ', '火警 · Z 線無電，喇叭僅 ', 'Fire alarm · the Z wire is dead, the speakers only get ') + two + L(' V theo nấc chiết áp!', ' V，取決於音量控制器！', ' V from the volume control setting!');
      if (spare) text += spareText;
      if (!s.fireInput) text += L(' Tín hiệu cháy đã tắt: bấm Reset tại FACP.', ' 火警輸入已解除：請於總機復歸。', ' Fire input cleared: press Reset at the FACP.');
    } else if (broken) { sysState = 'TROUBLE'; text = L('LỖI: Đường loa hoặc đường kích phát thanh chưa nối đủ dây.', '異常：喇叭或廣播觸發線路未完整連接。', 'FAULT: The speaker line or the PA trigger is not fully wired.'); }
    else if (spare) { sysState = 'SUPERVISORY'; text = L('Tủ phát thanh báo lỗi.', '廣播系統故障警示。', 'PA system fault.') + spareText; }
    else {
      sysState = 'NORMAL';
      text = L('Nhạc nền · chiết áp đang ở ', '背景音樂 · 音量控制器目前 ', 'Background music · the volume control is at ') + (knob ? knob + ' V' : L('nấc tắt, loa im', '關閉，喇叭無聲', 'off, the speakers are silent')) + '.' +
        (f === 'z' ? L(' Dây Z đang đứt nhưng FACP không biết: hãy thử báo cháy.', ' Z 線已斷但總機無法得知：請試觸發火警。', ' The Z wire is broken but the FACP cannot tell: try a fire alarm.') : f === 'fa' ? L(' Dây RM đến ZSP đang đứt nhưng FACP không biết: hãy thử báo cháy.', ' RM 至 ZSP 已斷線但總機無法得知：請試觸發火警。', ' The wire from the RM to the ZSP is broken but the FACP cannot tell: try a fire alarm.') : '');
      if (f !== 'none') cls = 'trouble';
    }
    var loud = L('Kêu ', '播出 ', 'Playing '), silent = L('Im', '無聲', 'Silent');
    return {
      state: { latched: latched, relay: relay, emergency: emergency, spare: spare, zOpen: zOpen, zVolt: zVolt, volt: volt, knob: knob, spk: [one, two], cutZ: f === 'z', cutFa: f === 'fa',
        relays: { RM: relay }, live: { ZSP: emergency, SPK1: one > 0, SPK2: two > 0, AMP: program },
        branches: { bus: bus, rm: bus, fa: emergency, amp: program, line: lineOk, com: lineOk, zed: zVolt > 0, out: one > 0, link: two > 0 },
        latch: { panelLatched: latched, firedOnce: !!s.firedOnce || emergency && volt === 100, spareSeen: !!s.spareSeen || spare } },
      sysState: sysState, bannerClass: cls, bannerText: text, loadActive: volt > 0, relayEnergized: relay, eolText: L('Không dùng', '無需使用', 'None'), dcV: 0,
      parts: [part('RM 4090-9002', relay ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open'), relay ? 'ON' : 'OFF', relay ? 'live' : 'off'),
        part('PLL-ZSP-TW', emergency ? L('Khẩn cấp, Z nối S', '緊急，Z 接 S', 'Emergency, Z to S') : L('Nhạc nền, Z nối 0', '背景音樂，Z 接 0', 'Music, Z to 0'), emergency ? 'ALARM' : 'OK', emergency ? 'alarm' : 'ok'),
        part('PRA-AD608', spare ? L('Đang chạy kênh dự phòng', '備援通道運作', 'Running on the spare channel') : L('Kênh chính', '主通道', 'Main channel'), spare ? 'SPARE' : 'OK', spare ? 'trouble' : 'ok')]
        .concat([one, two].map(function (v, i) { return part('LHM 0606/00 #' + (i + 1), v ? loud + v + ' V' : silent, v ? 'ON' : 'OFF', v ? (emergency ? 'alarm' : 'live') : 'off'); })),
      maths: [{ title: L('Loa 6 W trên đường 100 V', '100 V 線路 6 W 喇叭', '6 W speaker on a 100 V line'), formula: 'P = U² / R = ' + volt + '² / 1667 = ' + (volt * volt / 1667).toFixed(1).replace('.', FA.I18n && FA.I18n.lang !== 'vi' ? '.' : ',') + ' W', note: L('Mỗi loa. Tổng hai loa 12 W, vừa đúng mức 12 W của LBC 1400/10', '每只喇叭。兩只共 12 W，等於 LBC 1400/10 額定 12 W', 'Per speaker. Two speakers total 12 W, exactly the LBC 1400/10 rating') }]
    };
  }

  // Mặt trước các máy trong rack; c: nhóm, y: tâm máy theo tâm tủ.
  function fronts(b, c, k) {
    var i, W = 1.46, black = 0x15181b, z = 0.0;
    function unit(y, h, color) { b.box(c, [W + 0.10, h, 0.03], [0, y, z - 0.03], color || black, 0x3a4147, { rough: 0.6 }); [-1, 1].forEach(function (d) { [-1, 1].forEach(function (e) { b.cylZ(c, 0.012, 0.008, d * (W / 2 + 0.025), y + e * h * 0.34, z - 0.01, 0xcbd5e1, { noEdge: true, metal: 0.7 }); }); }); }
    // PLL-FMCP-TW, 4U
    unit(1.37, 0.72); [-0.60, -0.34].forEach(function (x) { b.box(c, [0.21, 0.15, 0.02], [x, 1.60, z], 0xf8fafc, 0x475569); var n = b.box(c, [0.006, 0.09, 0.006], [x + 0.02, 1.60, z + 0.014], 0xdc2626, false); n.rotation.z = -0.5; });
    b.face(c, [k.emergency ? '火警廣播' : 'BGM', k.emergency ? 'ZONE 01' : 'READY'], 0.27, 0.13, -0.05, 1.60, z + 0.012, { bg: k.emergency ? '#7f1d1d' : '#3f6212', color: k.emergency ? '#fecaca' : '#d9f99d' });
    b.box(c, [0.15, 0.15, 0.03], [0.25, 1.60, z], 0x7f1d1d, 0x450a0a); var em = b.box(c, [0.09, 0.09, 0.03], [0.25, 1.60, z + 0.02], 0xef4444, false, { emissive: k.emergency ? 0xef4444 : 0, ei: k.emergency ? 0.9 : 0 }); if (k.emergency) b.blink(em, 6);
    b.box(c, [0.60, 0.26, 0.012], [0.02, 1.30, z - 0.005], 0x23282d, 0x64748b);
    for (i = 0; i < 12; i++) { var kx = -0.21 + (i % 4) * 0.155, ky = 1.385 - Math.floor(i / 4) * 0.085; b.box(c, [0.075, 0.045, 0.014], [kx, ky, z + 0.006], 0xe5e7eb, 0x475569); b.lamp(c, kx + 0.058, ky, z + 0.01, i ? 0x22c55e : 0xef4444, i === 0 ? k.emergency : i === 5 && !k.emergency, 0.012); }
    for (i = 0; i < 12; i++) b.box(c, [0.016, 0.022, 0.01], [-0.66 + i * 0.022, 1.44, z], i < (k.volt ? 9 : 5) ? (i > 6 ? 0xfacc15 : 0x22c55e) : 0x374151, false);
    b.cylZ(c, 0.022, 0.02, -0.62, 1.12, z, 0x9ca3af); b.cylZ(c, 0.045, 0.04, -0.48, 1.13, z + 0.01, 0xd1d5db, { metal: 0.7, rough: 0.3 });
    for (i = 0; i < 4; i++) b.box(c, [0.13, 0.008, 0.008], [-0.56, 1.33 - i * 0.03, z], 0x475569, false);
    b.box(c, [0.15, 0.30, 0.09], [0.60, 1.44, z + 0.045], 0x0b0d0f, 0x374151); b.box(c, [0.09, 0.09, 0.01], [0.60, 1.50, z + 0.094], 0x374151, false);
    for (i = 0; i < 7; i++) { var ring = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.008, 6, 16), new THREE.MeshStandardMaterial({ color: 0x0b0d0f, roughness: 0.8 })); ring.position.set(0.60 - 0.012 * i, 1.26 - i * 0.032, z + 0.03); ring.rotation.x = 1.1; c.add(ring); }
    b.tag(c, 'PLL-FMCP-TW', 0.30, 1.09, z + 0.02, 0.035);
    // PLL-ZSP-TW, 2U: bốn nhóm bốn vùng
    unit(0.73, 0.44); for (var g = 0; g < 4; g++) { b.box(c, [0.12, 0.34, 0.01], [-0.62 + g * 0.345, 0.73, z], 0xe5e7eb, 0x475569); for (i = 0; i < 4; i++) { var zy = 0.85 - i * 0.08, first = !g && !i; b.box(c, [0.05, 0.05, 0.012], [-0.51 + g * 0.345, zy, z], 0x64748b, false); var red = b.lamp(c, -0.45 + g * 0.345, zy, z + 0.006, 0xef4444, first && k.emergency, 0.013); if (first && k.emergency) b.blink(red, 6); b.lamp(c, -0.41 + g * 0.345, zy, z + 0.006, 0x22c55e, first, 0.013); } }
    b.tag(c, 'PLL-ZSP-TW', 0.52, 0.55, z + 0.02, 0.035);
    // PRA-AD608 × 2 và PRA-MPS3: mặt đen, khung hợp kim bạc
    function praesensa(y, h, name, leds) { b.box(c, [W + 0.10, h, 0.03], [0, y, z - 0.03], black, 0x3a4147); b.box(c, [W, h * 0.86, 0.03], [0, y, z], 0xc3c9cd, 0x64748b, { metal: 0.7, rough: 0.3 }); b.box(c, [W - 0.09, h * 0.62, 0.03], [0, y, z + 0.006], 0x0f1214, false, { rough: 0.35 }); b.face(c, ['BOSCH'], 0.16, 0.05, 0, y + h * 0.16, z + 0.023, { bg: '#0f1214', color: '#e5e7eb' }); leds.forEach(function (l) { b.lamp(c, l[0], y - h * 0.08, z + 0.022, l[1], l[2] !== false, 0.010); }); b.tag(c, name, 0.42, y - h * 0.10, z + 0.03, 0.032); }
    praesensa(0.33, 0.22, 'PRA-AD608 #1', [[-0.60, 0xf8fafc, k.spare], [-0.55, 0x22c55e, !k.spare], [-0.50, 0x22c55e], [-0.45, 0x22c55e], [-0.38, 0xfacc15, k.spare], [0.20, 0x60a5fa, false], [0.25, 0x22c55e]]);
    praesensa(0.07, 0.22, 'PRA-AD608 #2', [[-0.55, 0x22c55e], [-0.50, 0x22c55e], [-0.45, 0x22c55e], [0.25, 0x22c55e]]);
    praesensa(-0.30, 0.40, 'PRA-MPS3', [[-0.60, 0x22c55e], [-0.55, 0x22c55e], [-0.50, 0x22c55e], [-0.42, 0x22c55e], [0.18, 0x22c55e], [0.24, 0x22c55e]]);
    unit(-0.77, 0.42, 0x9aa3aa); b.face(c, ['緊急 / 業務迴路切換接線箱'], 1.10, 0.13, 0, -0.77, z - 0.01, { bg: '#e5e7eb', color: '#111827' });
    [-0.55, 0, 0.55].forEach(function (x) { b.box(c, [0.42, 0.38, 0.16], [x, -1.32, z - 0.10], 0x1f2937, 0x0f172a); b.box(c, [0.30, 0.10, 0.01], [x, -1.32, z - 0.015], 0x64748b, false); }); b.tag(c, L('Ắc quy 12 V', '12 V 電池', '12 V batteries'), 0, -1.58, z, 0.04);
  }
  // Mặt sau: chỉ các ngõ dùng trong bài có cọc bấm được, các ngõ khác vẽ làm nền.
  function rears(b, c, k) {
    var i, z = -0.05, W = 1.52, grey = { metal: 0.5, rough: 0.45 };
    function unit(y, h, name, color) { b.box(c, [W, h, 0.03], [0, y, z - 0.03], color || 0x2b3036, 0x5b666e, grey); if (b.open) b.tag(c, name, -0.40, y + h / 2 - 0.05, z + 0.03, 0.036); }
    function rj(x, y) { b.box(c, [0.07, 0.06, 0.012], [x, y, z - 0.008], 0xcbd5e1, 0x111827); b.box(c, [0.04, 0.03, 0.014], [x, y, z - 0.006], 0x111827, false); }
    unit(1.37, 0.72, 'PLL-FMCP-TW'); for (i = 0; i < 4; i++) rj(-0.05 + i * 0.10, 1.42); for (i = 0; i < 12; i++) b.box(c, [0.035, 0.05, 0.02], [-0.10 + i * 0.05, 1.26, z - 0.005], 0x15803d, 0x052e16); b.box(c, [0.16, 0.12, 0.02], [0.62, 1.32, z - 0.005], 0x0b0d0f, 0x64748b); b.cylZ(c, 0.15, 0.02, 0.50, 1.58, z - 0.01, 0x111827);
    unit(0.70, 0.50, 'PLL-ZSP-TW'); for (i = 0; i < 9; i++) b.box(c, [0.045, 0.06, 0.02], [0.02 + i * 0.05, 0.76, z - 0.005], 0x15803d, 0x052e16);
    [[0.27, '#1'], [0.01, '#2']].forEach(function (a) { unit(a[0], 0.23, 'PRA-AD608 ' + a[1]); for (i = 0; i < 5; i++) rj(0.24 + i * 0.09, a[0]); });
    for (i = 0; i < 8; i++) b.box(c, [0.045, 0.06, 0.02], [-0.40 + i * 0.05, 0.0, z - 0.005], 0x15803d, 0x052e16);
    unit(-0.34, 0.40, 'PRA-MPS3'); for (i = 0; i < 6; i++) rj(0.10 + i * 0.09, -0.27); for (i = 0; i < 6; i++) b.box(c, [0.06, 0.07, 0.02], [-0.20 + i * 0.07, -0.42, z - 0.005], 0x15803d, 0x052e16); b.box(c, [0.16, 0.12, 0.02], [0.62, -0.42, z - 0.005], 0x0b0d0f, 0x64748b);
    unit(-0.80, 0.42, L('Hộp chuyển mạch', '切換接線箱', 'Changeover box'), 0x9aa3aa); for (i = 0; i < 14; i++) b.box(c, [0.05, 0.12, 0.03], [-0.55 + i * 0.085, -0.84, z], 0x111827, 0x475569);
    [-0.55, 0, 0.55].forEach(function (x) { b.box(c, [0.42, 0.38, 0.16], [x, -1.32, z - 0.10], 0x1f2937, 0x0f172a); });
    if (b.open) b.tag(c, L('Ắc quy 12 V', '12 V 電池', '12 V batteries'), 0, -1.32, z + 0.03, 0.04);
  }
  function speaker(b, n, y, v, k) {
    var x = 5.55, dev = 'SPK' + n, g = b.body(x, y, 0.98, 0.98, 0xe8ebe6, { d: 0.18, finish: { rough: 0.9 }, hinge: 'r', id: 'spk' + n, name: 'LHM 0606/00 #' + n, title: 'LHM 0606/00 #' + n + ' · ' + L('Loa âm trần', '吸頂喇叭', 'Ceiling speaker'), titleH: 0.06 });
    b.cylZ(g, 0.42, 0.035, 0, 0, 0, 0xf8faf8, { rough: 0.5 }); b.cylZ(g, 0.37, 0.02, 0, 0, 0.022, 0xe3e7e2, { rough: 0.6 });
    for (var r = 1; r < 9; r++) for (var i = 0; i < r * 6; i++) { var a = i / (r * 6) * Math.PI * 2, d = new THREE.Mesh(new THREE.CircleGeometry(0.009, 8), new THREE.MeshBasicMaterial({ color: 0x737b7a })); d.position.set(Math.cos(a) * r * 0.041, Math.sin(a) * r * 0.041, 0.034); g.add(d); }
    for (i = 0; i < 3; i++) b.cylZ(g, 0.012, 0.01, Math.cos(i * 2.094 + 0.5) * 0.395, Math.sin(i * 2.094 + 0.5) * 0.395, 0.02, 0x9ca3af, { noEdge: true });
    b.tag(g, v ? v + ' V' : L('Im', '無聲', 'Silent'), 0, -0.02, 0.09, 0.07, { color: v ? (k.emergency ? '#fecaca' : '#86efac') : '#cbd5e1' });
    // Mặt sau loa: nam châm, biến áp có nấc 6 / 3 / 1,5 W và cầu đấu.
    b.cylZ(g.cab, 0.30, 0.05, 0.14, 0, -0.12, 0xd1d5db); b.cylZ(g.cab, 0.17, 0.07, 0.14, 0, -0.08, 0x374151); b.box(g.cab, [0.22, 0.14, 0.09], [0.16, -0.34, -0.08], 0x9ca3af, 0x374151, { metal: 0.6 }); if (b.open) b.tag(g.cab, '6 / 3 / 1.5 W', 0.16, -0.34, 0.0, 0.036);
    b.strip(dev, ['+', '-'], x - 0.36, y + 0.10, { side: 'r', pitch: 0.18 });
    if (v) for (i = 0; i < 3; i++) { var w = new THREE.Mesh(new THREE.TorusGeometry(0.56 + i * 0.10, 0.008, 6, 40, 1.1), new THREE.MeshBasicMaterial({ color: k.emergency ? 0xf87171 : 0x7dd3fc, transparent: true, opacity: 0.6, depthWrite: false })); w.position.set(x, y, 0.16); w.rotation.z = -0.55; b.g.add(w); b.anim.pulses.push({ mat: w.material, base: v === 100 ? 0.6 : 0.35, amp: 0.3 }); }
  }

  FA.registerKitScene('bosch_pa', {
    view: { cx: 1.15, cy: 1.66, w: 10.6, h: 4.3 },
    modules: { RM: [-1.22, 2.30, 0.86] },
    titles: { ZSP: ['PLL-ZSP-TW', tr('Điều khiển 16 vùng loa', '16 區廣播迴路控制機', '16-zone speaker controller')], AMP: ['PRA-AD608', tr('Ampli 600 W, ngõ ra 100 V', '600 W 擴大機 100 V 輸出', '600 W amplifier, 100 V output')], ATT: ['LBC 1400/10', tr('Chiết áp trong phòng', '音量控制器', 'Room volume control')],
      SPK1: ['LHM 0606/00 #1', tr('Loa âm trần 6 W', '6 W 吸頂喇叭', '6 W ceiling speaker')], SPK2: ['LHM 0606/00 #2', tr('Loa âm trần 6 W', '6 W 吸頂喇叭', '6 W ceiling speaker')], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-']);
      var X = 1.10, Y = 1.68, rack = b.body(X, Y, 1.80, 3.72, 0xb4bcc2, { d: 0.30, front: 0.17, inner: 0x3a4147, glass: !b.open, hinge: 'l', swing: 1.62, id: 'rack', name: L('Tủ rack phát thanh', '廣播機櫃', 'PA rack'), title: L('Tủ rack 41U RA1-41-750 · ', '41U 機櫃 RA1-41-750 · ', '41U rack RA1-41-750 · ') + (b.open ? L('MẶT SAU', '背面', 'REAR') : L('MẶT TRƯỚC', '正面', 'FRONT')), titleH: 0.065 });
      if (b.open) rears(b, rack.cab, k); else fronts(b, b.group(0, 0, 0.068, rack.cab), k);
      [-0.72, 0.72].forEach(function (x) { b.cylX(b.g, 0.07, 0.06, X + x, Y - 1.93, -0.05, 0x111827); });
      b.strip('ZSP', [['FA1', 'FA1'], ['COM', 'COM']], 0.38, 2.42, { side: 'r', pitch: 0.16, labelH: 0.040 });
      b.strip('ZSP', [['A', 'A'], ['A0', '0']], 1.02, 2.27, { dir: 'h', side: 'r', pitch: 0.15, labelH: 0.036 }); b.strip('ZSP', ['S', '0', 'Z'], 1.82, 2.56, { side: 'l', pitch: 0.16, labelH: 0.040 });
      b.strip('AMP', [['OUT+', '+'], ['OUT-', '−']], 1.02, 1.95, { dir: 'h', side: 'd', pitch: 0.15, labelH: 0.034 });
      // Chiết áp LBC 14x0: mặt vuông trắng 87 × 87 mm, núm xoay có vạch chỉ
      var a = b.body(3.45, 2.28, 1.10, 1.16, 0xf4f4ef, { d: 0.18, finish: { rough: 0.6 }, hinge: 'r', id: 'att', name: 'LBC 1400/10', title: 'LBC 1400/10 · ' + L('Chiết áp', '音量控制器', 'Volume control'), titleH: 0.06 });
      b.box(a, [0.84, 0.88, 0.02], [0, 0, -0.012], 0xfafaf6, 0xb6bbb8, { rough: 0.6 }); b.cylZ(a, 0.27, 0.03, 0, 0.02, 0.01, 0xeeeee8, { rough: 0.6 });
      var knob = b.group(0, 0.02, 0.05, a); b.cylZ(knob, 0.23, 0.05, 0, 0, 0, 0xf8f8f4, { rough: 0.5 }); b.box(knob, [0.09, 0.44, 0.06], [0, 0, 0.045], 0xf8f8f4, 0xa3a8a5); b.box(knob, [0.014, 0.12, 0.006], [0, 0.15, 0.078], 0x374151, false);
      b.anim.lerps.push({ key: 'b19-knob', target: k.knob / 100, apply: function (v) { knob.rotation.z = 2.2 - 4.4 * v; } });
      [['0', 2.2], ['−6 dB', 0], ['100 V', -2.2]].forEach(function (m) { b.tag(a, m[0], -Math.sin(m[1]) * 0.36, 0.02 + Math.cos(m[1]) * 0.36, 0.03, 0.036); }); b.face(a, ['BOSCH'], 0.16, 0.05, 0.28, -0.38, 0.0, { bg: '#fafaf6', color: '#374151' });
      b.box(a.cab, [0.34, 0.38, 0.10], [0.05, 0.10, -0.09], 0x9a5b2d, 0x4a2a12); b.box(a.cab, [0.40, 0.14, 0.12], [0.05, 0.10, -0.09], 0x4b5563, 0x1f2937);
      b.box(a.cab, [0.34, 0.12, 0.05], [0.05, -0.34, -0.07], 0x111827, 0x475569);
      if (b.open) { b.tag(a.cab, L('Cầu E: gắn · cầu S: tháo', 'E 跳線：接 · S 跳線：拆', 'Link E: in · link S: out'), 0.05, -0.48, 0.03, 0.036, { color: '#fde68a' }); b.tag(a.cab, 'Z ' + k.zVolt + ' V', 0.05, 0.42, 0.03, 0.042, { color: k.zVolt ? '#fca5a5' : '#e2e8f0' }); }
      b.strip('ATT', ['P', '100V', '0V', 'E', '+', '-'], 2.99, 2.70, { side: 'r', pitch: 0.16, labelH: 0.036 }); b.strip('ATT', [['OUT 100V', '100V'], ['OUT 0V', '0V']], 3.91, 2.44, { side: 'l', pitch: 0.18, labelH: 0.036 });
      speaker(b, 1, 2.72, k.spk[0], k); speaker(b, 2, 1.20, k.spk[1], k);
      b.tag(b.g, k.emergency ? L('Đang phát: "Có cháy, hãy theo lối thoát hiểm"', '播放中：「火警，請依指示疏散」', 'Now playing: "Fire, please use the emergency exits"') : L('Đang phát: nhạc nền', '播放中：背景音樂', 'Now playing: background music'), 3.75, 0.36, 0.05, 0.075, { color: k.emergency ? '#fecaca' : '#bae6fd' });
      b.tag(b.g, L('RM ', 'RM ', 'RM ') + (k.relay ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open')), -1.22, 1.68, 0.12, 0.065, { color: k.relay ? '#fca5a5' : '#86efac' });
      if (k.cutZ) b.tag(b.g, L('✕ Đứt dây Z', '✕ Z 斷線', '✕ Z broken'), 2.45, 2.05, 0.14, 0.06, { color: '#fecaca' }); if (k.cutFa) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), -0.25, 2.75, 0.14, 0.06, { color: '#fecaca' });
    }
  });
})(window);
