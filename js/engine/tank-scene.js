/* Bài 8 · IM 4090-9001 giám sát phao báo cạn bể nước chữa cháy.
 * Nguồn: TT-2506068 (水池減水警報), S4090-0001. */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;
  var LOW = 25, BACK = 40;

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.im, level = s.level;
    var float = level <= LOW || level < BACK && !!s.floatLow;
    var open = f === 'cut' || !!gap.sig || !!gap.sig2, point = Kit.supervised({ open: open || !(float || f === 'short') && (f === 'noEol' || !!gap.eol), closed: float || f === 'short' });
    var active = bus && point.state === 'closed', reported = bus && (active || !!s.panelLatched), trouble = !bus || point.state === 'open';
    var goal = s.pumpRun && !s.refill ? 10 : s.refill && !s.pumpRun ? 100 : level;
    var next = level === goal ? null : { id: 'tank-' + level + '-' + goal, ms: 650, set: { level: Math.max(10, Math.min(100, level + (goal < level ? -15 : 15))) } };
    var sysState, text;
    if (trouble) {
      sysState = 'TROUBLE';
      text = !bus ? L('LỖI: Hở vòng IDNet · không giám sát được bể nước.', '異常：IDNet 迴路開路 · 無法監視水池。', 'FAULT: IDNet loop open · the tank is not supervised.')
        : L('LỖI: IM đo hở mạch · đứt dây hoặc mất trở 6,8 kΩ, không thấy được tín hiệu cạn nước.', '異常：IM 量測開路 · 斷線或 6.8 kΩ 遺失，無法得知減水訊號。', 'FAULT: The IM reads open · broken wire or missing 6.8 kΩ, the low-water signal cannot be seen.');
      if (float) text += L(' Bể đang cạn mà tủ không biết!', ' 水池已減水但總機不知！', ' The tank is low and the panel does not know!');
    } else if (reported) {
      sysState = 'SUPERVISORY';
      text = f === 'short' && !float ? L('GIÁM SÁT: Dây ra phao bị chập nên IM hiểu là cạn nước dù bể còn đầy.', '監視：至浮球線路短路，IM 誤判為減水，但水池仍滿。', 'SUPERVISORY: The float wires are shorted, so the IM reads low water although the tank is full.')
        : float ? L('GIÁM SÁT: 水池減水警報 · bể còn ' + level + ' %, phao đóng tiếp điểm, cần cấp nước bổ sung.', '監視：水池減水警報 · 水位剩 ' + level + ' %，浮球接點閉合，請補水。', 'SUPERVISORY: 水池減水警報 · tank at ' + level + ' %, float contact closed, refill needed.')
        : L('Nước đã lên lại ' + level + ' %, phao hở. Bấm Reset tại FACP để xóa tín hiệu.', '水位已回升至 ' + level + ' %，浮球開路，請於總機復歸。', 'The water is back to ' + level + ' % and the float is open. Press Reset at the FACP to clear the signal.');
    } else {
      sysState = 'NORMAL'; text = L('Bình thường · bể ' + level + ' %, tiếp điểm phao hở, IM đo 6,8 kΩ.', '正常 · 水位 ' + level + ' %，浮球接點開路，IM 量測 6.8 kΩ。', 'Normal · tank at ' + level + ' %, float contact open, the IM reads 6.8 kΩ.') +
        (s.pumpRun ? L(' Bơm chữa cháy đang hút nước.', ' 消防泵浦抽水中。', ' The fire pump is drawing water.') : '');
    }
    return {
      state: { level: level, float: float, point: point, reported: reported, latched: reported, cut: open, next: next, pump: !!s.pumpRun, refill: !!s.refill && level < 100,
        relays: {}, live: { FLOAT: float }, branches: { bus: bus, im: bus, sig: bus && !open, sig2: bus && !open, eol: bus && !open && !gap.eol && f !== 'noEol' },
        latch: { panelLatched: reported, floatLow: float, lowSeen: !!s.lowSeen || float && reported } },
      sysState: sysState, bannerText: text, loadActive: false, eolText: '6.8 kΩ', dcV: 0,
      parts: [part('IM 4090-9001', '3–4 = ' + point.ohms, trouble ? 'TROUBLE' : active ? 'LOW' : 'OK', trouble ? 'trouble' : active ? 'live' : 'ok'),
        part(L('Phao mức nước', '浮球開關', 'Float switch'), float ? L('Tiếp điểm đóng', '接點閉合', 'Contact closed') : L('Tiếp điểm hở', '接點開路', 'Contact open'), float ? 'LOW' : 'OK', float ? 'live' : 'ok'),
        part(L('Bể nước', '消防水池', 'Water tank'), level + ' %', level <= LOW ? 'LOW' : 'OK', level <= LOW ? 'trouble' : 'ok'),
        part(L('Bơm chữa cháy', '消防泵浦', 'Fire pump'), s.pumpRun ? L('Đang hút nước', '抽水中', 'Drawing water') : L('Dừng', '停止', 'Stopped'), s.pumpRun ? 'RUN' : 'STOP', s.pumpRun ? 'live' : 'off')],
      maths: [{ title: 'IM 4090-9001 · 3–4', formula: 'R = ' + point.ohms, note: L('6,8 kΩ là bình thường, ≈ 0 Ω là cạn nước, ∞ là đứt dây. Dây ra phao dài tối đa 152 m.', '6.8 kΩ 正常，≈ 0 Ω 減水，∞ 斷線。至浮球線長最大 152 m。', '6.8 kΩ is normal, ≈ 0 Ω is low water, ∞ is a broken wire. 152 m maximum to the float.') }]
    };
  }

  FA.registerKitScene('tank_low', {
    modules: { IM: [-1.22, 1.75, 0.95] },
    titles: { FLOAT: [tr('Phao báo cạn', '浮球開關', 'Float switch'), '水池減水警報'], EOL68: ['EOL 6.8 kΩ', '½ W'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-']);
      var j = b.body(0.25, 1.80, 0.62, 0.52, 0xb6bec5, { d: 0.14, id: 'float', name: L('Hộp phao', '浮球接線盒', 'Float junction box'), title: L('Hộp nối phao', '浮球接線盒', 'Float junction box') });
      b.strip('FLOAT', ['1', '2'], 0.10, 1.90, { side: 'r', pitch: 0.17 });
      b.eol('EOL68', 6800, 0.38, 1.815, true);
      // Bể nước: thành trong suốt, mực nước chạy theo mức
      var x = 2.55, W = 2.5, H = 2.1, t = b.group(x, 0.35, -0.2);
      b.avoid(x, 1.4, W, H + 0.2);
      b.box(t, [W, 0.06, 0.34], [0, 0, 0], 0x6b7280);
      [-1, 1].forEach(function (sd) { b.box(t, [0.05, H, 0.34], [sd * W / 2, H / 2, 0], 0x9ca3af); });
      b.box(t, [W, H, 0.02], [0, H / 2, -0.16], 0x334155);
      var water = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 1, 0.28), new THREE.MeshStandardMaterial({ color: 0x2b8bd6, transparent: true, opacity: 0.55, roughness: 0.15 }));
      water.raycast = function () {}; t.add(water);
      var cable = b.box(t, [0.012, 1, 0.012], [-0.62, 0, 0.12], 0x111827, false), ball = b.group(-0.62, 0, 0.12, t);
      b.cylY(ball, 0.075, 0.17, 0, 0, 0, 0xf59e0b, { rough: 0.6 });
      b.anim.lerps.push({ key: 'b8-level', target: k.level / 100, apply: function (v) {
        var h = Math.max(0.05, (H - 0.12) * v); water.scale.y = h; water.position.y = 0.03 + h / 2;
        var y = Math.max(0.42, Math.min(0.72, h + 0.03)); ball.position.y = y; ball.rotation.z = h < 0.6 ? 0 : 2.6;
        cable.scale.y = H - y; cable.position.y = y + (H - y) / 2;
      } });
      [[100, L('Đầy', '滿水', 'Full')], [BACK, L('Mức nhả 40 %', '復歸 40 %', 'Return 40 %')], [LOW, L('Mức cạn 25 %', '低水位 25 %', 'Low 25 %')]].forEach(function (m) {
        var y = 0.03 + (H - 0.12) * m[0] / 100; b.box(t, [0.5, 0.012, 0.01], [W / 2 - 0.32, y, 0.17], m[0] === LOW ? 0xef4444 : 0xf8fafc, false);
        b.tag(t, m[1], W / 2 - 0.72, y + 0.01, 0.18, 0.065, { color: m[0] === LOW ? '#fecaca' : '#f8fafc' });
      });
      b.tag(t, L('Bể nước chữa cháy 消防水池', '消防水池', 'Fire water tank 消防水池') + ' · ' + k.level + ' %', 0.1, H + 0.15, 0.1, 0.09);
      b.detail('tank', t, L('Bể nước', '消防水池', 'Water tank'), 2.8, W);
      // Dây phao từ hộp nối sang bể
      b.box(b.g, [1.38, 0.014, 0.014], [1.24, 2.42, -0.08], 0x111827, false); b.box(b.g, [0.014, 0.36, 0.014], [0.55, 2.24, -0.08], 0x111827, false);
      // Bơm và ống hút
      var p = b.group(0.75, 0.32, -0.18); b.avoid(0.75, 0.32, 0.75, 0.5);
      b.cylX(p, 0.16, 0.42, -0.10, 0, 0, 0x1d4ed8, { rough: 0.5 }); b.cylZ(p, 0.19, 0.16, 0.24, 0, 0, 0x2563eb, { rough: 0.5 });
      b.cylX(p, 0.05, 0.36, 0.46, 0.08, 0, 0x991b1b); b.cylY(p, 0.05, 0.42, 0.24, 0.36, 0, 0x991b1b);
      var fan = b.box(p, [0.24, 0.05, 0.02], [0.24, 0, 0.10], 0xe5e7eb); if (k.pump) b.anim.spinners.push({ obj: fan, axis: 'z', speed: 0.3 });
      b.tag(p, L('Bơm chữa cháy', '消防泵浦', 'Fire pump') + (k.pump ? ' · RUN' : ''), 0, -0.29, 0.1, 0.065, { color: k.pump ? '#86efac' : '#f8fafc' });
      if (k.pump) { b.flame(b.g, -0.35, 0.05, 0, 1.4); b.tag(b.g, L('Có cháy', '火警', 'Fire'), -0.35, 0.55, 0.05, 0.07, { color: '#fecaca' }); }
      if (k.refill) { var j2 = b.cylY(t, 0.04, 0.5, 0.95, H - 0.2, 0.05, 0x7dd3fc, { opacity: 0.7, noEdge: true }); b.anim.pulses.push({ mat: j2.material, base: 0.6, amp: 0.25 }); }
      b.cylX(t, 0.05, 0.35, 1.12, H + 0.02, 0.05, 0x2563eb);
      if (k.cut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), -0.38, 2.12, 0.12, 0.07, { color: '#fecaca' });
    }
  });
})(window);
