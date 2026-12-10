/* Bài 9 · Van báo động (alarm valve), van chặn OS&Y + DOSY-2, chuông CM-FB4.
 * Nguồn: 4.1 SO DO DAU DAY ALARM VALVE.dwg và 8. REPORT/CAU_HOI_BAI_9_ALARM_VALVE.md.
 * Thiết bị chuẩn (4100ES, EPS, domino, IO, IM, EOL) dùng hàm dựng chung; bố trí bảng gá và dây theo Bài 12. */
(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  function lang() { return (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; }
  function L(vi, zh, en) { var l = lang(); return l === 'zh' ? zh : (l === 'en' ? en : vi); }

  /* ------------------------------------------------------------------
   * Mô phỏng
   * ------------------------------------------------------------------ */
  function evaluate(lesson, s, idnetV, dcV) {
    var gap = s.valveMissing || {};
    var bus = !!idnetV && !gap.bus;
    var supply = !!dcV && !gap.supply;
    var head = !!s.headBroken, gate = !!s.gateClosed;
    var flow = head && !gate;
    var lowPressure = head && gate;
    // Công tắc áp lực đổi NO → đóng khi đầu phun vỡ (có nước chảy, hoặc áp lực giảm không được bù).
    var psClosed = head;
    var flowWired = !gap.flowSw, gateWired = !gap.gateSw;
    var ioSees = bus && flowWired && psClosed;
    var waterflow = ioSees && flow;
    var pressureFault = ioSees && lowPressure;
    var flowOpen = bus && (!flowWired || (!psClosed && !!gap.eolFlow));
    var gateReported = bus && gateWired && gate;
    var gateOpen = bus && (!gateWired || (!gate && !!gap.eolGate));
    // Câu 10 (CAU_HOI_BAI_9): tắt tín hiệu cháy tại FACP thì IO 6–7 hở lại, chuông dừng kêu (không chốt).
    var latched = !!(s.fireInput || waterflow);
    var command = !!s.fireInput && bus;
    var bellPath = supply && !gap.feed && !gap.bell && !gap.bellReturn;
    var bell = command && bellPath;
    var psOhms = !flowWired ? 'OPEN' : psClosed ? '≈ 0 Ω' : gap.eolFlow ? 'OPEN' : '6.8 kΩ';
    var gateOhms = !gateWired ? 'OPEN' : gate ? '≈ 0 Ω' : gap.eolGate ? 'OPEN' : '6.8 kΩ';
    var av = {
      latched: latched, command: command, bell: bell, flow: flow, lowPressure: lowPressure, head: head,
      gateClosed: gate, psClosed: psClosed, waterflow: waterflow, pressureFault: pressureFault,
      gateReported: gateReported, psOhms: psOhms, gateOhms: gateOhms,
      branches: { bus: bus, supply: supply, feed: supply && !gap.feed, bell: bell, bellReturn: bell,
        flowSw: ioSees, eolFlow: bus && flowWired && !gap.eolFlow && !psClosed,
        gateSw: gateReported, eolGate: bus && gateWired && !gap.eolGate && !gate }
    };

    var sysState, text;
    if (!bus || !supply) {
      sysState = 'TROUBLE';
      text = L('Kiểm tra IDNet và nguồn EPS 24 VDC.', '檢查 IDNet 與 EPS 24 VDC。', 'Check IDNet and the 24 VDC EPS.');
    } else if (latched) {
      sysState = 'ALARM';
      text = waterflow
        ? L('Có nước chảy qua van báo động · IO 1–2 báo hệ thống đang chữa cháy.', '流水檢知裝置有水流 · IO 1–2 回報系統放水滅火中。', 'Water is flowing through the alarm valve · IO 1–2 reports the system is discharging.')
        : L('Báo cháy tại FACP · IO 6–7 đóng, cấp nguồn cho chuông.', '總機火警 · IO 6–7 閉合供電警鈴。', 'Fire alarm at the FACP · IO 6–7 closed to power the bell.');
      if (command && !bell) text += L(' Chuông không có nguồn!', ' 警鈴無電源！', ' The bell has no power!');
      if (pressureFault) text += L(' Áp lực giảm mà không có nước bù!', ' 壓力下降且無水補充！', ' Pressure is dropping with no water to make it up!');
      else if (gateReported) text += L(' Van chặn OS&Y đang đóng!', ' 制水閥關閉中！', ' The OS&Y gate valve is shut!');
    } else if (pressureFault) {
      sysState = 'TROUBLE';
      text = L('LỖI: Đầu phun vỡ nhưng van chặn OS&Y đóng · áp lực giảm, không có nước bù · IO 1–2 báo lỗi.',
        '異常：撒水頭破裂但制水閥關閉 · 壓力下降無水補充 · IO 1–2 回報異常。',
        'FAULT: A head burst while the OS&Y valve is shut · pressure drops with no make-up water · IO 1–2 reports a fault.');
    } else if (gateReported) {
      sysState = 'TROUBLE';
      text = L('LỖI: Van chặn OS&Y bị đóng · DOSY-2 báo về IM 3–4, nước không thể chảy khi có cháy.',
        '異常：制水閥被關閉 · DOSY-2 經 IM 3–4 回報，火災時無法供水。',
        'FAULT: The OS&Y gate valve is shut · DOSY-2 reports through IM 3–4; no water can flow in a fire.');
    } else if (flowOpen || gateOpen) {
      sysState = 'TROUBLE';
      text = L('Hở mạch giám sát ', '監視迴路開路 ', 'Open supervisory circuit ') + (flowOpen ? 'IO 1–2' : 'IM 3–4');
    } else {
      sysState = 'NORMAL';
      text = L('Chờ · van chặn mở, van báo động đóng, chuông tắt.', '待機 · 制水閥全開，流水檢知裝置關閉，警鈴靜止。', 'Standby · gate valve open, alarm valve closed, bell silent.');
    }
    var on = L('Có', '有', 'On'), off = L('Chưa', '未動作', 'Off');
    var parts = [
      ['4100ES → IO 6–7', command ? L('Đóng', '閉合', 'Closed') : L('Hở', '開路', 'Open'), command],
      [L('Chuông CM-FB4', '警鈴 CM-FB4', 'Bell CM-FB4'), bell ? L('Đang kêu', '鳴響', 'Ringing') : L('Tắt', '靜止', 'Silent'), bell],
      [L('Van báo động', '流水檢知裝置', 'Alarm valve'), flow ? L('Nước chảy', '流水', 'Flowing') : L('Đóng', '關閉', 'Closed'), flow],
      ['IO 1–2 · 壓力開關', ioSees ? on : off, ioSees],
      ['IM 3–4 · DOSY-2', gateReported ? on : off, gateReported],
      [L('Van chặn OS&Y', '制水閥', 'OS&Y valve'), gate ? L('Đóng', '關閉', 'Shut') : L('Mở', '全開', 'Open'), !gate]
    ].map(function (p) { return { name: p[0], detail: p[1], status: p[2] ? 'ON' : 'OFF', cls: p[2] ? 'live' : 'off' }; });
    return {
      state: av, sysState: sysState, bannerClass: sysState.toLowerCase(), bannerText: text, parts: parts,
      eolText: 'IO ' + psOhms + ' · IM ' + gateOhms, loadActive: bell, relayEnergized: command, dcMa: bell ? 40 : 0,
      maths: [{ title: 'EPS', formula: '110 VAC → EPS → 24 VDC', note: 'S+ / S− → MS' },
        { title: 'IO · 壓力開關', formula: 'R = ' + psOhms, note: 'IO 1–2' },
        { title: 'IM · DOSY-2', formula: 'R = ' + gateOhms, note: 'IM 3–4' }]
    };
  }

  /* ------------------------------------------------------------------
   * Dây 3D trên mặt phẳng đi dây (chuẩn Bài 12)
   * ------------------------------------------------------------------ */
  function route(start, end, wire, plane) {
    if (!start || !end) return null;
    var branch = wire.branch;
    if (branch === 'bus' && (wire.from.startsWith('FACP:') || wire.to.startsWith('FACP:'))) return [start, end];
    if (/^eol/.test(branch)) return [start, end];
    var pole = wire.pole || 0, offset = pole * 0.054, z = plane;
    var points = [start];
    function point(x, y) { points.push(new THREE.Vector3(x, y, z)); }
    function jog(x) { point(x, start.y); point(x, end.y); }
    function channel(exitX, level, entryX) { point(exitX, start.y); point(exitX, level); point(entryX, level); point(entryX, end.y); }
    point(start.x, start.y);
    switch (branch) {
      case 'bus':
        if (wire.from.startsWith('IO:')) jog(-1.80 + offset);
        else if (wire.from.startsWith('IM:')) jog(-2.05 + offset);
        else jog(-1.93 - offset);
        break;
      case 'supply': channel(start.x, start.y - (pole ? 0.12 : 0.04), -2.77 + offset); break;
      case 'feed': channel(-2.19, 1.30, end.x + 0.11); break;
      case 'bell': jog(-0.55); break;
      case 'bellReturn': channel(-2.25, 1.12, 0.05); break;
      // Vào hộp công tắc áp lực từ trên xuống (hai ống luồn dây trên nắp).
      case 'flowSw': point(-1.71 - offset, start.y); point(-1.71 - offset, 2.53 + offset); point(end.x, 2.53 + offset); break;
      case 'gateSw': jog(1.62 + offset); break;
      default: jog((start.x + end.x) / 2);
    }
    point(end.x, end.y);
    points.push(end);
    return points;
  }

  /* ------------------------------------------------------------------
   * Mô hình 3D
   * ------------------------------------------------------------------ */
  function buildField(lesson, s, sim, P) {
    var THREE = root.THREE;
    var g = new THREE.Group();
    var screws = [], cableEntries = [], internalWires = [], details = {}, terminalSides = {};
    var anim = { spinners: [], blinkers: [], lerps: [], pulses: [] };
    var av = sim.alarmValve, exposed = !!s.coversOpen;
    var Wiring = root.FAWired.DamperWiring;
    var RED = 0xc0262d, RED_EDGE = 0x6d1418, STEEL = 0xa9b0b6, BRASS = 0xc9a24a;

    // Domino GD40-25A-12P, đặt như Bài 12.
    var rows = ['LA+', 'LA-', 'LB+', 'LB-', 'S+', 'S-'];
    var block = P.buildDomino(rows.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
    block.group.position.set(-2.47, 1.36, -0.05);
    block.group.scale.setScalar(1.7); block.group.userData.inspect = 'domino'; g.add(block.group);
    Wiring.align(block.group, block.poles[0][0], 0);
    rows.forEach(function (pin, i) {
      screws.push({ key: 'DOM:' + pin, mesh: block.poles[i][0] });
      terminalSides['DOM:' + pin] = block.poles[i][1];
    });
    details.domino = { part: block.group, anchor: block.cover, name: 'GD40-25A-12P' };

    function caption(parent, text, x, y, z, h) {
      var tag = P.label(text, { h: h || 0.065 });
      tag.position.set(x, y, z); parent.add(tag); return tag;
    }
    function mbox(parent, size, pos, color, edge, finish) { return P.mountedBox(parent, size, pos, color, edge === undefined ? 0x1f2937 : edge, finish); }
    function cylAt(parent, r, h, pos, color, axis, opts) {
      var m = P.cyl(r, r, h, 24, color, opts || { metal: 0.35, rough: 0.45 });
      if (axis === 'x') m.rotation.z = Math.PI / 2;
      if (axis === 'z') m.rotation.x = Math.PI / 2;
      m.position.set(pos[0], pos[1], pos[2]); parent.add(m); return m;
    }
    // Cọc đấu: gland ở cạnh hộp khi đóng nắp (side 'left' / 'top').
    function lug(parent, key, x, y, text, gland, capDy) {
      var pin = P.screw(key, true); pin.scale.setScalar(0.48); pin.position.set(x, y, 0.0); parent.add(pin);
      screws.push({ key: key, mesh: pin });
      if (!exposed && gland) {
        var gl = P.cyl(0.019, 0.019, 0.055, 12, 0x46535c);
        if (gland.side === 'top') gl.position.set(gland.x, gland.y, 0.0);
        else { gl.rotation.z = Math.PI / 2; gl.position.set(gland.x, y, 0.0); }
        parent.add(gl); cableEntries.push({ key: key, mesh: gl });
      }
      if (exposed && text) caption(parent, text, x + (capDy == null ? 0.07 : 0), y + (capDy || 0), 0.035, 0.044);
      return pin;
    }
    function internalEol(parent, id, x, y, vertical) {
      var body = P.buildResistor(6800, 0.13, 0.022);
      body.position.set(x, y, 0.012); parent.add(body);
      if (vertical) body.rotation.z = -Math.PI / 2;
      var dx = vertical ? 0 : 0.075, dy = vertical ? 0.075 : 0;
      [['A', x - dx, y + dy], ['B', x + dx, y - dy]].forEach(function (end) {
        var pin = P.screw(id + ':' + end[0], true); pin.scale.setScalar(0.40); pin.position.set(end[1], end[2], 0); parent.add(pin);
        screws.push({ key: id + ':' + end[0], mesh: pin });
      });
      if (exposed) caption(parent, '6.8 kΩ', x, y + (vertical ? 0.0 : -0.05), 0.05, 0.038);
    }

    /* ---- Ống đứng sprinkler (trục x = 2.95, phía sau mặt phẳng dây) ---- */
    var RX = 2.95, PZ = -0.24;
    var piping = new THREE.Group(); g.add(piping);
    function pipe(x1, y1, x2, y2, r, color) {
      var len = Math.hypot(x2 - x1, y2 - y1);
      var m = P.cyl(r, r, len, 20, color || RED, { metal: 0.3, rough: 0.5, noEdge: true });
      m.position.set((x1 + x2) / 2, (y1 + y2) / 2, PZ);
      if (Math.abs(y2 - y1) < 1e-6) m.rotation.z = Math.PI / 2;
      piping.add(m); return m;
    }
    function flange(x, y, r, axis) { return cylAt(piping, r, 0.035, [x, y, PZ], RED, axis || 'y', { metal: 0.3, rough: 0.5 }); }
    pipe(RX, -0.18, RX, 0.32, 0.085);
    pipe(RX, 0.88, RX, 1.27, 0.085);
    pipe(RX, 2.03, RX, 3.00, 0.085);
    var elbow = P.sphere(0.09, RED); elbow.position.set(RX, 3.00, PZ); piping.add(elbow);
    pipe(1.55, 3.00, RX, 3.00, 0.062);
    pipe(1.55, 2.90, 1.55, 3.00, 0.03, BRASS);
    // Kẹp ống trên tường
    [0.10, 1.10, 2.60].forEach(function (y) { mbox(piping, [0.26, 0.05, 0.2], [RX, y, PZ - 0.06], 0x7c8790, 0x4b5563); });
    mbox(piping, [0.05, 0.16, 0.2], [2.25, 3.00, PZ - 0.06], 0x7c8790, 0x4b5563);
    // Mũi tên dòng nước (hiện khi có nước chảy)
    var flowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: av.flow ? 0.9 : 0, transparent: true, opacity: av.flow ? 0.9 : 0 });
    [0.10, 1.10, 2.35, 2.75].forEach(function (y) {
      var arrow = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.10, 14), flowMat);
      arrow.position.set(RX + 0.13, y, PZ + 0.02); piping.add(arrow);
    });
    if (av.flow) anim.pulses.push({ mat: flowMat, base: 0.6, amp: 0.35 });

    /* ---- Van chặn OS&Y DUYAR T-1425 (thân y 0.32–0.88, ty ra phía trái) ---- */
    var gv = new THREE.Group(); g.add(gv);
    flange(RX, 0.34, 0.15); flange(RX, 0.86, 0.15);
    var gBody = P.cyl(0.14, 0.12, 0.48, 24, RED, { metal: 0.3, rough: 0.5 }); gBody.position.set(RX, 0.60, PZ); gv.add(gBody);
    var bonnet = cylAt(gv, 0.085, 0.34, [RX - 0.25, 0.60, PZ], RED, 'x');
    cylAt(gv, 0.12, 0.03, [RX - 0.42, 0.60, PZ], RED, 'x');
    [-1, 1].forEach(function (side) { mbox(gv, [0.34, 0.03, 0.04], [RX - 0.59, 0.60 + side * 0.075, PZ], RED, RED_EDGE); });
    cylAt(gv, 0.035, 0.05, [RX - 0.77, 0.60, PZ], BRASS, 'x');
    var wheel = new THREE.Group(); wheel.position.set(RX - 0.81, 0.60, PZ); gv.add(wheel);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 36), P.std(RED, { metal: 0.3 }));
    rim.rotation.y = Math.PI / 2; wheel.add(rim);
    [0, 1, 2].forEach(function (k) {
      var spoke = P.box(0.02, 0.30, 0.02, RED, false); spoke.rotation.x = k * Math.PI / 3; wheel.add(spoke);
    });
    wheel.userData.clickAction = 'toggle:gateClosed'; rim.userData.clickAction = 'toggle:gateClosed';
    // Ty van trồi ra khi mở (rising stem)
    var stem = P.cyl(0.016, 0.016, 1, 12, 0xd7dde2, { metal: 0.8, rough: 0.2, noEdge: true });
    stem.rotation.z = Math.PI / 2; gv.add(stem);
    anim.lerps.push({ key: 'av-stem', target: av.gateClosed ? 0.06 : 0.30, apply: function (v) {
      stem.scale.y = 0.45 + v; stem.position.set(RX - 0.42 - (0.45 + v) / 2, 0.60, PZ);
      wheel.rotation.x = v * 18;
    } });
    caption(gv, L('Van chặn OS&Y · T-1425', '制水閥 OS&Y · T-1425', 'OS&Y gate valve · T-1425'), RX - 0.10, 0.12, 0.06, 0.06);

    /* ---- Công tắc giám sát DOSY-2 trên giá van ---- */
    var dosy = new THREE.Group(); dosy.position.set(2.35, 0.95, 0); g.add(dosy);
    mbox(dosy, [0.32, 0.30, 0.15], [0, 0, -0.085], 0xb91c1c, RED_EDGE);
    mbox(dosy, [0.29, 0.27, 0.01], [0, 0, -0.008], 0xf1ece2, false);
    mbox(dosy, [0.03, 0.22, 0.03], [0.02, -0.25, PZ + 0.04], 0x9ca3af, 0x4b5563);
    var lever = mbox(dosy, [0.10, 0.025, 0.025], [0.05, -0.37, PZ + 0.04], 0x9ca3af, 0x4b5563);
    anim.lerps.push({ key: 'av-dosy', target: av.gateClosed ? -0.45 : 0, apply: function (v) { lever.rotation.z = v; } });
    lug(dosy, 'OSY:COM', -0.06, 0.05, 'COM', { side: 'left', x: -0.165 });
    lug(dosy, 'OSY:NO', -0.06, -0.05, 'NO', { side: 'left', x: -0.165 });
    internalEol(dosy, 'EOLG', 0.08, 0.0, true);
    var dCover = new THREE.Group(); dCover.position.set(0, 0.15, 0.012); dCover.rotation.x = exposed ? -1.40 : 0; dosy.add(dCover);
    var dPlate = mbox(dCover, [0.32, 0.30, 0.025], [0, -0.15, 0], 0xc81e1e, RED_EDGE);
    dPlate.userData.clickAction = 'toggle:coversOpen';
    if (!exposed) caption(dCover, 'DOSY-2', 0, -0.13, 0.03, 0.05);
    Wiring.align(dosy, screws.find(function (p) { return p.key === 'OSY:COM'; }).mesh, 0);
    caption(dosy, L('Công tắc giám sát van DOSY-2', '制水閥監視開關 DOSY-2', 'Valve supervisory switch DOSY-2'), 0, 0.23, 0.08, 0.052);
    if (exposed) { dosy.userData.inspect = 'av-dosy'; details['av-dosy'] = { part: dosy, anchor: dosy, name: 'DOSY-2', minHeight: 0.9 }; }

    /* ---- Van báo động PROTECTOR H100 (thân y 1.27–2.03) ---- */
    var valve = new THREE.Group(); g.add(valve);
    flange(RX, 1.29, 0.16); flange(RX, 2.01, 0.16);
    var vBody = P.cyl(0.12, 0.13, 0.70, 26, RED, { metal: 0.3, rough: 0.5 }); vBody.position.set(RX, 1.65, PZ); valve.add(vBody);
    var bulge = P.sphere(0.19, RED); bulge.scale.set(1.05, 1.25, 0.95); bulge.position.set(RX, 1.62, PZ); valve.add(bulge);
    var hand = mbox(valve, [0.17, 0.13, 0.03], [RX, 1.62, PZ + 0.18], 0xa61b20, RED_EDGE);
    hand.rotation.x = 0;
    mbox(valve, [0.11, 0.045, 0.006], [RX, 1.66, PZ + 0.198], 0xf8fafc, false);
    var clapper = P.cyl(0.07, 0.07, 0.015, 20, 0x9ca3af, { metal: 0.6, noEdge: true });
    clapper.position.set(RX, 1.50, PZ + 0.20); valve.add(clapper);
    anim.lerps.push({ key: 'av-clapper', target: av.flow ? 0.85 : 0, apply: function (v) { clapper.rotation.x = v; } });
    // Trim áp biến thiên bên trái: van điều khiển, bình trễ RC-9, công tắc áp lực
    var GALV = 0xb8bec4;
    pipe(2.58, 1.45, RX - 0.12, 1.45, 0.022, GALV);
    pipe(2.58, 1.05, 2.58, 1.45, 0.022, GALV);
    pipe(2.58, 1.05, RX - 0.10, 1.05, 0.022, GALV);
    var ballValve = mbox(piping, [0.07, 0.07, 0.07], [2.58, 1.30, PZ], 0xd1a648, 0x6b5320);
    mbox(piping, [0.13, 0.02, 0.02], [2.62, 1.30, PZ + 0.05], RED, false);
    pipe(2.36, 1.45, 2.58, 1.45, 0.022, GALV);
    var rc = P.cyl(0.075, 0.075, 0.32, 22, RED, { metal: 0.3, rough: 0.5 }); rc.position.set(2.36, 1.40, PZ); piping.add(rc);
    caption(piping, 'RC-9', 2.36, 1.40, PZ + 0.10, 0.04);
    pipe(2.36, 1.56, 2.36, 1.92, 0.02, GALV);
    // Đồng hồ áp: nguồn (dưới) và hệ thống (trên)
    function gauge(x, y, title) {
      pipe(x, y - 0.12, x, y - 0.04, 0.015, GALV);
      var face = P.cyl(0.07, 0.07, 0.03, 26, 0xf8fafc, { noEdge: false }); face.rotation.x = Math.PI / 2; face.position.set(x, y, PZ + 0.04); piping.add(face);
      var needle = mbox(piping, [0.006, 0.055, 0.004], [x, y + 0.012, PZ + 0.058], 0x111827, false);
      needle.rotation.z = av.lowPressure ? 1.1 : av.flow ? 0.45 : -0.55;
      caption(piping, title, x, y + 0.12, PZ + 0.08, 0.035);
    }
    gauge(3.28, 2.22, L('Áp hệ thống', '系統壓力', 'System'));
    pipe(RX + 0.10, 2.10, 3.28, 2.10, 0.015, GALV);
    gauge(3.28, 1.02, L('Áp nguồn', '供水壓力', 'Supply'));
    pipe(RX + 0.10, 0.90, 3.28, 0.90, 0.015, GALV);
    // Van thử / xả và chuông nước (water motor gong)
    pipe(RX + 0.12, 1.55, 3.62, 1.55, 0.02, GALV);
    pipe(3.62, -0.15, 3.62, 1.55, 0.02, GALV);
    var drainValve = mbox(piping, [0.07, 0.07, 0.07], [3.62, 1.20, PZ], 0xd1a648, 0x6b5320);
    drainValve.userData.clickAction = 'toggle:headBroken';
    mbox(piping, [0.02, 0.12, 0.02], [3.66, 1.24, PZ + 0.05], RED, false);
    caption(piping, L('Van thử', '測試閥', 'Test valve'), 3.62, 1.06, PZ + 0.12, 0.038);
    pipe(3.62, 1.80, 3.95, 1.80, 0.02, GALV);
    pipe(3.62, 1.55, 3.62, 1.80, 0.02, GALV);
    var gong = new THREE.Group(); gong.position.set(3.95, 2.12, PZ + 0.02); piping.add(gong);
    var dome = P.cyl(0.17, 0.17, 0.07, 30, RED, { metal: 0.35 }); dome.rotation.x = Math.PI / 2; gong.add(dome);
    var striker = new THREE.Group(); gong.add(striker);
    var arm = P.box(0.26, 0.025, 0.02, 0x374151, false); arm.position.z = 0.06; striker.add(arm);
    if (av.flow) anim.spinners.push({ obj: striker, axis: 'z', speed: 0.45 });
    pipe(3.95, 1.80, 3.95, 1.95, 0.02, GALV);
    caption(piping, L('Chuông nước', '水力警鈴', 'Water gong'), 3.95, 2.40, PZ + 0.10, 0.042);
    caption(valve, L('Van báo động · PROTECTOR H100', '流水檢知裝置 · PROTECTOR H100', 'Alarm valve · PROTECTOR H100'), RX + 0.28, 1.88, 0.06, 0.06);

    /* ---- Công tắc áp lực TYCO TPS10X2 trên trim ---- */
    var ps = new THREE.Group(); ps.position.set(2.36, 2.13, 0); g.add(ps);
    cylAt(ps, 0.06, 0.10, [0, -0.21, PZ + 0.06], 0x1f2937, 'y', { metal: 0.4 });
    mbox(ps, [0.30, 0.34, 0.14], [0, 0, -0.08], 0xc81e1e, RED_EDGE);
    mbox(ps, [0.27, 0.31, 0.01], [0, 0, -0.008], 0xf1ece2, false);
    lug(ps, 'PS:+', -0.05, 0.06, '+', { side: 'top', x: -0.05, y: 0.17 }, 0.045);
    lug(ps, 'PS:-', 0.05, 0.06, '−', { side: 'top', x: 0.05, y: 0.17 }, 0.045);
    internalEol(ps, 'EOLF', 0, -0.06, false);
    var pCover = new THREE.Group(); pCover.position.set(0.15, 0, 0.012); pCover.rotation.y = exposed ? 1.45 : 0; ps.add(pCover);
    var pPlate = mbox(pCover, [0.30, 0.34, 0.025], [-0.15, 0, 0], 0xc81e1e, RED_EDGE);
    pPlate.userData.clickAction = 'toggle:coversOpen';
    if (!exposed) { caption(pCover, 'tyco', -0.15, 0.08, 0.03, 0.05); caption(pCover, 'TPS10X2', -0.15, -0.02, 0.03, 0.04); }
    Wiring.align(ps, screws.find(function (p) { return p.key === 'PS:+'; }).mesh, 0);
    caption(ps, L('Công tắc áp lực 壓力開關', '壓力開關 TPS10X2', 'Pressure switch TPS10X2'), 0, -0.29, 0.08, 0.05);
    if (exposed) { ps.userData.inspect = 'av-ps'; details['av-ps'] = { part: ps, anchor: ps, name: 'TPS10X2', minHeight: 0.9 }; }
    var psLamp = P.sphere(0.022, av.psClosed ? 0xf59e0b : 0x475569); psLamp.position.set(0.12, 0.13, 0.03); ps.add(psLamp);

    /* ---- Đầu phun sprinkler + lửa ---- */
    var head = new THREE.Group(); head.position.set(1.55, 2.86, PZ); g.add(head);
    [-1, 1].forEach(function (side) { var a = P.box(0.012, 0.09, 0.012, BRASS, false); a.position.set(side * 0.025, -0.045, 0); head.add(a); });
    var deflector = P.cyl(0.045, 0.045, 0.008, 18, BRASS, { noEdge: true }); deflector.position.y = -0.095; head.add(deflector);
    if (!av.head) { var bulb = P.sphere(0.014, 0xef4444, true); bulb.scale.set(1, 2.4, 1); bulb.position.y = -0.045; head.add(bulb); }
    head.userData.clickAction = 'toggle:headBroken';
    caption(g, L('Đầu phun', '撒水頭', 'Sprinkler'), 1.30, 2.92, 0.02, 0.045);
    if (av.flow || av.lowPressure) {
      var sprayMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: av.flow ? 0.35 : 0.12, depthWrite: false, side: THREE.DoubleSide });
      var spray = new THREE.Mesh(new THREE.ConeGeometry(av.flow ? 0.42 : 0.12, av.flow ? 0.62 : 0.25, 24, 1, true), sprayMat);
      spray.position.set(1.55, av.flow ? 2.46 : 2.66, PZ); g.add(spray);
      anim.pulses.push({ mat: sprayMat, base: av.flow ? 0.30 : 0.10, amp: 0.10 });
    }
    if (s.fireInput || av.head) {
      var fire = new THREE.Group(); fire.position.set(1.55, 2.05, PZ); g.add(fire);
      [[0, 0.22, 0.09, 0xf97316], [-0.07, 0.15, 0.06, 0xfbbf24], [0.07, 0.17, 0.06, 0xef4444]].forEach(function (f) {
        var mat = new THREE.MeshStandardMaterial({ color: f[3], emissive: f[3], emissiveIntensity: 1.2, transparent: true, opacity: av.flow ? 0.35 : 0.85 });
        var cone = new THREE.Mesh(new THREE.ConeGeometry(f[2], f[1], 14), mat);
        cone.position.set(f[0], f[1] / 2, 0); fire.add(cone);
        anim.pulses.push({ mat: mat, base: av.flow ? 0.3 : 0.75, amp: 0.2 });
      });
    }

    /* ---- Chuông CM-FB4 (蜂鳴器 / alarm bell) ---- */
    var bell = new THREE.Group(); bell.position.set(0.45, 1.31, 0); g.add(bell);
    mbox(bell, [0.40, 0.24, 0.12], [0, 0, -0.07], 0x4b5563, 0x1f2937);
    mbox(bell, [0.37, 0.21, 0.01], [0, 0, -0.008], 0xe5e7eb, false);
    lug(bell, 'BELL:+', -0.10, 0.05, '+', { side: 'left', x: -0.205 });
    lug(bell, 'BELL:-', -0.10, -0.03, '−', { side: 'left', x: -0.205 });
    var bCover = new THREE.Group(); bCover.position.set(0, -0.12, 0.012); bCover.rotation.x = exposed ? 1.4 : 0; bell.add(bCover);
    var bPlate = mbox(bCover, [0.40, 0.24, 0.02], [0, 0.12, 0], 0x6b7280, 0x1f2937);
    bPlate.userData.clickAction = 'toggle:coversOpen';
    cylAt(bell, 0.022, 0.20, [0.08, 0.21, -0.07], 0x9ca3af, 'y', { metal: 0.6 });
    var gongB = new THREE.Group(); gongB.position.set(0.08, 0.42, -0.04); bell.add(gongB);
    var base = P.cyl(0.07, 0.07, 0.05, 20, 0xf1f5f9, { noEdge: false }); base.rotation.x = Math.PI / 2; gongB.add(base);
    var bellDome = P.cyl(0.165, 0.185, 0.08, 36, 0xdc2626, { metal: 0.35, rough: 0.35 }); bellDome.rotation.x = Math.PI / 2; bellDome.position.z = 0.06; gongB.add(bellDome);
    var plate = P.cyl(0.05, 0.05, 0.005, 20, 0x1e3a8a, { noEdge: true }); plate.rotation.x = Math.PI / 2; plate.position.z = 0.103; gongB.add(plate);
    bellDome.userData.clickAction = 'toggle:fireInput';
    if (av.bell) {
      [0.24, 0.31].forEach(function (r, k) {
        var mat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 1, transparent: true, opacity: 0.7 });
        var wave = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 40, Math.PI * 0.7), mat);
        wave.position.z = 0.06; wave.rotation.z = Math.PI * 0.15; gongB.add(wave);
        anim.pulses.push({ mat: mat, base: 0.45, amp: 0.4 });
        var wave2 = wave.clone(); wave2.rotation.z = Math.PI * 1.15; gongB.add(wave2);
      });
      anim.blinkers.push({ mat: bellDome.material, hi: 0.6, lo: 0.0, freq: 10 });
      bellDome.material.emissive = new THREE.Color(0xff3b30);
    }
    Wiring.align(bell, screws.find(function (p) { return p.key === 'BELL:+'; }).mesh, 0);
    caption(bell, L('Chuông CM-FB4 蜂鳴器', '警鈴 CM-FB4', 'Alarm bell CM-FB4'), 0, 0.68, 0.10, 0.055);
    caption(bell, 'MS / SR', 0.28, 0.42, 0.12, 0.045);
    if (exposed) { bell.userData.inspect = 'av-bell'; details['av-bell'] = { part: bell, anchor: bell, name: 'CM-FB4', minHeight: 1.0 }; }

    return { group: g, anim: anim, screws: screws, cableEntries: cableEntries, internalWires: internalWires, details: details, terminalSides: terminalSides };
  }

  /* ------------------------------------------------------------------
   * Sơ đồ 2D (bố trí theo bản vẽ 4.1)
   * ------------------------------------------------------------------ */
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function render2D(container, lesson, sim, wiring) {
    var S2 = root.FAWired.Schematic2D, av = sim.alarmValve;
    var art = [], pins = {}, domOut = {};
    function text(x, y, value, size, anchor, fill) {
      return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="' + (anchor || 'start') + '"' + (fill ? ' fill="' + fill + '"' : '') + '>' + esc(value) + '</text>';
    }
    function box(x, y, w, h, title, status, sub) {
      art.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#17243a" stroke="' + (status ? '#34d399' : '#697e99') + '"/>',
        text(x + w / 2, y + 18, title, 12, 'middle'));
      if (sub) art.push(text(x + w / 2, y + 31, sub, 9.5, 'middle', '#94a3b8'));
    }
    function pin(key, x, y, cap, side, above) {
      pins[key] = [x, y];
      if (cap) art.push(text(x + (side === 'right' ? -7 : 7), above ? y - 5 : y + 4, cap, 10, side === 'right' ? 'end' : 'start'));
    }
    box(14, 92, 110, 124, '4100ES');
    box(14, 274, 110, 75, 'EPS · 24 VDC');
    box(170, 92, 97, 257, 'GD40 · 12P');
    var domY = { 'LA+': 128, 'LA-': 148, 'LB+': 176, 'LB-': 196, 'S+': 300, 'S-': 320 };
    ['LA+', 'LA-', 'LB+', 'LB-', 'S+', 'S-'].forEach(function (name, i) {
      var y = domY[name];
      pin(i < 4 ? 'FACP:IDNet ' + name : 'EPS:' + name, 124, y, name, 'right');
      pin('DOM:' + name, 170, y, name);
      domOut['DOM:' + name] = [267, y];
      art.push('<path d="M 204 ' + y + ' H 267" stroke="#55657a" fill="none" stroke-width="1"/>');
    });
    box(375, 92, 124, 168, '4090-9118 · IO', av.command);
    pin('IO:3', 375, 128, '3 L+'); pin('IO:4', 375, 148, '4 L−');
    [['IO:6', '6 COM'], ['IO:7', '7 NO'], ['IO:1', '1 MON+'], ['IO:2', '2 MON−']].forEach(function (v, i) {
      pin(v[0], 499, [152, 176, 206, 226][i], v[1], 'right');
    });
    art.push(text(437, 250, av.command ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open'), 10, 'middle', '#fbbf24'));
    box(375, 346, 124, 90, '4090-9001 · IM', av.gateReported);
    pin('IM:1', 375, 384, '1 L+'); pin('IM:2', 375, 404, '2 L−');
    pin('IM:4', 499, 384, '4 IN+', 'right'); pin('IM:3', 499, 404, '3 IN−', 'right');

    box(640, 92, 190, 86, L('Chuông 蜂鳴器 CM-FB4', '警鈴 CM-FB4', 'Bell CM-FB4'), av.bell, 'MS / SR');
    pin('BELL:+', 640, 140, '+'); pin('BELL:-', 640, 160, '−');
    art.push(text(735, 170, av.bell ? L('ĐANG KÊU', '鳴響', 'RINGING') : L('Tắt', '靜止', 'Silent'), 10, 'middle', av.bell ? '#fbbf24' : '#94a3b8'));
    box(640, 196, 190, 96, L('Công tắc áp lực 壓力開關', '壓力開關', 'Pressure switch'), av.psClosed, 'TYCO TPS10X2');
    pin('PS:+', 640, 236, '+', null, true); pin('PS:-', 640, 256, '−', null, true);
    pin('EOLF:A', 790, 236); pin('EOLF:B', 790, 256);
    art.push(text(790, 282, 'EOL 6.8 kΩ', 10, 'middle', '#d8b4fe'));
    box(640, 346, 190, 96, L('Giám sát van chặn 制水閥', '制水閥監視開關', 'Gate valve switch'), av.gateReported, 'DUYAR T-1425 · DOSY-2');
    pin('OSY:COM', 640, 384, 'COM', null, true); pin('OSY:NO', 640, 404, 'NO', null, true);
    pin('EOLG:A', 790, 384); pin('EOLG:B', 790, 404);
    art.push(text(790, 432, 'EOL 6.8 kΩ', 10, 'middle', '#d8b4fe'));
    function resistor(x, y, endY) {
      art.push('<path d="M ' + x + ' ' + y + ' v 3 l -5 2 10 4 -10 4 10 4 -5 2 V ' + endY + '" stroke="#d8b4fe" fill="none" stroke-width="2"/>');
    }
    resistor(790, 236, 256); resistor(790, 384, 404);
    // Cụm van (minh họa trạng thái)
    box(862, 92, 150, 350, L('Cụm van', '閥組', 'Valve set'), av.flow);
    art.push('<path d="M 937 430 V 140" stroke="#dc2626" stroke-width="10" fill="none"/>');
    art.push('<path d="M 917 200 h 40 l -20 34 z" fill="' + (av.flow ? '#38bdf8' : '#dc2626') + '"/>', text(944, 252, 'ALARM VALVE', 9.5, 'start'));
    art.push('<path d="M 917 330 l 40 34 v -34 l -40 34 z" fill="' + (av.gateClosed ? '#f59e0b' : '#dc2626') + '"/>', text(944, 384, 'GATE VALVE OS&Y', 9.5, 'start'));
    art.push(text(937, 134, av.head ? L('Đầu phun VỠ', '撒水頭破裂', 'Head burst') : L('Đầu phun', '撒水頭', 'Sprinkler head'), 10, 'middle', av.head ? '#fca5a5' : '#94a3b8'));
    art.push(text(950, 300, av.flow ? L('Nước chảy', '流水', 'Flowing') : av.lowPressure ? L('Áp lực giảm', '壓力下降', 'Pressure drop') : '', 10, 'start', '#7dd3fc'));
    art.push(text(950, 425, av.gateClosed ? L('VAN ĐÓNG', '閥關閉', 'SHUT') : L('Van mở', '閥全開', 'Open'), 10, 'start', av.gateClosed ? '#fbbf24' : '#94a3b8'));

    var LANE = { ioimP: 355, ioimN: 343, retP: 329, retN: 320, feed: 309, ret: 298, retLow: 470, bellX: 560, flowP: 580, flowN: 592, gateP: 600, gateN: 612 };
    function points(w) {
      var A = w.from, B = w.to, k = w.pole, br = w.branch, a = pins[A], b = pins[B];
      switch (br) {
        case 'bus':
          if (A.indexOf('DOM:LA') === 0) return [domOut[A], b];
          if (A === 'IO:3' || A === 'IO:4') {
            var lane = k ? LANE.ioimN : LANE.ioimP, off = k ? 12 : 6;
            return [a, [a[0] - 6, a[1] + off], [lane, a[1] + off], [lane, b[1]], b];
          }
          if (A === 'IM:1' || A === 'IM:2') {
            var back = k ? LANE.retN : LANE.retP, end = domOut[B];
            return [a, [a[0] - 6, a[1] + 6], [back, a[1] + 6], [back, end[1]], end];
          }
          return [a, b];
        case 'supply': return [a, b];
        case 'feed': { var o = domOut[A]; return [o, [LANE.feed, o[1]], [LANE.feed, 280], [520, 280], [520, b[1]], b]; }
        case 'bell': return [a, [LANE.bellX, a[1]], [LANE.bellX, b[1]], b];
        case 'bellReturn': { var c = domOut[A]; return [c, [LANE.ret, c[1]], [LANE.ret, LANE.retLow], [620, LANE.retLow], [620, b[1]], b]; }
        case 'flowSw': { var x = k ? LANE.flowP : LANE.flowN; return [a, [x, a[1]], [x, b[1]], b]; }
        case 'gateSw': { var gx = k ? LANE.gateN : LANE.gateP; return [a, [gx, a[1]], [gx, b[1]], b]; }
      }
      return [a, b];
    }
    var hopped = S2._hopPaths(lesson.terminalPairs.map(points), 5), dById = {};
    lesson.terminalPairs.forEach(function (w, i) { dById[w.id] = hopped[i]; });
    function match(w) {
      return lesson.terminalPairs.find(function (p) { return p.from === w.from && p.to === w.to || p.from === w.to && p.to === w.from; });
    }
    var paths;
    if (wiring) {
      paths = wiring.wireResults.map(function (wire, i) {
        var from = pins[wire.from], to = pins[wire.to];
        if (!from || !to) return '';
        var ref = match(wire), d = ref ? dById[ref.id] : '';
        if (!d) {
          var x = (from[0] + to[0]) / 2 + ((i % 5) - 2) * 4;
          d = 'M ' + from.join(' ') + ' H ' + x + ' V ' + to[1] + ' H ' + to[0];
        }
        var style = root.FAWired.getCableInsulation(ref && ref.code === wire.code ? ref : wire, ref ? ref.pole : undefined);
        var color = !wire.valid ? '#fb7185' : wire.wrongCable ? '#facc15' : style.color;
        return '<path class="hiw-user-wire" data-user-wire="' + esc(wire.id) + '" d="' + d + '" fill="none" stroke="' + color +
          '" stroke-width="2.7"' + (!wire.valid || wire.wrongCable ? ' stroke-dasharray="5 3"' : '') + '><title>' + esc(wire.from + ' ↔ ' + wire.to + ' · ' + wire.code) + '</title></path>';
      }).join('');
    } else {
      paths = lesson.terminalPairs.map(function (w) {
        var color = root.FAWired.getCableInsulation(w, w.pole).color, dark = /171a20/i.test(color), dd = dById[w.id];
        return '<path d="' + dd + '" stroke="' + (dark ? '#94a3b8' : '#09101d') + '" fill="none" stroke-width="4.6" stroke-linejoin="round"/>' +
          '<path d="' + dd + '" stroke="' + color + '" fill="none" stroke-width="2.2" stroke-linejoin="round"><title>' + esc(w.label) + '</title></path>' +
          (av.branches[w.branch] ? '<path d="' + dd + '" class="hiw-wire-current" fill="none" stroke-width="1.2"/>' : '');
      }).join('');
    }
    var sockets = [pins, domOut].map(function (set) {
      return Object.keys(set).map(function (k) { return S2._wireTerminal(k, set[k][0], set[k][1], 4); }).join('');
    }).join('');
    container.innerHTML = '<svg class="hiw-schematic hiw-damper-schematic" viewBox="0 70 1035 420" role="group" aria-label="4.1 ALARM VALVE"><g fill="#e2e8f0" font-family="system-ui">' + art.join('') + paths + sockets + '</g></svg>';
  }

  root.FAWired.AlarmValveScene = { evaluate: evaluate, route: route, buildField: buildField, render2D: render2D,
    pinNames: function (words) {
      return { PS: words('Công tắc áp lực', '壓力開關', 'Pressure switch'), OSY: 'DOSY-2', BELL: words('Chuông', '警鈴', 'Bell'),
        EOLF: 'EOL ' + words('công tắc áp lực', '壓力開關', 'pressure switch'), EOLG: 'EOL DOSY-2', DOM: 'Domino' };
    } };
})(window);
