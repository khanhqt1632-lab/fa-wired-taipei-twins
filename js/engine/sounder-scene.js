/* Bài 5 · Ba còi đèn 聲光警報 mắc song song, cấp điện qua tiếp điểm NO 6–7 của RM 4090-9002.
 * Nguồn: TT-2506068 (聲光警報), DS-25001-2 trang 3-135 đến 3-138 (System Sensor L-Series). */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.rm;
    var latched = !!(s.fireInput || s.panelLatched), silenced = latched && !!s.silence;
    var relay = latched && bus && !silenced, closed = f === 'nc' ? !relay : relay;
    var supply = env.dcV > 0 && !gap.supply;
    var one = supply && closed && !gap.feed && !gap.ctrl && !gap.ret;
    var two = one && f !== 'cut' && !gap.link1 && !gap.ret1, on = [one, two, two && !gap.link2 && !gap.ret2];
    var count = on.filter(Boolean).length, sysState, text, cls;
    if (!bus || !supply) {
      sysState = 'TROUBLE';
      text = !supply ? L('LỖI: Mất nguồn EPS 24 VDC · còi đèn không kêu được khi có cháy.', '異常：EPS 24 VDC 失電 · 火警時聲光無法動作。', 'FAULT: EPS 24 VDC lost · the horn strobes cannot sound in a fire.')
        : L('LỖI: Hở vòng IDNet · FACP không điều khiển được RM.', '異常：IDNet 迴路開路 · 總機無法控制 RM。', 'FAULT: IDNet loop open · the FACP cannot control the RM.');
      if (latched) text += L(' Đang có tín hiệu cháy.', ' 火警訊號存在。', ' A fire signal is present.');
    } else if (latched) {
      sysState = 'ALARM';
      text = silenced ? L('Báo cháy · đã tắt âm: RM nhả, còi đèn dừng, tủ vẫn giữ ALARM.', '火警 · 已靜音：RM 釋放，聲光停止，總機仍為 ALARM。', 'Fire alarm · silenced: the RM released, the horn strobes stopped and the panel stays in ALARM.')
        : f === 'nc' ? L('SAI: Đấu nhầm 5 (NC) · khi cháy tiếp điểm lại hở, còi đèn im lặng!', '錯誤：誤接 5 (NC) · 火警時接點反而開路，聲光靜默！', 'WRONG: Miswired to 5 (NC) · the contact opens in a fire and the horn strobes go silent!')
        : count < 3 ? L('Báo cháy · chỉ ' + count + '/3 còi đèn kêu vì dây bị đứt. FACP không biết do mạch không có EOL.', '火警 · 因斷線僅 ' + count + '/3 只聲光動作，無終端電阻故總機無法得知。', 'Fire alarm · only ' + count + '/3 horn strobes operate because of a broken wire. The FACP does not know, the circuit has no EOL.')
        : L('Báo cháy · RM đóng 6–7, cấp 24 VDC cho ba còi đèn kêu và chớp.', '火警 · RM 閉合 6–7，供應 24 VDC 使三只聲光動作。', 'Fire alarm · the RM closes 6–7 and powers all three horn strobes.');
      if (!s.fireInput) text += L(' Tín hiệu cháy đã tắt: bấm Reset tại FACP.', ' 火警輸入已解除：請於總機復歸。', ' Fire input cleared: press Reset at the FACP.');
    } else {
      sysState = 'NORMAL';
      if (f === 'nc') { cls = 'trouble'; text = L('SAI: Đấu nhầm 5 (NC) · còi đèn kêu ngay lúc bình thường.', '錯誤：誤接 5 (NC) · 平時聲光即動作。', 'WRONG: Miswired to 5 (NC) · the horn strobes operate in standby.'); }
      else text = L('Chờ · tiếp điểm 6–7 hở, ba còi đèn không có điện.', '待機 · 6–7 開路，三只聲光無電。', 'Standby · contact 6–7 is open, the horn strobes have no power.') +
        (f === 'cut' ? L(' Dây sau còi đèn #1 đang đứt nhưng tủ vẫn báo bình thường.', ' #1 後線路已斷，但總機仍顯示正常。', ' The wire after #1 is broken but the panel still reads normal.') : '');
    }
    return {
      state: { latched: latched, relay: relay, closed: closed, on: on, cut: f === 'cut', nc: f === 'nc', relays: { RM: relay }, live: { AV1: on[0], AV2: on[1], AV3: on[2] },
        branches: { bus: bus, rm: bus, supply: supply, feed: supply, ctrl: one, ret: one, link1: two, ret1: two, link2: on[2], ret2: on[2] },
        latch: { panelLatched: latched, firedOnce: !!s.firedOnce || count === 3 && latched } },
      sysState: sysState, bannerClass: cls, bannerText: text, loadActive: count > 0, relayEnergized: relay, eolText: L('Không dùng', '無需使用', 'None'),
      parts: [part('RM 4090-9002', closed ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open'), relay ? 'ON' : 'OFF', relay ? 'live' : 'off')]
        .concat(on.map(function (v, i) { return part(L('Còi đèn #', '聲光 #', 'Horn strobe #') + (i + 1), v ? L('Kêu và chớp', '鳴響閃光', 'Sounding, flashing') : L('Không có điện', '無電', 'No power'), v ? 'ON' : 'OFF', v ? 'alarm' : 'off'); }))
        .concat([part('EPS 24 VDC', supply ? '24 V' : '0 V', supply ? 'ON' : 'OFF', supply ? 'live' : 'off')]),
      maths: [{ title: 'RM 4090-9002', formula: 'I1 + I2 + I3 ≤ 2 A @ 24 VDC', note: L('Cộng dòng ba còi đèn theo mức candela và âm lượng đã cài (DS-25001-2, 3-137)', '依設定之 candela 與音量加總三只電流 (DS-25001-2, 3-137)', 'Add the current of the three units at their candela and volume settings (DS-25001-2, 3-137)') }]
    };
  }

  FA.registerKitScene('sounder_strobes', {
    modules: { RM: [-1.22, 2.05, 0.86] },
    titles: { AV1: [tr('Còi đèn #1', '聲光警報 #1', 'Horn strobe #1'), 'L-Series 24 VDC'], AV2: [tr('Còi đèn #2', '聲光警報 #2', 'Horn strobe #2'), 'L-Series 24 VDC'], AV3: [tr('Còi đèn #3', '聲光警報 #3', 'Horn strobe #3'), 'L-Series 24 VDC'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-', 'SS+', 'SS-']);
      // Mảng tường hành lang
      b.box(b.g, [4.55, 2.2, 0.03], [2.0, 1.95, -0.36], 0x8f9890, false, { rough: 0.95 });
      b.tag(b.g, L('Hành lang · ba còi đèn mắc song song', '走廊 · 三只聲光並聯', 'Corridor · three horn strobes in parallel'), 2.0, 2.92, 0.0, 0.075);
      [0.55, 2.0, 3.45].forEach(function (x, i) {
        var on = k.on[i], g = b.body(x, 2.02, 0.62, 0.92, 0xb51f24, { d: 0.12, id: 'av' + (i + 1), name: L('Còi đèn #', '聲光 #', 'Horn strobe #') + (i + 1), finish: { rough: 0.5 } });
        // Mặt máy L-Series: chữ FIRE dọc, thấu kính đèn chớp, lưới còi.
        b.face(g, ['F', 'I', 'R', 'E'], 0.09, 0.52, -0.23, 0.08, 0.0, { bg: '#b51f24', color: '#ffffff' });
        b.box(g, [0.30, 0.26, 0.05], [0.06, 0.22, 0.0], 0xe5e7eb, 0x7f1d1d);
        var lens = b.box(g, [0.22, 0.18, 0.05], [0.06, 0.22, 0.035], 0xf8fafc, false, { emissive: on ? 0xffffff : 0, ei: on ? 1.2 : 0, rough: 0.15 });
        if (on) b.blink(lens, 7);
        for (var r = 0; r < 5; r++) b.box(g, [0.26, 0.018, 0.012], [0.06, 0.02 - r * 0.045, -0.02], 0x7f1d1d, false);
        b.tag(g, '#' + (i + 1), 0.24, 0.40, 0.06, 0.07);
        if (on) for (var w = 0; w < 3; w++) {
          var ring = new THREE.Mesh(new THREE.TorusGeometry(0.38 + w * 0.09, 0.006, 6, 40, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: 0xfca5a5, transparent: true, opacity: 0.6, depthWrite: false }));
          ring.rotation.z = Math.PI * 0.22; ring.position.set(0.06, 0.05, 0.05); g.add(ring);
          b.anim.pulses.push({ mat: ring.material, base: 0.45, amp: 0.4 });
        }
        b.board(g.cab, 0, 0.12, 0.40, 0.44, 6); b.cylZ(g.cab, 0.10, 0.03, 0.02, 0.14, -0.04, 0x9ca3af);
        b.strip('AV' + (i + 1), ['+', '-'], x - 0.07, 1.62, { dir: 'h', pitch: 0.14, side: 'u', coverColor: 0x9b1c20 });
      });
      if (k.cut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), 1.27, 1.45, 0.14, 0.07, { color: '#fecaca' });
      // Khu có cháy
      var room = b.body(3.35, 0.45, 1.5, 0.85, 0x4b5563, { fixed: true, d: 0.06, id: 'room', name: L('Khu cháy', '起火區', 'Fire area') });
      b.tag(room, L('Khu bảo vệ', '警戒區域', 'Protected area'), 0, 0.50, 0.04, 0.06);
      if (s.fireInput) { b.flame(room, -0.1, -0.35, 0.05, 1.5); b.flame(room, 0.18, -0.35, 0.05, 1.1); b.smoke(room, 0, 0.05, 0.08); }
      b.tag(b.g, L('RM ', 'RM ', 'RM ') + (k.closed ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open')), -1.22, 1.46, 0.12, 0.065, { color: k.closed ? '#fca5a5' : '#86efac' });
    }
  });
})(window);
