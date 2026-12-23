/* Bài 16–17 · Hệ xả nước thông tầng 放水型: FACP → tủ trung tâm → tủ hiện trường → hộp module TB1–18 → thiết bị.
 * Nguồn: TT-2506068 #5, 1010906, catalogue NCC folder 17. Đếm ngược 30 s là giá trị cài mẫu (catalogue cho 0–60 s). */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;

  function any(gap, names) { return names.some(function (n) { return gap[n]; }); }

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !any(gap, ['bus', 'link']);
    // Vòng SB của tủ trung tâm là Class A: đứt một phía vẫn liên lạc được từ phía kia.
    var sideA = f !== 'sb' && !gap.sb1 && !gap.sb3, sideB = !gap.sb2 && !gap.sb4, comm = (sideA || sideB) && !gap.box;
    var scn = !gap.scn && !gap.srpFeed, scm = !gap.scm && !gap.mmFeed;
    // Điều kiện 1: khói trên vòng FACP → IO1 đóng 6–7 → 啟動點. Điều kiện 2: đầu báo lửa → MM2.
    var smokeSeen = bus && !gap.smoke && (!!s.smoke || !!s.atSmoke), io1 = smokeSeen, cond1 = !!s.atSmoke && !gap.start || io1 && !gap.start;
    var flameWire = f !== 'flame' && !any(gap, ['fdIn', 'fd1', 'fd2']), flameNow = !!s.flame && comm && scm && flameWire, cond2 = flameNow || !!s.atFlame;
    var auto = s.opMode !== 'manual', local = s.ctrlRight === 'local';
    var key = comm && (local ? !!s.localKey : !!s.centralKey), wrongKey = !!(local ? s.centralKey : s.localKey);
    var manual = key || !!s.atManual, count = s.atCount == null ? 30 : s.atCount, stopped = !!s.stopKey || !!s.atStopped;
    var both = cond1 && cond2, armed = both && auto, counting = armed && !manual && !stopped && count > 0;
    var release = comm && scn && !stopped && (manual || armed && count === 0);
    var solWire = f !== 'sol' && !any(gap, ['solIn', 'solNc', 'solRet', 'sol', 'coil']), energized = release && solWire;
    var open = (energized || !!s.atOpen) && !stopped || !!s.valveHand;
    var pressure = open && !any(gap, ['psIn', 'ps']) && comm, pump = pressure && !gap.pump, water = open, horn = comm && scn && (both || cond2 || manual) && !any(gap, ['hornIn', 'hornFeed', 'hornCom', 'horn']);
    var cpFaults = { sb: !sideA || !sideB || !comm, supply: !scn || !scm, flame: !flameWire || !cond2 && !!gap.eolFd, sol: !solWire, press: any(gap, ['psIn', 'ps']) || !pressure && !!gap.eolPs };
    var cpFault = Object.keys(cpFaults).some(function (k) { return cpFaults[k]; }), runOut = pressure;
    function point(closed, cut, eol) { return !bus || cut || !closed && eol ? 'open' : closed ? 'closed' : 'normal'; }
    var pFault = point(cpFault, gap.cpFault, gap.eolFault), mm1Power = !gap.supply && !gap.mmPower && env.dcV > 0, pRun = point(runOut, gap.cpRun || f === 'run' || !mm1Power, gap.eolRun);
    var run = pRun === 'closed', latched = bus && (smokeSeen || run || !!s.panelLatched), trouble = !bus || pFault !== 'normal' || pRun === 'open' || !!gap.smoke;
    var next = counting ? { id: 'at-' + count, ms: 700, set: { atCount: count - 5 } } : null;
    var sysState = latched ? 'ALARM' : trouble ? 'TROUBLE' : 'NORMAL', text;
    if (water) text = L('ĐANG XẢ NƯỚC vùng 1L: ', '1L 區放水中：', 'ZONE 1L DISCHARGING: ') + (s.valveHand ? L('van mở bằng tay', '現場手動開閥', 'valve opened by hand') : manual ? L('lệnh tay từ ' + (local ? 'tủ hiện trường' : 'tủ trung tâm'), (local ? '現場操作盤' : '中央控制盤') + '手動放水', 'manual order from the ' + (local ? 'local' : 'central') + ' panel') : L('tự động', '自動', 'automatic')) +
      (pressure ? L(', công tắc áp lực đóng', '，壓力開關閉合', ', pressure switch closed') + (pump ? L(', bơm chạy', '，泵浦運轉', ', pump running') : '') : L(', nhưng tủ không nhận được công tắc áp lực', '，但控制盤未收到壓力開關訊號', ', but the panel gets no pressure switch signal')) +
      (run ? L('. MM1 báo 運轉監視 về FACP.', '。MM1 回報運轉監視。', '. MM1 reports 運轉監視 to the FACP.') : L('. FACP KHÔNG nhận được 運轉監視!', '。總機未收到運轉監視！', '. The FACP does NOT get 運轉監視!'));
    else if (release && !solWire) text = L('Đã có lệnh xả nhưng dây van điện từ hở: van KHÔNG mở. Phải mở van bằng tay.', '放水命令已發出但電磁閥線路開路：閥未開啟，須現場手動開閥。', 'Discharge was ordered but the solenoid wire is open: the valve does NOT open. Open it by hand.');
    else if ((both || manual) && !comm) text = L('Có cháy nhưng tủ mất liên lạc với hộp module. Phải mở van bằng tay.', '火警中但與模組箱失聯，須現場手動開閥。', 'There is a fire but the panel lost the module box. Open the valve by hand.');
    else if ((both || manual) && !scn) text = L('Đủ điều kiện xả nhưng mất nguồn SCN: van KHÔNG mở.', '條件成立但 SCN 失電：閥未開啟。', 'The conditions are met but the SCN supply is lost: the valve does NOT open.');
    else if (stopped && (both || manual)) text = L('放水停止: đã dừng xả, RM2 cắt mạch van điện từ. Bấm Reset sau khi kiểm tra.', '放水停止：RM2 切斷電磁閥迴路。確認後請復歸。', '放水停止: discharge stopped, RM2 cut the solenoid circuit. Reset after checking.');
    else if (counting) text = L('KHÓI VÀ LỬA cùng báo: còi đèn kêu, còn ' + count + ' giây trước khi xả nước. Bấm 放水停止 nếu báo nhầm.', '煙霧與火焰雙重確認：聲光警報動作，' + count + ' 秒後放水。誤報請按放水停止。', 'SMOKE AND FLAME both confirmed: the horn sounds, ' + count + ' s until discharge. Press 放水停止 if it is a false alarm.');
    else if (both) text = L('Có khói và lửa nhưng khóa đang ở Tay: chờ người trực bấm phím xả.', '煙霧與火焰成立，但為手動模式：待人員按放水鍵。', 'Smoke and flame are confirmed but the switch is on Manual: waiting for someone to press the discharge key.');
    else if (wrongKey) text = L('Phím xả bị khóa: tủ này không giữ quyền điều khiển 操作權.', '放水鍵無效：此盤無操作權。', 'The discharge key is locked: this panel does not hold the control right 操作權.');
    else if (cond2) text = L('Đầu báo lửa tác động: còi đèn báo, CHƯA xả nước vì chưa có khói (điều kiện 1).', '火焰探測器動作：聲光警報，尚無煙霧 (條件 1)，未放水。', 'Flame detected: the horn sounds, but NO water yet because there is no smoke (condition 1).');
    else if (smokeSeen) text = L('Có khói: FACP ALARM, IO1 đóng 6–7 báo 啟動點 cho tủ trung tâm. CHƯA xả nước vì chưa thấy lửa (điều kiện 2).', '煙霧警報：IO1 閉合 6–7 通知「啟動點」。未偵測火焰 (條件 2)，未放水。', 'Smoke: the FACP is in ALARM and IO1 closes 6–7 to 啟動點 at the central panel. NO water yet because no flame is seen (condition 2).');
    else if (!bus) text = L('LỖI: Hở vòng IDNet của FACP · mất đầu báo khói và liên lạc với tủ trung tâm. Tủ trung tâm vẫn xả tay được.', '異常：火警總機 IDNet 開路 · 失去偵煙與中央控制盤訊號，中央控制盤仍可手動放水。', 'FAULT: FACP IDNet loop open · the smoke detector and the link to the central panel are lost. Manual discharge still works.');
    else if (cpFault) text = L('LỖI 故障 tại tủ trung tâm: ', '中央控制盤故障：', 'FAULT 故障 at the central panel: ') + (!comm ? L('mất liên lạc với hộp module', '與模組箱失聯', 'module box lost') : cpFaults.sb ? L('vòng SB đứt một phía, vẫn điều khiển được từ phía kia', 'SB 迴路單側斷線，仍可由另一側控制', 'SB loop cut on one side, control still works from the other') : cpFaults.supply ? L('mất nguồn SCN hoặc SCM', 'SCN 或 SCM 失電', 'SCN or SCM supply lost') : cpFaults.flame ? L('đứt dây đầu báo lửa hoặc mất trở 3,3 kΩ', '火焰探測器斷線或 3.3 kΩ 遺失', 'flame detector wire broken or 3.3 kΩ missing') : cpFaults.sol ? L('đứt dây van điện từ', '電磁閥斷線', 'solenoid wire broken') : L('đứt dây công tắc áp lực', '壓力開關斷線', 'pressure switch wire broken')) +
      (pFault === 'closed' ? L('. IO1 báo về FACP.', '。IO1 回報總機。', '. IO1 reports to the FACP.') : '.');
    else if (trouble) text = L('LỖI: Đứt dây giữa FACP và tủ trung tâm. FACP sẽ không biết nước đã xả hay chưa.', '異常：火警總機與中央控制盤間斷線，總機無法得知是否放水。', 'FAULT: Broken wire between the FACP and the central panel. The FACP would not know if water has discharged.');
    else if (latched) text = L('Hết cháy. Reset để trả hệ về trạng thái chờ.', '火警解除，請復歸。', 'The fire is out. Reset to return to standby.');
    else text = L('Bình thường · FACP và tủ trung tâm liên lạc tốt, van xả đóng, chế độ ' + (auto ? 'Tự động.' : 'Tay.'), '正常 · 總機與中央控制盤連線正常，閥關閉，' + (auto ? '自動模式。' : '手動模式。'), 'Normal · the FACP and central panel are linked, the valve is closed, ' + (auto ? 'Auto mode.' : 'Manual mode.'));
    var b = { bus: bus, link: bus, supply: true, mmPower: mm1Power, smoke: bus && !gap.smoke, start: io1 && !gap.start, cpFault: pFault !== 'open', eolFault: pFault === 'normal', cpRun: pRun !== 'open', eolRun: pRun === 'normal',
      sb1: sideA, sb3: sideA, sb2: sideB, sb4: sideB, sa: !gap.sa, box: comm, scn: !gap.scn, scm: !gap.scm, mmFeed: scm, srpFeed: scn, hornIn: scn, hornFeed: horn, hornCom: scn, horn: horn,
      fdIn: scm && flameWire, fd1: scm && flameWire, fd2: scm && flameWire, eolFd: scm && flameWire && !flameNow, solIn: energized, solNc: energized, solRet: energized, sol: energized, coil: energized, psIn: comm && !cpFaults.press, ps: comm && !cpFaults.press, eolPs: comm && !cpFaults.press && !pressure, pump: pump };
    function pt(name, p, closedText) { return part(name, p === 'open' ? '∞' : p === 'closed' ? '≈ 0 Ω' : name.indexOf('MM1') === 0 ? '3.3 kΩ' : '6.8 kΩ', p === 'open' ? 'TROUBLE' : p === 'closed' ? closedText : 'OK', p === 'open' ? 'trouble' : p === 'closed' ? (closedText === 'RUN' ? 'live' : 'trouble') : 'ok'); }
    return {
      state: { smoke: smokeSeen, io1: io1, cond1: cond1, cond2: cond2, flameNow: flameNow, both: both, auto: armed, count: count, counting: counting, manual: manual, stopped: stopped, local: local, mode: auto, release: release, energized: energized, open: open, pressure: pressure, pump: pump, water: water, horn: horn,
        cpFault: cpFault, run: run, comm: comm, cut: f, next: next, relays: { IO1: io1, IO2: horn, RM2: !!stopped }, branches: b,
        live: { SD: smokeSeen, FD1: flameNow, FD2: flameNow, HORN: horn, SRP: energized, COIL: energized, SOL: energized, PSW: pressure, PUMP: pump, CP: cond1 || cond2 || manual, LP: cond2 || manual },
        latch: { panelLatched: latched, atSmoke: smokeSeen, atFlame: cond2, atManual: manual, atCount: count, atOpen: energized || !!s.atOpen && !stopped, atStopped: stopped && (both || manual || !!s.atStopped), faultSeen: !!s.faultSeen || trouble && !latched } },
      sysState: sysState, bannerText: text, loadActive: energized, relayEnergized: io1, eolText: '2 × 6.8 · 2 × 3.3 kΩ', dcMa: energized ? 667 : 0, dcV: scn ? 24 : 0,
      parts: [part(L('Điều kiện 1 · khói', '條件 1 · 煙霧', 'Condition 1 · smoke'), cond1 ? L('Có', '成立', 'Met') : L('Chưa', '未成立', 'Not met'), cond1 ? 'ALARM' : 'OK', cond1 ? 'alarm' : 'ok'),
        part(L('Điều kiện 2 · lửa', '條件 2 · 火焰', 'Condition 2 · flame'), cond2 ? L('Có', '成立', 'Met') : L('Chưa', '未成立', 'Not met'), cond2 ? 'ALARM' : 'OK', cond2 ? 'alarm' : 'ok'),
        pt('IO1 1–2 · 故障', pFault, 'FAULT'), pt('MM1 7–8 · 運轉監視', pRun, 'RUN'),
        part(L('Van điện từ 7321B', '電磁閥 7321B', 'Solenoid 7321B'), energized ? '24 VDC · 16 W' : L('Đóng', '關閉', 'Closed'), energized ? 'ON' : 'OFF', energized ? 'live' : 'off'),
        part(L('Công tắc áp lực PS10', '壓力開關 PS10', 'Pressure switch PS10'), pressure ? L('Đóng', '閉合', 'Closed') : L('Hở', '開路', 'Open'), pressure ? 'ON' : 'OFF', pressure ? 'live' : 'off'),
        part(L('Bơm xả nước', '放水泵浦', 'Discharge pump'), pump ? L('Chạy', '運轉', 'Running') : L('Dừng', '停止', 'Stopped'), pump ? 'ON' : 'OFF', pump ? 'live' : 'off')],
      maths: [{ title: L('Điều kiện xả tự động', '自動放水條件', 'Automatic discharge condition'), formula: L('Khói AND Lửa → 30 s → xả', '煙霧 AND 火焰 → 30 s → 放水', 'Smoke AND flame → 30 s → discharge'), note: L('Catalogue cho cài 0–60 s, bản thuyết minh vận hành ghi tối đa 120 s. Bài lấy mẫu 30 s.', '型錄可設 0–60 s，操作說明最長 120 s，本課取 30 s。', 'The catalogue allows 0–60 s and the operating procedure up to 120 s. This lesson uses 30 s.') },
        { title: 'Parker 7321B', formula: 'I = 16 W ÷ 24 V = 0.67 A', note: L('Dưới giới hạn 2 A của 4090-9005. Dây SDR dài tối đa 50 m.', '低於 4090-9005 之 2 A，SDR 線最長 50 m。', 'Below the 2 A limit of the 4090-9005. The SDR cable is 50 m at most.') }]
    };
  }

  function miniBody(b, id, x, y, w, h, color, name, title, extra) { return b.body(x, y, w, h, color, Object.assign({ d: 0.12, id: id, name: name, title: title || name, titleH: 0.055, titleGap: 0.07 }, extra)); }

  FA.registerKitScene('atrium_system', {
    view: { cx: 2.72, cy: 2.38, w: 13.9, h: 5.5 },
    modules: { IO1: [-1.18, 3.42, 0.86], MM1: [-1.18, 2.10, 0.90], MM2: [5.02, 4.22, 0.74], IO2: [5.02, 3.12, 0.74], RM2: [5.02, 2.02, 0.74] },
    titles: { CP: [tr('Tủ trung tâm 放水型', '放水型中央控制盤', 'Atrium central panel'), '4100ES'], LP: [tr('Tủ hiện trường 1L', '現場操作盤 1L', 'Local panel 1L'), '4009-9201'], TBA: [tr('Hộp module TB1–8', '放水模組箱 TB1–8', 'Module box TB1–8'), '1010906'], TBB: [tr('Hộp module TB9–18', '放水模組箱 TB9–18', 'Module box TB9–18'), '1010906'],
      SD: ['4098-9714', tr('Đầu báo khói', '偵煙探測器', 'Smoke detector')], SRP: ['4090-9005 · SRP', tr('Module xả', '釋放模組', 'Release module')], HORN: ['HRL', tr('Còi đèn', '聲光警報器', 'Horn strobe')], FD1: ['PR2B-P-009 #1', tr('Đầu báo lửa', '火焰探測器', 'Flame detector')], FD2: ['PR2B-P-009 #2', tr('Đầu báo lửa', '火焰探測器', 'Flame detector')],
      COIL: ['2081-9046', tr('Bộ giám sát cuộn dây', '線圈監視模組', 'Coil supervisory module')], SOL: ['Parker 7321B', tr('Van điện từ', '電磁閥', 'Solenoid valve')], PSW: ['Potter PS10', tr('Công tắc áp lực', '壓力開關', 'Pressure switch')], PUMP: [tr('Tủ bơm', '泵浦控制盤', 'Pump panel'), ''],
      EOL1: ['EOL 6.8 kΩ', '故障'], EOL2: ['EOL 3.3 kΩ', '運轉監視'], EOL3: ['EOL 3.3 kΩ', 'SDD'], EOL4: ['EOL 6.8 kΩ', 'SDP'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      var i, M = FA.StageModels;
      b.domino(['LA+', 'LA-', 'LB+', 'LB-', 'P+', 'P-']);
      b.box(b.g, [6.35, 5.36, 0.02], [-0.98, 2.38, -0.392], 0x7f93a3, false, { rough: 0.95 }); b.tag(b.g, L('Phòng trung tâm 防災中心 · B1F', '防災中心 · B1F', 'Fire command center 防災中心 · B1F'), -2.75, 4.85, -0.3, 0.09);
      b.tag(b.g, L('Khu thông tầng C1 · 4F-1', 'C1 挑空區 · 4F-1', 'C1 atrium area · 4F-1'), 3.15, 4.85, -0.3, 0.09);
      // Đầu báo khói trên vòng FACP
      var sd = b.body(-1.18, 0.62, 0.66, 0.78, 0x89949c, { id: 'sd', name: '4098-9714', title: '4098-9714 · ' + L('Khói', '偵煙', 'Smoke'), titleH: 0.055, titleGap: 0.07 });
      b.detector(sd, 0, -0.08, 0.23, k.smoke); if (s.smoke) b.smoke(sd, 0, 0.06, 0.3);
      b.strip('SD', ['IN+', 'IN-', 'OUT+', 'OUT-'], -1.39, 0.92, { dir: 'h', pitch: 0.14, side: 'd', labelH: 0.036 });
      // Tủ trung tâm: 4100ES thứ hai, mặt cửa có màn hình và 23 phím vùng; khung thẻ, ắc quy và hàng cọc ở trong tủ.
      var cp = b.body(0.98, 2.33, 1.86, 2.86, 0x343b44, { d: 0.27, inner: 0xc3cad0, id: 'cp', name: L('Tủ trung tâm', '中央控制盤', 'Central panel'), title: L('Tủ trung tâm 放水型中央控制盤', '放水型中央控制盤', 'Central panel 放水型中央控制盤'), titleH: 0.072 });
      var word = k.counting ? k.count + ' s' : k.water ? L('1L XẢ NƯỚC', '1L 放水中', '1L FLOW') : k.cpFault ? 'TROUBLE' : 'NORMAL';
      b.box(cp, [1.30, 0.56, 0.02], [0, 1.02, -0.02], 0x101820, 0x0f1720);
      b.face(cp, ['SIMPLEX 4100ES', word], 0.66, 0.36, -0.22, 1.02, -0.005, { bg: '#0b1220', color: k.water || k.both || k.manual ? '#f87171' : k.cpFault ? '#facc15' : '#86efac' });
      [0xef4444, 0xf59e0b, 0xfacc15, 0x22c55e].forEach(function (c, i) { b.lamp(cp, 0.26, 1.16 - i * 0.09, 0, c, i === 3 || !i && (k.water || k.both || k.manual) || i === 2 && k.cpFault, 0.02); b.box(cp, [0.14, 0.04, 0.014], [0.42, 1.16 - i * 0.09, 0], 0xa7b0bd, false); });
      b.face(cp, ['放水型中央控制盤'], 1.10, 0.13, 0, 0.62, -0.012, { bg: '#1e3a8a', color: '#ffffff' });
      var keys = b.group(0, -0.10, -0.01, cp); b.box(keys, [1.10, 1.14, 0.02], [0, 0, 0], 0xe5e7eb, 0x475569);
      for (i = 0; i < 23; i++) { var kx = -0.42 + (i % 5) * 0.21, ky = 0.42 - Math.floor(i / 5) * 0.21, lit = !i && (k.water || k.release); b.box(keys, [0.14, 0.09, 0.02], [kx, ky, 0.016], !i && s.centralKey ? 0xef4444 : 0x94a3b8, false); var lp = b.lamp(keys, kx, ky + 0.075, 0.02, 0xef4444, lit, 0.016); if (lit) b.blink(lp, 6); }
      b.tag(keys, '1L', -0.42, 0.42, 0.035, 0.036);
      b.box(cp, [1.20, 0.34, 0.012], [0, -1.02, -0.02], 0x2a3038, 0x0f1720); for (i = 0; i < 5; i++) b.box(cp, [1.0, 0.014, 0.012], [0, -0.92 - i * 0.05, -0.012], 0x111827, false);
      [0.95, 0.22, -0.50].forEach(function (y, r) {
        b.box(cp.cab, [1.02, 0.62, 0.05], [0.02, y, -0.20], 0x282e36, 0x0f1720);
        for (var n = 0; n < 6; n++) { b.box(cp.cab, [0.13, 0.54, 0.09], [-0.38 + n * 0.16, y, -0.13], n % 2 ? 0x46515c : 0x33404a, 0x0f1720); b.box(cp.cab, [0.016, 0.34, 0.02], [-0.42 + n * 0.16, y, -0.08], 0x9ba8b4, false); }
        if (b.open) b.tag(cp.cab, ['CPU / ES-PS', 'IDNet · SB', 'NAC · Relay'][r], 0.02, y + 0.20, 0.0, 0.045);
      });
      b.batteries(cp.cab, -1.14, 0.40, 0.30); b.rail(cp.cab, -0.84, 0, 2.6, true); b.rail(cp.cab, 0.85, 0, 2.6, true);
      [['ST', '啟動點', 3.42], ['FT', '故障', 2.86], ['RN', '運轉', 2.10]].forEach(function (r) { b.strip('CP', [[r[0] + '1', r[1] + ' 1'], [r[0] + '2', r[1] + ' 2']], 0.14, r[2] + 0.12, { side: 'r', pitch: 0.24, labelH: 0.038 }); });
      b.eol('EOL1', 6800, 0.44, 2.86, true); b.eol('EOL2', 3300, 0.44, 2.10, true);
      b.strip('CP', ['SB1+', 'SB1-', 'SB2+', 'SB2-', 'SA+', 'SA-'], 1.82, 3.50, { side: 'l', pitch: 0.17, labelH: 0.036 });
      b.strip('CP', ['PMP1', 'PMP2'], 1.82, 1.45, { side: 'l', pitch: 0.17, labelH: 0.036 });
      // Tủ bơm
      var pu = b.body(1.0, 0.32, 1.35, 0.78, 0xb91c1c, { d: 0.18, id: 'pump', name: L('Tủ bơm 放水泵浦', '放水泵浦控制盤', 'Pump panel'), title: L('Tủ bơm 放水泵浦', '放水泵浦控制盤', 'Pump panel'), titleH: 0.055, titleGap: 0.07 });
      b.cylX(pu, 0.17, 0.42, -0.36, -0.04, 0.06, 0x1d4ed8, { metal: 0.4 }); var rot = b.cylX(pu, 0.10, 0.18, -0.04, -0.04, 0.06, k.pump ? 0x22c55e : 0x64748b, { metal: 0.5 }); if (k.pump) b.blink(rot, 8);
      b.tag(pu, k.pump ? L('Chạy', '運轉', 'Running') : L('Dừng', '停止', 'Stopped'), -0.22, 0.24, 0.08, 0.05, { color: k.pump ? '#86efac' : '#e2e8f0' }); b.strip('PUMP', ['RUN1', 'RUN2'], 1.55, 0.42, { side: 'l', pitch: 0.2, labelH: 0.036 });
      // Tủ hiện trường 4009-9201
      var lo = b.body(2.95, 2.92, 1.12, 2.05, 0xd6d3cc, { d: 0.22, id: 'lp', name: '4009-9201', title: L('Tủ hiện trường 1L', '現場操作盤 1L', 'Local panel 1L') + ' · 4009-9201', titleH: 0.055 });
      b.face(lo, ['現場操作盤'], 0.52, 0.12, 0, 0.90, 0.0, { bg: '#1e3a8a', color: '#ffffff' });
      [['中央', !k.local], ['現場', k.local], ['自動', k.mode], ['手動', !k.mode], ['電源', true]].forEach(function (r, j) { b.lamp(lo, -0.20, 0.72 - j * 0.14, 0.02, 0x22c55e, r[1], 0.022); b.tag(lo, r[0], 0.05, 0.72 - j * 0.14, 0.02, 0.045); });
      for (i = 0; i < 4; i++) { var bx = -0.17 + (i % 2) * 0.34, by = -0.10 - Math.floor(i / 2) * 0.22, kc = !i && (s.localKey || k.water); b.box(lo, [0.22, 0.14, 0.03], [bx, by, 0.0], kc ? 0xef4444 : 0x64748b, 0x1f2937, { emissive: kc ? 0xef4444 : 0, ei: 0.6 }); b.tag(lo, (i + 1) + 'L', bx, by, 0.03, 0.04); }
      b.box(lo, [0.24, 0.13, 0.03], [-0.17, -0.58, 0], 0xf59e0b); b.tag(lo, '操作權', -0.17, -0.70, 0.03, 0.036); b.box(lo, [0.24, 0.13, 0.03], [0.17, -0.58, 0], k.stopped ? 0xef4444 : 0x991b1b); b.tag(lo, '放水停止', 0.17, -0.70, 0.03, 0.036);
      b.board(lo.cab, 0, 0.45, 0.50, 0.62, 6); b.board(lo.cab, 0, -0.45, 0.50, 0.50, 3);
      b.strip('LP', ['SB1+', 'SB1-', 'SB2+', 'SB2-', 'SA+', 'SA-'], 2.46, 3.50, { side: 'r', pitch: 0.17, labelH: 0.034 });
      b.strip('LP', ['SB3+', 'SB3-', 'SB4+', 'SB4-', 'SCN+', 'SCN-', 'SCM+', 'SCM-'], 3.44, 3.62, { side: 'l', pitch: 0.19, labelH: 0.034 });
      // Hộp module TB1–18
      b.body(5.02, 2.38, 2.48, 5.0, 0xcfd6dc, { d: 0.30, front: 0.20, inner: 0xdbe2e8, glass: true, double: true, pass: true, swing: 1.75, id: 'mbx', name: L('Hộp module 放水模組箱', '放水模組箱', 'Module box'), title: L('Hộp module 放水模組箱', '放水模組箱', 'Module box 放水模組箱'), titleH: 0.06, titleGap: -0.13 });
      function tb(from, to) { var out = []; for (var n = from; n <= to; n++) out.push(['TB' + n, String(n)]); return out; }
      b.twoSided('TBA', tb(1, 8), 4.02, 3.90, { pitch: 0.21, gap: 0.15 }); b.twoSided('TBB', tb(9, 18), 6.02, 3.95, { pitch: 0.29, gap: 0.15 });
      var sr = b.body(5.02, 0.88, 0.90, 0.76, 0xb3261e, { d: 0.12, id: 'srp', name: '4090-9005', title: 'SRP · 4090-9005', titleH: 0.055, titleGap: 0.07 }); b.lamp(sr, 0, 0.24, 0.03, k.energized ? 0xef4444 : 0x22c55e, k.comm, 0.026); b.face(sr, ['SUPPRESSION', 'RELEASE', 'PERIPHERAL'], 0.50, 0.26, 0, -0.02, -0.015, { bg: '#b3261e', color: '#ffffff', max: 0.07 }); b.tag(sr, k.energized ? '24 V → SOL' : '0 V', 0, -0.26, 0.03, 0.045);
      b.board(sr.cab, 0.02, 0.0, 0.52, 0.60, 6); // Bo mạch 4090-9005 trong hộp đỏ 2975-9227, đèn liên lạc 4090-9812 trên cửa.
      b.strip('SRP', [['IDNet+', 'ID+'], ['IDNet-', 'ID−'], ['NAC IN+', 'IN+'], ['NAC IN-', 'IN−']], 4.65, 1.13, { side: 'r', pitch: 0.17, labelH: 0.034 }); b.strip('SRP', [['NAC OUT+', 'OUT+'], ['NAC OUT-', 'OUT−']], 5.39, 1.04, { side: 'l', pitch: 0.2, labelH: 0.034 });
      // Thiết bị hiện trường
      var ho = miniBody(b, 'horn', 7.10, 4.45, 0.80, 0.50, 0xb8bec4, 'HRL', 'HRL · ' + L('Còi đèn', '聲光警報', 'Horn strobe')), st = b.box(ho, [0.34, 0.38, 0.08], [0.18, 0, 0.02], 0xb91c1c, 0x450a0a, { emissive: k.horn ? 0xef4444 : 0, ei: k.horn ? 0.8 : 0 }); if (k.horn) b.blink(st, 12);
      b.box(ho, [0.18, 0.10, 0.03], [0.18, 0.08, 0.07], 0xffffff); b.strip('HORN', ['+', '-'], 6.78, 4.54, { side: 'r', pitch: 0.18, labelH: 0.036 });
      [[1, 3.66], [2, 2.88]].forEach(function (r) {
        var g = miniBody(b, 'fd' + r[0], 7.10, r[1], 0.80, 0.50, 0xb8bec4, 'PR2B-P-009 #' + r[0], 'PR2B-P-009 #' + r[0]); b.cylZ(g, 0.17, 0.08, 0.20, 0, 0.02, 0xf5f5f0); b.cylZ(g, 0.07, 0.05, 0.20, 0.03, 0.07, 0x1f2937, { rough: 0.2 }); var led = b.lamp(g, 0.20, -0.10, 0.07, 0xef4444, k.flameNow, 0.02); if (k.flameNow) b.blink(led, 6);
        b.strip('FD' + r[0], ['L', 'C'], 6.78, r[1] + 0.09, { side: 'r', pitch: 0.18, labelH: 0.036 });
      });
      b.eol('EOL3', 3300, 7.02, 2.88, true);
      var co = miniBody(b, 'coil', 7.02, 1.94, 0.52, 0.50, 0xe5e7eb, '2081-9046'); b.strip('COIL', ['IN+', 'IN-'], 6.84, 2.03, { labels: false, pitch: 0.18 }); b.strip('COIL', ['OUT+', 'OUT-'], 7.20, 2.03, { labels: false, pitch: 0.18 }); if (b.open) { b.tag(co, 'IN', -0.16, -0.20, 0.03, 0.03); b.tag(co, 'OUT', 0.16, -0.20, 0.03, 0.03); }
      var so = miniBody(b, 'sol', 8.02, 1.94, 0.56, 0.50, 0x334155, 'Parker 7321B'); b.cylZ(so, 0.12, 0.10, 0.12, 0, 0.02, k.energized ? 0x22c55e : 0x64748b, { metal: 0.5, emissive: k.energized ? 0x22c55e : 0, ei: 0.8 }); b.strip('SOL', ['+', '-'], 7.84, 2.03, { labels: false, pitch: 0.18 });
      var ps = miniBody(b, 'psw', 7.10, 0.86, 0.80, 0.58, 0x64748b, 'Potter PS10', 'Potter PS10'); b.lamp(ps, 0.28, 0.18, 0.02, 0xef4444, k.pressure, 0.022); b.tag(ps, k.pressure ? L('Đóng', '閉合', 'Closed') : L('Hở', '開路', 'Open'), 0.22, -0.16, 0.04, 0.042); b.strip('PSW', ['C', 'NO'], 6.80, 0.95, { side: 'r', pitch: 0.18, labelH: 0.036 }); b.eol('EOL4', 6800, 7.06, 0.86, true);
      // Van xả Protector H3 và đường ống lên sảnh
      var pipe = { metal: 0.35, rough: 0.35 }; b.avoid(8.95, 1.05, 0.9, 1.3, 40);
      b.cylY(b.g, 0.10, 4.5, 8.95, 2.25, -0.16, 0xb91c1c, pipe); b.cylY(b.g, 0.20, 0.55, 8.95, 1.05, -0.10, k.open ? 0x15803d : 0x991b1b, pipe); b.cylZ(b.g, 0.17, 0.20, 8.95, 1.05, 0.06, 0x7f1d1d, pipe); [0.74, 1.36].forEach(function (y) { b.cylY(b.g, 0.24, 0.05, 8.95, y, -0.12, 0x7f1d1d, pipe); });
      b.cylX(b.g, 0.03, 0.75, 8.50, 1.62, -0.10, 0xd4af37, pipe); b.cylX(b.g, 0.03, 1.4, 8.15, 0.52, -0.12, 0xd4af37, pipe);
      b.tag(b.g, 'Protector H3 · ' + (k.open ? L('MỞ', '開啟', 'OPEN') : L('ĐÓNG', '關閉', 'CLOSED')), 8.95, 0.32, 0.12, 0.058, { color: k.open ? '#86efac' : '#e2e8f0' });
      var hd = b.cylZ(b.g, 0.09, 0.03, 9.32, 1.05, 0.08, s.valveHand ? 0x22c55e : 0xf59e0b); hd.userData.clickAction = 'toggle:valveHand'; b.tag(b.g, L('Tay', '手動', 'Hand'), 9.32, 0.88, 0.12, 0.045);
      b.cylX(b.g, 0.08, 1.55, 8.78, 4.52, -0.10, 0xb91c1c, pipe);
      [8.12, 9.42].forEach(function (x, j) { b.cylY(b.g, 0.055, 0.16, x, 4.40, -0.04, 0xd1d5db, { metal: 0.8 }); if (k.water) for (var n = 0; n < 4; n++) { var c = new THREE.Mesh(new THREE.ConeGeometry(0.12 + n * 0.10, 0.34, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide })); c.position.set(x + (j ? -1 : 1) * n * 0.06, 4.18 - n * 0.28, 0.12); c.raycast = function () {}; b.g.add(c); b.anim.pulses.push({ mat: c.material, base: 0.28, amp: 0.2 }); } });
      b.tag(b.g, 'PROW090 × 4 · PROJ100', 8.78, 4.78, 0.02, 0.055); if (s.flame) b.flame(b.g, 8.42, 2.62, 0.1, k.water ? 1.3 : 2.6);
      if (k.cut === 'sb') b.tag(b.g, L('✕ Đứt SB', '✕ SB 斷線', '✕ SB cut'), 2.15, 3.66, 0.14, 0.06, { color: '#fecaca' }); if (k.cut === 'flame') b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken'), 6.45, 3.66, 0.14, 0.055, { color: '#fecaca' });
      if (k.cut === 'sol') b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken'), 6.50, 2.18, 0.14, 0.055, { color: '#fecaca' }); if (k.cut === 'run') b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken'), -0.42, 1.80, 0.14, 0.055, { color: '#fecaca' });
    }
  });
})(window);
