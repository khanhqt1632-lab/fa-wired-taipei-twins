/* Bài 18 · Tủ xả khí 4004R, 3 IM 4090-9001 và hệ CO₂ Viking phòng dầu.
 * Nguồn: TT-2506068 #11, DS-25002-4. Trị số 30 s (tự động) và 20 s (tay) là giá trị cài mẫu trong dải của 4004R. */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;
  var AUTO_DELAY = 30, MANUAL_DELAY = 20;

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.link;
    // 4004R có nguồn AC và ắc quy riêng, làm việc cả khi mất vòng IDNet.
    var z1 = !!s.heat1 && !gap.idc1, z2 = !!s.heat2 && !gap.idc2, pull = !!s.manualPull && !gap.spm1;
    var manual = !!s.coManual || pull;
    var stage = Math.max(s.coStage || 0, z1 && z2 || pull ? 2 : z1 || z2 ? 1 : 0);
    var solOk = f !== 'sol' && !gap.rac && !gap.sol && !s.maint;
    var count = s.coCount == null ? AUTO_DELAY : s.coCount, released = !!s.coReleased, gas = s.coGas == null ? 100 : s.coGas;
    if (stage === 2 && manual && !s.coManual && count > MANUAL_DELAY) count = MANUAL_DELAY;
    var holding = stage === 2 && !!s.abortHeld && !gap.spm1 && !manual && count > 0;
    var counting = stage === 2 && count > 0 && !holding, energized = stage === 2 && count === 0 && solOk;
    var pressure = (released || energized) && !gap.spm2, next = null;
    if (counting) next = { id: 'cd-' + count + (manual ? 'm' : ''), ms: 700, set: { coCount: count - 5 } };
    else if (energized && gas > 0) next = { id: 'gas-' + gas, ms: 450, set: { coGas: gas - 20, coReleased: true } };
    released = released || energized;
    var open = [f === 'sol' || !!gap.rac || !!gap.sol, f === 'idc' && !z1 || !!gap.idc1 || !!gap.idc2 || !z1 && !!gap.eolI1 || !z2 && !!gap.eolI2,
      !!(gap.nac1 || gap.nac2 || gap.eolN1 || gap.eolN2), !!(gap.spm1 || gap.spm2 || !pull && gap.eolS1 || !pressure && gap.eolS2)];
    var fault = open.some(Boolean), contacts = [fault, stage >= 1, pressure];
    var cutIm = [!!gap.fault, !!gap.alarm, !!gap.release || f === 'im'], eolGap = [gap.eol1, gap.eol2, gap.eol3];
    var point = contacts.map(function (c, i) { return !bus || cutIm[i] || !c && eolGap[i] ? 'open' : c ? 'closed' : 'normal'; });
    var latched = bus && (point[1] === 'closed' || point[2] === 'closed' || !!s.panelLatched), trouble = !bus || point.indexOf('open') >= 0 || point[0] === 'closed';
    var sysState = latched ? 'ALARM' : trouble ? 'TROUBLE' : 'NORMAL', text;
    if (released) text = L('ĐÃ XẢ CO₂: van điện từ mở, công tắc áp lực đóng' + (point[2] === 'closed' ? ', IM #3 báo 釋放 về FACP.' : ' nhưng FACP KHÔNG nhận được 釋放.') + ' Còn ' + gas + ' % khí. Cấm vào phòng.',
      'CO₂ 已釋放：電磁閥開啟，壓力開關閉合' + (point[2] === 'closed' ? '，IM #3 回報「釋放」。' : '，但總機未收到「釋放」。') + ' 剩餘 ' + gas + ' %。禁止進入。',
      'CO₂ RELEASED: solenoid open, pressure switch closed' + (point[2] === 'closed' ? ', IM #3 reports 釋放 to the FACP.' : ' but the FACP did NOT get 釋放.') + ' ' + gas + ' % gas left. Do not enter.');
    else if (stage === 2 && count === 0) text = s.maint ? L('Hết đếm ngược nhưng khóa bảo trì đang cắt mạch xả: khí KHÔNG xả.', '倒數結束，但維護開關已隔離釋放迴路：氣體未釋放。', 'Countdown over, but the maintenance switch isolates the release circuit: NO gas is released.')
      : L('Hết đếm ngược nhưng mạch van điện từ hở: khí KHÔNG xả. Phải mở van bằng tay tại bình.', '倒數結束，但電磁閥迴路開路：氣體未釋放，須於鋼瓶處手動開啟。', 'Countdown over, but the solenoid circuit is open: NO gas is released. Open the valve by hand at the cylinders.');
    else if (holding) text = L('Đang giữ 緊急停止: đồng hồ dừng ở ' + count + ' giây, khí chưa xả.', '按住緊急停止：計時停於 ' + count + ' 秒，氣體未釋放。', 'Holding 緊急停止: the timer is stopped at ' + count + ' s and no gas is released.');
    else if (stage === 2) text = (manual ? L('XẢ TAY', '手動釋放', 'MANUAL RELEASE') : L('HAI VÙNG CÙNG BÁO', '雙迴路動作', 'BOTH ZONES TRIPPED')) + L(': chuông kêu, đèn 放射表示燈 sáng, còn ' + count + ' giây trước khi xả CO₂. Rời khỏi phòng ngay.', '：警鈴鳴響、放射表示燈亮，' + count + ' 秒後釋放 CO₂，請立即離開。', ': the bell rings and the 放射表示燈 lamp lights, ' + count + ' s until CO₂ is released. Leave the room now.');
    else if (stage === 1) text = L('BÁO ĐỘNG CẤP 1: một vùng nhiệt tác động, chuông kêu, IM #2 báo 警報. Chưa xả khí.', '第一階段警報：單一感熱迴路動作，警鈴鳴響，IM #2 回報「警報」，尚未釋放。', 'STAGE 1 ALARM: one heat zone tripped, the bell rings, IM #2 reports 警報. No gas yet.');
    else if (!bus) text = L('LỖI: Hở vòng IDNet · FACP mất cả 3 IM, 4004R vẫn tự chữa cháy được.', '異常：IDNet 迴路開路 · 總機與 3 只 IM 失聯，4004R 仍可獨立滅火。', 'FAULT: IDNet loop open · the FACP lost all 3 IMs, the 4004R still protects the room by itself.');
    else if (fault) text = L('LỖI 故障: ', '故障：', 'FAULT 故障: ') + (open[0] ? L('hở mạch xả đến van điện từ', '釋放迴路至電磁閥開路', 'the release circuit to the solenoid is open') : open[1] ? L('hở mạch đầu báo nhiệt hoặc mất trở 3,3 kΩ', '感熱迴路開路或 3.3 kΩ 遺失', 'a heat detector circuit is open or its 3.3 kΩ is missing') : open[2] ? L('hở mạch chuông hoặc đèn báo xả', '警鈴或放射表示燈迴路開路', 'the bell or discharge lamp circuit is open') : L('hở mạch hộp tay hoặc công tắc áp lực', '手動箱或壓力開關迴路開路', 'the manual box or pressure switch circuit is open')) +
      (point[0] === 'closed' ? L('. 4004R đóng tiếp điểm lỗi, IM #1 báo về FACP.', '。4004R 故障接點閉合，IM #1 回報總機。', '. The 4004R closes its fault contact and IM #1 reports to the FACP.') : '.');
    else if (trouble) text = L('LỖI: Đứt dây giữa IM và 4004R, IM đo hở mạch. FACP sẽ không biết trạng thái đó của tủ xả.', '異常：IM 與 4004R 間斷線，量測開路，總機無法得知該狀態。', 'FAULT: Broken wire between an IM and the 4004R, the IM reads open. The FACP would miss that state.');
    else if (latched) text = L('Hết nhiệt. Reset để trả hệ về trạng thái chờ.', '溫度已恢復，請復歸。', 'The heat is gone. Reset to return to standby.');
    else text = L('Bình thường · 4004R trực, 3 IM đo 6,8 kΩ' + (s.maint ? '. Khóa bảo trì đang cắt mạch xả!' : '.'), '正常 · 4004R 待命，3 只 IM 量測 6.8 kΩ' + (s.maint ? '。維護開關已隔離釋放迴路！' : '。'), 'Normal · the 4004R is on watch, 3 IMs read 6.8 kΩ' + (s.maint ? '. The maintenance switch is isolating the release circuit!' : '.'));
    var bell = stage >= 1 && !gap.nac1, dlamp = stage === 2 && !gap.nac2, names = ['故障', '警報', '釋放'];
    var b = { bus: bus, link: bus };
    ['fault', 'alarm', 'release'].forEach(function (n, i) { b[n] = point[i] !== 'open'; b['eol' + (i + 1)] = point[i] === 'normal'; });
    Object.assign(b, { idc1: !open[1], idc2: !open[1], eolI1: !z1 && !open[1], eolI2: !z2 && !open[1], nac1: bell, nac2: dlamp, eolN1: bell, eolN2: dlamp, rac: energized, sol: energized, spm1: !open[3], spm2: !open[3], eolS1: !pull && !open[3], eolS2: !pressure && !open[3] });
    return {
      state: { stage: stage, manual: manual, count: count, holding: holding, counting: counting, released: released, energized: energized, pressure: pressure, gas: gas, bell: bell, dlamp: dlamp, fault: fault, contacts: contacts, point: point, z1: z1, z2: z2, pull: pull, solOpen: open[0], imCut: f === 'im', idcEol: f === 'idc', next: next, relays: {}, branches: b,
        live: { HD1: z1, HD2: z2, BELL: bell, DLAMP: dlamp, COIL: energized, SOL: energized, PSW: pressure, MBOX: pull, P4004: stage > 0 },
        latch: { panelLatched: latched, coStage: stage, coManual: manual, coCount: count, coReleased: released, faultSeen: !!s.faultSeen || trouble && !latched } },
      sysState: sysState, bannerText: text, loadActive: energized, relayEnergized: energized, eolText: '3 × 6.8 kΩ', dcMa: 0, dcV: 24,
      parts: [part('4004R', stage === 2 && !released ? count + ' s' : stage ? L('Báo động', '警報', 'Alarm') : L('Trực', '待命', 'Standby'), released ? 'RELEASED' : stage ? 'ALARM' : fault ? 'TROUBLE' : 'OK', released || stage ? 'alarm' : fault ? 'trouble' : 'ok')]
        .concat(names.map(function (n, i) { return part('IM #' + (i + 1) + ' · ' + n, point[i] === 'open' ? '∞' : point[i] === 'closed' ? '≈ 0 Ω' : '6.8 kΩ', point[i] === 'open' ? 'TROUBLE' : point[i] === 'closed' ? (i ? 'ALARM' : 'FAULT') : 'OK', point[i] === 'open' ? 'trouble' : point[i] === 'closed' ? (i ? 'alarm' : 'trouble') : 'ok'); }))
        .concat([part(L('Van điện từ 887363', '電磁閥 887363', 'Solenoid 887363'), energized ? '24 VDC · 1.04 A' : L('Đóng', '關閉', 'Closed'), energized ? 'ON' : 'OFF', energized ? 'live' : 'off'),
          part(L('Khí CO₂ trong bình', '鋼瓶 CO₂', 'CO₂ in cylinders'), gas + ' %', gas === 100 ? 'OK' : 'LOW', gas === 100 ? 'ok' : 'alarm')]),
      maths: [{ title: L('Phòng dầu C1', 'C1 油室', 'C1 oil room'), formula: '159.1 kg ÷ 45 kg → 4 ' + L('bình', '支', 'cylinders'), note: L('Mỗi bình QRV-TD chứa 45 kg CO₂ trong 67,5 lít. Phòng dầu D1 cần 278,9 kg, 7 bình.', 'QRV-TD 每支 45 kg / 67.5 L。D1 油室 278.9 kg，7 支。', 'Each QRV-TD cylinder holds 45 kg of CO₂ in 67.5 L. The D1 oil room needs 278.9 kg, 7 cylinders.') },
        { title: L('Thời gian trễ trước khi xả', '釋放前延遲', 'Delay before release'), formula: L('Tự động 30 s · tay 20 s', '自動 30 s · 手動 20 s', 'Automatic 30 s · manual 20 s'), note: L('4004R cho cài 0–60 s (tự động) và 0–30 s (tay); quy chuẩn yêu cầu ít nhất 20 s', '4004R 可設 0–60 s (自動) 與 0–30 s (手動)；法規至少 20 s', 'The 4004R allows 0–60 s (automatic) and 0–30 s (manual); the code requires at least 20 s') }]
    };
  }

  function detector(b, id, x, y, name, color, on, eolId, eolLost) {
    var g = b.body(x, y, 0.95, 0.52, 0xb8bec4, { d: 0.12, id: id.toLowerCase(), name: name, title: name, titleH: 0.055, titleGap: 0.07 });
    b.cylZ(g, 0.17, 0.07, 0.22, 0, 0.0, 0x8b949c, { metal: 0.7, rough: 0.35 }); b.cylZ(g, 0.075, 0.10, 0.22, 0, 0.06, color, { metal: 0.5 });
    var led = b.lamp(g, 0.42, 0.19, 0.03, 0xef4444, on, 0.02); if (on) b.blink(led, 6);
    b.strip(id, ['+', '-'], x - 0.40, y + 0.10, { side: 'r', pitch: 0.2, labelH: 0.04 });
    if (eolLost) b.tag(g, L('Mất trở', '電阻遺失', 'No EOL'), -0.10, 0, 0.08, 0.045, { color: '#fecaca' }); else b.eol(eolId, 3300, x - 0.15, y, true);
  }

  FA.registerKitScene('co2_release', {
    view: { cx: 1.17, cy: 1.86, w: 10.7, h: 4.3 },
    modules: { IM1: [-1.40, 3.20, 0.80], IM2: [-1.40, 1.98, 0.80], IM3: [-1.40, 0.76, 0.80] },
    titles: { P4004: ['4004R', tr('Tủ xả khí CO₂', 'CO₂ 釋放控制盤', 'CO₂ release panel')], HD1: ['302-EPM-135', tr('Đầu báo nhiệt 57 °C', '57 °C 感熱探測器', '57 °C heat detector')], HD2: ['302-EPM-194', tr('Đầu báo nhiệt 90 °C', '90 °C 感熱探測器', '90 °C heat detector')],
      BELL: ['SDEF-PBD24', tr('Chuông báo cấp 1', '警鈴', 'Alarm bell')], DLAMP: ['放射表示燈', tr('Đèn báo xả khí', 'CO₂ 放射表示燈', 'Discharge lamp')], COIL: ['2081-9046', tr('Bộ giám sát cuộn dây', '線圈監視模組', 'Coil supervisory module')], SOL: ['VZ 887363', tr('Van điện từ bình CO₂', '鋼瓶電磁閥', 'Cylinder solenoid')],
      MBOX: [tr('Hộp thao tác tay', '手動操作箱', 'Manual box'), tr('Xả tay / dừng', '手動啟動 / 緊急停止', 'Release / abort')], PSW: [tr('Công tắc áp lực', '壓力開關', 'Pressure switch'), tr('Xác nhận đã xả', '釋放確認', 'Discharge proof')],
      EOL1: ['EOL 6.8 kΩ', '故障'], EOL2: ['EOL 6.8 kΩ', '警報'], EOL3: ['EOL 6.8 kΩ', '釋放'], EOLD1: ['EOL 3.3 kΩ', 'IDC 1'], EOLD2: ['EOL 3.3 kΩ', 'IDC 2'], EOLB: ['EOL 10 kΩ', 'NAC 1'], EOLH: ['EOL 10 kΩ', 'NAC 2'], EOLM: ['EOL 3.3 kΩ', 'SPM 1'], EOLP: ['EOL 3.3 kΩ', 'SPM 2'], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      var i;
      b.domino(['LA+', 'LA-', 'LB+', 'LB-']);
      ['故障', '警報', '釋放'].forEach(function (n, i) { b.tag(b.g, 'IM #' + (i + 1) + ' · ' + n, -1.40, 3.20 - i * 1.22 - 0.56, 0.05, 0.06, { color: k.point[i] === 'closed' ? '#fca5a5' : '#fde68a' }); });
      // Tủ 4004R
      var p = b.body(0.95, 1.86, 1.95, 3.45, 0xb3261e, { d: 0.26, swing: 1.55, id: 'p4004', name: '4004R', title: 'Simplex 4004R · 4004-9302' });
      b.box(p, [1.05, 2.9, 0.02], [0, 0, -0.03], 0x1f2937, 0x0f172a);
      b.face(p, ['4004R', k.released ? 'RELEASED' : k.holding ? 'ABORT ' + k.count + ' s' : k.stage === 2 ? 'RELEASE IN ' + k.count + ' s' : k.stage ? 'ALARM' : k.fault ? 'TROUBLE' : s.maint ? 'SUPERVISORY' : 'NORMAL'], 0.86, 0.40, 0, 1.10, 0.01, { bg: '#0b2a1c', color: k.stage ? '#f87171' : k.fault || s.maint ? '#facc15' : '#86efac' });
      [['ZONE 1', k.z1], ['ZONE 2', k.z2], ['ABORT', k.holding], ['RELEASED', k.released], ['TROUBLE', k.fault], ['SUPERVISORY', !!s.maint]].forEach(function (r, i) {
        b.lamp(p, -0.34, 0.68 - i * 0.17, 0.02, i > 3 ? 0xfacc15 : 0xef4444, r[1], 0.028); b.tag(p, r[0], 0.08, 0.68 - i * 0.17, 0.02, 0.05);
      });
      b.cylZ(p, 0.07, 0.05, -0.25, -0.60, 0.0, s.maint ? 0xfacc15 : 0x9ca3af, { metal: 0.7 }); b.tag(p, L('Khóa bảo trì', '維護開關', 'Maintenance'), 0.14, -0.60, 0.03, 0.05);
      // Ruột tủ: bo mạch chính, nguồn và ắc quy; cọc nằm hai bên trong tủ.
      b.board(p.cab, 0, 0.92, 0.95, 0.80, 9); b.board(p.cab, 0, 0.05, 0.95, 0.62, 6); b.batteries(p.cab, -1.13, 0.42, 0.42);
      b.rail(p.cab, -0.86, 0, 3.1, true); b.rail(p.cab, 0.87, 0, 3.2, true);
      [[3.20, 'FLT', '故障'], [1.98, 'ALM', '警報'], [0.76, 'REL', '釋放']].forEach(function (r, i) {
        b.strip('P4004', [[r[1] + '1', r[2] + ' 1'], [r[1] + '2', r[2] + ' 2']], 0.09, r[0] + 0.15, { side: 'r', pitch: 0.30, labelH: 0.045 });
        b.eol('EOL' + (i + 1), 6800, 0.44, r[0], true);
      });
      [['IDC1', 3.36], ['IDC2', 2.82], ['NAC1', 2.28], ['NAC2', 1.74], ['RAC1', 1.20], ['SPM1', 0.82], ['SPM2', 0.42]].forEach(function (r) {
        b.strip('P4004', [[r[0] + ' +', r[0] + '+'], [r[0] + ' -', r[0] + '-']], 1.82, r[1] + 0.08, { side: 'l', pitch: 0.16, labelH: 0.038 });
      });
      detector(b, 'HD1', 3.05, 3.40, '302-EPM-135 · 57 °C', 0xd4af37, k.z1, 'EOLD1', k.idcEol); detector(b, 'HD2', 3.05, 2.66, '302-EPM-194 · 90 °C', 0xe5e7eb, k.z2, 'EOLD2');
      // Chuông và đèn báo xả
      var bl = b.body(3.05, 1.90, 0.95, 0.52, 0xb8bec4, { d: 0.12, id: 'bell', name: 'SDEF-PBD24', title: 'SDEF-PBD24 · ' + L('Chuông', '警鈴', 'Bell'), titleH: 0.055, titleGap: 0.07 });
      var dome = b.cylZ(bl, 0.21, 0.08, 0.22, 0, 0.03, 0xc81e1e, { metal: 0.4, rough: 0.35, emissive: k.bell ? 0xef4444 : 0, ei: k.bell ? 0.7 : 0 }); if (k.bell) b.blink(dome, 14);
      b.strip('BELL', ['+', '-'], 2.65, 2.0, { side: 'r', pitch: 0.2, labelH: 0.04 }); b.eol('EOLB', 10000, 2.90, 1.90, true);
      var hn = b.body(3.05, 1.14, 0.95, 0.52, 0xb8bec4, { d: 0.12, id: 'dlamp', name: L('Đèn báo xả', '放射表示燈', 'Discharge lamp'), title: L('Đèn báo xả 放射表示燈', '放射表示燈', 'Discharge lamp 放射表示燈'), titleH: 0.055, titleGap: 0.07 });
      b.face(hn, ['CO₂', '放射中'], 0.42, 0.34, 0.22, 0, 0.0, { bg: k.dlamp ? '#dc2626' : '#3f1d1d', color: k.dlamp ? '#ffffff' : '#9f8080' });
      b.strip('DLAMP', ['+', '-'], 2.65, 1.24, { side: 'r', pitch: 0.2, labelH: 0.04 }); b.eol('EOLH', 10000, 2.88, 1.14, true);
      // Hộp thao tác tay
      var mb = b.body(3.05, 0.28, 0.95, 0.74, 0xc2410c, { d: 0.14, id: 'mbox', name: L('Hộp thao tác tay', '手動操作箱', 'Manual box'), title: L('Hộp thao tác tay', '手動操作箱', 'Manual box'), titleH: 0.055, titleGap: 0.07 });
      b.cylZ(mb, 0.075, 0.06, 0.26, 0.19, s.abortHeld ? -0.02 : 0.02, 0xfacc15); b.tag(mb, L('Dừng', '緊急停止', 'Abort'), 0.26, 0.05, 0.05, 0.038);
      b.box(mb, [0.20, 0.06, 0.06], [0.26, k.pull ? -0.19 : -0.10, 0.03], 0xffffff); b.tag(mb, L('Kéo để xả', '手動啟動', 'Pull to release'), 0.24, -0.29, 0.05, 0.038);
      b.strip('MBOX', ['+', '-'], 2.65, 0.38, { side: 'r', pitch: 0.2, labelH: 0.04 }); b.eol('EOLM', 3300, 2.88, 0.28, true);
      // Phòng dầu được bảo vệ
      var r = b.body(5.28, 3.18, 2.3, 1.35, 0x4b5563, { fixed: true, d: 0.05, id: 'room', name: L('Phòng dầu C1', 'C1 油室', 'C1 oil room') });
      b.tag(r, L('Phòng dầu C1 · 159,1 kg CO₂', 'C1 油室 · 159.1 kg CO₂', 'C1 oil room · 159.1 kg CO₂'), 0, 0.56, 0.05, 0.062);
      b.cylX(r, 0.24, 1.1, 0.35, -0.34, 0.02, 0x92400e, { metal: 0.4 }); b.cylX(r, 0.03, 2.0, 0, 0.36, 0.05, 0xb91c1c);
      [-0.6, 0.05, 0.7].forEach(function (x) { b.cylY(r, 0.045, 0.09, x, 0.29, 0.05, 0xd1d5db, { metal: 0.7 }); if (k.energized && k.gas > 0) b.smoke(r, x, -0.12, 0.2, 0xe0f2fe, 4); });
      if (k.released) b.face(r, [L('CẤM VÀO · ĐÃ XẢ CO₂', 'CO₂ 放射中 禁止進入', 'CO₂ RELEASED · KEEP OUT')], 1.5, 0.16, 0, -0.05, 0.28, { bg: '#b91c1c', color: '#ffffff' });
      if ((s.heat1 || s.heat2) && !k.released) b.flame(r, -0.55, -0.62, 0.12, s.heat2 ? 1.6 : 1.0);
      // Dàn bình, van điện từ, công tắc áp lực
      b.avoid(5.45, 0.72, 1.75, 1.75, 40);
      for (i = 0; i < 4; i++) { var cx = 4.88 + i * 0.40; b.cylY(b.g, 0.165, 1.15, cx, 0.62, -0.18, 0xb91c1c, { metal: 0.35, rough: 0.35 }); b.P && b.lamp(b.g, cx, 1.22, -0.16, 0x9ca3af, false, 0.13); b.cylY(b.g, 0.05, 0.12, cx, 1.36, -0.18, 0xd4af37, { metal: 0.8 });
        b.box(b.g, [0.05, 1.0, 0.01], [cx, 0.62, 0.0], 0x111827, false); b.box(b.g, [0.05, 0.01 + 0.99 * k.gas / 100, 0.012], [cx, 0.12 + 0.5 * k.gas / 100, 0.004], 0x67e8f9, false, { emissive: 0x0891b2, ei: 0.4 }); }
      b.cylX(b.g, 0.035, 1.75, 5.55, 1.48, -0.18, 0xb91c1c); b.cylY(b.g, 0.035, 0.98, 6.38, 1.95, -0.18, 0xb91c1c);
      b.tag(b.g, '4 × QRV-TD 45 kg', 5.48, -0.10, 0.02, 0.06);
      var c = b.body(4.28, 1.86, 0.44, 0.60, 0xe5e7eb, { d: 0.10, id: 'coil', name: '2081-9046', title: '2081-9046', titleH: 0.05, titleGap: 0.07 }); b.avoid(4.28, 1.86, 0.1, 0.5, 20);
      b.strip('COIL', ['IN+', 'IN-'], 4.13, 1.96, { side: 'd', pitch: 0.2, labels: false }); b.strip('COIL', ['OUT+', 'OUT-'], 4.43, 1.96, { side: 'd', pitch: 0.2, labels: false });
      if (b.open) { b.tag(c, 'IN', -0.15, -0.24, 0.03, 0.036); b.tag(c, 'OUT', 0.15, -0.24, 0.03, 0.036); }
      var so = b.body(5.05, 1.86, 0.50, 0.44, 0x334155, { d: 0.12, id: 'sol', name: 'VZ 887363', title: 'VZ 887363 · 24 VDC', titleH: 0.05, titleGap: 0.07 });
      b.cylZ(so, 0.12, 0.10, 0.10, 0, 0.02, k.energized ? 0x22c55e : 0x64748b, { metal: 0.5, emissive: k.energized ? 0x22c55e : 0, ei: 0.8 }); b.cylY(b.g, 0.03, 0.28, 4.88, 1.50, -0.18, 0xd4af37, { metal: 0.8 });
      b.strip('SOL', ['+', '-'], 4.90, 1.96, { side: 'r', labels: false, pitch: 0.2 });
      var ps = b.body(4.22, 0.28, 0.56, 0.56, 0x64748b, { d: 0.12, id: 'psw', name: L('Công tắc áp lực', '壓力開關', 'Pressure switch'), title: L('Công tắc áp lực', '壓力開關', 'Pressure switch'), titleH: 0.05, titleGap: 0.07 });
      b.lamp(ps, 0.18, 0.18, 0.02, 0xef4444, k.pressure, 0.024); b.tag(ps, k.pressure ? L('Đóng', '閉合', 'Closed') : L('Hở', '開路', 'Open'), 0.10, -0.20, 0.04, 0.042);
      b.strip('PSW', ['+', '-'], 4.03, 0.38, { side: 'r', pitch: 0.2, labelH: 0.036 }); b.eol('EOLP', 3300, 4.22, 0.28, true);
      if (k.solOpen) b.tag(b.g, L('✕ Hở mạch xả', '✕ 釋放迴路開路', '✕ Release open'), 4.72, 2.28, 0.12, 0.06, { color: '#fecaca' });
      if (k.imCut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), -0.62, 0.55, 0.12, 0.065, { color: '#fecaca' });
    }
  });
})(window);
