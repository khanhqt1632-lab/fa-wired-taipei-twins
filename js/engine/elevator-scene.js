/* Bài 7 · RM 4090-9002 đưa tiếp điểm khô NO 6–7 sang tủ điều khiển thang máy.
 * Nguồn: TT-2506068 (電梯). Cách thang phản ứng: quy phạm 14210 mục 2.15.5 của Cục Quản lý đất đai Đài Loan. */
(function (root) {
  'use strict';
  var FA = root.FAWired, Kit = FA.FieldKit, L = Kit.L, tr = Kit.tr, part = Kit.part;

  function evaluate(s, gap, env) {
    var f = s.kitFault || 'none', bus = env.idnetV > 0 && !gap.bus && !gap.rm;
    var latched = !!(s.fireInput || s.panelLatched), relay = latched && bus, closed = f === 'nc' ? !relay : relay;
    var recall = closed && f !== 'cut' && !gap.com && !gap.no;
    var floor = s.carFloor || 1, target = recall ? 1 : s.liftCall ? 5 : floor, arrived = recall && floor === 1;
    var next = floor === target ? null : { id: 'lift-' + floor + '-' + target, ms: recall ? 550 : 900, set: { carFloor: floor + (target > floor ? 1 : -1) } };
    var sysState, text, cls;
    if (!bus) {
      sysState = 'TROUBLE'; text = L('LỖI: Hở vòng IDNet · FACP không gọi được thang về.', '異常：IDNet 迴路開路 · 總機無法召回電梯。', 'FAULT: IDNet loop open · the FACP cannot recall the elevator.');
    } else if (latched) {
      sysState = 'ALARM';
      text = f === 'nc' ? L('SAI: Đấu nhầm 5 (NC) · khi cháy tiếp điểm hở, thang KHÔNG được gọi về!', '錯誤：誤接 5 (NC) · 火警時接點開路，電梯未召回！', 'WRONG: Miswired to 5 (NC) · the contact opens in a fire and the car is NOT recalled!')
        : !recall ? L('Báo cháy · RM đã đóng 6–7 nhưng dây sang tủ thang bị đứt, thang không về. FACP không biết vì mạch không có EOL.', '火警 · RM 已閉合 6–7，但至電梯盤斷線，電梯未召回；無終端電阻故總機無法得知。', 'Fire alarm · the RM closed 6–7 but the wire to the controller is broken and the car stays. The FACP does not know, the circuit has no EOL.')
        : arrived ? L('Báo cháy · thang đã về 1F, mở cửa và giữ mở, không nhận lệnh gọi.', '火警 · 電梯已抵 1F，保持開門，不接受呼叫。', 'Fire alarm · the car is at 1F with its doors held open and ignores calls.')
        : L('Báo cháy · 6–7 đóng, thang đang chạy thẳng về 1F (đang ở ' + floor + 'F).', '火警 · 6–7 閉合，電梯直駛 1F (目前 ' + floor + 'F)。', 'Fire alarm · 6–7 closed, the car is running straight to 1F (now at ' + floor + 'F).');
      if (!s.fireInput) text += L(' Tín hiệu cháy đã tắt: bấm Reset tại FACP.', ' 火警輸入已解除：請於總機復歸。', ' Fire input cleared: press Reset at the FACP.');
    } else {
      sysState = 'NORMAL';
      if (recall) { cls = 'trouble'; text = L('SAI: Đấu nhầm 5 (NC) · thang bị gọi về 1F ngay lúc bình thường.', '錯誤：誤接 5 (NC) · 平時電梯即被召回 1F。', 'WRONG: Miswired to 5 (NC) · the car is recalled to 1F in standby.'); }
      else text = L('Chờ · 6–7 hở, thang phục vụ bình thường, đang ở ' + floor + 'F.', '待機 · 6–7 開路，電梯正常服務，目前 ' + floor + 'F。', 'Standby · 6–7 open, normal elevator service, car at ' + floor + 'F.');
    }
    return {
      state: { latched: latched, relay: relay, closed: closed, recall: recall, arrived: arrived, floor: floor, target: target, cut: f === 'cut', next: next,
        relays: { RM: relay }, live: { ELEV: recall }, branches: { bus: bus, rm: bus, com: recall, no: recall },
        latch: { panelLatched: latched, recalled: !!s.recalled || arrived && latched } },
      sysState: sysState, bannerClass: cls, bannerText: text, loadActive: recall, relayEnergized: relay, eolText: L('Không dùng', '無需使用', 'None'), dcV: 0,
      parts: [part('RM 4090-9002', closed ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open'), relay ? 'ON' : 'OFF', relay ? 'live' : 'off'),
        part(L('Tủ thang máy', '電梯控制盤', 'Elevator controller'), recall ? L('Nhận tín hiệu 火警', '收到火警訊號', '火警 signal received') : L('Chạy thường', '一般運轉', 'Normal service'), recall ? 'RECALL' : 'OK', recall ? 'alarm' : 'ok'),
        part(L('Cabin', '車廂', 'Car'), floor + 'F' + (arrived ? L(' · cửa mở', ' · 開門', ' · doors open') : ''), next ? 'RUN' : 'STOP', next ? 'live' : 'off')],
      maths: [{ title: 'RM 6–7', formula: L('Tiếp điểm khô · không EOL', '乾接點 · 無終端電阻', 'Dry contact · no EOL'), note: L('Điện áp trên hai dây do tủ thang cấp', '兩線電壓由電梯盤供應', 'The elevator controller supplies the voltage on the two wires') }]
    };
  }

  FA.registerKitScene('elevator_fire', {
    modules: { RM: [-1.22, 2.05, 0.86] },
    titles: { ELEV: [tr('Tủ thang máy', '電梯控制盤', 'Elevator controller'), tr('Tiếp điểm khô', '乾接點', 'Dry contact')], DOM: ['Domino GD40', ''] },
    evaluate: evaluate,
    build: function (b, s, k) {
      b.domino(['LA+', 'LA-', 'LB+', 'LB-']);
      var c = b.body(0.62, 1.95, 0.80, 1.35, 0xaab4bc, { id: 'elev', name: L('Tủ thang máy', '電梯控制盤', 'Elevator controller'), title: L('Tủ thang máy 電梯控制盤', '電梯控制盤', 'Elevator controller 電梯控制盤') });
      b.face(c, [k.floor + 'F' + (k.next ? (k.target > k.floor ? ' ▲' : ' ▼') : '')], 0.42, 0.22, 0.08, 0.40, -0.02, { bg: '#0b1220', color: k.recall ? '#f87171' : '#86efac' });
      b.lamp(c, -0.02, 0.10, 0, 0x22c55e, !k.recall, 0.035); b.tag(c, L('Phục vụ', '服務', 'Service'), 0.20, 0.10, 0.04, 0.055);
      var red = b.lamp(c, -0.02, -0.06, 0, 0xef4444, k.recall, 0.035); if (k.recall) b.blink(red, 6);
      b.tag(c, '火警', 0.20, -0.06, 0.04, 0.055);
      b.board(c.cab, 0.08, 0.28, 0.50, 0.55, 9); b.rail(c.cab, 0.12, -0.30, 0.42); [0, 1, 2].forEach(function (i) { b.box(c.cab, [0.10, 0.18, 0.09], [0.0 + i * 0.12, -0.30, -0.05], 0x1f2937); });
      b.strip('ELEV', [['COM', 'COM'], ['火警', '火警']], 0.32, 1.62, { side: 'r', pitch: 0.16, labelH: 0.055 });
      if (k.cut) b.tag(b.g, L('✕ Đứt dây', '✕ 斷線', '✕ Broken wire'), -0.18, 1.25, 0.12, 0.07, { color: '#fecaca' });
      // Giếng thang 5 tầng, 1F là tầng lánh nạn.
      var x = 2.75, base = -0.08, H = 0.62, shaft = b.group(x, 0, 0);
      b.box(shaft, [1.22, H * 5 + 0.06, 0.04], [0, base + H * 2.5, -0.36], 0x374151, 0x111827);
      b.avoid(x, base + H * 2.5, 2.4, H * 5);
      for (var i = 0; i < 6; i++) b.box(shaft, [1.9, 0.035, 0.34], [0.28, base + H * i, -0.2], 0x9ca3af, 0x4b5563);
      for (i = 0; i < 5; i++) {
        var fire = i === 2 && s.fireInput;
        b.tag(shaft, (i + 1) + 'F' + (i === 0 ? L(' · Tầng lánh nạn', ' · 避難層', ' · Refuge floor') : ''), i === 0 ? 1.02 : 0.88, base + H * i + 0.50, 0.02, 0.07, { color: i === 0 ? '#86efac' : '#f8fafc' });
        if (fire) { b.flame(shaft, 0.98, base + H * i + 0.03, 0.0, 1.2); b.smoke(shaft, 0.98, base + H * i + 0.28, 0.02, 0, 2); }
      }
      [-0.56, 0.56].forEach(function (dx) { b.box(shaft, [0.03, H * 5, 0.05], [dx, base + H * 2.5, -0.32], 0xcbd5e1, false, { metal: 0.7 }); });
      var car = b.group(0, 0, -0.18, shaft);
      b.box(car, [0.78, 0.54, 0.02], [0, 0.29, -0.12], 0xe5e7eb, 0x475569); b.box(car, [0.80, 0.03, 0.26], [0, 0.56, 0], 0x94a3b8); b.box(car, [0.80, 0.03, 0.26], [0, 0.02, 0], 0x64748b);
      [-1, 1].forEach(function (sd) { b.box(car, [0.02, 0.54, 0.26], [sd * 0.39, 0.29, 0], 0x94a3b8); });
      var man = b.group(0, 0.04, 0, car); b.cylY(man, 0.055, 0.22, 0, 0.14, 0, 0x2563eb, { rough: 0.8 }); man.add(b.P.sphere(0.05, 0xf1c9a5)); man.children[1].position.y = 0.32;
      var doors = [-1, 1].map(function (sd) { return b.box(car, [0.37, 0.50, 0.015], [sd * 0.19, 0.29, 0.14], 0xc4cbd1, 0x475569, { metal: 0.6, rough: 0.3 }); });
      b.anim.lerps.push({ key: 'b7-car', target: k.floor, apply: function (v) { car.position.y = base + 0.02 + H * (v - 1); } });
      b.anim.lerps.push({ key: 'b7-door', target: k.arrived || !k.next && !k.recall ? 1 : 0, apply: function (v) { doors.forEach(function (d, i) { d.position.x = (i ? 1 : -1) * (0.19 + 0.19 * v); d.scale.x = 1 - 0.75 * v; }); } });
      b.anim.lerps.push({ key: 'b7-man', target: k.arrived ? 1 : 0, apply: function (v) { man.position.set(0.72 * v, 0.04, 0.24 * v); } });
      b.detail('shaft', shaft, L('Thang máy', '電梯', 'Elevator'), 3.6, 1.6);
      b.tag(b.g, k.closed ? L('6–7 đóng', '6–7 閉合', '6–7 closed') : L('6–7 hở', '6–7 開路', '6–7 open'), -1.22, 1.46, 0.12, 0.065, { color: k.closed ? '#fca5a5' : '#86efac' });
    }
  });
})(window);
