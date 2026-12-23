/* Bài 20 · Đầu dò gas NB701-GR2-U, IO 4090-9118 và đèn báo rò gas.
 * Nguồn: 4. SO DO DAU DAY/9.HE THONG BAO CHAY GAS.dwg, DS-25001-2 (Wizmart NB701-GR2-U). */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;
  var ALARM_AT = 20;   // %LEL trong mô phỏng; đầu dò thật báo dưới 25 %LEL.

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.io;
    var supply = env.dcV > 0 && f !== 'eps' && !gap.supply && !gap.feed, level = s.gasLevel || 0;
    var goal = s.gasLeak ? 30 : 0, next = level === goal ? null : { id: 'gas-' + level + '-' + goal, ms: 550, set: { gasLevel: level + (goal > level ? 5 : -5) } };
    var alarm1 = supply && f !== 'det' && level >= ALARM_AT, troubleClosed = supply && f !== 'det';
    var open = f === 'cut' || !!gap.sigOut || !!gap.sigBack || !!gap.jumper || !troubleClosed || !alarm1 && !!gap.eol;
    var point = Kit.supervised({ open: open, closed: alarm1 });
    var latched = bus && (point.state === 'closed' || !!s.panelLatched), relay = latched, lamp = relay && supply && !gap.com && !gap.lampOut && !gap.lampRet;
    var sysState, text;
    if (latched) {
      sysState = 'ALARM';
      text = L('RÒ GAS: ALARM 1 đóng, FACP ra lệnh IO đóng 6–7', '瓦斯漏氣：ALARM 1 閉合，總機命令 IO 閉合 6–7', 'GAS LEAK: ALARM 1 closed, the FACP has the IO close 6–7') + (lamp ? L(', đèn báo rò gas sáng.', '，瓦斯漏氣表示燈亮。', ', the gas warning lamp is on.') : L(' nhưng đèn không có điện.', '，但表示燈無電。', ' but the lamp has no power.'));
      if (!alarm1) text += L(' Khí đã tan: bấm Reset tại FACP.', ' 瓦斯已散：請於總機復歸。', ' The gas has cleared: press Reset at the FACP.');
    } else if (!bus) {
      sysState = 'TROUBLE'; text = L('LỖI: Hở vòng IDNet · FACP mất liên lạc với IO.', '異常：IDNet 迴路開路 · 總機與 IO 失聯。', 'FAULT: IDNet loop open · the FACP lost the IO.');
    } else if (!supply) {
      sysState = 'TROUBLE'; text = L('LỖI: Mất nguồn 24 VDC · đầu dò tắt, rơ-le TROUBLE nhả nên IO đo hở mạch.', '異常：24 VDC 失電 · 檢知器停機，TROUBLE 繼電器釋放，IO 量測開路。', 'FAULT: 24 VDC lost · the detector is off, its TROUBLE relay dropped and the IO reads open.');
    } else if (point.state === 'open') {
      sysState = 'TROUBLE';
      text = f === 'det' ? L('LỖI: Đầu dò tự báo hỏng · tiếp điểm TROUBLE hở, IO đo hở mạch.', '異常：檢知器自檢故障 · TROUBLE 接點開路，IO 量測開路。', 'FAULT: Detector self-test fault · its TROUBLE contact opened and the IO reads open.')
        : L('LỖI: Đứt dây tín hiệu hoặc mất trở 6,8 kΩ · không nhận được báo rò gas.', '異常：訊號線斷線或 6.8 kΩ 遺失 · 無法接收瓦斯警報。', 'FAULT: Broken signal wire or missing 6.8 kΩ · gas alarms cannot be received.');
      if (level >= ALARM_AT) text += L(' Đang có rò gas mà tủ không biết!', ' 瓦斯漏氣中但總機不知！', ' Gas is leaking and the panel does not know!');
    } else {
      sysState = 'NORMAL'; text = L('Bình thường · đầu dò có nguồn, IO đo 6,8 kΩ qua TROUBLE (NC)' + (level ? ', nồng độ ' + level + ' %LEL.' : '.'), '正常 · 檢知器供電，IO 經 TROUBLE (NC) 量測 6.8 kΩ' + (level ? '，濃度 ' + level + ' %LEL。' : '。'), 'Normal · detector powered, the IO reads 6.8 kΩ through TROUBLE (NC)' + (level ? ', ' + level + ' %LEL.' : '.'));
    }
    var sig = bus && !open;
    return {
      state: { latched: latched, relay: relay, lamp: lamp, supply: supply, level: level, alarm1: alarm1, det: f === 'det', troubleClosed: troubleClosed, point: point, cut: f === 'cut', next: next,
        relays: { IO: relay }, live: { GAS: alarm1, GASLAMP: lamp },
        branches: { bus: bus, io: bus, supply: env.dcV > 0 && f !== 'eps', feed: supply, com: supply, lampOut: lamp, lampRet: lamp, sigOut: sig, jumper: sig, sigBack: sig, eol: sig && !alarm1 },
        latch: { panelLatched: latched, leakSeen: !!s.leakSeen || lamp } },
      sysState: sysState, bannerText: text, loadActive: lamp, relayEnergized: relay, eolText: '6.8 kΩ', dcMa: supply ? (alarm1 ? 90 : 53) : 0, dcV: supply ? 24 : 0,
      parts: [part('NB701-GR2-U', level + ' %LEL · ALARM 1 ' + (alarm1 ? L('đóng', '閉合', 'closed') : L('hở', '開路', 'open')), !supply || f === 'det' ? 'TROUBLE' : alarm1 ? 'ALARM' : 'OK', !supply || f === 'det' ? 'trouble' : alarm1 ? 'alarm' : 'ok'),
        part('IO 4090-9118 · 1–2', point.ohms, point.state === 'open' ? 'TROUBLE' : point.state === 'closed' ? 'ALARM' : 'OK', point.state === 'open' ? 'trouble' : point.state === 'closed' ? 'alarm' : 'ok'),
        part('IO 6–7', relay ? L('Đóng', '閉合', 'Closed') : L('Hở', '開路', 'Open'), relay ? 'ON' : 'OFF', relay ? 'live' : 'off'),
        part(L('Đèn báo rò gas', '瓦斯漏氣表示燈', 'Gas warning lamp'), lamp ? L('Sáng', '亮', 'Lit') : L('Tắt', '滅', 'Off'), lamp ? 'ON' : 'OFF', lamp ? 'alarm' : 'off'),
        part('EPS 24 VDC', supply ? '24 V' : '0 V', supply ? 'ON' : 'OFF', supply ? 'live' : 'off')],
      maths: [{ title: 'IO 4090-9118 · 1–2', formula: 'R = ' + point.ohms, note: L('6,8 kΩ là bình thường, ≈ 0 Ω là rò gas, ∞ là đứt dây hoặc đầu dò hỏng', '6.8 kΩ 正常，≈ 0 Ω 漏氣，∞ 斷線或檢知器故障', '6.8 kΩ is normal, ≈ 0 Ω is a gas leak, ∞ is a broken wire or a detector fault') },
        { title: 'NB701-GR2-U @ 24 VDC', formula: L('Chờ 53 mA · báo động 90 mA', '待機 53 mA · 警報 90 mA', 'Standby 53 mA · alarm 90 mA'), note: L('Ở 12 VDC là 73 mA và 110 mA', '12 VDC 時為 73 mA 與 110 mA', 'At 12 VDC it draws 73 mA and 110 mA') }]
    };
  }

  FA.registerKitScene('gas_alarm', {
    modules: { IO: [-1.22, 1.95, 0.86] },
    titles: { GAS: ['NB701-GR2-U', tr('Đầu dò gas', '瓦斯檢知器', 'Gas detector')], GASLAMP: [tr('Đèn báo rò gas', '瓦斯漏氣表示燈', 'Gas warning lamp'), '24 VDC'], EOL68: ['EOL 6.8 kΩ', '½ W'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-', 'G+', 'G-']);
      var g = b.body(1.05, 1.90, 1.25, 1.45, 0xe8e6e0, { d: 0.14, id: 'gas', name: 'NB701-GR2-U', title: 'NB701-GR2-U · ' + L('Đầu dò gas', '瓦斯檢知器', 'Gas detector'), finish: { rough: 0.6 } });
      b.cylZ(g, 0.33, 0.06, 0.26, 0.28, 0.0, 0xf8f7f2, { rough: 0.5 }); b.cylZ(g, 0.16, 0.05, 0.26, 0.28, 0.045, 0xd8d5cc, { rough: 0.5 });
      for (var i = 0; i < 6; i++) { var sl = b.box(g, [0.14, 0.012, 0.01], [0.26, 0.28, 0.075], 0x4b5563, false); sl.rotation.z = i * Math.PI / 6; }
      var led = b.lamp(g, 0.49, 0.18, 0.05, k.alarm1 ? 0xef4444 : k.det ? 0xfacc15 : 0x22c55e, k.supply, 0.024); if (k.alarm1) b.blink(led, 8);
      b.tag(g, k.level + ' %LEL', 0.26, -0.20, 0.06, 0.07, { color: k.level >= ALARM_AT ? '#fca5a5' : '#86efac' });
      b.tag(g, 'ALARM 1 ' + (k.alarm1 ? L('đóng', '閉合', 'closed') : L('hở', '開路', 'open')), 0.26, -0.38, 0.06, 0.052, { color: k.alarm1 ? '#fca5a5' : '#e2e8f0' });
      b.tag(g, 'TROUBLE ' + (k.troubleClosed ? L('đóng', '閉合', 'closed') : L('hở', '開路', 'open')), 0.26, -0.52, 0.06, 0.052, { color: k.troubleClosed ? '#e2e8f0' : '#fde68a' });
      b.board(g.cab, 0.26, -0.18, 0.58, 0.72, 9); b.cylZ(g.cab, 0.13, 0.08, 0.26, 0.42, -0.05, 0xb8bec4, { metal: 0.7, rough: 0.3 });
      b.strip('GAS', [['DC-', '1 −DC'], ['DC+', '2 +DC'], ['3', '3 AL1'], ['4', '4 AL1'], ['5', '5 AL2'], ['6', '6 AL2'], ['7', '7 TRB'], ['8', '8 TRB']], 0.56, 2.46, { side: 'r', pitch: 0.155, labelH: 0.042 });
      b.eol('EOL68', 6800, 0.93, 2.07, true);
      // Đèn báo rò gas: hộp tường, chụp vàng
      var l = b.body(3.35, 2.45, 0.75, 0.72, 0xcbd5e1, { d: 0.12, hinge: 'l', id: 'gaslamp', name: L('Đèn báo rò gas', '瓦斯漏氣表示燈', 'Gas warning lamp'), title: '瓦斯漏氣表示燈' });
      var lens = b.cylZ(l, 0.19, 0.12, 0.08, 0.08, 0.04, k.lamp ? 0xfde047 : 0x8a7a2a, { emissive: k.lamp ? 0xfacc15 : 0, ei: k.lamp ? 1.3 : 0, rough: 0.25 }); if (k.lamp) b.blink(lens, 5);
      b.face(l, ['瓦斯漏氣'], 0.46, 0.11, 0.08, -0.24, -0.02, { bg: '#fef08a', color: '#7f1d1d' });
      b.strip('GASLAMP', ['+', '-'], 3.05, 2.60, { side: 'r', pitch: 0.17 });
      // Bếp gas và ống dẫn
      var c = b.body(3.0, 0.72, 2.3, 1.3, 0x6b7280, { fixed: true, d: 0.06, id: 'kitchen', name: L('Bếp', '廚房', 'Kitchen') });
      b.box(c, [1.0, 0.46, 0.2], [0.35, -0.38, 0.05], 0xd1d5db, 0x475569, { metal: 0.6, rough: 0.35 });
      [0.12, 0.58].forEach(function (x) { b.cylY(c, 0.12, 0.03, x, -0.13, 0.08, 0x111827); if (!k.latched) { var fl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.09, 14), new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.8 })); fl.position.set(x, -0.07, 0.08); c.add(fl); } });
      b.cylX(c, 0.03, 0.9, -0.58, -0.42, 0.06, 0xfacc15, { rough: 0.5 }); b.cylY(c, 0.03, 1.05, -1.03, 0.08, 0.06, 0xfacc15, { rough: 0.5 });
      b.tag(c, L('Bếp dùng gas', '瓦斯廚房', 'Gas kitchen'), 0.45, 0.50, 0.05, 0.065);
      if (k.level) b.smoke(c, -0.50, -0.30, 0.14, 0xa3e635, 1 + Math.ceil(k.level / 10));
      if (s.gasLeak) b.tag(c, L('Rò gas', '漏氣', 'Leak'), -0.52, -0.55, 0.12, 0.06, { color: '#fecaca' });
      if (k.cut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), -0.22, 2.75, 0.12, 0.065, { color: '#fecaca' });
    }
  });
})(window);
