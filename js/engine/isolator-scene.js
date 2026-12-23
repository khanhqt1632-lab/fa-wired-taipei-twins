/* Bài 4 · Vòng IDNet Class A chia đoạn bằng 3 module 4090-9116, nguồn 24 V qua 4090-9117.
 * Nguồn: S4090-0005 (4090-9116), S4090-0006 (4090-9117). */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;

  function evaluate(s, gap, env) {
    var bus = env.idnetV > 0, f = s.kitFault || 'none';
    var short = [f === 'short1', f === 'short2'], cut1 = f === 'open1';
    // Đi từ LA: ISO1 → đoạn 1 → ISO2 → đoạn 2 → ISO3 → 4090-9117. Đi từ LB: ngược lại.
    var a1 = bus && !gap.bus;
    var a2 = a1 && !gap.sec1a && !gap.sec1b && !short[0] && !cut1, a3 = a2 && !gap.sec2a && !gap.sec2b && !short[1];
    var b3 = bus && !gap.bus && !gap.ret && !gap.sec3;
    var b2 = b3 && !gap.sec2a && !gap.sec2b && !short[1], b1 = b2 && !gap.sec1a && !gap.sec1b && !short[0] && !cut1;
    var iso = [a1 || b1, a2 || b2, a3 || b3];
    var det = [!short[0] && (a1 && !gap.sec1a && !cut1 || b2 && !gap.sec1b), !short[1] && (a2 && !gap.sec2a || b3 && !gap.sec2b)];
    var piso = b3 || a3 && !gap.sec3;
    var alarmNow = !!s.fireInput && det[1], latched = bus && (alarmNow || !!s.panelLatched);
    var supply = env.dcV > 0 && !gap.supply && !gap.pin, pshort = f === 'pshort', load = supply && piso && !pshort && !gap.pout;
    var isolated = [short[0] && iso[0], short[1] && iso[1]];
    var loopOk = a3 && !gap.sec3 && !gap.ret, allNormal = loopOk && load && !latched && f === 'none';
    var sysState, text;
    if (latched) {
      sysState = 'ALARM';
      text = L('Báo cháy từ đầu báo khói #2 qua IDNet', '探測器 #2 經 IDNet 回報火警', 'Alarm from smoke detector #2 over IDNet') +
        (isolated[0] ? L(' · đoạn 1 đang chập và bị cô lập, đầu báo #2 vẫn báo về theo hướng LB.', ' · 第 1 段短路已隔離，探測器 #2 仍由 LB 方向回報。', ' · section 1 is shorted and isolated, detector #2 still reports through LB.') : '.') +
        (s.fireInput ? '' : L(' Khói đã tan: bấm Reset tại FACP.', ' 煙已散去：請於總機復歸。', ' Smoke cleared: press Reset at the FACP.'));
    } else if (!bus) {
      sysState = 'TROUBLE'; text = L('LỖI: Mất tín hiệu IDNet toàn vòng.', '異常：整個 IDNet 迴路失去通訊。', 'FAULT: IDNet is lost on the whole loop.');
    } else if (short[0] || short[1]) {
      sysState = 'TROUBLE';
      var n = short[0] ? 1 : 2;
      text = L('LỖI: Chập đoạn ' + n + ' · ISO' + n + ' và ISO' + (n + 1) + ' đã mở, chỉ đầu báo #' + n + ' mất liên lạc.', '異常：第 ' + n + ' 段短路 · ISO' + n + ' 與 ISO' + (n + 1) + ' 已斷開，僅探測器 #' + n + ' 失聯。',
        'FAULT: Short in section ' + n + ' · ISO' + n + ' and ISO' + (n + 1) + ' opened, only detector #' + n + ' is lost.');
      if (s.fireInput && !det[1]) text += L(' Đầu báo #2 nằm trong đoạn chập nên KHÔNG báo cháy được.', ' 探測器 #2 位於短路段內，無法回報火警。', ' Detector #2 sits inside the shorted section and CANNOT report the fire.');
    } else if (!loopOk) {
      sysState = 'TROUBLE'; text = L('LỖI: Vòng Class A bị hở · thiết bị vẫn trực tuyến theo hướng còn lại, cần sửa ngay.', '異常：Class A 迴路開路 · 設備仍由另一方向連線，須儘速修復。', 'FAULT: The Class A loop is open · devices stay online from the other direction, repair it promptly.');
    } else if (!load) {
      sysState = 'TROUBLE';
      text = pshort ? L('LỖI: Chập nguồn 24 V phía sau · 4090-9117 đã cắt hai cực 24VB, nguồn phía trước vẫn còn.', '異常：後端 24 V 短路 · 4090-9117 已切斷 24VB 兩極，前端電源正常。', 'FAULT: 24 V short downstream · the 4090-9117 opened both 24VB poles, the supply ahead of it is intact.')
        : L('LỖI: Mất nguồn 24 VDC Line P.', '異常：P 線 24 VDC 失電。', 'FAULT: 24 VDC Line P is lost.');
    } else {
      sysState = 'NORMAL'; text = L('Bình thường · 3 isolator đóng, đủ 2 đầu báo, vòng Class A khép kín.', '正常 · 3 只隔離器導通，2 只探測器上線，Class A 迴路閉合。', 'Normal · three isolators closed, both detectors online, Class A loop complete.');
    }
    var okT = L('Trực tuyến', '上線', 'Online'), noT = L('Mất liên lạc', '失聯', 'Lost');
    var opened = [short[0] || !iso[0], short[0] || short[1] || !iso[1], short[1] || !iso[2]];
    return {
      state: { alarm: latched, latched: latched, allNormal: allNormal, isolated: isolated, iso: iso, opened: opened, det: det, piso: piso, load: load, pshort: pshort, short: short, cut1: cut1,
        smoke: !!s.fireInput, relays: {}, live: { DET1: false, DET2: latched },
        branches: { bus: bus && !gap.bus, sec1a: a1 && !short[0] && !cut1 && !gap.sec1a || b1 && !gap.sec1a, sec1b: (a2 || b2) && !short[0], sec2a: (a2 || b2) && !short[1], sec2b: (a3 || b3) && !short[1], sec3: piso, ret: b3, supply: env.dcV > 0, pin: supply, pout: load },
        latch: { panelLatched: latched, seenFault: !!s.seenFault || isolated[0] || isolated[1] } },
      sysState: sysState, bannerText: text, loadActive: load, eolText: L('Không dùng', '無需使用', 'None'), dcMa: supply ? 10 : 0,
      parts: iso.map(function (on, i) {
        return part('ISO' + (i + 1) + ' · 4090-9116', opened[i] ? L('Đã mở, cô lập phía chập', '已斷開，隔離短路側', 'Open, isolating the short') : L('Đóng, hai cổng thông nhau', '導通', 'Closed, ports connected'), on ? (opened[i] ? 'ISO' : 'OK') : 'TROUBLE', on ? (opened[i] ? 'trouble' : 'ok') : 'off');
      }).concat(det.map(function (on, i) { return part('4098-9714 #' + (i + 1), on ? okT : noT, on ? (i === 1 && latched ? 'ALARM' : 'OK') : 'TROUBLE', on ? (i === 1 && latched ? 'alarm' : 'ok') : 'trouble'); }))
        .concat([part('4090-9117', pshort ? L('Đã cắt 24VB', '已切斷 24VB', '24VB opened') : L('24VA nối 24VB', '24VA 導通 24VB', '24VA to 24VB'), load ? 'ON' : 'OFF', load ? 'live' : 'trouble')]),
      maths: [{ title: '4090-9116', formula: 'R ≤ 10 Ω', note: L('Giữa tủ với isolator và giữa hai isolator: tối đa 238 m dây 18 AWG (S4090-0005)', '總機至隔離器及兩隔離器間：18 AWG 線最長 238 m (S4090-0005)', 'Panel to isolator and between isolators: up to 238 m of 18 AWG (S4090-0005)') },
        { title: '4090-9117', formula: 'I ≤ 2 A @ 32 VDC', note: L('Module tự tiêu thụ tối đa 10 mA', '模組自身耗電最大 10 mA', 'The module itself draws 10 mA maximum') }]
    };
  }

  FA.registerKitScene('idnet_isolators', {
    modules: { ISO1: [-1.12, 2.35, 0.74], ISO2: [1.12, 2.35, 0.74], ISO3: [3.36, 2.35, 0.74] },
    titles: { ISO1: ['4090-9116 · ISO1', tr('Cách ly IDNet', 'IDNet 隔離器', 'IDNet isolator')], ISO2: ['4090-9116 · ISO2', tr('Cách ly IDNet', 'IDNet 隔離器', 'IDNet isolator')], ISO3: ['4090-9116 · ISO3', tr('Cách ly IDNet', 'IDNet 隔離器', 'IDNet isolator')],
      DET1: ['4098-9714 #1', tr('Đầu báo khói, đoạn 1', '偵煙探測器，第 1 段', 'Smoke detector, section 1')], DET2: ['4098-9714 #2', tr('Đầu báo khói, đoạn 2', '偵煙探測器，第 2 段', 'Smoke detector, section 2')],
      PISO: ['4090-9117', tr('Cách ly nguồn 24 V', '24 V 電源隔離器', '24 V power isolator')], LOAD: [tr('Nhánh 24 V phía sau', '後端 24 V 支路', 'Downstream 24 V branch'), tr('Module, còi đèn…', '模組、聲光警報…', 'Modules, horn strobes…')], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-', 'P+', 'P-']);
      [-1.12, 1.12, 3.36].forEach(function (x, i) {
        var txt = !k.iso[i] ? L('Mất IDNet', '失聯', 'No IDNet') : k.opened[i] ? L('ĐÃ MỞ', '已隔離', 'OPEN') : L('ĐÓNG', '導通', 'CLOSED');
        b.tag(b.g, txt, x, 1.90, 0.12, 0.06, { color: k.opened[i] ? '#fca5a5' : '#86efac' });
      });
      [0, 1].forEach(function (i) {
        var x = i ? 2.24 : 0, g = b.body(x, 1.28, 0.62, 0.62, 0x89949c, { id: 'det' + (i + 1), name: '4098-9714 #' + (i + 1), title: '4098-9714 #' + (i + 1), titleGap: 0.36 });
        b.detector(g, 0, 0.05, 0.22, i === 1 && k.alarm);
        if (i === 1 && k.smoke) b.smoke(g, 0, 0.18, 0.28);
        b.strip('DET' + (i + 1), ['IN+', 'IN-', 'OUT+', 'OUT-'], x - 0.21, 1.70, { dir: 'h', pitch: 0.14, side: 'd', labelH: 0.04 });
        if (k.short[i]) b.tag(g, L('⚡ Chập', '⚡ 短路', '⚡ Short'), 0, -0.24, 0.3, 0.08, { color: '#fecaca', bg: 'rgba(153,27,27,0.95)' });
        else if (!k.det[i]) b.tag(g, L('Mất liên lạc', '失聯', 'Lost'), 0, -0.24, 0.3, 0.06, { color: '#fde68a' });
      });
      b.tag(b.g, L('Đoạn 1', '第 1 段', 'Section 1'), 0, 2.86, 0.05, 0.075); b.tag(b.g, L('Đoạn 2', '第 2 段', 'Section 2'), 2.24, 2.86, 0.05, 0.075);
      if (k.cut1) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Open'), -0.45, 2.62, 0.12, 0.065, { color: '#fecaca' });
      // 4090-9117: hộp module nhựa đen trên tấm gá, cọc ghi theo tên trong bảng dữ liệu.
      var p = b.body(0.55, 0.42, 0.72, 0.62, 0xb8c0c6, { d: 0.1, id: 'piso', name: '4090-9117', finish: { metal: 0.6, rough: 0.35 } });
      b.box(p, [0.44, 0.44, 0.07], [0, -0.02, 0.0], 0x191d20, 0x343b42);
      b.face(p, ['SIMPLEX', '4090-9117', 'POWER ISOLATOR'], 0.26, 0.15, 0, -0.06, 0.037, { bg: '#d9ddd9' });
      b.lamp(p, 0.14, 0.12, 0.05, k.pshort ? 0xfacc15 : 0x22c55e, k.piso, 0.02);
      b.strip('PISO', ['24VA+', '24VA-'], 0.17, 0.50, { side: 'r', labelH: 0.038 });
      b.strip('PISO', ['24VB+', '24VB-'], 0.93, 0.50, { side: 'l', labelH: 0.038 });
      b.strip('PISO', ['IDNet+', 'IDNet-'], 0.45, 0.76, { dir: 'h', pitch: 0.2, side: 'u', labelH: 0.038 });
      var l = b.body(2.75, 0.42, 1.0, 0.62, 0x8b98a5, { id: 'load', name: '24 VDC', title: L('Nhánh 24 VDC phía sau', '後端 24 VDC 支路', 'Downstream 24 VDC branch') });
      b.lamp(l, 0.15, 0.08, 0.02, 0x22c55e, k.load, 0.045);
      b.tag(l, k.load ? '24 V' : '0 V', 0.15, -0.12, 0.05, 0.08, { color: k.load ? '#86efac' : '#fca5a5' });
      if (k.pshort) b.tag(l, L('⚡ Chập nguồn', '⚡ 電源短路', '⚡ Supply short'), 0, -0.25, 0.12, 0.065, { color: '#fecaca', bg: 'rgba(153,27,27,0.95)' });
      b.strip('LOAD', ['+', '-'], 2.32, 0.50, { side: 'r' });
    }
  });
})(window);
