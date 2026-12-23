/* Bài 22 · Đèn khẩn cấp SH-52E, đèn lối thoát SH-201CSH và hệ hỗ trợ vô tuyến PCCC (LS).
 * Nguồn: DS-24008-4, DS-24009-3. Cả hai hệ độc lập với tủ báo cháy. */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;
  var LIGHT_MIN = 90, EXIT_MIN = 60;

  function evaluate(s, gap) {
    var f = s.kitFault || 'none', lost = !!s.mainsLost, m = s.minutes || 0;
    var feed = [!gap.em, !gap.em && !gap.em1, !gap.em && !gap.em1 && !gap.em2, !gap.em && !gap.em1 && !gap.em2 && !gap.em3];
    var ac = feed.map(function (v) { return v && !lost; });
    // Đèn khẩn cấp: có điện thì tắt và sạc, mất điện thì sáng bằng pin. Đèn lối thoát sáng liên tục.
    var lights = [!ac[0] && f !== 'battery' && m < LIGHT_MIN, !ac[1] && m < LIGHT_MIN], signs = [ac[2] || m < EXIT_MIN, ac[3] || m < EXIT_MIN];
    var pe = f !== 'pe' && !gap.pe && !gap.pe1 && !gap.pe2 && !gap.pe3;
    var rf = !gap.feed, cable = [rf && !gap.out1 && !gap.end1 && f !== 'lcx', rf && !gap.out2 && !gap.end2];
    var cover = cable.map(function (v) { return v && !!s.radioPlug; });
    var next = lost && m < 120 ? { id: 'bat-' + m, ms: 1300, set: { minutes: m + 30 } } : !lost && m ? { id: 'charge', ms: 300, set: { minutes: 0 } } : null;
    var healthy = f === 'none' && pe && ac.every(Boolean) && cable[0] && cable[1], sysState, text;
    if (lost) {
      sysState = f === 'none' ? 'SUPERVISORY' : 'TROUBLE';
      text = L('Mất điện lưới ' + m + ' phút · ', '停電 ' + m + ' 分鐘 · ', 'Mains lost for ' + m + ' min · ') +
        (lights[1] ? (lights[0] ? L('hai đèn khẩn cấp sáng bằng pin', '兩只緊急照明以電池點亮', 'both emergency lights on battery') : L('đèn khẩn cấp #1 KHÔNG sáng vì pin hỏng', '緊急照明 #1 因電池故障未點亮', 'emergency light #1 stays DARK, its battery failed')) : L('pin đèn khẩn cấp đã hết', '緊急照明電池已耗盡', 'the emergency light batteries are flat')) +
        (signs[0] ? L(', đèn lối thoát vẫn sáng.', '，避難標示燈持續點亮。', ', the exit signs are still lit.') : L(', đèn lối thoát đã tắt sau 60 phút.', '，避難標示燈於 60 分鐘後熄滅。', ', the exit signs went out after 60 minutes.'));
    } else if (!healthy) {
      sysState = 'TROUBLE';
      text = L('LỖI: ', '異常：', 'FAULT: ') + (!pe ? L('hở dây tiếp địa 2,0 mm², vỏ đèn không an toàn.', '接地線 2.0 mm² 開路，燈具外殼不安全。', 'the 2.0 mm² earth wire is open, the light housings are not safe.')
        : f === 'battery' ? L('pin đèn khẩn cấp #1 hỏng, chỉ phát hiện được khi thử ngắt điện.', '緊急照明 #1 電池故障，僅於斷電測試時可發現。', 'emergency light #1 has a failed battery, found only by a power-off test.')
        : !cable[0] || !cable[1] ? L('đứt cáp đồng trục, một phần tầng hầm không có sóng.', '同軸電纜斷線，部分地下層無法通話。', 'a coaxial cable is broken and part of the basement has no coverage.')
        : L('có đèn chưa nhận được điện AC.', '有燈具未接獲 AC 電源。', 'a light has no AC supply.'));
    } else { sysState = 'NORMAL'; text = L('Bình thường · đèn khẩn cấp tắt và sạc pin, đèn lối thoát sáng.', '正常 · 緊急照明熄滅並充電，避難標示燈點亮。', 'Normal · emergency lights are off and charging, the exit signs are lit.'); }
    if (s.radioPlug) text += cover[0] && cover[1] ? L(' Bộ đàm liên lạc được khắp hai nhánh tầng hầm.', ' 手持機於地下層兩支路皆可通話。', ' The radio reaches both basement branches.') : L(' Bộ đàm chỉ liên lạc được một phần.', ' 手持機僅部分區域可通話。', ' The radio has only partial coverage.');
    function lamp(name, on, src) { return part(name, on ? src : L('Tắt', '熄滅', 'Off'), on ? 'ON' : 'OFF', on ? 'live' : 'off'); }
    var bat = L('Sáng bằng pin', '電池點亮', 'On battery');
    return {
      state: { ac: ac, lights: lights, signs: signs, pe: pe, cable: cable, cover: cover, plug: !!s.radioPlug, lost: lost, minutes: m, healthy: healthy, lcxCut: f === 'lcx', next: next, relays: {},
        live: { EML1: lights[0], EML2: lights[1], EXIT: signs[0], DIR: signs[1], LCX1: cover[0], LCX2: cover[1], TBOX: !!s.radioPlug },
        branches: { em: ac[0], em1: ac[1], em2: ac[2], em3: ac[3], pe: false, pe1: false, pe2: false, pe3: false, feed: rf && !!s.radioPlug, out1: cover[0], out2: cover[1], end1: cover[0], end2: cover[1] },
        latch: { faultSeen: !!s.faultSeen || f !== 'none' } },
      sysState: sysState, bannerText: text, loadActive: !lost, eolText: '50 Ω (10W-DL)', idnetV: 0, dcV: 0,
      parts: [lamp('SH-52E-AF #1', lights[0], bat), lamp('SH-52E-C #2', lights[1], bat), lamp('SH-201CSH-EX-L', signs[0], lost ? bat : 'AC'), lamp('SH-201CSH-L', signs[1], lost ? bat : 'AC'),
        part(L('Cáp rò sóng nhánh 1', '洩波電纜第 1 支路', 'Leaky cable branch 1'), cover[0] ? L('Có sóng', '可通話', 'Covered') : cable[0] ? L('Sẵn sàng', '待機', 'Ready') : L('Hở', '開路', 'Open'), cable[0] ? 'OK' : 'TROUBLE', cable[0] ? 'ok' : 'trouble'),
        part(L('Cáp rò sóng nhánh 2', '洩波電纜第 2 支路', 'Leaky cable branch 2'), cover[1] ? L('Có sóng', '可通話', 'Covered') : cable[1] ? L('Sẵn sàng', '待機', 'Ready') : L('Hở', '開路', 'Open'), cable[1] ? 'OK' : 'TROUBLE', cable[1] ? 'ok' : 'trouble')],
      maths: [{ title: 'SH-52E · NiMH 3.6 V 1200 mAh', formula: 't ≥ 90 min', note: L('Sạc đầy trong 48 giờ', '48 小時充飽', 'Full charge in 48 hours') },
        { title: 'SH-201CSH · NiCd 3.6 V 600 mAh', formula: 't ≥ 60 min', note: L('Sạc đầy trong 24 giờ. Ghi chú duyệt yêu cầu 90 phút cho khách sạn, xem mục Lưu ý.', '24 小時充飽。審查意見要求飯店 90 分鐘，詳注意事項。', 'Full charge in 24 hours. The review note asks for 90 min in the hotel, see Notes.') },
        { title: L('Trở kháng hệ vô tuyến', '無線電系統阻抗', 'Radio system impedance'), formula: 'Z = 50 Ω', note: L('Cuối mỗi nhánh có tải 10W-DL 50 Ω để không dội sóng', '各支路末端以 10W-DL 50 Ω 終端，避免反射', 'Each branch ends in a 50 Ω 10W-DL load to prevent reflections') }]
    };
  }

  FA.registerKitScene('em_radio', {
    noFacp: true, modules: {},
    titles: { PB: [tr('Tủ điện chiếu sáng', '照明配電盤', 'Lighting panelboard'), 'AC 110 V'], EML1: ['SH-52E-AF #1', tr('Đèn khẩn cấp âm trần', '嵌入式緊急照明', 'Recessed emergency light')], EML2: ['SH-52E-C #2', tr('Đèn khẩn cấp gắn nổi', '明裝緊急照明', 'Surface emergency light')],
      EXIT: ['SH-201CSH-EX-L', tr('Đèn lối ra', '出口標示燈', 'Exit sign')], DIR: ['SH-201CSH-L', tr('Đèn chỉ hướng', '避難方向指示燈', 'Direction sign')], TBOX: [tr('Hộp đầu nối', '無線電端子箱', 'Radio terminal box'), '150 MHz'],
      DIV: ['PD-250-1556N', tr('Bộ chia', '分配器', 'Divider')], LCX1: ['RFCX-FR 22D · 1', tr('Cáp rò sóng', '洩波同軸電纜', 'Leaky coax')], LCX2: ['RFCX-FR 22D · 2', tr('Cáp rò sóng', '洩波同軸電纜', 'Leaky coax')], DL1: ['10W-DL', tr('Tải cuối 50 Ω', '終端 50 Ω', '50 Ω load')], DL2: ['10W-DL', tr('Tải cuối 50 Ω', '終端 50 Ω', '50 Ω load')] },
    evaluate: evaluate,
    build: function (b, s, k) {
      var p = b.body(-3.45, 2.1, 0.95, 1.5, 0x94a3b8, { id: 'pb', name: L('Tủ điện', '配電盤', 'Panelboard'), title: L('Tủ điện chiếu sáng', '照明配電盤', 'Lighting panelboard') });
      for (var i = 0; i < 4; i++) { b.box(p, [0.13, 0.26, 0.05], [-0.28 + i * 0.17, 0.35, 0], 0x1e293b); b.box(p, [0.05, 0.09, 0.04], [-0.28 + i * 0.17, 0.35 + (i === 0 && k.lost ? -0.06 : 0.05), 0.04], i === 0 && k.lost ? 0xef4444 : 0xe2e8f0); }
      b.tag(p, k.lost ? 'AC 0 V' : 'AC 110 V', -0.1, 0.0, 0.05, 0.08, { color: k.lost ? '#fca5a5' : '#86efac' });
      b.rail(p.cab, -0.05, 0.35, 0.72); for (i = 0; i < 4; i++) { b.box(p.cab, [0.14, 0.30, 0.12], [-0.28 + i * 0.17, 0.35, -0.05], 0x1e293b); b.box(p.cab, [0.05, 0.09, 0.04], [-0.28 + i * 0.17, 0.35 + (i === 0 && k.lost ? -0.06 : 0.05), 0.03], i === 0 && k.lost ? 0xef4444 : 0xe2e8f0); }
      b.strip('PB', ['L', 'N', 'PE'], -3.08, 1.86, { side: 'l', pitch: 0.17 });
      if (k.lost) b.tag(b.g, L('Mất điện ', '停電 ', 'Outage ') + k.minutes + L(' phút', ' 分鐘', ' min'), -3.45, 1.12, 0.05, 0.085, { color: '#fde68a' });
      // Trần hành lang và bốn đèn
      var dark = k.lost ? 0x2b3440 : 0x9aa59b;
      b.box(b.g, [6.75, 1.72, 0.03], [0.93, 2.28, -0.36], dark, false, { rough: 0.95 });
      var X = [-1.55, 0.05, 1.75, 3.45], names = ['SH-52E-AF #1', 'SH-52E-C #2', 'SH-201CSH-EX-L', 'SH-201CSH-L'], ids = ['EML1', 'EML2', 'EXIT', 'DIR'];
      X.forEach(function (x, i) {
        var g = b.group(x, 2.62, 0); b.avoid(x, 2.62, 1.0, 0.72);
        b.tag(g, names[i], 0, 0.47, 0.02, 0.066, { color: '#fbbf24' });
        if (i < 2) {
          b.cylZ(g, 0.34, i ? 0.12 : 0.04, 0, 0, i ? -0.06 : -0.1, 0xe5e7eb, { rough: 0.5 });
          var on = k.lights[i], lens = b.cylZ(g, 0.24, 0.05, 0, 0, i ? 0.01 : -0.06, on ? 0xfff7d6 : 0x9ca3af, { emissive: on ? 0xfff1b8 : 0, ei: on ? 1.2 : 0, rough: 0.3 });
          if (on) { var beam = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.85, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(0, -0.62, -0.15); beam.raycast = function () {}; g.add(beam); }
          b.lamp(g, 0.29, -0.16, 0.03, 0x22c55e, k.ac[i], 0.016);
          b.tag(g, on ? L('Sáng bằng pin', '電池點亮', 'On battery') : k.ac[i] ? L('Tắt · đang sạc', '熄滅 · 充電中', 'Off · charging') : L('KHÔNG SÁNG', '未點亮', 'DARK'), 0, -0.02, 0.10, 0.05, { color: on ? '#fef08a' : '#e2e8f0' });
        } else {
          var lit = k.signs[i - 2];
          b.box(g, [0.92, 0.46, 0.08], [0, 0, -0.07], 0xf1f5f9, 0x475569);
          b.face(g, i === 2 ? ['緊急出口', 'EXIT'] : ['← 避難方向 →'], 0.86, 0.40, 0, 0, -0.026, { bg: lit ? '#16a34a' : '#1f3a2a', color: lit ? '#ffffff' : '#64748b' });
          b.lamp(g, 0.40, -0.20, 0.0, 0x22c55e, k.ac[i], 0.014);
        }
        b.detail(ids[i].toLowerCase(), g, names[i], 1.25, 0.9);
        b.strip(ids[i], ['L', 'N', 'PE'], x - 0.17, 2.18, { dir: 'h', pitch: 0.17, side: 'u', labelH: 0.04, cover: true });
      });
      // Hệ vô tuyến: hộp đầu nối → bộ chia → hai nhánh cáp rò sóng → tải 50 Ω
      b.box(b.g, [6.4, 1.30, 0.03], [1.10, 0.52, -0.36], 0x475569, false, { rough: 0.95 });
      b.tag(b.g, L('Tầng hầm · cáp đồng trục rò sóng', '地下層 · 洩波同軸電纜', 'Basement · leaky coaxial cable'), 2.5, 0.56, 0, 0.075);
      var t = b.body(-2.75, 0.42, 0.72, 0.95, 0xb91c1c, { d: 0.16, id: 'tbox', name: L('Hộp đầu nối vô tuyến', '無線電端子箱', 'Radio terminal box') });
      b.face(t, ['消防隊專用', '無線電端子'], 0.60, 0.24, 0, 0.30, -0.02, { bg: '#b91c1c', color: '#ffffff' });
      b.cylZ(t, 0.06, 0.05, -0.12, -0.08, 0, 0xd4af37, { metal: 0.8, rough: 0.3 });
      if (k.plug) { var h = b.group(-3.55, 0.35, 0.02); b.box(h, [0.20, 0.44, 0.10], [0, 0, 0], 0x111827); b.box(h, [0.025, 0.34, 0.03], [-0.06, 0.38, 0], 0x374151); b.box(h, [0.12, 0.09, 0.01], [0, 0.10, 0.056], 0x86efac, false, { emissive: 0x22c55e, ei: 0.7 }); b.box(b.g, [0.62, 0.02, 0.02], [-3.16, 0.34, 0.04], 0x0b0f14, false); b.tag(h, L('Bộ đàm', '手持機', 'Radio'), 0, -0.32, 0.05, 0.06); }
      b.strip('TBOX', ['RF'], -2.48, 0.42, { side: 'l' });
      var d = b.body(-1.55, 0.48, 0.52, 0.72, 0xc0c7cd, { d: 0.12, id: 'div', name: 'PD-250-1556N', title: 'PD-250-1556N', titleH: 0.055, finish: { metal: 0.6, rough: 0.35 } });
      b.strip('DIV', ['IN'], -1.74, 0.42, { side: 'r', labelH: 0.038 }); b.strip('DIV', [['OUT1', 'OUT 1'], ['OUT2', 'OUT 2']], -1.36, 0.68, { side: 'l', pitch: 0.42, labelH: 0.038 });
      [1.0, 0.06].forEach(function (y, i) {
        var id = 'LCX' + (i + 1), cut = i === 0 && k.lcxCut, x0 = -0.6, x1 = 3.35; b.avoid((x0 + x1) / 2, y, x1 - x0 - 0.05, 0.08, 30);
        (cut ? [[x0, 1.2], [1.5, x1]] : [[x0, x1]]).forEach(function (r) { b.cylX(b.g, 0.034, r[1] - r[0], (r[0] + r[1]) / 2, y, -0.05, 0x14181d, { rough: 0.7 }); });
        for (var n = 0; n < 14; n++) { var sx = x0 + 0.25 + n * 0.27; if (cut && sx > 1.15 && sx < 1.55) continue; var slot = b.box(b.g, [0.07, 0.014, 0.004], [sx, y, -0.014], 0xd97706, false); slot.rotation.z = 0.6; }
        if (cut) b.tag(b.g, L('✕ Đứt cáp', '✕ 斷線', '✕ Broken'), 1.35, y, 0.06, 0.065, { color: '#fecaca' });
        b.strip(id, ['A'], x0, y, { labels: false }); b.strip(id, ['B'], x1, y, { labels: false });
        b.strip('DL' + (i + 1), ['RF'], 3.80, y, { side: 'd', labels: false }); b.cylZ(b.g, 0.10, 0.06, 4.02, y, -0.05, 0x9ca3af, { metal: 0.7 }); b.tag(b.g, '10W-DL 50 Ω', 3.93, y - 0.17 * (i ? -1 : 1), 0.03, 0.048); b.avoid(4.02, y, 0.2, 0.2);
        b.tag(b.g, 'RFCX-FR 22D · ' + (i + 1), 0.15, y - 0.13 * (i ? -1 : 1), 0.02, 0.05);
        if (k.cover[i]) for (n = 0; n < 5; n++) { var w = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.006, 6, 28, Math.PI), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.6, depthWrite: false })); w.position.set(0.0 + n * 0.78, y - 0.03, 0.02); w.rotation.z = Math.PI * (i ? 0 : 1); b.g.add(w); b.anim.pulses.push({ mat: w.material, base: 0.5, amp: 0.4 }); }
      });
    }
  });
})(window);
