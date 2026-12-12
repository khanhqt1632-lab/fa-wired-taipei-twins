/* Bài 6 · Hít cửa từ ER/D trên cửa chống cháy 2 cánh, điều khiển bằng RM 4090-9002 (NC 5–6).
 * Nguồn: 4. SO DO DAU DAY/8.CUA TU.dwg và 8. REPORT/CAU_HOI_BAI_6_CUA_TU.md.
 * Thiết bị chuẩn (4100ES, EPS, domino, RM) dùng hàm dựng chung; bố trí bảng gá và dây theo Bài 12. */
(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  function lang() { return (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; }
  function L(vi, zh, en) { var l = lang(); return l === 'zh' ? zh : (l === 'en' ? en : vi); }

  /* Kích thước cửa (1 đơn vị = 1 m), ER/D phóng to 2,5 lần để nhìn rõ. */
  var DOOR = { left: 1.40, right: 3.20, bottom: 0.02, height: 2.10, leaf: 0.90, thick: 0.05 };
  var ER_K = 0.0025;              // 1 mm của ER/D = 0,0025 đơn vị
  var ER_Y = 1.75;                // tâm nam châm trên tường
  var MAG_PROJ = 40 * ER_K, ARM_PROJ = 30 * ER_K, FACE_Z = 0.03, ARM_D = 0.80;
  // Góc mở để đế hít trên cánh chạm mặt nam châm: d·sinφ − a·cosφ = nhô nam châm.
  var PHI = (function () {
    var phi = 0.2;
    for (var i = 0; i < 20; i++) phi = Math.asin(Math.min(1, (MAG_PROJ + ARM_PROJ * Math.cos(phi)) / ARM_D));
    return phi;
  })();
  var OPEN = Math.PI - PHI;
  var ER_DX = ARM_D * Math.cos(PHI) + ARM_PROJ * Math.sin(PHI);
  var ER_X = [DOOR.left - ER_DX, DOOR.right + ER_DX];

  /* ------------------------------------------------------------------
   * Mô phỏng
   * ------------------------------------------------------------------ */
  function evaluate(lesson, s, idnetV, dcV) {
    var gap = s.holderMissing || {};
    var fault = s.holderFault || 'none';
    var bus = !!idnetV && !gap.bus;
    var epsOn = !!dcV && fault !== 'eps';
    var supply = epsOn && !gap.supply;
    var latched = !!(s.fireInput || s.panelLatched);
    var relayOperated = latched && bus;
    // Đấu nhầm sang 7 (NO): chọn trong mục thử lỗi, hoặc người học đấu R− vào RM:7 ở chế độ đấu dây.
    var noWired = fault === 'noWire' || !!s.holderNoWired;
    var contactClosed = noWired ? relayOperated : !relayOperated;
    var retOk = (!gap.ret || !!s.holderNoWired) && contactClosed;
    var common = supply && !gap.feed && !gap.hold && retOk;
    var cut2 = fault === 'cutEr2';
    var er1 = common;
    var er2 = common && !gap.feedLink && !gap.holdLink && !cut2;
    var held1 = er1 && !!s.leafHeld1, held2 = er2 && !!s.leafHeld2;
    var anyEr = er1 || er2;
    var standbyHeld = !latched && bus && supply && !noWired && held1 && held2;
    var releasedByFire = relayOperated && !er1 && !er2 && !!(s.leafHeld1 && s.leafHeld2) && fault === 'none';
    var dh = {
      latched: latched, relayOperated: relayOperated, contactClosed: contactClosed, noWired: noWired,
      er: [er1, er2], held: [held1, held2], leaves: [{ held: held1 }, { held: held2 }],
      standbyHeld: standbyHeld, releasedByFire: releasedByFire, cut2: cut2, supply: supply, bus: bus,
      branches: { bus: bus, supply: supply, feed: anyEr, feedLink: er2, ret: anyEr, hold: anyEr, holdLink: er2 }
    };

    var sysState, text, bannerClass;
    var leavesText = held1 && held2 ? L('hai cánh đang được giữ mở', '兩扇門保持開啟', 'both leaves are held open')
      : held1 ? L('chỉ cánh 1 được giữ mở', '僅第 1 扇保持開啟', 'only leaf 1 is held open')
      : held2 ? L('chỉ cánh 2 được giữ mở', '僅第 2 扇保持開啟', 'only leaf 2 is held open')
      : L('hai cánh đang đóng', '兩扇門關閉', 'both leaves are closed');
    if (!bus || !supply) {
      sysState = 'TROUBLE';
      text = !supply
        ? L('LỖI: Mất nguồn EPS 24 VDC · cả hai ER mất điện, cửa tự đóng (an toàn khi mất điện).', '異常：EPS 24 VDC 失電 · 兩只 ER 失電，防火門自動關閉 (斷電安全)。', 'FAULT: EPS 24 VDC lost · both ERs release and the door closes (fail-safe).')
        : L('LỖI: Hở vòng IDNet · FACP không điều khiển được RM.', '異常：IDNet 迴路開路 · 總機無法控制 RM。', 'FAULT: IDNet loop open · the FACP cannot control the RM.');
      if (latched) text += L(' Đang có tín hiệu cháy.', ' 火警訊號存在。', ' A fire signal is present.');
    } else if (latched) {
      sysState = 'ALARM';
      text = L('Báo cháy · FACP ra lệnh RM tác động, tiếp điểm 5–6 hở, hai ER mất điện, bộ tự đóng kéo hai cánh đóng lại.',
        '火警 · 總機命令 RM 動作，5–6 斷開，兩只 ER 失電，關門器將兩扇門關閉。',
        'Fire alarm · the FACP operates the RM, 5–6 opens, both ERs release and the closers shut both leaves.');
      if (noWired && anyEr) text = L('SAI: Đấu nhầm sang 7 (NO) · khi cháy RM đóng 6–7 làm ER CÓ ĐIỆN, cửa có thể bị giữ mở!',
        '錯誤：誤接 7 (NO) · 火警時 RM 閉合 6–7 使 ER 通電，防火門可能被吸住無法關閉！',
        'WRONG: Miswired to 7 (NO) · on alarm the RM closes 6–7 and POWERS the ERs, so the door may stay open!');
      if (!s.fireInput) text += L(' Tín hiệu cháy đã tắt: bấm Reset tại FACP.', ' 火警輸入已解除：請於總機復歸。', ' Fire input cleared: press Reset at the FACP.');
    } else {
      sysState = 'NORMAL';
      if (noWired) {
        text = L('SAI: Đấu nhầm sang 7 (NO) · lúc chờ 6–7 hở nên ER không có điện, cửa không giữ mở được.',
          '錯誤：誤接 7 (NO) · 待機時 6–7 開路，ER 無電，門無法吸住。',
          'WRONG: Miswired to 7 (NO) · in standby 6–7 is open, the ERs have no power and cannot hold the door.');
        bannerClass = 'trouble';
      } else if (cut2) {
        text = L('Chờ · RM NC 5–6 đóng nhưng dây ra ER#2 bị đứt: ER#2 không có điện, cánh 2 tự đóng. FACP vẫn báo bình thường vì mạch ra ER không có EOL.',
          '待機 · RM 常閉 5–6 導通，但 ER#2 線路斷線：ER#2 無電，第 2 扇自動關閉。由於 ER 迴路無終端電阻，總機仍顯示正常。',
          'Standby · RM NC 5–6 is closed but the wire to ER#2 is broken: ER#2 has no power and leaf 2 closes. The FACP still shows normal because the ER circuit has no EOL.');
        bannerClass = 'trouble';
      } else {
        text = L('Chờ · RM không tác động, tiếp điểm NC 5–6 đóng cấp 24 VDC cho hai ER · ', '待機 · RM 未動作，常閉 5–6 導通供 24 VDC 給兩只 ER · ', 'Standby · RM idle, NC 5–6 closed and feeding 24 VDC to both ERs · ') + leavesText + '.';
        if (!held1 || !held2) text += L(' Đẩy cửa áp vào hít để giữ cửa mở.', ' 推門吸附以保持開啟。', ' Push the leaves onto the holders to keep them open.');
      }
    }
    var parts = [
      ['4100ES · RM 4090-9002', relayOperated ? L('Rơ-le tác động', '繼電器動作', 'Relay operated') : L('Rơ-le thường', '繼電器復歸', 'Relay normal'), relayOperated],
      ['RM 5–6 (NC)', contactClosed && !noWired ? L('Đóng', '閉合', 'Closed') : L('Hở', '開路', 'Open'), contactClosed && !noWired],
      ['ER#1', er1 ? L('Có điện · hít', '通電 · 吸附', 'Powered · holding') : L('Mất điện · nhả', '失電 · 釋放', 'No power · released'), er1],
      ['ER#2', er2 ? L('Có điện · hít', '通電 · 吸附', 'Powered · holding') : L('Mất điện · nhả', '失電 · 釋放', 'No power · released'), er2],
      [L('Cánh 1', '第 1 扇', 'Leaf 1'), held1 ? L('Mở · được giữ', '開啟 · 吸住', 'Open · held') : L('Đóng', '關閉', 'Closed'), held1],
      [L('Cánh 2', '第 2 扇', 'Leaf 2'), held2 ? L('Mở · được giữ', '開啟 · 吸住', 'Open · held') : L('Đóng', '關閉', 'Closed'), held2],
      ['EPS 24 VDC', supply ? '24 V' : '0 V', supply]
    ].map(function (p) { return { name: p[0], detail: p[1], status: p[2] ? 'ON' : 'OFF', cls: p[2] ? 'live' : 'off' }; });
    var ma = (er1 ? 50 : 0) + (er2 ? 50 : 0);
    return {
      state: dh, sysState: sysState, bannerClass: bannerClass || sysState.toLowerCase(), bannerText: text, parts: parts,
      eolText: L('Không dùng', '無需使用', 'None'), loadActive: anyEr, relayEnergized: relayOperated, dcMa: ma,
      screenLine: 'RM ' + (relayOperated ? 'ON · 5-6 OPEN' : 'NORMAL · 5-6 NC'),
      maths: [{ title: 'EPS', formula: '110 VAC → EPS → 24 VDC', note: 'R+ / R−' },
        { title: 'ER/D × 2', formula: 'I = ' + (er1 ? 1 : 0) + ' × 0.05 A + ' + (er2 ? 1 : 0) + ' × 0.05 A = ' + (ma / 1000).toFixed(2) + ' A',
          note: L('Chờ 0,05 A/cái · báo cháy 0 A (catalogue 3-45)', '待機 0.05 A/只 · 火警 0 A (型錄 3-45)', 'Standby 0.05 A each · alarm 0 A (catalogue 3-45)') },
        { title: 'RM 4090-9002', formula: 'Form C 2 A @ 24 VDC ≥ 0.10 A', note: L('Dùng NC 5–6, chân 7 (NO) để trống', '使用常閉 5–6，7 (NO) 留空', 'Uses NC 5–6, pin 7 (NO) unused') }]
    };
  }

  /* ------------------------------------------------------------------
   * Dây 3D trên mặt phẳng đi dây (chuẩn Bài 12)
   * ------------------------------------------------------------------ */
  var LANE = { feedY: 1.30, linkPlus: 2.66, linkMinus: 2.58, retX: -0.74 };
  function route(start, end, wire, plane) {
    if (!start || !end) return null;
    var branch = wire.branch, from = wire.from;
    if (branch === 'bus' && (from.startsWith('FACP:') || wire.to.startsWith('FACP:'))) return [start, end];
    var pole = wire.pole || 0, off = pole * 0.054, z = plane;
    var points = [start];
    function point(x, y) { points.push(new THREE.Vector3(x, y, z)); }
    function jog(x) { point(x, start.y); point(x, end.y); }
    function channel(exitX, level, entryX) { point(exitX, start.y); point(exitX, level); point(entryX, level); point(entryX, end.y); }
    point(start.x, start.y);
    switch (branch) {
      case 'bus':
        jog((from === 'DOM:LB+' || from === 'DOM:LB-' ? -1.86 : -1.98) - off);
        break;
      case 'supply': channel(start.x, start.y - (pole ? 0.12 : 0.04), -2.77 + off); break;
      case 'feed': channel(start.x + 0.10, LANE.feedY, end.x); break;
      // R− đi ngay dưới RM rồi lên vào cọc 5 từ bên phải; RM:6 ra ngang rồi xuống nắp trên ER#1.
      case 'ret': jog(LANE.retX); break;
      case 'hold': point(end.x, start.y); break;
      case 'feedLink': channel(start.x, LANE.linkPlus, end.x); break;
      case 'holdLink': channel(start.x, LANE.linkMinus, end.x); break;
      default: jog((start.x + end.x) / 2);
    }
    point(end.x, end.y);
    points.push(end);
    return points;
  }
  // Dây ra ER#2 bị đứt (thử lỗi): không vẽ đoạn nối R− sang ER#2.
  function skip(wire, s) { return s.holderFault === 'cutEr2' && wire.branch === 'holdLink'; }

  /* ------------------------------------------------------------------
   * Mô hình 3D
   * ------------------------------------------------------------------ */
  function signTexture(lines) {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 220;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    ctx.fillStyle = '#b91c1c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 74px "Noto Sans TC","Microsoft JhengHei","WenQuanYi Zen Hei",sans-serif';
    lines.forEach(function (line, i) { ctx.fillText(line, c.width / 2, 72 + i * 82); });
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    return tex;
  }

  function buildField(lesson, s, sim, P) {
    var THREE = root.THREE;
    var g = new THREE.Group();
    var screws = [], cableEntries = [], internalWires = [], details = {}, terminalSides = {}, linkEntries = {};
    var anim = { spinners: [], blinkers: [], lerps: [], pulses: [] };
    var dh = sim.doorHolder, exposed = !!s.coversOpen;
    var Wiring = root.FAWired.DamperWiring;
    var STEEL = 0x9aa3aa, STEEL_EDGE = 0x5b646b, FRAME = 0x7d868d;

    // Domino GD40-25A-12P, đặt như Bài 12.
    var rows = ['LA+', 'LA-', 'LB+', 'LB-', 'R+', 'R-'];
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
    function cylZ(parent, r, h, pos, color, opts) {
      var m = P.cyl(r, r, h, 32, color, opts || { metal: 0.45, rough: 0.4 });
      m.rotation.x = Math.PI / 2; m.position.set(pos[0], pos[1], pos[2]); parent.add(m); return m;
    }

    /* ---- Tường và khung cửa ---- */
    var wall = new THREE.Group(); g.add(wall);
    var midX = (DOOR.left + DOOR.right) / 2, top = DOOR.bottom + DOOR.height;
    // Tường có lỗ cửa: trái, phải, trên đầu khung và dưới ngưỡng.
    var WL = -0.31, WR = 4.29, WB = -0.16, WT = 3.18, OL = DOOR.left - 0.06, OR = DOOR.right + 0.06, OT = top + 0.06;
    [[WL, OL, WB, WT], [OR, WR, WB, WT], [OL, OR, OT, WT], [OL, OR, WB, DOOR.bottom - 0.005]].forEach(function (r) {
      mbox(wall, [r[1] - r[0], r[3] - r[2], 0.03], [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2, -0.05], 0x949995, false, { rough: 0.9 });
    });
    mbox(wall, [2.06, 0.03, 0.08], [midX, DOOR.bottom - 0.015, -0.02], 0x6b7280, 0x4b5563);
    mbox(wall, [0.06, DOOR.height + 0.06, 0.09], [DOOR.left - 0.03, DOOR.bottom + DOOR.height / 2 + 0.03, -0.005], FRAME, STEEL_EDGE, { metal: 0.45 });
    mbox(wall, [0.06, DOOR.height + 0.06, 0.09], [DOOR.right + 0.03, DOOR.bottom + DOOR.height / 2 + 0.03, -0.005], FRAME, STEEL_EDGE, { metal: 0.45 });
    mbox(wall, [DOOR.right - DOOR.left + 0.12, 0.06, 0.09], [midX, top + 0.03, -0.005], FRAME, STEEL_EDGE, { metal: 0.45 });
    // Khoảng tối phía sau cửa (thấy được khi cửa mở)
    mbox(wall, [DOOR.right - DOOR.left, DOOR.height, 0.01], [midX, DOOR.bottom + DOOR.height / 2, -0.09], 0x1b1f24, false, { rough: 1 });
    // Bộ chỉnh thứ tự đóng 順位器 trên đố đầu khung
    mbox(wall, [1.20, 0.035, 0.04], [midX, top - 0.035, 0.035], 0x4b5563, 0x1f2937, { metal: 0.6 });
    var arm = mbox(wall, [0.16, 0.022, 0.03], [midX + 0.12, top - 0.07, 0.055], 0x6b7280, 0x1f2937, { metal: 0.6 });
    caption(wall, L('Bộ chỉnh thứ tự đóng 順位器', '順位器', 'Sequence coordinator 順位器'), midX, top + 0.17, 0.08, 0.05);
    caption(wall, L('Cửa chống cháy 2 cánh · thép 1 giờ · 1800 × 2100', '防火門 雙開 · 1 小時鋼製 · 1800 × 2100', 'Double fire door · 1 h steel · 1800 × 2100'), midX, 3.06, 0.08, 0.06);
    // Hướng thoát nạn (cửa mở về phía người xem)
    caption(wall, L('→ Hướng thoát nạn: mở ra phía trước', '→ 避難方向：向前開啟', '→ Escape direction: opens toward you'), midX, DOOR.bottom + 0.10, 0.10, 0.042);

    /* ---- Hai cánh cửa thép ---- */
    var leafValues = [0, 0];
    function buildLeaf(i) {
      var side = i === 0 ? 1 : -1;          // 1: bản lề trái, mở sang trái; -1: bản lề phải
      var hingeX = i === 0 ? DOOR.left : DOOR.right;
      var pivot = new THREE.Group(); pivot.position.set(hingeX, DOOR.bottom, FACE_Z); g.add(pivot);
      var leaf = new THREE.Group(); pivot.add(leaf);
      var mats = [];
      var panel = mbox(leaf, [DOOR.leaf - 0.006, DOOR.height - 0.01, DOOR.thick], [side * DOOR.leaf / 2, DOOR.height / 2, -DOOR.thick / 2], STEEL, STEEL_EDGE, { metal: 0.35, rough: 0.55 });
      mats.push(panel.material);
      // Bản lề
      [0.25, 1.05, 1.85].forEach(function (y) { var h = P.cyl(0.016, 0.016, 0.11, 12, 0x6b7280, { metal: 0.7 }); h.position.set(0, y, 0.0); pivot.add(h); });
      // Tay gạt
      var handleX = side * (DOOR.leaf - 0.09);
      [1, -1].forEach(function (face) {
        var zf = face > 0 ? 0 : -DOOR.thick;
        var rose = cylZ(leaf, 0.028, 0.02, [handleX, 1.00, zf + face * 0.01], 0xd1d5db, { metal: 0.8, rough: 0.25 });
        var lever = mbox(leaf, [0.13, 0.022, 0.022], [handleX - side * 0.065, 1.00, zf + face * 0.04], 0xd1d5db, 0x6b7280, { metal: 0.8, rough: 0.25 });
        mats.push(rose.material, lever.material);
      });
      // Bộ tự đóng (門弓器) trên đầu cánh
      var closer = mbox(leaf, [0.30, 0.065, 0.06], [side * 0.26, DOOR.height - 0.10, 0.03], 0x9ca3af, 0x374151, { metal: 0.5 });
      var cArm = mbox(leaf, [0.26, 0.018, 0.018], [side * 0.40, DOOR.height - 0.05, 0.065], 0x4b5563, 0x111827, { metal: 0.6 });
      mats.push(closer.material, cArm.material);
      // Biển báo
      var signMat = new THREE.MeshBasicMaterial({ map: signTexture(['非本公司人員', '請勿進入']), transparent: true });
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.20), signMat);
      sign.position.set(side * DOOR.leaf / 2, 1.50, 0.004); leaf.add(sign);
      mats.push(signMat);
      // Đế hít ER/D trên mặt cánh: tấm đế 60 × 60, đĩa Ø60, nhô 30 mm
      var armature = new THREE.Group(); armature.position.set(side * ARM_D, ER_Y - DOOR.bottom, 0); leaf.add(armature);
      var base = mbox(armature, [60 * ER_K, 60 * ER_K, 0.008], [0, 0, 0.004], 0xb8bec4, 0x4b5563, { metal: 0.7 });
      var stem = cylZ(armature, 0.013, ARM_PROJ - 0.02, [0, 0, 0.008 + (ARM_PROJ - 0.02) / 2], 0x9ca3af, { metal: 0.7 });
      var disc = cylZ(armature, 30 * ER_K, 0.015, [0, 0, ARM_PROJ - 0.0075], 0xd6dbe0, { metal: 0.85, rough: 0.2 });
      mats.push(base.material, stem.material, disc.material);
      caption(leaf, L('Cánh ', '第 ', 'Leaf ') + (i + 1) + L('', ' 扇', ''), side * DOOR.leaf / 2, 1.82, 0.03, 0.05);
      // Khi mở nắp xem chân, cánh trong suốt để thấy dây và ER phía sau
      if (exposed) {
        mats.forEach(function (m) { m.transparent = true; m.opacity = 0.28; m.depthWrite = false; });
        leaf.traverse(function (o) { if (o.isMesh) o.raycast = function () {}; });
      } else {
        leaf.traverse(function (o) { if (o.isMesh) o.userData.clickAction = 'toggle:doorPush'; });
      }
      return pivot;
    }
    var pivots = [buildLeaf(0), buildLeaf(1)];
    // Cánh 1 (phụ) mở/đóng tự do; cánh 2 (chính) bị 順位器 giữ hé cho đến khi cánh 1 đóng.
    anim.lerps.push({ key: 'dh-leaf1', target: dh.held[0] ? 1 : 0, apply: function (v) {
      leafValues[0] = v; pivots[0].rotation.y = -OPEN * v;
    } });
    var lerp2 = { key: 'dh-leaf2', apply: function (v) {
      leafValues[1] = v; pivots[1].rotation.y = OPEN * v;
      arm.rotation.z = v > 0.02 && v < 0.2 ? -0.5 : 0;
    } };
    Object.defineProperty(lerp2, 'target', { enumerable: true, get: function () {
      if (dh.held[1]) return 1;
      return leafValues[0] > 0.03 ? Math.min(0.16, Math.max(leafValues[1], 0)) : 0;
    } });
    anim.lerps.push(lerp2);

    /* ---- Hai nam châm hít cửa ER/D âm tường ---- */
    function buildHolder(i) {
      var id = 'ER' + (i + 1), on = dh.er[i];
      var er = new THREE.Group(); er.position.set(ER_X[i], ER_Y, 0); g.add(er);
      var W = 80 * ER_K, H = 130 * ER_K;
      // Hộp âm tường (thấy được khi tháo mặt)
      mbox(er, [W - 0.01, H - 0.01, 0.012], [0, 0, -0.024], 0x1f2328, 0x111418);
      mbox(er, [W - 0.05, 0.05, 0.016], [0, -0.07, -0.012], 0xe5e7eb, 0x6b7280);
      // Hàng cọc + − (trái → phải) như bản đề xuất ER_D_HOLDER.
      [['+', -0.035], ['-', 0.035]].forEach(function (t) {
        var key = id + ':' + t[0];
        var pin = P.screw(key, true); pin.scale.setScalar(0.42); pin.position.set(t[1], -0.07, 0); er.add(pin);
        screws.push({ key: key, mesh: pin });
        if (exposed) caption(er, t[0] === '+' ? '+' : '−', t[1], -0.115, 0.03, 0.04);
        else {
          // Ống luồn dây: R+ từ domino vào đáy hộp ER#1; dây từ RM:6 và dây nối sang ER#2 đi ở cạnh trên.
          var top = P.cyl(0.016, 0.016, 0.05, 12, 0x46535c); top.position.set(t[1], H / 2 + 0.02, 0.0); er.add(top);
          if (i === 0 && t[0] === '+') {
            var gl = P.cyl(0.016, 0.016, 0.05, 12, 0x46535c); gl.position.set(t[1], -H / 2 - 0.02, 0.0); er.add(gl);
            cableEntries.push({ key: key, mesh: gl });
            linkEntries[key] = top;
          } else cableEntries.push({ key: key, mesh: top });
        }
      });
      if (exposed) {
        // Dây cuộn hút từ cọc lên nam châm
        [-0.035, 0.035].forEach(function (x, k) {
          var tk = id + ':' + (k ? '-' : '+');
          internalWires.push({ terminal: tk, circuit: { from: tk, to: tk, code: 'R' }, pole: k ? 1 : 0, part: id, radius: 0.006,
            points: [{ space: er, at: [x, -0.06, 0.004] }, { space: er, at: [x, 0.0, 0.004] }, { space: er, at: [x * 0.5, 0.03, -0.004] }] });
        });
      }
      // Bản lề ở cạnh trên: mặt và nam châm lật lên để lộ hàng cọc ở đáy hộp.
      var cover = new THREE.Group(); cover.position.set(0, H / 2, 0.012); er.add(cover);
      cover.rotation.x = exposed ? -1.30 : 0;
      var inner = new THREE.Group(); inner.position.y = -H; cover.add(inner);
      var plate = mbox(inner, [W, H, 0.012], [0, H / 2, 0.006], 0xe7e5df, 0x8b8f93, { rough: 0.6 });
      plate.userData.clickAction = 'toggle:coversOpen';
      var mag = cylZ(inner, 32 * ER_K, MAG_PROJ - 0.012, [0, H / 2 + 0.01, 0.012 + (MAG_PROJ - 0.012) / 2], 0x3f454c, { metal: 0.6, rough: 0.35 });
      var pole = cylZ(inner, 27 * ER_K, 0.008, [0, H / 2 + 0.01, MAG_PROJ + 0.004], on ? 0xe2e8f0 : 0xb6bcc2, { metal: 0.9, rough: 0.2 });
      cylZ(inner, 12 * ER_K, 0.010, [0, H / 2 + 0.01, MAG_PROJ + 0.006], 0x1f2937, { metal: 0.3 });
      mag.userData.clickAction = 'toggle:coversOpen';
      if (on) {
        var glowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, transparent: true, opacity: 0.55 });
        var ring = new THREE.Mesh(new THREE.TorusGeometry(30 * ER_K, 0.006, 8, 40), glowMat);
        ring.position.set(0, H / 2 + 0.01, MAG_PROJ + 0.01); inner.add(ring);
        anim.pulses.push({ mat: glowMat, base: 0.45, amp: 0.3 });
      }
      pole.userData.clickAction = 'toggle:coversOpen';
      Wiring.align(er, screws.find(function (p) { return p.key === id + ':+'; }).mesh, 0);
      // Nhãn: ER#1 bên trái hộp, ER#2 phía trên cánh 2 (cánh mở che hộp).
      var cx = i === 0 ? -0.30 : -0.40, cy = i === 0 ? 0.04 : 0.62;
      caption(er, 'ER/D #' + (i + 1) + ' 磁力門扣', cx, cy, 0.12, 0.05);
      caption(er, on ? L('Có điện · hít', '通電 · 吸附', 'Powered · holding') : L('Mất điện · nhả', '失電 · 釋放', 'No power · released'), cx, cy - 0.07, 0.12, 0.042);
      er.userData.inspect = 'dh-er' + (i + 1);
      details['dh-er' + (i + 1)] = { part: er, anchor: er, name: 'ER/D #' + (i + 1), minHeight: 0.7 };
    }
    buildHolder(0); buildHolder(1);

    return { group: g, anim: anim, screws: screws, cableEntries: cableEntries, internalWires: internalWires, details: details,
      terminalSides: terminalSides, linkEntries: linkEntries };
  }
  // Đầu dây nối ER#1 ↔ ER#2 ra ở ống luồn cạnh trên hộp ER#1 (khi nắp đóng).
  function endpoint(key, peer, field) {
    if (!field.linkEntries || !/^ER\d:/.test(peer) || !field.linkEntries[key]) return null;
    return field.linkEntries[key].getWorldPosition(new THREE.Vector3());
  }

  /* ------------------------------------------------------------------
   * Sơ đồ 2D (bố trí theo bản vẽ 8.CUA TU)
   * ------------------------------------------------------------------ */
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function render2D(container, lesson, sim, wiring) {
    var S2 = root.FAWired.Schematic2D, dh = sim.doorHolder;
    var art = [], pins = {}, domOut = {};
    function text(x, y, value, size, anchor, fill) {
      return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="' + (anchor || 'start') + '"' + (fill ? ' fill="' + fill + '"' : '') + '>' + esc(value) + '</text>';
    }
    function box(x, y, w, h, title, status, sub) {
      art.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#17243a" stroke="' + (status ? '#34d399' : '#697e99') + '"/>',
        text(x + w / 2, y + 18, title, 12, 'middle'));
      if (sub) art.push(text(x + w / 2, y + 31, sub, 9.5, 'middle', '#94a3b8'));
    }
    function pin(key, x, y, cap, side) {
      pins[key] = [x, y];
      if (cap) art.push(text(x + (side === 'right' ? -7 : 7), y + 4, cap, 10, side === 'right' ? 'end' : 'start'));
    }
    box(14, 92, 110, 124, '4100ES', dh.relayOperated);
    art.push(text(60, 212, dh.relayOperated ? 'RM: ON' : 'RM: NORMAL', 9.5, 'middle', dh.relayOperated ? '#fca5a5' : '#86efac'));
    box(14, 274, 110, 75, 'EPS · 24 VDC', dh.supply);
    box(170, 92, 97, 257, 'GD40 · 12P');
    var domY = { 'LA+': 128, 'LA-': 148, 'LB+': 176, 'LB-': 196, 'R+': 300, 'R-': 320 };
    ['LA+', 'LA-', 'LB+', 'LB-', 'R+', 'R-'].forEach(function (name, i) {
      var y = domY[name];
      pin(i < 4 ? 'FACP:IDNet ' + name : 'EPS:' + name, 124, y, name, 'right');
      pin('DOM:' + name, 170, y, name);
      domOut['DOM:' + name] = [267, y];
      art.push('<path d="M 204 ' + y + ' H 267" stroke="#55657a" fill="none" stroke-width="1"/>');
    });
    // RM 4090-9002
    box(390, 100, 140, 200, '4090-9002 · RM', dh.relayOperated, 'Relay IAM');
    pin('RM:3', 390, 150, '3 +IDNET'); pin('RM:4', 390, 170, '4 −IDNET');
    pin('RM:5', 530, 150, '5 N.C.', 'right'); pin('RM:6', 530, 200, '6 COM', 'right'); pin('RM:7', 530, 250, '7 N.O.', 'right');
    ['1 —', '2 —'].forEach(function (t, i) { art.push(text(397, 200 + i * 20, t, 10, 'start', '#64748b')); });
    art.push(text(523, 280, '8 —', 10, 'end', '#64748b'));
    // Ký hiệu tiếp điểm C: COM 6 nối NC 5 khi rơ-le thường, nối NO 7 khi tác động
    var contactTo = dh.relayOperated ? 230 : 170;
    art.push('<path d="M 478 150 H 456 V 168 M 478 250 H 456 V 232 M 478 200 H 432" stroke="#94a3b8" stroke-width="1.5" fill="none"/>',
      '<circle cx="432" cy="200" r="3" fill="#fbbf24"/>',
      '<path d="M 432 200 L 454 ' + contactTo + '" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>');
    art.push(text(460, 292, dh.relayOperated ? L('5–6 hở', '5–6 開路', '5–6 open') : L('5–6 đóng', '5–6 閉合', '5–6 closed'), 10, 'middle', '#fbbf24'));
    // Hai ER/D
    box(640, 110, 150, 90, 'ER/D #1 磁力門扣', dh.er[0], dh.er[0] ? L('Có điện · hít', '通電 · 吸附', 'Powered') : L('Mất điện · nhả', '失電 · 釋放', 'Released'));
    pin('ER1:+', 640, 160, '+'); pin('ER1:-', 640, 180, '−');
    box(640, 240, 150, 90, 'ER/D #2 磁力門扣', dh.er[1], dh.er[1] ? L('Có điện · hít', '通電 · 吸附', 'Powered') : L('Mất điện · nhả', '失電 · 釋放', 'Released'));
    pin('ER2:+', 640, 290, '+'); pin('ER2:-', 640, 310, '−');
    // Mặt bằng cửa (nhìn từ trên xuống)
    box(820, 92, 205, 300, L('Cửa chống cháy (mặt bằng)', '防火門 (平面)', 'Fire door (plan)'), dh.held[0] && dh.held[1]);
    var wy = 270, hL = 880, hR = 966, leafLen = 41;
    art.push('<path d="M 826 ' + wy + ' H ' + (hL - 2) + ' M ' + (hR + 2) + ' ' + wy + ' H 1019" stroke="#cbd5e1" stroke-width="6"/>');
    [0, 1].forEach(function (i) {
      var hx = i ? hR : hL, sgn = i ? -1 : 1, held = dh.held[i];
      // Đóng: cánh nằm ngang trong khung. Giữ mở: cánh quay gần 180° về phía thoát nạn, áp vào ER trên tường.
      var ex = held ? hx - sgn * leafLen * Math.cos(0.22) : hx + sgn * leafLen;
      var ey = held ? wy + leafLen * Math.sin(0.22) : wy;
      art.push('<path d="M ' + hx + ' ' + wy + ' L ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" stroke="' + (held ? '#38bdf8' : '#9aa3aa') + '" stroke-width="5" stroke-linecap="round"/>');
      var erX = i ? hR + leafLen + 4 : hL - leafLen - 4;
      art.push('<rect x="' + (erX - 6) + '" y="' + (wy + 4) + '" width="12" height="9" fill="' + (dh.er[i] ? '#38bdf8' : '#475569') + '"/>',
        text(erX, wy + 30, 'ER#' + (i + 1), 9.5, 'middle', '#cbd5e1'),
        text(hx + sgn * 20, wy - 14, (held ? L('Mở · giữ', '開 · 吸住', 'Held') : L('Đóng', '關閉', 'Closed')), 10, 'middle', held ? '#7dd3fc' : '#94a3b8'));
    });
    art.push(text(922, 350, L('↓ Hướng thoát nạn', '↓ 避難方向', '↓ Escape direction'), 10, 'middle', '#94a3b8'));
    art.push('<circle cx="350" cy="150" r="3" fill="#e2e8f0"/><circle cx="360" cy="170" r="3" fill="#e2e8f0"/>');
    art.push(text(922, 140, dh.relayOperated ? L('Báo cháy: cửa đóng', '火警：門關閉', 'Alarm: door closed') : L('Chờ: cửa giữ mở', '待機：門保持開啟', 'Standby: door held open'), 11, 'middle', dh.relayOperated ? '#fca5a5' : '#86efac'));

    function points(w) {
      var A = w.from, B = w.to, a = pins[A], b = pins[B];
      switch (w.branch) {
        case 'bus': {
          if (A.indexOf('FACP:') === 0 || B.indexOf('FACP:') === 0) return [a, b];
          var o = domOut[A];
          if (A === 'DOM:LA+') return [o, [325, o[1]], [325, b[1]], b];
          if (A === 'DOM:LA-') return [o, [315, o[1]], [315, b[1]], b];
          if (A === 'DOM:LB+') return [o, [350, o[1]], [350, b[1]], [358, b[1]], b];
          return [o, [360, o[1]], [360, b[1]], [368, b[1]], b];
        }
        case 'supply': return [a, b];
        case 'feed': { var f = domOut[A]; return [f, [590, f[1]], [590, b[1]], b]; }
        case 'ret': { var r = domOut[A]; return [r, [560, r[1]], [560, b[1]], b]; }
        case 'hold': return [a, [575, a[1]], [575, b[1]], b];
        case 'feedLink': return [a, [612, a[1]], [612, b[1]], b];
        case 'holdLink': return [a, [624, a[1]], [624, b[1]], b];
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
        var cut = dh.cut2 && w.branch === 'holdLink';
        return '<path d="' + dd + '" stroke="' + (dark ? '#94a3b8' : '#09101d') + '" fill="none" stroke-width="4.6" stroke-linejoin="round"' + (cut ? ' stroke-dasharray="10 8"' : '') + '/>' +
          '<path d="' + dd + '" stroke="' + color + '" fill="none" stroke-width="2.2" stroke-linejoin="round"' + (cut ? ' stroke-dasharray="10 8"' : '') + '><title>' + esc(w.label) + '</title></path>' +
          (dh.branches[w.branch] ? '<path d="' + dd + '" class="hiw-wire-current" fill="none" stroke-width="1.2"/>' : '');
      }).join('');
      if (dh.cut2) art.push(text(630, 232, L('✕ đứt', '✕ 斷線', '✕ cut'), 10, 'end', '#fb7185'));
    }
    var sockets = [pins, domOut].map(function (set) {
      return Object.keys(set).map(function (k) { return S2._wireTerminal(k, set[k][0], set[k][1], 4); }).join('');
    }).join('');
    container.innerHTML = '<svg class="hiw-schematic hiw-damper-schematic" viewBox="0 70 1035 340" role="group" aria-label="8.CUA TU"><g fill="#e2e8f0" font-family="system-ui">' + art.join('') + paths + sockets + '</g></svg>';
  }

  root.FAWired.DoorHolderScene = { evaluate: evaluate, route: route, skip: skip, endpoint: endpoint, buildField: buildField, render2D: render2D,
    geometry: { door: DOOR, erX: ER_X, erY: ER_Y, open: OPEN },
    pinNames: function (words) {
      return { ER1: 'ER/D #1', ER2: 'ER/D #2', DOM: 'Domino' };
    } };
})(window);
