(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  function L(vi, zh, en) { var l = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; return l === 'zh' ? zh : (l === 'en' ? en : vi); }

  /* ------------------------------------------------------------------
   * Primitive helpers (Three.js r128 safe: Box/Cylinder/Sphere/Cone/Torus)
   * ------------------------------------------------------------------ */
  function addEdges(mesh, color) {
    var edges = new THREE.EdgesGeometry(mesh.geometry, 22);
    var line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: color || 0x0f172a }));
    mesh.add(line);
    return mesh;
  }
  function std(color, opts) {
    opts = opts || {};
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: opts.rough != null ? opts.rough : 0.45,
      metalness: opts.metal != null ? opts.metal : 0.1,
      emissive: opts.emissive != null ? opts.emissive : 0x000000,
      emissiveIntensity: opts.ei != null ? opts.ei : 0,
      transparent: !!opts.opacity,
      opacity: opts.opacity || 1
    });
  }
  function box(w, h, d, color, edgeColor, opts) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color, opts));
    return edgeColor === false ? m : addEdges(m, edgeColor);
  }
  function cyl(rt, rb, h, seg, color, opts) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), std(color, opts));
    return (opts && opts.noEdge) ? m : addEdges(m, 0x0f172a);
  }
  function sphere(r, color, glow) {
    return new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14),
      std(color, { emissive: glow ? color : 0x000000, ei: glow ? 1.3 : 0 }));
  }

  /* Text label sprite (always faces the camera) */
  function label(text, opts) {
    opts = opts || {};
    var fs = opts.fontSize || 34;
    var pad = 10;
    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    ctx.font = 'bold ' + fs + 'px sans-serif';
    var tw = Math.ceil(ctx.measureText(text).width);
    c.width = tw + pad * 2;
    c.height = fs + pad * 2;
    ctx = c.getContext('2d');
    ctx.fillStyle = opts.bg || 'rgba(15,23,42,0.88)';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = opts.border || 'rgba(245,158,11,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, c.width - 3, c.height - 3);
    ctx.font = 'bold ' + fs + 'px sans-serif';
    ctx.fillStyle = opts.color || '#f8fafc';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, pad, c.height / 2 + 1);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true }));
    var h = opts.h || 0.085;
    sp.scale.set(h * c.width / c.height, h, 1);
    sp.renderOrder = 5;
    return sp;
  }

  function screenTex(title, line1, line2, fg) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = fg; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = fg; ctx.font = 'bold 20px monospace'; ctx.fillText(title, 14, 34);
    ctx.fillStyle = '#f8fafc'; ctx.font = '15px sans-serif'; ctx.fillText(line1, 14, 70);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '14px monospace'; ctx.fillText(line2, 14, 102);
    return new THREE.CanvasTexture(c);
  }

  /* Brass screw terminal (clickable in wiring mode) */
  function screw(key, active) {
    var s = cyl(0.055, 0.055, 0.09, 14, active === false ? 0x334155 : 0xd97706,
      { metal: active === false ? 0.1 : 0.8, rough: 0.25 });
    s.rotation.x = Math.PI / 2;
    if (key) s.userData = { terminalKey: key };
    return s;
  }

  /* ------------------------------------------------------------------
   * Terminal endpoint classification / normalisation
   * ------------------------------------------------------------------ */
  var SOURCE_DEVS = { FACP: 1, EPS: 1, DB: 1, FA: 1, '4004R': 1 };
  var MODULE_RE = /^(IM|IO|RM|MM|ISO)(\d*)$/;

  function parseEndpoint(ep) {
    var idx = ep.indexOf(':');
    var dev = idx >= 0 ? ep.slice(0, idx) : ep;
    var pin = idx >= 0 ? ep.slice(idx + 1) : '';
    var mm = MODULE_RE.exec(dev);
    if (mm) {
      var num = parseInt(pin, 10);
      return { kind: 'module', dev: dev, type: mm[1], pinNum: isNaN(num) ? 1 : num, key: dev + ':' + (isNaN(num) ? 1 : num), raw: ep };
    }
    if (idx < 0 || SOURCE_DEVS[dev]) return { kind: 'source', dev: dev, key: ep, raw: ep };
    return { kind: 'field', dev: dev, key: ep, raw: ep };
  }

  /* Datasheet pin maps (4090-0001 / 0002 / 0003 / 0005 / 0007) */
  var PIN_DEFS = {
    IM: { count: 4, model: '4090-9001', pins: { 1: '+IDNET', 2: '-IDNET', 3: 'IN-', 4: 'IN+' } },
    // 8.1 MODULE RM (S4090-0002): 8 cọc, 1, 2, 8 để trống. Cùng vỏ và tấm gá mạ kẽm với 4090-9118.
    RM: { count: 8, model: '4090-9002', emptyBlocks: true, pins: { 1: null, 2: null, 3: '+IDNET', 4: '-IDNET', 5: 'N.C.', 6: 'COM', 7: 'N.O.', 8: null } },
    IO: { count: 8, model: '4090-9118', pins: { 1: 'MON+', 2: 'MON-', 3: '+IDNET', 4: '-IDNET', 5: 'N.C.', 6: 'COM', 7: 'N.O.', 8: null } },
    MM: { count: 8, model: '4090-9101', pins: { 1: '+24V', 2: '0V', 3: '+IDNET', 4: '-IDNET', 5: 'ZPWR+', 6: 'ZPWR-', 7: 'IDC+', 8: 'IDC-' } },
    ISO: { count: 8, model: '4090-9116', emptyBlocks: true, pins: { 1: null, 2: null, 3: '+IDNET A', 4: '-IDNET A', 5: null, 6: null, 7: '+IDNET B', 8: '-IDNET B' } },
    SRP: { count: 8, model: '4090-9005', pins: { 1: 'SOL+', 2: 'SOL-', 3: '+IDNET', 4: '-IDNET', 5: '24V+', 6: '24V-', 7: null, 8: null } }
  };

  /* ------------------------------------------------------------------
   * Module Simplex 4090, vẽ theo hình trong bảng dữ liệu:
   * 4090-9002 (S4090-0002), 4090-9118 (S4090-0007), 4090-9101 (S4090-0003), 4090-9116 (S4090-0005): cùng một vỏ,
   * hai tai mạ kẽm có lỗ khóa ở bốn góc, nhãn chân ở tai trên, thân đen có máng cọc hai bên, nhãn trắng và DIP 8 vị trí.
   * 4090-9001 (S4090-0001): khối đen 40 × 44 × 32 mm, tai treo ở trên, cọc thò ra hai bên.
   * ------------------------------------------------------------------ */
  var FACE_TEXT = {
    '4090-9002': ['RELAY MODULE', 'INST. INSTR. 574-184'], '4090-9118': ['30V 1mA MAX', 'RELAY MODULE', 'INST. INSTR. 574-874'],
    '4090-9101': ['INDOOR DRY APPLICATION', 'INITIATING MODULE', 'INST. INSTR. 574-183'], '4090-9116': ['ADDRESSABLE IDNET ISOLATOR', 'INST. INSTR. 574-872']
  };
  function drawn(w, h, k, paint, transparent) {
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    var x = c.getContext('2d'); x.scale(k, k); x.textBaseline = 'middle'; paint(x);
    var tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!transparent }));
  }
  function roundPath(x, l, t, w, h, r) {
    x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
  }
  function write(x, text, px, py, size, max, align) { x.font = '600 ' + size + 'px Arial, sans-serif'; x.textAlign = align || 'left'; x.fillText(text, px, py, max); }
  function dipSwitch(x, l, t, w, h) {
    x.lineWidth = 0.003; x.strokeRect(l, t, w, h);
    for (var i = 0; i < 8; i++) x.strokeRect(l + w * (0.07 + i * 0.112), t + h * 0.2, w * 0.06, h * 0.6);
  }
  // Tấm phẳng bo góc có lỗ, đùn dày d.
  function plate(w, h, r, d, holes) {
    var s = new THREE.Shape(), a = w / 2, b = h / 2;
    s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2);
    s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI);
    (holes || []).forEach(function (p) { s.holes.push(p); });
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
  }
  // Lỗ khóa chéo: đầu tròn lớn nối rãnh hẹp hướng về tâm module.
  function keyhole(x, y, dx, dy) {
    var len = Math.hypot(dx, dy), a = Math.atan2(dy, dx), R = 0.036, r = 0.018, spread = Math.asin(r / R), p = new THREE.Path();
    p.absarc(x, y, R, a + spread, a - spread + 2 * Math.PI, false);
    p.absarc(x + Math.cos(a) * len, y + Math.sin(a) * len, r, a - Math.PI / 2, a + Math.PI / 2, false);
    p.closePath(); return p;
  }
  // Cọc bắt vít mạ niken: tấm vuông và vít đầu chữ thập, bấm được khi đấu dây.
  function nickelTerminal(group, key, x, y, z, size) {
    mountedBox(group, [size, size, 0.02], [x, y, z - 0.012], 0xdfe3e4, 0x6b7378, { metal: 0.55, rough: 0.35 });
    var s = cyl(size * 0.36, size * 0.36, 0.03, 20, 0xc9ced1, { metal: 0.6, rough: 0.3 });
    s.rotation.x = Math.PI / 2; s.position.set(x, y, z); s.userData = { terminalKey: key }; group.add(s);
    [0, 1].forEach(function (i) {
      var slot = box(size * (i ? 0.08 : 0.46), 0.004, size * (i ? 0.46 : 0.08), 0x4b5358, false); slot.position.y = 0.0155; s.add(slot);
      slot.userData = { terminalKey: key };
    });
    return s;
  }

  function buildModule(dev, type, sim) {
    var def = PIN_DEFS[type] || PIN_DEFS.IO;
    return type === 'IM' ? buildMiniIAM(dev, def, sim) : buildFlangedIAM(dev, type, def, sim);
  }

  function pinTag(group, def, pin, x, y, z, h) {
    var fn = def.pins[pin], tag = label(pin + ' ' + (fn || '—'), { h: h, fontSize: 24,
      bg: fn ? undefined : 'rgba(51,65,85,0.85)', border: fn ? undefined : 'rgba(100,116,139,0.6)' });
    tag.position.set(x + (x < 0 ? -1 : 1) * tag.scale.x / 2, y, z); group.add(tag);
  }

  function buildFlangedIAM(dev, type, def, sim) {
    var outer = new THREE.Group(), group = new THREE.Group(), screws = [], isMM = type === 'MM';
    outer.name = 'Simplex ' + def.model; outer.add(group);
    // Hàng cọc của 4090-9101 giữ bước 0,136 như các bài đã dựng.
    if (isMM) group.scale.setScalar(0.786);
    var zinc = { metal: 0.5, rough: 0.42 }, i, pin;
    mountedBox(group, [0.86, 0.80, 0.24], [0, 0, 0.055], 0xa3acb3, 0x5b666e, zinc);
    [-1, 1].forEach(function (side) {
      var hs = [];
      [-1, 1].forEach(function (e) {
        hs.push(keyhole(e * 0.40, side * 0.020, e * 0.085, -side * 0.045));
        var eye = new THREE.Path(); eye.absarc(e * 0.235, -side * 0.028, 0.013, 0, 2 * Math.PI, true); hs.push(eye);
      });
      var flange = new THREE.Mesh(plate(1.12, 0.155, 0.045, 0.026, hs), std(0xc3cad0, zinc));
      flange.position.set(0, side * 0.462, 0.182); addEdges(flange, 0x6b7780); group.add(flange);
      mountedBox(group, [0.86, 0.07, 0.03], [0, side * 0.415, 0.166], 0xb4bdc4, 0x5b666e, zinc);
      [-1, 1].forEach(function (e) {
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.006, 8, 20), std(0xd6dce0, zinc)); ring.position.set(e * 0.235, side * 0.434, 0.209); group.add(ring);
      });
      mountedBox(group, [0.035, 0.56, 0.05], [side * 0.425, 0, 0.185], 0xb4bdc4, 0x5b666e, zinc);
    });
    var shell = new THREE.Mesh(plate(0.77, 0.80, 0.03, 0.15), std(0x16191c, { rough: 0.6 })); shell.position.z = 0.155; addEdges(shell, 0x343b42); group.add(shell);
    var on = sim.idnetV > 0;
    var face = drawn(0.77, 0.80, 620, function (x) {
      x.fillStyle = '#171a1d'; x.fillRect(0, 0, 0.77, 0.80); x.strokeStyle = '#5b636a'; x.lineWidth = 0.003;
      [0.012, 0.594].forEach(function (l) { roundPath(x, l, 0.02, 0.164, 0.76, 0.02); x.stroke(); });
      x.strokeRect(0.24, 0.065, 0.29, 0.045); x.beginPath(); x.moveTo(0.185, 0.045); x.lineTo(0.585, 0.045); x.stroke();
      for (var p = 1; p <= 8; p++) {
        var left = p <= 4, cy = 0.40 - 0.261 + ((p - 1) % 4) * 0.173, nx = left ? 0.020 : 0.722;
        x.strokeStyle = '#8b949b'; x.strokeRect(nx, cy - 0.024, 0.028, 0.048); x.fillStyle = '#eef1f2'; write(x, String(p), nx + 0.014, cy + 0.002, 0.034, 0.03, 'center');
        if (!def.pins[p]) {
          var ex = left ? 0.093 : 0.677; x.fillStyle = '#0a0c0d'; x.fillRect(ex - 0.028, cy - 0.066, 0.056, 0.132); x.strokeStyle = '#5b636a'; x.strokeRect(ex - 0.028, cy - 0.066, 0.056, 0.132);
          // 4090-9118 và 4090-9116 có chấm tròn ở ô không có cọc; 4090-9002 để ô trống.
          if (type !== 'RM') { x.beginPath(); x.arc(ex, cy, 0.012, 0, 7); x.stroke(); }
        }
      }
      x.fillStyle = '#f4f5f2'; roundPath(x, 0.195, 0.405, 0.38, 0.40, 0.022); x.fill(); x.fillStyle = '#15181a'; x.strokeStyle = '#15181a';
      write(x, 'SIMPLEX TIME RECORDER CO.', 0.206, 0.446, 0.027, 0.355); write(x, def.model, 0.206, 0.492, 0.050, 0.25);
      FACE_TEXT[def.model].forEach(function (t, n) { write(x, t, 0.206, 0.538 + n * 0.031, 0.026, n || t.length < 13 ? 0.30 : 0.25); });
      write(x, 'DATE CODE:', 0.206, 0.640, 0.025, 0.2); write(x, 'LSB', 0.206, 0.687, 0.023, 0.05);
      x.beginPath(); x.moveTo(0.248, 0.687); x.lineTo(0.275, 0.687); x.stroke(); dipSwitch(x, 0.285, 0.664, 0.225, 0.046);
      write(x, 'M', 0.206, 0.748, 0.052, 0.05); write(x, '_ _  -  _ _', 0.285, 0.745, 0.034, 0.24);
      x.beginPath(); x.arc(0.520, 0.500, 0.030, 0, 7); x.stroke();
    });
    face.position.z = 0.3065; group.add(face);
    var led = cyl(0.027, 0.027, 0.008, 22, on ? 0xf43f35 : 0xe4e2dc, { noEdge: true, emissive: on ? 0xf43f35 : 0, ei: on ? 0.9 : 0 });
    led.rotation.x = Math.PI / 2; led.position.set(0.135, -0.100, 0.309); group.add(led);
    // Nhãn chân trên tai trên, chữ đúng như bản in.
    var legend = drawn(0.36, 0.125, 760, function (x) {
      x.fillStyle = '#f4f5f2'; roundPath(x, 0.002, 0.002, 0.356, 0.121, 0.022); x.fill(); x.strokeStyle = '#6b7780'; x.lineWidth = 0.003; x.stroke(); x.fillStyle = '#15181a'; x.strokeStyle = '#15181a'; x.lineWidth = 0.0016;
      for (var r = 0; r < 4; r++) {
        var y = 0.014 + r * 0.0245; x.strokeRect(0.040, y, 0.140, 0.0245); x.strokeRect(0.180, y, 0.140, 0.0245);
        write(x, String(r + 1), 0.026, y + 0.0135, 0.021, 0.02, 'center'); write(x, String(r + 5), 0.334, y + 0.0135, 0.021, 0.02, 'center');
        write(x, legendText(def.pins[r + 1]), 0.110, y + 0.0135, 0.021, 0.132, 'center'); write(x, legendText(def.pins[r + 5]), 0.250, y + 0.0135, 0.021, 0.132, 'center');
      }
    }, true);
    legend.position.set(0, 0.468, 0.2095); group.add(legend);

    var flatBoard = !!(sim.dampers || sim.pumpRoom || sim.fans || sim.alarmValve || sim.doorHolder || sim.kit);
    for (pin = 1; pin <= 8; pin++) {
      var side = pin <= 4 ? -1 : 1, y = 0.261 - ((pin - 1) % 4) * 0.173;
      if (def.pins[pin]) screws.push({ key: dev + ':' + pin, mesh: nickelTerminal(group, dev + ':' + pin, side * 0.292, y, 0.341, 0.118) });
      if (def.pins[pin] || !sim.kit) pinTag(group, def, pin, side * (sim.kit ? 0.40 : 0.36), y + (flatBoard ? 0.062 : 0), 0.358, isMM ? 0.058 : flatBoard ? 0.061 : 0.045);
    }
    if (isMM) {
      var zone = label(sim.kit ? dev + ' · ' + def.model : '4090-9101 · MM Class B', { h: sim.kit ? 0.12 : 0.072 }); zone.position.set(0, sim.kit ? 0.62 : -0.47, 0.26); group.add(zone);
    } else if (flatBoard || def.emptyBlocks) {
      var title = label((sim.pumpRoom ? dev.replace(/(\d)$/, ' #$1') : sim.fans || sim.doorHolder || sim.kit || def.emptyBlocks ? dev : 'IO') + ' · ' + def.model, { h: 0.12 });
      title.position.set(0, 0.62, 0.22); group.add(title);
    }
    return { group: outer, screws: screws, height: isMM ? 0.86 : 1.08 };
  }
  function legendText(fn) { return fn ? fn.replace('ZPWR', 'ZONE PWR').replace('-', '−').replace('+', '+') : '−'; }

  function buildMiniIAM(dev, def, sim) {
    var g = new THREE.Group(), screws = [], black = { rough: 0.6 };
    g.name = 'Simplex 4090-9001';
    var back = new THREE.Mesh(plate(0.60, 0.68, 0.05, 0.17), std(0x1a1d20, black)); back.position.z = -0.06; addEdges(back, 0x3a4147); g.add(back);
    var front = new THREE.Mesh(plate(0.42, 0.64, 0.05, 0.15), std(0x16191c, black)); front.position.z = 0.11; addEdges(front, 0x3a4147); g.add(front);
    // Tai treo có lỗ vít ở cạnh trên.
    var hole = new THREE.Path(); hole.absarc(0, 0.012, 0.024, 0, 2 * Math.PI, true);
    var ear = new THREE.Mesh(plate(0.20, 0.12, 0.03, 0.03, [hole]), std(0x1a1d20, black)); ear.position.set(0, 0.385, -0.02); addEdges(ear, 0x3a4147); g.add(ear);
    var on = sim.idnetV > 0;
    var face = drawn(0.34, 0.60, 700, function (x) {
      x.fillStyle = '#f4f5f2'; roundPath(x, 0, 0, 0.34, 0.60, 0.03); x.fill(); x.fillStyle = '#15181a'; x.strokeStyle = '#15181a'; x.lineWidth = 0.0025;
      write(x, 'Simplex', 0.035, 0.050, 0.070, 0.27); write(x, 'SIMPLEX TIME RECORDER CO.', 0.018, 0.108, 0.026, 0.30);
      write(x, '4090-9001', 0.018, 0.156, 0.044, 0.21); write(x, 'SUPERVISED IAM', 0.018, 0.202, 0.027, 0.21); write(x, 'INST. INSTR. 574-331', 0.018, 0.238, 0.026, 0.24); write(x, 'DATE CODE:', 0.018, 0.274, 0.026, 0.2);
      x.beginPath(); x.arc(0.285, 0.178, 0.030, 0, 7); x.stroke();
      [['2', '−IDNET', 'IN+', '4'], ['1', '+IDNET', 'IN−', '3']].forEach(function (r, i) {
        var y = 0.318 + i * 0.045; x.strokeRect(0.018, y, 0.038, 0.045); x.strokeRect(0.056, y, 0.130, 0.045); x.strokeRect(0.186, y, 0.098, 0.045); x.strokeRect(0.284, y, 0.038, 0.045);
        write(x, r[0], 0.037, y + 0.024, 0.032, 0.03, 'center'); write(x, r[1], 0.121, y + 0.024, 0.031, 0.12, 'center'); write(x, r[2], 0.235, y + 0.024, 0.031, 0.09, 'center'); write(x, r[3], 0.303, y + 0.024, 0.032, 0.03, 'center');
      });
      write(x, 'M', 0.018, 0.452, 0.046, 0.05); write(x, '_ _  -  _ _', 0.085, 0.450, 0.034, 0.22); write(x, '1', 0.030, 0.532, 0.04, 0.03); dipSwitch(x, 0.065, 0.500, 0.245, 0.062);
    }, true);
    face.position.z = 0.2615; g.add(face);
    var led = cyl(0.026, 0.026, 0.008, 22, on ? 0xf43f35 : 0xe4e2dc, { noEdge: true, emissive: on ? 0xf43f35 : 0, ei: on ? 0.9 : 0 });
    led.rotation.x = Math.PI / 2; led.position.set(0.115, 0.122, 0.264); g.add(led);
    // Bảng chân in trên nhãn: 2 và 4 ở hàng trên, 1 và 3 ở hàng dưới.
    for (var p = 1; p <= 4; p++) {
      var side = p <= 2 ? -1 : 1, y = p % 2 ? -0.16 : 0.16;
      mountedBox(g, [0.17, 0.20, 0.17], [side * 0.31, y, 0.02], 0x202428, 0x3a4147, black);
      screws.push({ key: dev + ':' + p, mesh: nickelTerminal(g, dev + ':' + p, side * 0.29, y, 0.12, 0.13) });
      pinTag(g, def, p, side * 0.36, y + 0.085, 0.16, 0.07);
    }
    var title = label(dev + ' · ' + def.model, { h: 0.085, color: '#fbbf24' }); title.position.set(0, -0.49, 0.1); g.add(title);
    return { group: g, screws: screws, height: 0.8 };
  }

  /* 4090-9117 (S4090-0006): bo mạch hở trên tấm gá mạ kẽm. Trái: 24VA+, 24VA−, IDNet+, IDNet−; phải: 24VB+, 24VB−;
   * DIP và bảng ADDRESS CODE ở cạnh dưới. */
  function buildPowerIsolator(dev, lit, fault) {
    var g = new THREE.Group(), screws = [], zinc = { metal: 0.5, rough: 0.42 };
    g.name = 'Simplex 4090-9117';
    mountedBox(g, [0.86, 0.86, 0.03], [0, 0, 0.16], 0xb4bdc4, 0x5b666e, zinc);
    [-1, 1].forEach(function (side) {
      var hs = [-1, 1].map(function (e) { return keyhole(e * 0.40, side * 0.020, e * 0.085, -side * 0.045); });
      var flange = new THREE.Mesh(plate(1.12, 0.17, 0.045, 0.026, hs), std(0xc3cad0, zinc)); flange.position.set(0, side * 0.485, 0.172); addEdges(flange, 0x6b7780); g.add(flange);
    });
    var face = drawn(0.80, 0.86, 520, function (x) {
      x.fillStyle = '#a9b0ae'; x.fillRect(0, 0, 0.80, 0.86); x.strokeStyle = '#3f4649'; x.lineWidth = 0.004; x.strokeRect(0.002, 0.002, 0.796, 0.856);
      x.fillStyle = '#1b1f22'; [[0.26, 0.03, 0.035, 0.11], [0.33, 0.03, 0.035, 0.11], [0.40, 0.03, 0.035, 0.11], [0.47, 0.03, 0.035, 0.11], [0.31, 0.17, 0.035, 0.13], [0.43, 0.17, 0.035, 0.13], [0.33, 0.56, 0.065, 0.16], [0.55, 0.46, 0.035, 0.12], [0.65, 0.42, 0.06, 0.08], [0.65, 0.53, 0.06, 0.08], [0.65, 0.64, 0.06, 0.08], [0.57, 0.72, 0.06, 0.08]].forEach(function (r) { x.fillRect(r[0], r[1], r[2], r[3]); });
      [[0.07, 0.04], [0.15, 0.04], [0.60, 0.04], [0.68, 0.04], [0.29, 0.45], [0.39, 0.48], [0.29, 0.37], [0.37, 0.37]].forEach(function (r) { x.strokeRect(r[0], r[1], 0.045, 0.018); });
      x.fillStyle = '#15181a'; write(x, 'ADDRESSABLE PWR ISOLATOR', 0.50, 0.835, 0.022, 0.27);
      dipSwitch(x, 0.27, 0.755, 0.22, 0.06);
      [0.725].forEach(function (cx) { [0.07, 0.80].forEach(function (cy) { x.beginPath(); x.arc(cx + 0.02, cy, 0.022, 0, 7); x.fillStyle = '#e5e7eb'; x.fill(); x.stroke(); }); });
    });
    face.position.z = 0.205; g.add(face);
    mountedBox(g, [0.80, 0.86, 0.02], [0, 0, 0.19], 0x6f7775, 0x3f4649);
    var code = drawn(0.34, 0.15, 700, function (x) { x.fillStyle = '#f4f5f2'; x.fillRect(0, 0, 0.34, 0.15); x.strokeStyle = '#3f4649'; x.lineWidth = 0.004; x.strokeRect(0.01, 0.01, 0.32, 0.13); x.fillStyle = '#15181a'; write(x, '1 2 3 4 5 6 7 8', 0.17, 0.034, 0.030, 0.27, 'center'); dipSwitch(x, 0.05, 0.056, 0.24, 0.034); write(x, 'ADDRESS CODE', 0.17, 0.118, 0.034, 0.29, 'center'); });
    code.position.set(0, -0.485, 0.202); g.add(code);
    var led = sphere(0.02, fault ? 0xfacc15 : lit ? 0x22c55e : 0x4b5563, lit || fault); led.position.set(0.07, -0.07, 0.215); g.add(led);
    [['24VA+', -1, 0.225], ['24VA-', -1, 0.095], ['IDNet+', -1, -0.135], ['IDNet-', -1, -0.265], ['24VB+', 1, 0.225], ['24VB-', 1, 0.095]].forEach(function (t) {
      var x = t[1] * 0.29;
      mountedBox(g, [0.19, 0.125, 0.06], [x, t[2], 0.235], 0x111518, 0x3f4649);
      screws.push({ key: dev + ':' + t[0], mesh: nickelTerminal(g, dev + ':' + t[0], x, t[2], 0.285, 0.105) });
      var tag = label(t[0].replace('-', '−'), { h: 0.075, fontSize: 24 }); tag.position.set(t[1] * (0.42 + tag.scale.x / 2), t[2] + 0.062, 0.30); g.add(tag);
    });
    var title = label('4090-9117', { h: 0.12 }); title.position.set(0, 0.65, 0.22); g.add(title);
    return { group: g, screws: screws };
  }

  function buildStrip(endpoints, side, titleText) {
    var g = new THREE.Group();
    var screws = [];
    var capacity = root.FAWired.PBL_DOMINO.poles;
    var scale = 2.25;
    for (var offset = 0; offset < endpoints.length; offset += capacity) {
      var pins = endpoints.slice(offset, offset + capacity);
      var strip = buildDomino(pins, false);
      var bank = offset / capacity;
      strip.group.scale.setScalar(scale);
      strip.group.position.set(bank * 0.55, 0.85, 0);
      g.add(strip.group);
      pins.forEach(function (ep, row) {
        var pin = strip.poles[row][side < 0 ? 1 : 0];
        screws.push({ mesh: pin, key: ep.key });
        var tag = label(ep.raw.replace(':', ' '), { h: 0.06, fontSize: 30 });
        tag.position.set(strip.group.position.x + side * (0.16 + tag.scale.x / 2),
          strip.group.position.y + pin.position.y * scale, 0.1);
        g.add(tag);
      });
    }
    var title = label(titleText + ' · ' + root.FAWired.PBL_DOMINO.model, { h: 0.065 });
    title.position.set(0, 1.68, 0.08);
    g.add(title);
    return { group: g, screws: screws };
  }

  /* ------------------------------------------------------------------
   * Source-side hardware
   * ------------------------------------------------------------------ */
  function mountedBox(parent, size, position, color, edge, finish) {
    var mesh = box(size[0], size[1], size[2], color, edge, finish);
    mesh.position.set(position[0], position[1], position[2]);
    parent.add(mesh);
    return mesh;
  }

  function buildDomino(poleDefs, lifted) {
    var domino = root.FAWired.PBL_DOMINO;
    var mm = 1 / 250;
    var block = new THREE.Group();
    block.name = domino.model;
    function part(parent, w, h, d, color, x, y, z) {
      return mountedBox(parent, [w, h, d], [x, y, z], color, 0x475569);
    }
    var blockWidth = domino.width * mm;
    var blockLength = domino.length * mm;
    var step = domino.pitch * mm;
    // GD40-25A-12P, catalogue 3-37: open-sided bays on both sides of the center web.
    var resin = 0x181d22;
    var baseThickness = 4 * mm;
    var bodyHeight = domino.height * mm;
    var mountingHole = 5 * mm;
    var bayLength = domino.poles * step;
    var endLength = (blockLength - bayLength) / 2;
    var centerWidth = 4 * mm;
    var floor = -bodyHeight / 2;
    var top = bodyHeight / 2;
    var clampHeight = floor + baseThickness + 0.012;
    var screwTop = clampHeight + 0.016;

    part(block, blockWidth, bayLength, baseThickness, resin, 0, 0, floor + baseThickness / 2);
    part(block, centerWidth, bayLength, bodyHeight - baseThickness, resin, 0, 0, baseThickness / 2);
    [-1, 1].forEach(function (end) {
      var endY = end * (bayLength + endLength) / 2;
      var holeY = end * domino.mounting * mm / 2;
      var endShape = new THREE.Shape();
      endShape.moveTo(-blockWidth / 2, endY - endLength / 2);
      endShape.lineTo(blockWidth / 2, endY - endLength / 2);
      endShape.lineTo(blockWidth / 2, endY + endLength / 2);
      endShape.lineTo(-blockWidth / 2, endY + endLength / 2);
      endShape.closePath();
      var hole = new THREE.Path();
      hole.absarc(0, holeY, mountingHole / 2, 0, Math.PI * 2, true);
      endShape.holes.push(hole);
      var boss = new THREE.Mesh(new THREE.ExtrudeGeometry(endShape, {
        depth: bodyHeight, bevelEnabled: false, curveSegments: 14
      }), std(resin));
      boss.position.z = floor;
      block.add(boss);
      [-1, 1].forEach(function (side) {
        part(block, 0.024, 0.012, 0.003, 0x0b0e12, side * 0.037, endY, top + 0.0015);
      });
    });
    for (var divider = 1; divider < domino.poles; divider++) {
      var dividerY = bayLength / 2 - divider * step;
      part(block, blockWidth - 0.004, 2 * mm, bodyHeight - baseThickness, resin, 0, dividerY, baseThickness / 2);
    }

    var clearGuard = new THREE.Group();
    clearGuard.name = 'domino-clear-cover';
    clearGuard.position.set(lifted ? 0.23 : 0, 0, top + 0.003);
    block.add(clearGuard);
    var clearWidth = blockWidth + 0.005;
    var clearLength = blockLength - 0.004;
    function coverPanel(size, offset, opacity) {
      var panel = mountedBox(clearGuard, size, offset, 0xe0f2ff, false, { opacity: opacity, rough: 0.18 });
      panel.material.depthWrite = false;
      panel.raycast = function () {};
    }
    coverPanel([clearWidth, clearLength, 0.006], [0, 0, 0.006], 0.12);
    [-1, 1].forEach(function (side) {
      coverPanel([0.005, clearLength, 0.015], [side * clearWidth / 2, 0, 0], 0.42);
      coverPanel([clearWidth, 0.005, 0.015], [0, side * clearLength / 2, 0], 0.42);
      coverPanel([0.029, 0.022, 0.011], [0, side * 0.302, 0.003], 0.38);
    });

    var poles = [];
    for (var row = 0; row < domino.poles; row++) {
      var py = ((domino.poles - 1) / 2 - row) * step;
      var pin = poleDefs[row];
      var terminalKey = pin ? pin.key : null;
      var contacts = [];
      [-1, 1].forEach(function (side) {
        var terminalX = side * 0.035;
        part(block, blockWidth / 2 - centerWidth / 2 - 0.002, 0.031, 0.009,
          0xb8954f, terminalX, py, clampHeight - 0.007);
        var terminal = cyl(0.016, 0.016, 0.010, 20, 0xc7a45a, { metal: 0.65, rough: 0.35 });
        terminal.rotation.x = Math.PI / 2;
        terminal.name = 'domino-screw';
        terminal.userData.terminalKey = terminalKey;
        terminal.position.set(terminalX, py, screwTop - 0.005);
        block.add(terminal);
        part(block, 0.020, 0.003, 0.001, 0x4b4030, terminalX, py, screwTop);
        part(block, 0.003, 0.020, 0.001, 0x4b4030, terminalX, py, screwTop + 0.0003);
        contacts.push(terminal);
      });
      poles.push(contacts);
      if (pin && pin.label) {
        var pinTag = label(pin.label, { h: 0.032, fontSize: 23 });
        pinTag.position.set(0.11, py, top + 0.008);
        block.add(pinTag);
      }
    }
    return { group: block, poles: poles, width: blockWidth, pitch: step, top: top, clampHeight: clampHeight, cover: clearGuard };
  }

  function buildResistor(ohms, length, radius) {
    var part = new THREE.Group();
    part.name = 'EOL ' + ohms;
    var body = cyl(radius, radius, length, 18, 0xc5a878);
    body.rotation.z = Math.PI / 2;
    part.add(body);
    var bands = { 3300: [0xea641b, 0xea641b, 0xbc3025], 6800: [0x305ab0, 0x82878a, 0xbc3025],
      10000: [0x815136, 0x252526, 0xea641b] };
    (bands[ohms] || []).forEach(function (color, i) {
      var band = cyl(radius * 1.03, radius * 1.03, length * 0.09, 18, color);
      band.rotation.z = Math.PI / 2;
      band.position.x = length * (i * 0.21 - 0.29);
      part.add(band);
    });
    return part;
  }

  function build4100ES(sim, open, endpoints) {
    var group = new THREE.Group();
    var screws = [], cableEntries = [];
    var m = mountedBox;
    var dark = 0x282e36, edge = 0x0f1720;
    m(group, [1.18, 2.76, 0.035], [0, 1.38, -0.27], dark, edge);
    [-1, 1].forEach(function (side) {
      m(group, [0.04, 2.76, 0.55], [side * 0.57, 1.38, 0], dark, edge);
      m(group, [1.18, 0.045, 0.55], [0, side < 0 ? 0.022 : 2.738, 0], dark, edge);
    });
    [0.39, 1.09, 1.78].forEach(function (y) {
      m(group, [1.09, 0.06, 0.46], [0, y, 0], dark, edge);
    });

    for (var bay = 0; bay < 3; bay++) {
      var base = 0.41 + bay * 0.695;
      for (var slot = 0; slot < 5; slot++) {
        var x = -0.42 + slot * 0.17;
        m(group, [0.142, 0.47, 0.11], [x, base + 0.31, -0.12], slot % 2 ? 0x46515c : 0x33404a, edge);
        m(group, [0.018, 0.3, 0.024], [x - 0.045, base + 0.31, -0.053], 0x9ba8b4, false);
      }
    }
    [-0.25, 0.25].forEach(function (x) {
      m(group, [0.42, 0.24, 0.37], [x, 0.17, -0.02], 0x252d36, edge);
      m(group, [0.08, 0.03, 0.09], [x, 0.3, 0.09], 0xb99350, false);
    });

    var door = new THREE.Group();
    door.position.set(-0.59, 0, 0.275);
    door.rotation.y = open ? -1.95 : 0;
    group.add(door);
    var toggle = open == null ? null : 'toggle:facpOpen';
    door.userData.clickAction = toggle;
    [0.07, 0.43, 2.69].forEach(function (y) {
      m(door, [1.19, y === 0.07 ? 0.14 : 0.12, 0.055], [0.59, y, 0], dark, edge);
    });
    [0.06, 1.12].forEach(function (x) {
      m(door, [0.12, 2.73, 0.06], [x, 1.37, 0], dark, edge);
    });
    m(door, [0.97, 2.14, 0.018], [0.59, 1.58, 0.012], 0x101922, false, { opacity: 0.38 });
    m(door, [0.11, 0.19, 0.035], [1.10, 1.3, 0.043], 0x48545f, edge);
    var lock = cyl(0.028, 0.028, 0.029, 16, 0xa7b0be, { metal: 0.7 });
    lock.rotation.x = Math.PI / 2;
    lock.position.set(1.1, 1.31, 0.07);
    door.add(lock);

    m(group, [0.94, 0.48, 0.09], [0, 2.38, 0.13], 0x101820, edge);
    var fg = sim.sysState === 'ALARM' ? '#ef4444' : sim.sysState === 'NORMAL' ? '#6ee7b7' : '#facc15';
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3),
      new THREE.MeshBasicMaterial({ map: screenTex('SIMPLEX 4100ES', sim.sysState, sim.screenLine || 'IDNet ' + sim.idnetV + 'V', fg) }));
    screen.position.set(-0.10, 2.39, 0.18);
    group.add(screen);
    [0xef4444, 0xf59e0b, 0xeab308, 0x22c55e].forEach(function (color, i) {
      var led = sphere(0.018, i === 3 || (i === 0 && sim.sysState === 'ALARM') ? color : 0x475569);
      led.position.set(0.25, 2.50 - i * 0.073, 0.185);
      group.add(led);
      m(group, [0.092, 0.031, 0.012], [0.35, 2.50 - i * 0.073, 0.182], 0xa7b0bd, false);
    });

    (endpoints || []).forEach(function (ep, index) {
      var isSignal = /IDNet/i.test(ep.key);
      var columns = endpoints.length > 6 ? 3 : 2;
      var x = columns === 3 ? -0.32 + (index % 3) * 0.32 : -0.02 + (index % 2) * 0.36;
      var y = 2.0 - Math.floor(index / columns) * 0.20;
      var pinText = ep.key.split(':')[1];
      var paired = pinText.indexOf('±') >= 0;
      m(group, [0.25, 0.15, 0.10], [x, y, 0.064], isSignal ? 0x17604d : 0x374454, edge);
      [-1, 1].slice(paired ? 0 : 1).forEach(function (side) {
        var pin = screw(ep.key, true);
        pin.position.set(x + (paired ? side * 0.045 : 0), y - 0.025, 0.125);
        pin.scale.setScalar(0.66);
        group.add(pin);
        if (!paired || side === -1) screws.push({ key: ep.key, mesh: pin });
      });
      if (open) {
        var tag = label(pinText.replace('IDNet ', ''), { h: 0.055, fontSize: 27 });
        tag.position.set(x, y + 0.054, 0.19);
        group.add(tag);
      }
      var gland = cyl(0.037, 0.037, 0.025, 20, 0x18222d);
      gland.rotation.z = Math.PI / 2;
      var benchGland = !!(sim.dampers || sim.alarmValve || sim.doorHolder || sim.kit);
      gland.position.set(0.59, 1.77 - index * (benchGland ? 0.094 : endpoints.length > 8 ? 0.11 : 0.15), benchGland ? 0.125 : -0.04);
      group.add(gland);
      cableEntries.push({ key: ep.key, mesh: gland });
    });
    if (open) {
      ['CPU / ES-PS', 'PDI', 'PDI', L('Ắc quy dự phòng', '備用電池', 'Standby batteries')].forEach(function (name, i) {
        var tag = label(name, { h: 0.065 });
        tag.position.set(-0.29, [2.055, 1.31, 0.61, 0.19][i], 0.23);
        group.add(tag);
      });
    }
    return { group: group, screws: screws, cableEntries: cableEntries };
  }

  // open: null = tủ kiểu cũ có cọc ngoài mặt (các bài đã dựng); true/false = cọc nằm trong tủ, cả mặt trước là cửa.
  function buildEPS(dcV, endpoints, screws, open) {
    var g = new THREE.Group();
    if (open != null) return buildEPSCabinet(g, dcV, endpoints || [], screws, open);
    var cab = box(1.2, 0.8, 0.4, 0xd1d5db, 0x475569);
    cab.position.y = 0.4;
    g.add(cab);
    var plate = label('POWER SUPPLY 24VDC', { h: 0.08, bg: 'rgba(30,41,59,0.95)', color: '#e2e8f0' });
    plate.position.set(0, 0.68, 0.22);
    g.add(plate);
    var win = box(0.3, 0.3, 0.02, 0x0ea5e9, false, { opacity: 0.5 });
    win.position.set(0.35, 0.38, 0.21);
    g.add(win);
    var l = sphere(0.04, dcV > 0 ? 0x22c55e : 0x334155, dcV > 0);
    l.position.set(-0.4, 0.4, 0.22);
    g.add(l);
    (endpoints || []).forEach(function (ep, i) {
      var pin = screw(ep.key, true);
      var x = (i - (endpoints.length - 1) / 2) * Math.min(0.23, 1 / endpoints.length);
      pin.position.set(x, 0.18, 0.23);
      var tag = label(ep.key.split(':')[1], { h: 0.058 });
      tag.position.set(x, 0.26, 0.24);
      g.add(tag);
      g.add(pin);
      screws.push({ key: ep.key, mesh: pin });
    });
    return g;
  }

  function buildEPSCabinet(g, dcV, endpoints, screws, open) {
    var grey = 0xd1d5db, edge = 0x475569;
    mountedBox(g, [1.2, 0.8, 0.03], [0, 0.4, -0.20], 0xe5e7eb, edge);
    [-1, 1].forEach(function (sd) { mountedBox(g, [0.03, 0.8, 0.40], [sd * 0.585, 0.4, 0], grey, edge); mountedBox(g, [1.2, 0.03, 0.40], [0, 0.4 + sd * 0.385, 0], grey, edge); });
    mountedBox(g, [0.50, 0.38, 0.12], [-0.27, 0.53, -0.12], 0x9ca3af, edge, { metal: 0.6 });
    for (var i = 0; i < 6; i++) mountedBox(g, [0.40, 0.012, 0.004], [-0.27, 0.40 + i * 0.05, -0.058], 0x4b5563, false);
    [0.16, 0.42].forEach(function (x) { mountedBox(g, [0.23, 0.26, 0.16], [x, 0.58, -0.10], 0x1f2937, 0x0f172a); });
    mountedBox(g, [0.96, 0.15, 0.05], [0, 0.16, 0.02], 0x14191f, edge);
    endpoints.forEach(function (ep, i) {
      var pin = screw(ep.key, true), x = (i - (endpoints.length - 1) / 2) * Math.min(0.30, 1 / endpoints.length);
      pin.position.set(x, 0.16, 0.06); pin.scale.setScalar(0.8); g.add(pin); screws.push({ key: ep.key, mesh: pin });
      if (open) { var tag = label(ep.key.split(':')[1], { h: 0.09 }); tag.position.set(x, 0.29, 0.10); g.add(tag); }
    });
    var door = new THREE.Group(); door.position.set(-0.6, 0.4, 0.215); door.rotation.y = open ? -1.92 : 0; door.userData.clickAction = 'toggle:coversOpen'; g.add(door);
    mountedBox(door, [1.2, 0.8, 0.025], [0.6, 0, 0], grey, edge); mountedBox(door, [0.03, 0.18, 0.03], [1.14, 0, 0.02], 0x2b3138, 0x0f172a);
    if (!open) { var plate = label('EPS 24 VDC', { h: 0.13, bg: 'rgba(30,41,59,0.95)', color: '#e2e8f0' }); plate.position.set(0.6, 0.24, 0.05); door.add(plate); }
    var l = sphere(0.04, dcV > 0 ? 0x22c55e : 0x334155, dcV > 0); l.position.set(0.28, -0.05, 0.03); door.add(l);
    mountedBox(door, [0.34, 0.20, 0.012], [0.68, -0.08, 0.016], 0x0ea5e9, 0x0f172a, { opacity: 0.6 });
    return g;
  }

  function buildDB(acOn) {
    var g = new THREE.Group();
    var cab = box(1.0, 1.2, 0.3, 0x94a3b8, 0x334155);
    cab.position.y = 0.6;
    g.add(cab);
    for (var i = 0; i < 4; i++) {
      var br = box(0.14, 0.26, 0.08, i === 0 && !acOn ? 0xef4444 : 0x1e293b);
      br.position.set(-0.3 + i * 0.2, 0.7, 0.18);
      g.add(br);
    }
    var t = label('AC 220V · EM 5.5mm²', { h: 0.08 });
    t.position.set(0, 1.32, 0);
    g.add(t);
    return g;
  }

  /* ------------------------------------------------------------------
   * Field equipment — dedicated model per lesson sceneType
   * anim = { spinners:[{obj,axis,speed}], blinkers:[{mat,hi,lo,freq}],
   *          lerps:[{key,target,apply(v)}], pulses:[{mat,base,amp}] }
   * ------------------------------------------------------------------ */
  function buildRelaySample(g, details, screws, cableEntries, internalWires, index, energized, open) {
    var id = index === 1 ? 'relay-sample' : 'relay-k2';
    var action = 'toggle:relayOpen' + index;
    var enclosure = new THREE.Group();
    enclosure.name = 'K' + index + ' enclosure';
    enclosure.position.set(1.51, 2.28, 0.195);
    g.add(enclosure);
    var shell = 0xd5dbd9, rim = 0x657479;
    mountedBox(enclosure, [0.46, 0.29, 0.022], [0, 0, 0.012], shell, rim);
    [-1, 1].forEach(function (side) {
      mountedBox(enclosure, [0.012, 0.29, 0.26], [0.224 * side, 0, 0.14], shell, rim);
      mountedBox(enclosure, [0.44, 0.012, 0.26], [0, 0.139 * side, 0.14], shell, rim);
    });
    var lid = new THREE.Group();
    lid.name = 'K' + index + ' lid';
    lid.position.set(-0.23, 0, 0.279);
    lid.rotation.y = open ? -1.83 : 0;
    lid.userData.clickAction = action;
    enclosure.add(lid);
    var windowPanel = mountedBox(lid, [0.46, 0.29, 0.012], [0.23, 0, 0], 0xc8dfe4, rim, { opacity: 0.19 });
    windowPanel.material.depthWrite = false;
    mountedBox(lid, [0.025, 0.044, 0.017], [0.436, 0, 0.012], 0x575f61, rim);
    var relay = new THREE.Group();
    relay.name = 'LY2NJ relay assembly';
    relay.position.set(0.052, 0, 0.042);
    relay.scale.setScalar(0.43);
    relay.userData.clickAction = action;
    enclosure.add(relay);
    var plug = new THREE.Group();
    plug.name = 'K' + index + ' plug';
    // The blades enter the socket along its front normal. Only the plug moves in inspection view.
    plug.position.set(open ? -0.34 : 0, open ? -0.01 : 0.014, open ? 0.31 : 0.269);
    plug.rotation.set(open ? 0 : Math.PI / 2, open ? -0.37 : 0, 0);
    relay.add(plug);
    mountedBox(plug, [0.245, 0.036, 0.189], [0, -0.166, 0], 0x1f2528, 0x11181d);
    var relayCase = new THREE.Mesh(new THREE.BoxGeometry(0.239, 0.344, 0.184),
      new THREE.MeshStandardMaterial({ color: 0xe1eff1, transparent: true, opacity: 0.26, roughness: 0.16, depthWrite: false }));
    relayCase.position.y = 0.012;
    plug.add(relayCase);
    relayCase.add(new THREE.LineSegments(new THREE.EdgesGeometry(relayCase.geometry), new THREE.LineBasicMaterial({ color: 0x879a9f })));
    mountedBox(plug, [0.164, 0.212, 0.025], [-0.018, -0.022, 0.052], 0xc6c2b3, 0x767e7f, { metal: 0.45 });
    mountedBox(plug, [0.035, 0.024, 0.028], [-0.020, 0.001, 0.069], 0xd7cfad, 0x77776b);
    var coil = cyl(0.06, 0.06, 0.093, 28, 0xb57639, { metal: 0.43 });
    coil.rotation.z = Math.PI / 2; coil.position.set(0.010, -0.054, -0.026); plug.add(coil);
    [-1, 1].forEach(function (side) {
      mountedBox(plug, [0.015, 0.18, 0.026], [side * 0.078, 0.044, -0.042], 0xbfa86d, 0x77633f, { metal: 0.6 });
      for (var row = 0; row < 4; row++) {
        var blade = mountedBox(plug, [0.024, 0.061, 0.010], [side * 0.046, -0.208, 0.072 - row * 0.049],
          0xc2c9cb, 0x6c7378, { metal: 0.68 });
        blade.name = 'LY2NJ blade ' + ((side < 0 ? 0 : 4) + row + 1);
      }
    });
    var sticker = mountedBox(plug, [0.206, 0.008, 0.152], [0, 0.186, 0], 0xdedfd6, 0x929894);
    var relayTag = label('LY2NJ', { h: 0.045, fontSize: 32, color: '#242b2e', bg: '#dedfd6' });
    relayTag.position.set(0, open ? 0.13 : 0.193, open ? 0.098 : 0); plug.add(relayTag);

    var socket = new THREE.Group();
    socket.name = 'PYF08A socket';
    socket.position.set(0, 0, 0);
    relay.add(socket);
    mountedBox(socket, [0.20, 0.53, 0.10], [0, 0, 0], 0x24272a, 0x101518);
    mountedBox(socket, [0.18, 0.195, 0.044], [0, 0.013, 0.061], 0x292e31, 0x151b1e);
    [-1, 1].forEach(function (side) {
      for (var slot = 0; slot < 4; slot++) {
        mountedBox(socket, [0.042, 0.014, 0.008], [side * 0.046, -0.058 + slot * 0.049, 0.087], 0x111519, 0x111519);
      }
      [-0.209, -0.141, 0.151, 0.218].forEach(function (y, row) {
        var number = (side < 0 ? [13, 9, 5, 1] : [14, 12, 8, 4])[row];
        var key = 'K' + index + ':' + number;
        var wired = [13, 14, 8, 12].indexOf(number) >= 0;
        var terminal = screw(key, wired);
        screws.push({ key: key, mesh: terminal });
        if (open) {
          var numberLabel = label(String(number), { h: 0.030, fontSize: 27 });
          numberLabel.position.set(side * 0.098, y, 0.094);
          socket.add(numberLabel);
        }
        if (wired) {
          var entry = cyl(0.008, 0.008, 0.017, 12, 0x30363b);
          var coilTerminal = number === 13 || number === 14;
          entry.rotation.z = Math.PI / 2;
          entry.position.set(coilTerminal ? -0.233 : 0.233, number === 13 || number === 8 ? 0.065 : -0.065, 0.105);
          enclosure.add(entry);
          cableEntries.push({ key: key, mesh: entry });
          if (open) {
            var pole = number === 14 || number === 12 ? 1 : 0;
            var edgeX = coilTerminal ? -0.17 : 0.18;
            internalWires.push({
              terminal: key, part: id, circuit: { from: key, to: key, code: coilTerminal ? 'S' : 'L1' }, pole: pole, radius: 0.0028,
              points: [
                { space: enclosure, at: entry.position.toArray() },
                { space: enclosure, at: [edgeX, entry.position.y, 0.085] },
                { space: enclosure, at: [edgeX, y * 0.43, 0.085] },
                { space: socket, at: [side * 0.050, y, 0.084] }
              ]
            });
          }
        }
        terminal.scale.setScalar(0.48);
        terminal.position.set(side * 0.050, y, 0.070);
        socket.add(terminal);
      });
    });
    mountedBox(socket, [0.090, 0.043, 0.033], [0, -0.278, 0.018], 0xe79f21, 0xa36a14);
    var socketTag = label('PYF08A', { h: 0.033, fontSize: 24 });
    socketTag.position.set(0, -0.105, 0.089); socket.add(socketTag);
    details[id] = { part: relay, anchor: sticker, name: 'K' + index + ' · LY2NJ / PYF08A' };
    var tag = label('K' + index + ' · LY2NJ', { h: 0.075, color: energized ? '#86efac' : '#ffffff' });
    tag.position.set(-0.10, 0.41, 0.11);
    relay.add(tag);
  }

  function buildFieldDevice(lesson, state, sim) {
    if (lesson.kit) return root.FAWired.FieldKit.buildField(lesson, state, sim, root.FAWired.StageModels.prims);
    var g = new THREE.Group();
    var screws = [], cableEntries = [], internalWires = [], details = {}, terminalSides = {};
    var anim = { spinners: [], blinkers: [], lerps: [], pulses: [] };
    var active = !!(sim.loadActive || sim.sysState === 'ALARM');
    var s = state;
    if (lesson.sceneType === 'alarm_valve' && root.FAWired.AlarmValveScene) return root.FAWired.AlarmValveScene.buildField(lesson, state, sim, root.FAWired.StageModels.prims);
    if (lesson.sceneType === 'door_holder' && root.FAWired.DoorHolderScene) return root.FAWired.DoorHolderScene.buildField(lesson, state, sim, root.FAWired.StageModels.prims);

    function glowLamp(color, on, r) {
      var m = sphere(r || 0.1, on ? color : 0x475569, on);
      if (on) anim.blinkers.push({ mat: m.material, hi: 1.8, lo: 0.2, freq: 8 });
      return m;
    }

    function detector(config, configured) {
      var item = new THREE.Group();
      item.position.set(configured.x, configured.y, -0.08);
      item.scale.setScalar(configured.scale || 1);
      g.add(item);
      var special = configured.id === 'ADDR2';
      var sounder = special && !config.heat;
      var coAssembly = special && config.heat;
      var removed = (s.detectorExploded || '') === configured.id || !configured.fitted;
      var showPins = removed || s.showDetectorTerminals;
      var r = configured.addressed ? 0.47 : 0.39;
      var baseRadius = sounder ? r * 164 / 124 : r;
      var base = new THREE.Group();
      base.name = 'detector-base-' + configured.id;
      item.add(base);
      var head = new THREE.Group();
      head.name = 'detector-head-' + configured.id;
      var action = configured.clickAction || (configured.pins.length ? 'detector-base:' + configured.id : null);
      item.userData.clickAction = action;
      head.userData.clickAction = action;
      if (removed) {
        head.position.set(configured.id.endsWith('2') && !configured.scale ? -0.96 : 0.96, 0.10, 0.36);
        head.rotation.y = configured.id.endsWith('2') ? -0.32 : 0.32;
      }
      head.visible = !s.showDetectorTerminals || removed;
      item.add(head);
      function disk(parent, top, bottom, depth, center, color) {
        var mesh = cyl(top, bottom, depth, 40, color);
        mesh.rotation.x = Math.PI / 2;
        mesh.position.z = center;
        parent.add(mesh);
        return mesh;
      }
      disk(base, baseRadius, baseRadius, 0.105, 0, 0xdedfd8);
      disk(base, baseRadius * 0.92, baseRadius * 0.98, 0.035, 0.059, 0xd0d6d9);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(baseRadius * 0.93, 0.018, 8, 48), std(0xe5e8e4));
      rim.position.z = 0.082;
      base.add(rim);
      var opening = disk(base, 0.11, 0.11, 0.006, 0.081, 0x465360);
      opening.position.y = 0.075;
      [-1, 1].forEach(function (side) {
        mountedBox(base, [0.13, 0.024, 0.007], [side * r * 0.68, 0.011, 0.086], 0x56616d, false);
        var lockTab = mountedBox(base, [0.092, 0.040, 0.025], [side * r * 0.73, side * 0.13, 0.093], 0xaeb8bc, false);
        lockTab.rotation.z = side * 0.45;
      });
      if (configured.addressed && !coAssembly) {
        var dip = mountedBox(base, [0.245, 0.084, 0.037], [0, r * 0.58, 0.083], 0x245842, false);
        dip.userData.clickAction = action;
        for (var i = 0; i < 8; i++) {
          mountedBox(base, [0.014, 0.029, 0.013], [-0.093 + i * 0.0265, r * 0.58, 0.105], 0xf5f1d8, false);
        }
      }
      if (sounder) {
        for (var i = 0; i < 8; i++) {
          mountedBox(base, [0.049, 0.016, 0.016], [-0.18 + i * 0.051, 0.49, 0.079], 0x536072, false);
        }
      }

      var smoke = !config.heat;
      var faceRadius = smoke ? r * 0.76 : r * 0.83;
      disk(head, faceRadius, r * 0.89, 0.13, 0.15, 0xf4f4ed);
      if (smoke) disk(head, r * 0.73, r * 0.73, 0.042, 0.21, 0x25313a);
      disk(head, smoke ? r * 0.67 : configured.addressed ? r * 0.40 : r * 0.84,
        smoke ? r * 0.71 : configured.addressed ? r * 0.56 : r * 0.88, 0.077, 0.244, 0xf5f5eb);
      if (smoke || configured.addressed) {
        for (var i = 0; i < 12; i++) {
          var angle = i * Math.PI / 6;
          var grille = mountedBox(head, [0.024, 0.084, 0.039], [Math.cos(angle) * r * (smoke ? 0.71 : 0.38),
            Math.sin(angle) * r * (smoke ? 0.71 : 0.38), smoke ? 0.218 : 0.267], 0xdfe3e5, false);
          grille.rotation.z = angle - Math.PI / 2;
        }
      }
      var led = sphere(0.031, configured.ledColor || (configured.alarm ? 0xff2929 : 0x84212a), configured.alarm);
      led.position.set(0, 0.11, 0.286);
      head.add(led);
      if (coAssembly) {
        mountedBox(head, [0.20, 0.15, 0.064], [0.23, 0.22, 0.20], 0xd7dce0, 0x64748b);
        for (var i = 0; i < 4; i++) {
          mountedBox(head, [0.11, 0.009, 0.012], [0.23, 0.19 + i * 0.020, 0.238], 0x465360, false);
        }
      }

      var labels = configured.addressed ? (special ? ['COMM+', 'COMM−', coAssembly ? 'Z+' : '+V', coAssembly ? 'Z−' : '−V'] :
        ['COMM+', 'COMM−']) : ['L1', 'C1', 'L2', 'C2'];
      var contacts = configured.addressed ? [[-0.13, -0.19], [0.13, -0.19], [-0.13, 0.12], [0.13, 0.12]] :
        [[-0.077, -0.23], [0.12, 0.23], [0.077, -0.23], [0.27, 0.15]];
      configured.pins.forEach(function (pin, i) {
        var xy = contacts[i], x = xy[0], y = xy[1];
        mountedBox(base, [0.093, 0.088, 0.027], [x, y, 0.091], 0x394351, 0x18202c);
        var key = configured.id + ':' + pin;
        var terminal = screw(key, true);
        terminal.scale.setScalar(0.52);
        terminal.position.set(x, y, 0.122);
        base.add(terminal);
        screws.push({ key: key, mesh: terminal });
        if (!showPins) {
          var channel = new THREE.Object3D();
          channel.position.set(x * 1.24, -baseRadius * 0.92, 0.014);
          base.add(channel);
          cableEntries.push({ key: key, mesh: channel });
        } else {
          var pinTag = label(labels[i], { h: 0.047, fontSize: 24 });
          pinTag.position.set(x, y + 0.064, 0.15);
          base.add(pinTag);
        }
      });

      var baseName = coAssembly ? L('Đế COA · minh họa', 'COA 底座示意', 'COA base · illustrative')
        : configured.addressed ? sounder ? '4098-9794' : config.heat ? '4098-9792E' : '4098-9792'
        : L('Đế Chung Mei đi kèm', '中美通用底座', 'Chung Mei supplied base');
      if (showPins || configured.title) {
        var title = label(showPins ? baseName : configured.title, { h: 0.064 });
        title.position.set(0, baseRadius + 0.10, 0.17);
        item.add(title);
      }
      if (removed) {
        details['base-' + configured.id] = { part: base, anchor: head, name: baseName };
      }
    }

    switch (lesson.sceneType) {
      case 'pbl': {
        // Catalogue p. 3-56, 1 scene unit = 250 mm.
        var centerY = 0.88;
        var shell = 0xb0b7bf;
        var edge = 0x475569;
        function part(parent, w, h, d, color, x, y, z) {
          var mesh = box(w, h, d, color, edge, { metal: 0.35 });
          mesh.position.set(x, y, z);
          parent.add(mesh);
          return mesh;
        }
        part(g, 2.2, 1, 0.018, shell, 0, centerY, -0.24);
        [-1, 1].forEach(function (side) {
          part(g, 0.018, 1, 0.48, shell, side * 1.09, centerY, 0);
          part(g, 2.2, 0.018, 0.48, shell, 0, centerY + side * 0.49, 0);
        });
        part(g, 1.8, 0.68, 0.026, 0xd2d9df, 0, centerY, -0.13);
        var domino = root.FAWired.PBL_DOMINO;
        var routes = lesson.terminalPairs;
        var dominoX = 0.55;
        var builtDomino = buildDomino(routes.flatMap(function (route) {
          return route.contacts.map(function (pin) { return { key: route.to, label: s.coverOpen ? pin : '' }; });
        }), s.coverOpen && s.dominoLidLifted);
        var block = builtDomino.group;
        block.position.set(dominoX, centerY, -0.082);
        g.add(block);
        var dominoContacts = [];
        var poles = builtDomino.poles;
        var blockWidth = builtDomino.width;
        var step = builtDomino.pitch;
        var top = builtDomino.top;
        var clampHeight = builtDomino.clampHeight;
        var clearGuard = builtDomino.cover;
        routes.forEach(function (route, index) {
          var pair = poles.slice(index * 2, index * 2 + 2);
          dominoContacts.push(pair.map(function (pole) { return pole[1]; }));
          screws.push({ key: route.to, mesh: pair[0][0] });
          var py = centerY + (4.4 - index * 2) * step;
          var collar = cyl(0.030, 0.030, 0.04, 16, 0x263544);
          collar.rotation.z = Math.PI / 2;
          collar.position.set(-1.10, py, 0.045);
          g.add(collar);
          cableEntries.push({ key: route.to, mesh: collar });
          if (s.coverOpen) pair.forEach(function (pole, poleIndex) {
            var incoming = pole[0];
            var channelY = centerY + incoming.position.y;
            internalWires.push({
              circuit: route, pole: poleIndex, radius: 0.006,
              points: [
                { space: collar, at: [0, 0, 0] },
                { space: g, at: [-0.96, channelY, -0.028] },
                { space: block, at: [-blockWidth / 2 - 0.034, incoming.position.y, clampHeight - 0.009] },
                { space: block, at: [-0.046, incoming.position.y, clampHeight - 0.007] }
              ]
            });
          });
        });
        if (s.coverOpen) {
          var internal = label(domino.model + ' · 12P', { h: 0.044 });
          internal.position.set(dominoX, centerY + 0.39, 0.099);
          g.add(internal);
          block.userData.inspect = 'domino';
          details.domino = { part: block, anchor: clearGuard, name: domino.model };
        }

        var hinge = new THREE.Group();
        hinge.position.set(-1.16, centerY, 0.24);
        hinge.rotation.y = s.coverOpen ? -1.92 : 0;
        g.add(hinge);
        var cover = part(hinge, 2.32, 1.12, 0.035, 0xd1d6da, 1.16, 0, 0);
        cover.userData.clickAction = 'toggle:coverOpen';
        part(hinge, 1.96, 0.77, 0.021, 0xbfc6cd, 1.16, 0, 0.022);
        var latch = part(hinge, 0.075, 0.31, 0.035, 0x364353, 0.29, 0, 0.062);
        latch.userData.clickAction = 'toggle:coverOpen';
        part(hinge, 0.035, 0.22, 0.032, 0xcbd5e1, 0.29, 0, 0.084).userData.clickAction = 'toggle:coverOpen';

        var lampBase = cyl(0.184, 0.184, 0.065, 32, 0x7f1d1d);
        lampBase.rotation.x = Math.PI / 2;
        lampBase.position.set(0.69, 0.035, 0.07);
        hinge.add(lampBase);
        var lens = new THREE.Mesh(new THREE.SphereGeometry(0.166, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          std(sim.loadActive ? 0xff3824 : 0x9c1818, { emissive: sim.loadActive ? 0xff260a : 0, ei: sim.loadActive ? 1.5 : 0 }));
        lens.rotation.x = Math.PI / 2;
        lens.position.set(0.69, 0.035, 0.096);
        lens.userData.clickAction = 'toggle:lampWireOn';
        hinge.add(lens);

        var jack = cyl(0.06, 0.06, 0.05, 24, 0x9ca3af, { metal: 0.75 });
        jack.rotation.x = Math.PI / 2;
        jack.position.set(1.18, 0.035, 0.065);
        jack.userData.clickAction = 'toggle:phonePlugged';
        hinge.add(jack);
        var socket = cyl(0.033, 0.033, s.phonePlugged ? 0.13 : 0.018, 20, s.phonePlugged ? 0x256056 : 0x111827);
        socket.rotation.x = Math.PI / 2;
        socket.position.set(1.18, 0.035, s.phonePlugged ? 0.12 : 0.087);
        socket.userData.clickAction = 'toggle:phonePlugged';
        hinge.add(socket);

        var station = new THREE.Group();
        station.position.set(1.71, 0.025, 0.042);
        station.userData.clickAction = 'toggle:mcpTriggered';
        hinge.add(station);
        part(station, 0.38, 0.508, 0.10, 0xb91524, 0, 0, 0.04);
        part(station, 0.30, 0.28, 0.025, 0x631824, 0, -0.016, 0.10);
        var keyway = cyl(0.037, 0.037, 0.019, 16, 0xbfc6cd, { metal: 0.65 });
        keyway.rotation.x = Math.PI / 2;
        keyway.position.set(0, 0.177, 0.103);
        station.add(keyway);
        part(station, 0.014, 0.038, 0.014, 0x202631, 0, 0.177, 0.117);
        var handle = new THREE.Group();
        handle.position.set(0, s.mcpTriggered ? -0.092 : 0.03, s.mcpTriggered ? 0.154 : 0.122);
        handle.rotation.x = s.mcpTriggered ? -0.55 : 0;
        part(handle, 0.265, 0.061, 0.029, 0xfff7eb, 0, 0, 0);
        part(handle, 0.052, 0.14, 0.028, 0xfff7eb, 0, -0.066, 0);
        station.add(handle);
        if (s.coverOpen) {
          var parts = [
            { id: 'mcp', name: '4099-9004', x: 1.71, body: 0xb91524 },
            { id: 'lamp', name: 'CM-FL1', x: 0.69, body: 0x782222 },
            { id: 'phone', name: L('Ổ điện thoại', '消防電話插孔', 'Phone jack'), x: 1.18, body: 0x465461 }
          ];
          parts.forEach(function (info) {
            var rear = new THREE.Group();
            rear.position.set(info.x, 0.015, -0.079);
            rear.userData.inspect = info.id;
            hinge.add(rear);
            var bodyWidth = info.id === 'mcp' ? 0.38 : 0.25;
            part(rear, bodyWidth, 0.28, 0.085, info.body, 0, 0, 0);
            var tag = label(info.name, { h: 0.075 });
            tag.position.set(0, 0.20, -0.079);
            rear.add(tag);
            var partRoutes = routes.filter(function (route) { return route.part === info.id; });
            partRoutes.forEach(function (route, i) {
              var routeIndex = routes.indexOf(route);
              dominoContacts[routeIndex].forEach(function (from, j) {
                var x = partRoutes.length === 2 ? (2 * i + j - 1.5) * 0.086 : (j ? 0.065 : -0.065);
                var pin = screw(null, true);
                pin.scale.setScalar(0.55);
                pin.position.set(x, -0.071, -0.053);
                rear.add(pin);
                var pinTag = label(route.devicePins[j], { h: 0.048, fontSize: 24 });
                pinTag.position.set(x, 0.017, -0.085);
                rear.add(pinTag);
                var channel = -0.22 - routeIndex * 0.034 - j * 0.014;
                internalWires.push({
                  part: info.id, circuit: route, pole: j, radius: 0.006,
                  points: [
                    { space: block, at: [0.046, from.position.y, clampHeight - 0.007] },
                    { space: block, at: [blockWidth / 2 + 0.020 + (2 * routeIndex + j) * 0.006, from.position.y, top + 0.006] },
                    { space: g, at: [dominoX + blockWidth / 2 + 0.084 + j * 0.013, centerY + channel, 0.11] },
                    { space: g, at: [-0.95, centerY + channel, 0.17] },
                    { space: hinge, at: [0.12, channel, -0.14] },
                    { space: hinge, at: [info.x + x, channel, -0.14] },
                    { space: pin, at: [0, 0, -0.027] }
                  ]
                });
              });
            });
            details[info.id] = { part: rear, anchor: dominoContacts[routes.indexOf(partRoutes[0])][0], name: info.name };
          });
        }
        if (!s.coverOpen) {
          [
            ['CM-FL1', 0.69, -0.24],
            [L('Điện thoại', '消防電話', 'Phone jack'), 1.18, -0.24],
            ['4099-9004', 1.71, -0.32]
          ].forEach(function (entry) {
            var tag = label(entry[0], { h: 0.058 });
            tag.position.set(entry[1], entry[2], 0.08);
            hinge.add(tag);
          });
        }
        break;
      }

      case 'detector_loop': {
        var config = lesson.detector;
        var status = sim.detectorState;
        var dominoPins = ['LA+', 'LA-', 'LB+', 'LB-', 'Z+', 'Z-', 'P+', 'P-'];
        function addPin(parent, key, x, y, z, text) {
          var terminal = screw(key, true);
          terminal.scale.setScalar(0.58);
          terminal.position.set(x, y, z);
          parent.add(terminal);
          screws.push({ key: key, mesh: terminal });
          var tip = label(text, { h: 0.043, fontSize: 23 });
          tip.position.set(x, y + 0.083, z + 0.032);
          parent.add(tip);
        }
        var built = buildDomino(dominoPins.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
        var domino = built.group;
        domino.position.set(-1.32, 1.10, -0.032);
        domino.scale.setScalar(1.48);
        g.add(domino);
        domino.userData.inspect = 'domino';
        var bracket = mountedBox(g, [0.22, 1.04, 0.06], [-1.32, 1.10, -0.105], 0x364154, 0x697689);
        bracket.userData.inspect = 'domino';
        dominoPins.forEach(function (pin, i) {
          var key = 'DOM:' + pin;
          screws.push({ key: key, mesh: built.poles[i][0] });
          terminalSides[key] = built.poles[i][1];
        });
        var dominoLabel = label(root.FAWired.PBL_DOMINO.model, { h: 0.063 });
        dominoLabel.position.set(-1.32, 1.70, 0.32);
        g.add(dominoLabel);
        details.domino = { part: domino, anchor: built.cover, name: root.FAWired.PBL_DOMINO.model };

        detector(config, { id: 'ADDR1', x: 0.11, y: 2.22, addressed: true, fitted: s.headFitted, alarm: status.primaryAlarm, test: 'address',
          title: config.head + (config.heat ? ' / 9792E' : ' / 9792'), pins: ['IDNet+', 'IDNet-'] });
        detector(config, { id: 'ADDR2', x: 1.89, y: 2.22, addressed: true, fitted: true, alarm: status.accessoryAlarm || status.sounder, test: 'accessory',
          title: config.heat ? 'COA · L + Z' : '4098-9714 / 9794', pins: ['IDNet+', 'IDNet-', 'Z+', 'Z-'] });
        [0.89, 2.29].forEach(function (x, i) {
          detector(config, { id: 'DET' + (i + 1), x: x, y: 0.83, fitted: true, alarm: status.zoneAlarm, test: 'zone',
            title: config.conventional + ' · ' + (i + 1), pins: ['L1', 'C1', 'L2', 'C2'] });
        });
        var eol = new THREE.Group();
        eol.position.set(3.36, 0.54, -0.04);
        g.add(eol);
        mountedBox(eol, [0.35, 0.38, 0.06], [0, 0, -0.063], 0x405060, 0x283749);
        addPin(eol, 'EOL:A', -0.125, -0.12, 0, 'L2');
        addPin(eol, 'EOL:B', 0.125, -0.12, 0, 'C2');
        var terminalLabel = label(s.eolFault === 'open' ? 'EOL · OPEN' : 'EOL · 3.3 kΩ', { h: 0.066 });
        terminalLabel.position.set(0, 0.15, 0.03);
        eol.add(terminalLabel);
        if (s.eolFault !== 'open') {
          var resistor = buildResistor(3300, 0.22, 0.048);
          eol.add(resistor);
          [-0.125, 0.125].forEach(function (x) {
            mountedBox(eol, [0.016, 0.12, 0.016], [x, -0.06, 0], 0xb8bec3, false);
          });
        }
        break;
      }

      case 'isolator': {
        var shortB = !!s.branchBShort;
        [-0.45, 0.45].forEach(function (x, i) {
          var isB = i === 1;
          var col = isB && shortB ? 0xef4444 : 0x22c55e;
          var lineM = box(0.05, 1.2, 0.05, col, false, { emissive: col, ei: 0.5 });
          lineM.position.set(x, 0.75, 0); g.add(lineM);
          for (var k = 0; k < 3; k++) {
            var isolated = isB && shortB && s.isolatorEnabled;
            detector({ heat: false }, { id: 'BR' + i + '-' + k, x: x, y: 0.4 + k * 0.4,
              scale: 0.34, addressed: true, fitted: true, pins: [], ledColor: isolated ? 0x475569 : col,
              alarm: !isolated });
          }
          var lb = label(isB ? L('Nhánh B (Port B)', 'B 分支 (Port B)', 'Branch B (Port B)') : L('Nhánh A (Port A)', 'A 分支 (Port A)', 'Branch A (Port A)'), { h: 0.08 }); lb.position.set(x, 1.55, 0); g.add(lb);
        });
        if (shortB) {
          var spark = sphere(0.09, 0xfde047, true); spark.position.set(0.45, 0.6, 0.15); g.add(spark);
          anim.blinkers.push({ mat: spark.material, hi: 3, lo: 0, freq: 14 });
          var sb = label('⚡ SHORT', { h: 0.08, color: '#fca5a5' }); sb.position.set(0.45, 0.25, 0.2); g.add(sb);
        }
        break;
      }

      case 'horn_strobe': {
        var hb = box(0.85, 1.15, 0.3, 0xdc2626, 0x450a0a); hb.position.y = 0.95;
        hb.userData = { clickAction: 'toggle:relayActive' }; g.add(hb);
        for (var gr = 0; gr < 5; gr++) {
          var slot = box(0.6, 0.04, 0.02, 0x450a0a, false); slot.position.set(0, 1.3 - gr * 0.08, 0.16); g.add(slot);
        }
        var strobe = box(0.5, 0.3, 0.2, active ? 0xfef9c3 : 0xe2e8f0, 0x64748b, { emissive: active ? 0xfde047 : 0, ei: active ? 2 : 0 });
        strobe.position.set(0, 0.62, 0.2); g.add(strobe);
        if (active) {
          anim.blinkers.push({ mat: strobe.material, hi: 2.6, lo: 0.1, freq: 9 });
          var fl = new THREE.PointLight(0xfffbeb, 1.6, 4); fl.position.set(0, 0.62, 0.7); g.add(fl);
        }
        var lb = label('聲光警報 HRL 24VDC', { h: 0.08 }); lb.position.set(0, 1.7, 0); g.add(lb);
        break;
      }

      case 'elevator': {
        var shaft = box(1.1, 2.3, 0.7, 0x334155, 0x0f172a, { opacity: 0.35 }); shaft.position.y = 1.15; g.add(shaft);
        for (var f = 0; f < 4; f++) {
          var flb = label((4 - f) + 'F', { h: 0.07 }); flb.position.set(-0.7, 2.0 - f * 0.55, 0.3); g.add(flb);
        }
        var car = box(0.8, 0.5, 0.5, 0xcbd5e1, 0x334155); car.userData = { clickAction: 'toggle:relayActive' }; g.add(car);
        var recall = !!(s.idnetOn && s.relayActive);
        anim.lerps.push({ key: 'car', target: recall ? 0.3 : 1.95, apply: function (v) { car.position.set(0, v, 0); } });
        var ind = glowLamp(0xef4444, recall, 0.06); ind.position.set(0.45, 2.4, 0.35); g.add(ind);
        var lb = label(recall ? '電梯 FIRE RECALL → 1F' : '電梯 Normal service', { h: 0.08, color: recall ? '#fca5a5' : '#e2e8f0' });
        lb.position.set(0, 2.55, 0); g.add(lb);
        break;
      }

      case 'water_tank': {
        var tank = cyl(0.6, 0.6, 1.5, 28, 0x94a3b8, { opacity: 0.35 }); tank.position.y = 0.75; g.add(tank);
        var water = cyl(0.57, 0.57, 1, 28, 0x38bdf8, { opacity: 0.65, noEdge: true }); g.add(water);
        var lvl = s.tankLow ? 0.25 : 1.3;
        anim.lerps.push({ key: 'water', target: lvl, apply: function (v) { water.scale.y = v; water.position.y = 0.04 + v / 2; } });
        var flt = sphere(0.09, 0xf97316); g.add(flt);
        flt.userData = { clickAction: 'toggle:tankLow' };
        anim.lerps.push({ key: 'float', target: lvl + 0.08, apply: function (v) { flt.position.set(0.3, v, 0); } });
        var lb = label(s.tankLow ? '水池減水 LOW LEVEL!' : L('Bể nước PCCC: ĐẦY', '消防水池：滿水正常', 'Fire Tank: FULL'), { h: 0.08, color: s.tankLow ? '#fca5a5' : '#7dd3fc' });
        lb.position.set(0, 1.75, 0); g.add(lb);
        break;
      }

      case 'sprinkler': {
        var riser = cyl(0.12, 0.12, 1.9, 16, 0xdc2626); riser.position.y = 0.95; g.add(riser);
        var valveB = cyl(0.24, 0.24, 0.3, 18, 0xb91c1c, { metal: 0.4 }); valveB.position.set(0, 0.7, 0); g.add(valveB);
        var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 20), std(s.valveTamper ? 0xf59e0b : 0xdc2626, { metal: 0.5 }));
        wheel.position.set(0, 1.25, 0.25); wheel.userData = { clickAction: 'toggle:valveTamper' }; g.add(wheel);
        anim.lerps.push({ key: 'wheel', target: s.valveTamper ? Math.PI * 3 : 0, apply: function (v) { wheel.rotation.z = v; } });
        var tamper = box(0.16, 0.12, 0.1, 0xfacc15); tamper.position.set(0.18, 1.35, 0.15); g.add(tamper);
        var ps = cyl(0.1, 0.1, 0.18, 14, 0x334155); ps.rotation.z = Math.PI / 2; ps.position.set(0.28, 0.95, 0);
        ps.userData = { clickAction: 'toggle:flowActive' }; g.add(ps);
        var buzz = cyl(0.14, 0.14, 0.08, 18, 0x1e293b); buzz.rotation.x = Math.PI / 2; buzz.position.set(-0.45, 1.4, 0.1); g.add(buzz);
        var bl = glowLamp(0xef4444, !!(s.buzzerRelay && s.power24On), 0.05); bl.position.set(-0.45, 1.4, 0.16); g.add(bl);
        if (s.flowActive) {
          var spray = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 16, 1, true), std(0x38bdf8, { opacity: 0.4 }));
          spray.position.set(0, 1.55, 0); spray.rotation.x = Math.PI; g.add(spray);
          anim.pulses.push({ mat: spray.material, base: 0.35, amp: 0.15 });
        }
        var lb = label('PS10-1A · OS&Y · MS_SR', { h: 0.08 }); lb.position.set(0, 2.05, 0); g.add(lb);
        break;
      }

      case 'fire_pump': {
        var skid = box(1.4, 0.12, 0.7, 0x475569); skid.position.y = 0.06; g.add(skid);
        var motor = cyl(0.28, 0.28, 0.7, 22, 0xdc2626, { metal: 0.3 }); motor.rotation.z = Math.PI / 2; motor.position.set(-0.3, 0.42, 0); g.add(motor);
        var pump = cyl(0.25, 0.25, 0.3, 20, 0xb91c1c, { metal: 0.4 }); pump.position.set(0.35, 0.42, 0); g.add(pump);
        var shaftG = new THREE.Group(); shaftG.position.set(0.08, 0.42, 0);
        var coup = box(0.1, 0.24, 0.24, 0xfbbf24); shaftG.add(coup); g.add(shaftG);
        if (s.pumpRunning && !s.pumpStopCmd) anim.spinners.push({ obj: shaftG, axis: 'x', speed: 0.5 });
        var mcc = box(0.6, 0.9, 0.25, 0x64748b, 0x1e293b); mcc.position.set(0, 1.2, -0.25); g.add(mcc);
        var sigs = [['RUN', s.pumpRunning, 0x22c55e], ['LOW', s.lowWater, 0xef4444], ['OVL', s.overload, 0xef4444], ['PWR', s.powerFail, 0xef4444]];
        sigs.forEach(function (sg, i) {
          var l = glowLamp(sg[2], !!sg[1], 0.04); l.position.set(-0.18 + i * 0.12, 1.45, -0.1); g.add(l);
        });
        var startBtn = cyl(0.06, 0.06, 0.05, 14, 0x22c55e); startBtn.rotation.x = Math.PI / 2; startBtn.position.set(-0.1, 1.05, -0.11);
        startBtn.userData = { clickAction: 'toggle:pumpStartCmd' }; g.add(startBtn);
        var stopBtn = cyl(0.06, 0.06, 0.05, 14, 0xdc2626); stopBtn.rotation.x = Math.PI / 2; stopBtn.position.set(0.1, 1.05, -0.11);
        stopBtn.userData = { clickAction: 'toggle:pumpStopCmd' }; g.add(stopBtn);
        var lb = label('泵浦 Fire Pump MCC', { h: 0.08 }); lb.position.set(0, 1.8, 0); g.add(lb);
        break;
      }

      case 'pump_room': {
        // Lesson 10 · 4. SO DO DAU DAY PHONG BOM.dwg. Terminal heights line up with the module pins placed in
        // stage3d-core.js (IO#1 y 2.72, IO#2 y 1.82, IM#1 y 0.98, IM#2 y 0.26, scale 0.74) so most runs stay straight.
        var pr = sim.pumpRoom, open = !!s.coversOpen;
        var dRows = ['LA+', 'LA-', 'LB+', 'LB-'];
        var dBlock = buildDomino(dRows.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
        dBlock.group.position.set(-2.47, 1.36, -0.05);
        dBlock.group.scale.setScalar(1.7); dBlock.group.userData.inspect = 'domino'; g.add(dBlock.group);
        root.FAWired.DamperWiring.align(dBlock.group, dBlock.poles[0][0], 0);
        dRows.forEach(function (pin, i) {
          screws.push({ key: 'DOM:' + pin, mesh: dBlock.poles[i][0] });
          terminalSides['DOM:' + pin] = dBlock.poles[i][1];
        });
        details.domino = { part: dBlock.group, anchor: dBlock.cover, name: 'GD40-25A-12P' };
        var domTag = label('接線端子 / DOMINO', { h: 0.075 }); domTag.position.set(-2.47, 2.02, 0.12); g.add(domTag);

        function tag(parent, text, x, y, z, h, color) {
          var t = label(text, { h: h || 0.06, color: color }); t.position.set(x, y, z); parent.add(t); return t;
        }
        var groups = [
          ['RUN', '運轉監視', L('Bơm chạy', 'OPERATION MONITORING', 'Operation monitoring'), 3.02, 2.90, true],
          ['START', '泵浦啟動', L('Lệnh chạy', 'PUMP START', 'Pump start'), 2.785, 2.657, false],
          ['LOW', '缺水監視', L('Cạn nước', 'LOW WATER', 'Low water'), 2.33, 2.19, true],
          ['STOP', '泵浦停止', L('Lệnh dừng', 'PUMP STOP', 'Pump stop'), 1.885, 1.757, false],
          ['OVL', '過載監視', L('Quá tải', 'OVERLOAD', 'Overload'), 1.098, 0.862, true],
          ['PWR', '電源故障', L('Mất nguồn', 'POWER FAILURE', 'Power failure'), 0.378, 0.142, true]
        ];
        var panel = new THREE.Group(); panel.position.set(1.36, 0, 0); g.add(panel);
        var PW = 1.62, PH = 3.24, PY = 1.53, left = -PW / 2;
        mountedBox(panel, [PW, PH, 0.03], [0, PY, -0.09], 0xd8dcdc, 0x8b9497);
        [-1, 1].forEach(function (side) {
          mountedBox(panel, [0.04, PH, 0.26], [side * (PW / 2 - 0.02), PY, 0.03], 0xc8261f, 0x7a1612);
          mountedBox(panel, [PW, 0.04, 0.26], [0, PY + side * (PH / 2 - 0.02), 0.03], 0xc8261f, 0x7a1612);
        });
        // DIN rail with the field terminal blocks on the left, as in a pump-panel interface section.
        mountedBox(panel, [0.07, 3.06, 0.02], [left + 0.25, PY, -0.06], 0xaeb4b8, 0x6b7378, { metal: 0.6 });
        var strip = new THREE.Group(); panel.add(strip);
        groups.forEach(function (grp) {
          [grp[3], grp[4]].forEach(function (y, k) {
            var key = 'PUMP:' + grp[0] + (k + 1);
            mountedBox(strip, [0.16, 0.10, 0.09], [left + 0.25, y, 0.0], grp[5] ? 0x9aa4aa : 0xd8c14a, 0x4b5563);
            var pin = screw(key, true); pin.scale.setScalar(0.48); pin.position.set(left + 0.25, y, 0.07); strip.add(pin);
            screws.push({ key: key, mesh: pin });
            if (!open) {
              var gland = cyl(0.021, 0.021, 0.06, 12, 0x46535c);
              gland.rotation.z = Math.PI / 2; gland.position.set(left - 0.01, y, 0.05);
              panel.add(gland); cableEntries.push({ key: key, mesh: gland });
            } else tag(strip, grp[0] + (k + 1), left + 0.45, y, 0.12, 0.05);
          });
          if (open) {
            tag(panel, grp[1] + ' · ' + grp[2], left + 1.02, (grp[3] + grp[4]) / 2, 0.12, 0.062);
            if (grp[5]) {
              var id = 'EOL' + grp[0], fault = s.lineFault === 'eol:' + grp[0].toLowerCase();
              var ex = left + 0.62, ey = (grp[3] + grp[4]) / 2;
              if (!fault) {
                var body = buildResistor(6800, Math.abs(grp[3] - grp[4]) * 0.55, 0.022);
                body.rotation.z = -Math.PI / 2; body.position.set(ex, ey, 0.10); strip.add(body);
              }
              [grp[3], grp[4]].forEach(function (y, k) {
                var lugKey = id + ':' + (k ? 'B' : 'A');
                var lug = screw(lugKey, true); lug.scale.setScalar(0.40); lug.position.set(ex, y, 0.07); strip.add(lug);
                screws.push({ key: lugKey, mesh: lug });
              });
              tag(strip, fault ? 'EOL —' : '6.8 kΩ', ex + 0.02, grp[3] + 0.075, 0.13, 0.04, fault ? '#fca5a5' : '#e9d5ff');
            }
          }
        });
        root.FAWired.DamperWiring.align(panel, screws.find(function (p) { return p.key === 'PUMP:RUN1'; }).mesh, 0);
        if (open) {
          // Contactor, thermal overload relay and power-monitor relay behind the interface strip.
          var gear = [[0.34, 0.42, 2.55, 0x2b3035, L('Khởi động từ', '電磁接觸器', 'Contactor')],
            [0.34, 0.22, 2.12, 0x3b4148, L('Rơ-le nhiệt', '積熱電驛', 'Thermal relay')],
            [0.22, 0.30, 1.55, 0x24292e, L('Rơ-le nguồn', '電源監視電驛', 'Phase relay')]];
          gear.forEach(function (it) {
            mountedBox(panel, [it[0], it[1], 0.16], [0.48, it[2], -0.01], it[3], 0x111417);
            tag(panel, it[4], 0.48, it[2] + it[1] / 2 + 0.06, 0.10, 0.045);
          });
          var running = pr && pr.running;
          mountedBox(panel, [0.05, 0.05, 0.01], [0.48, 2.55, 0.075], running ? 0x22c55e : 0x475569, false);
          details.pumpPanel = { part: strip, anchor: strip, name: L('Tủ điều khiển bơm', '泵浦控制盤', 'Pump control panel'), minHeight: 3.2 };
          panel.userData.inspect = 'pumpPanel';
        }
        // Front door (catalogue page 2): meters, lamps, selector and buzzer switch. Hinged on the right edge.
        function doorTag() { if (!open) tag.apply(null, arguments); }
        var hinge = new THREE.Group(); hinge.position.set(PW / 2, 0, 0.17); hinge.rotation.y = open ? 1.45 : 0; panel.add(hinge);
        var door = mountedBox(hinge, [PW, PH, 0.035], [-PW / 2, PY, 0], 0xd02a22, 0x7a1612);
        door.userData.clickAction = 'toggle:coversOpen';
        mountedBox(hinge, [1.0, 0.20, 0.01], [-PW / 2, PY + 1.36, 0.022], 0xf8fafc, 0x7a1612);
        doorTag(hinge, '消防泵浦控制盤 · EVERGUSH', -PW / 2, PY + 1.36, 0.04, 0.10, '#0f172a');
        [-0.32, 0.32].forEach(function (dx, i) {
          var meter = mountedBox(hinge, [0.34, 0.30, 0.03], [-PW / 2 + dx, PY + 0.96, 0.03], 0xf1f5f9, 0x334155);
          meter.userData.clickAction = 'toggle:coversOpen';
          doorTag(hinge, i ? 'A' : 'V', -PW / 2 + dx, PY + 0.96, 0.06, 0.12, '#0f172a');
        });
        var pumpRunning = !!(pr && pr.running), powered = !(pr && !pr.panelPower);
        var lamps = [['Run', 0xef4444, pumpRunning], ['Stop', 0x22c55e, powered && !pumpRunning], ['Overload', 0xf97316, !!s.overload], [L('Cạn nước', '缺水', 'Low water'), 0xf97316, !!s.lowWater]];
        lamps.forEach(function (lp, i) {
          var x = -PW / 2 - 0.48 + i * 0.32, y = PY + 0.40;
          var lamp = glowLamp(lp[1], lp[2], 0.07); lamp.position.set(x, y, 0.06); hinge.add(lamp);
          doorTag(hinge, lp[0], x, y - 0.15, 0.05, 0.075);
        });
        var knob = cyl(0.09, 0.09, 0.05, 18, 0x1f2937, { noEdge: true }); knob.rotation.x = Math.PI / 2;
        knob.position.set(-PW / 2 - 0.30, PY - 0.20, 0.05); hinge.add(knob);
        var mode = s.panelMode || 'auto';
        var bar = mountedBox(hinge, [0.025, 0.15, 0.02], [0, 0, 0], 0xf8fafc, false);
        bar.position.set(-PW / 2 - 0.30, PY - 0.20, 0.08); bar.rotation.z = mode === 'manual' ? 0.7 : mode === 'auto' ? -0.7 : 0;
        doorTag(hinge, 'Manual · Stop · Auto', -PW / 2 - 0.30, PY - 0.42, 0.05, 0.072);
        doorTag(hinge, mode.toUpperCase(), -PW / 2 - 0.30, PY - 0.55, 0.05, 0.08, mode === 'auto' ? '#86efac' : '#fca5a5');
        var bz = cyl(0.07, 0.07, 0.04, 16, 0x1f2937, { noEdge: true }); bz.rotation.x = Math.PI / 2;
        bz.position.set(-PW / 2 + 0.30, PY - 0.20, 0.05); hinge.add(bz);
        doorTag(hinge, 'OFF · Alarm · On', -PW / 2 + 0.30, PY - 0.42, 0.05, 0.072);
        if (!open) tag(panel, L('Nhấn cửa tủ để mở', '點擊盤門開啟', 'Click the door to open'), 0, PY - 1.30, 0.26, 0.08);
        tag(panel, L('Tủ điều khiển bơm', '泵浦控制盤', 'Pump control panel'), 0, PY + PH / 2 + 0.12, 0.2, 0.09);

        // EVERGUSH FF-series pump set (catalogue page 1–2): main pump + motor, jockey pump and pressure tank.
        var set = new THREE.Group(); set.position.set(3.38, -0.18, 0.40); set.scale.setScalar(0.62); g.add(set);
        mountedBox(set, [1.55, 0.10, 0.80], [0, 0.05, 0], 0xb91c1c, 0x5f0f0f);
        var motorBody = cyl(0.23, 0.23, 0.62, 24, 0xc81e1e, { metal: 0.35 }); motorBody.rotation.z = Math.PI / 2; motorBody.position.set(-0.32, 0.36, 0.08); set.add(motorBody);
        [-0.58, -0.06].forEach(function (x) { var cap = cyl(0.245, 0.245, 0.05, 24, 0x7f1d1d); cap.rotation.z = Math.PI / 2; cap.position.set(x, 0.36, 0.08); set.add(cap); });
        mountedBox(set, [0.18, 0.12, 0.14], [-0.32, 0.64, 0.08], 0x7f1d1d, 0x3f0a0a);
        var shaftGroup = new THREE.Group(); shaftGroup.position.set(0.06, 0.36, 0.08); set.add(shaftGroup);
        mountedBox(shaftGroup, [0.12, 0.22, 0.22], [0, 0, 0], 0xfbbf24, 0x92400e);
        mountedBox(shaftGroup, [0.13, 0.05, 0.23], [0, 0, 0], 0x1f2937, false);
        if (pumpRunning) anim.spinners.push({ obj: shaftGroup, axis: 'x', speed: 0.5 });
        var volute = cyl(0.24, 0.24, 0.20, 22, 0xb91c1c, { metal: 0.4 }); volute.rotation.z = Math.PI / 2; volute.position.set(0.30, 0.36, 0.08); set.add(volute);
        var suction = cyl(0.08, 0.08, 0.30, 16, 0xb91c1c); suction.rotation.z = Math.PI / 2; suction.position.set(0.53, 0.36, 0.08); set.add(suction);
        var riserPipe = cyl(0.07, 0.07, 1.05, 16, 0xb91c1c); riserPipe.position.set(0.30, 1.02, 0.08); set.add(riserPipe);
        var gateWheel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 18), std(0xdc2626, { metal: 0.5 })); gateWheel.position.set(0.30, 1.22, 0.20); set.add(gateWheel);
        var tank = cyl(0.17, 0.17, 1.35, 22, 0xd12a22, { metal: 0.3 }); tank.position.set(-0.45, 0.78, -0.25); set.add(tank);
        var tankTop = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd12a22, { metal: 0.3 })); tankTop.position.set(-0.45, 1.455, -0.25); set.add(tankTop);
        var jockey = cyl(0.07, 0.07, 0.62, 16, 0xcbd5e1, { metal: 0.6 }); jockey.position.set(0.62, 0.42, -0.22); set.add(jockey);
        var jockeyMotor = cyl(0.09, 0.09, 0.22, 16, 0x1f2937); jockeyMotor.position.set(0.62, 0.84, -0.22); set.add(jockeyMotor);
        tag(set, 'EVERGUSH FF-series', 0, 1.82, 0.1, 0.17);
        tag(set, pumpRunning ? L('Bơm chính: ĐANG CHẠY', '主泵：運轉中', 'Main pump: RUNNING') : L('Bơm chính: dừng', '主泵：停止', 'Main pump: stopped'), 0, 1.62, 0.1, 0.13, pumpRunning ? '#fca5a5' : '#cbd5e1');
        tag(set, L('Bơm bù áp', '穩壓泵', 'Jockey pump'), 0.75, 1.10, -0.1, 0.11);
        tag(set, L('Bình áp', '壓力罐', 'Pressure tank'), -0.62, 1.40, -0.1, 0.11);
        if (s.lowWater) tag(set, L('Bể nước cạn', '水池缺水', 'Tank low water'), 0.9, 0.25, 0.3, 0.12, '#fdba74');
        break;
      }

      case 'fan_panel': {
        // Lesson 13 · 7. FAN.dwg: GD40 domino, two fan control panels 排煙風機控制盤 and two SAD-T8 axial fans.
        var fd = sim.fans, open = !!s.coversOpen;
        var frows = ['LA+', 'LA-', 'LB+', 'LB-'];
        var fblock = buildDomino(frows.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
        fblock.group.position.set(-2.47, 1.36, -0.05);
        fblock.group.scale.setScalar(1.7); fblock.group.userData.inspect = 'domino'; g.add(fblock.group);
        root.FAWired.DamperWiring.align(fblock.group, fblock.poles[0][0], 0);
        frows.forEach(function (pin, i) {
          screws.push({ key: 'DOM:' + pin, mesh: fblock.poles[i][0] });
          terminalSides['DOM:' + pin] = fblock.poles[i][1];
        });
        details.domino = { part: fblock.group, anchor: fblock.cover, name: 'GD40-25A-12P' };

        function fcap(parent, text, x, y, z, h, opts) {
          var tag = label(text, Object.assign({ h: h || 0.06 }, opts || {}));
          tag.position.set(x, y, z); parent.add(tag); return tag;
        }
        function tube(parent, pts, radius, color) {
          for (var i = 1; i < pts.length; i++) {
            var a = new THREE.Vector3().fromArray(pts[i - 1]), b = new THREE.Vector3().fromArray(pts[i]);
            var len = a.distanceTo(b);
            var seg = cyl(radius, radius, len, 10, color, { noEdge: true, rough: 0.7 });
            seg.position.copy(a).add(b).multiplyScalar(0.5);
            seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
            parent.add(seg);
            var joint = sphere(radius, color); joint.position.copy(b); parent.add(joint);
          }
        }
        var names = [
          { vi: 'Quạt hút khói 排煙機', zh: '排煙機', en: 'Smoke exhaust fan 排煙機' },
          { vi: 'Quạt cấp khí bù 補風機', zh: '補風機', en: 'Make-up air fan 補風機' }
        ];
        fd.units.forEach(function (u, i) {
          var k = i + 1, X = i * 3.20, fan = 'FAN' + k;
          var title = L(names[i].vi, names[i].zh, names[i].en);
          // ---- Fan control panel 排煙風機控制盤 (illustrative steel cabinet, terminal names from the drawing)
          var panel = new THREE.Group(); panel.position.set(-0.15 + X, 1.03, 0); g.add(panel);
          var PW = 0.86, PH = 1.34;
          mountedBox(panel, [PW, PH, 0.02], [0, 0, -0.095], 0xd5d9d6, 0x7b8388);
          [-1, 1].forEach(function (side) {
            mountedBox(panel, [0.03, PH, 0.25], [side * (PW / 2 - 0.015), 0, 0.02], 0xc9ced0, 0x6f777c);
            mountedBox(panel, [PW, 0.03, 0.25], [0, side * (PH / 2 - 0.015), 0.02], 0xc9ced0, 0x6f777c);
          });
          mountedBox(panel, [PW - 0.08, PH - 0.08, 0.01], [0, 0, -0.08], 0xeef0ec, false);
          // DIN gear seen when the door is open: MCB, contactor, overload relay, control relay.
          mountedBox(panel, [0.035, PH - 0.16, 0.012], [0.21, 0, -0.07], 0x9aa3a8, false);
          mountedBox(panel, [0.20, 0.15, 0.11], [0.21, 0.47, -0.02], 0x2f3438, 0x15191c);
          var coil = mountedBox(panel, [0.20, 0.22, 0.13], [0.21, 0.22, -0.01], u.running ? 0x3f4a40 : 0x34383c, 0x15191c);
          mountedBox(panel, [0.12, 0.05, 0.004], [0.21, 0.27, 0.058], u.running ? 0x34d399 : 0x6b7280, false);
          mountedBox(panel, [0.20, 0.14, 0.11], [0.21, -0.01, -0.02], u.tripped ? 0x7a2f22 : 0x3a3f43, 0x15191c);
          mountedBox(panel, [0.04, 0.04, 0.01], [0.27, 0.01, 0.04], u.tripped ? 0xf59e0b : 0x6b5d2a, false);
          mountedBox(panel, [0.12, 0.20, 0.10], [0.21, -0.27, -0.025], 0xf1f2ef, 0x8a9096);
          if (open) {
            fcap(panel, 'MCB 3P', 0.21, 0.58, 0.06, 0.04);
            fcap(panel, L('Contactor', '接觸器', 'Contactor'), 0.21, 0.36, 0.08, 0.04);
            fcap(panel, L('Rơ-le nhiệt', '積熱電驛', 'Overload'), 0.21, 0.09, 0.08, 0.04);
            fcap(panel, L('Rơ-le', '繼電器', 'Relay'), 0.21, -0.40, 0.08, 0.04);
          }
          // Terminal strip: 啟動點 START1/2, 運轉監視 RUN1/2, 故障監視 FLT1/2 and the two internal 6.8 kΩ EOLs.
          mountedBox(panel, [0.10, 0.98, 0.05], [-0.27, 0.05, 0.06], 0xf0c419, 0x7a6410);
          var rows = [['START1', 0.50], ['START2', 0.40], ['RUN1', 0.15], ['RUN2', 0.05], ['FLT1', -0.25], ['FLT2', -0.35]];
          function flug(key, x, y, text) {
            var pin = screw(key, true); pin.scale.setScalar(0.48); pin.position.set(x, y, 0.106); panel.add(pin);
            screws.push({ key: key, mesh: pin });
            if (!open && !/^EOL/.test(key)) {
              var gland = cyl(0.019, 0.019, 0.055, 12, 0x46535c);
              gland.rotation.z = Math.PI / 2; gland.position.set(-PW / 2 - 0.01, y, 0.106);
              panel.add(gland); cableEntries.push({ key: key, mesh: gland });
            }
            if (open && text) fcap(panel, text, x - 0.115, y, 0.15, 0.042);
            return pin;
          }
          rows.forEach(function (r) { flug(fan + ':' + r[0], -0.27, r[1], r[0]); });
          [['EOLR' + k, 0.15, 0.05], ['EOLF' + k, -0.25, -0.35]].forEach(function (e) {
            var body = buildResistor(6800, 0.06, 0.017);
            body.rotation.z = -Math.PI / 2; body.position.set(-0.06, (e[1] + e[2]) / 2, 0.115); panel.add(body);
            flug(e[0] + ':A', -0.06, e[1], ''); flug(e[0] + ':B', -0.06, e[2], '');
            if (open) fcap(panel, '6.8 kΩ', 0.04, (e[1] + e[2]) / 2, 0.15, 0.038, { color: '#e9d5ff', border: 'rgba(168,85,247,0.8)' });
          });
          if (open) {
            fcap(panel, '啟動點', -0.27, 0.60, 0.15, 0.042);
            fcap(panel, '運轉監視', -0.27, 0.25, 0.15, 0.042);
            fcap(panel, '故障監視', -0.27, -0.15, 0.15, 0.042);
          }
          root.FAWired.DamperWiring.align(panel, screws.find(function (p) { return p.key === fan + ':START1'; }).mesh, 0);
          // Hinged door with nameplate, RUN / TRIP lamps and the Hand-Off-Auto selector.
          var door = new THREE.Group(), angle = open ? 1.40 : 0;
          door.rotation.y = angle;
          door.position.set(PW / 2 * (1 - Math.cos(angle)), 0, 0.16 + PW / 2 * Math.sin(angle));
          panel.add(door);
          var leaf = mountedBox(door, [PW, PH, 0.03], [0, 0, 0], 0xd9dcd8, 0x7b8388);
          leaf.userData.clickAction = 'toggle:coversOpen';
          mountedBox(door, [0.56, 0.12, 0.006], [0, 0.50, 0.018], 0xffffff, 0x2f6b3a);
          fcap(door, '排煙風機控制盤', 0, 0.50, 0.03, 0.05, { color: '#14532d', bg: '#ffffff', border: 'rgba(20,83,45,0.6)' });
          var lamps = [[L('Nguồn', '電源', 'Power'), 0xf8fafc, true, -0.20], [L('Chạy', '運轉', 'Run'), 0x22c55e, u.running, 0], [L('Sự cố', '故障', 'Trip'), 0xf59e0b, u.tripped, 0.20]];
          lamps.forEach(function (lp) {
            var lamp = glowLamp(lp[1], !!lp[2], 0.045); lamp.position.set(lp[3], 0.25, 0.04); door.add(lamp);
            fcap(door, lp[0], lp[3], 0.17, 0.03, 0.036);
          });
          var dial = cyl(0.075, 0.075, 0.025, 24, 0x1f2937); dial.rotation.x = Math.PI / 2; dial.position.set(0, -0.12, 0.03); door.add(dial);
          var handle = mountedBox(door, [0.03, 0.12, 0.03], [0, -0.12, 0.05], 0xe5e7eb, 0x374151);
          handle.rotation.z = { hand: 0.75, off: 0, auto: -0.75 }[u.mode] || 0;
          fcap(door, L('Tay', '手', 'H'), -0.12, -0.02, 0.03, 0.034);
          fcap(door, L('Tắt', '停', 'O'), 0, 0.0, 0.03, 0.034);
          fcap(door, L('TĐ', '自', 'A'), 0.12, -0.02, 0.03, 0.034);
          mountedBox(door, [0.03, 0.16, 0.03], [PW / 2 - 0.06, -0.20, 0.03], 0x4b5563, 0x111827);
          fcap(panel, L('Tủ điều khiển quạt · ', '風機控制盤 · ', 'Fan control panel · ') + fan, 0, PH / 2 + 0.10, 0.20, 0.075);
          if (open) {
            panel.userData.inspect = 'fan-panel-' + k;
            details['fan-panel-' + k] = { part: panel, anchor: panel, name: title, minHeight: 1.70 };
          }

          // ---- System Fan SAD-T8 axial fan, round case, direct drive (catalogue FAN.pdf p.21–23)
          var unit = new THREE.Group(); unit.position.set(-0.15 + X, 2.62, -0.10); g.add(unit);
          var R = 0.48, depth = 0.40;
          var shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, depth, 48, 1, true), std(0xe7ebee, { metal: 0.35, rough: 0.4 }));
          shell.material.side = THREE.DoubleSide; shell.rotation.x = Math.PI / 2; unit.add(shell);
          [-1, 1].forEach(function (side) {
            var flange = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.022, 10, 48), std(0xcfd5d9, { metal: 0.5, rough: 0.35 }));
            flange.position.z = side * depth / 2; unit.add(flange);
          });
          var backPlate = new THREE.Mesh(new THREE.CircleGeometry(R - 0.01, 40), std(0x2b3136, { rough: 0.8 }));
          backPlate.position.z = -depth / 2 + 0.01; unit.add(backPlate);
          var motor = cyl(0.15, 0.15, 0.26, 24, 0x8f1d1d, { metal: 0.3 }); motor.rotation.x = Math.PI / 2; motor.position.z = -0.08; unit.add(motor);
          [0, 1, 2, 3].forEach(function (j) {
            var strut = mountedBox(unit, [0.03, R, 0.02], [0, 0, -0.10], 0x9aa3a8, false);
            strut.rotation.z = j * Math.PI / 2 + Math.PI / 4; strut.position.set(Math.cos(j * Math.PI / 2 + Math.PI / 4 + Math.PI / 2) * R / 2, Math.sin(j * Math.PI / 2 + Math.PI / 4 + Math.PI / 2) * R / 2, -0.10);
          });
          var rotor = new THREE.Group(); rotor.position.z = 0.09; unit.add(rotor);
          var hub = cyl(0.10, 0.10, 0.08, 24, 0xbfc5c9, { metal: 0.7, rough: 0.25 }); hub.rotation.x = Math.PI / 2; rotor.add(hub);
          for (var b = 0; b < 9; b++) {
            var arm = new THREE.Group(); arm.rotation.z = b * 2 * Math.PI / 9; rotor.add(arm);
            var blade = mountedBox(arm, [0.10, R - 0.13, 0.012], [0, 0.10 + (R - 0.13) / 2, 0], 0xb9c0c5, 0x7d868c, { metal: 0.6, rough: 0.3 });
            blade.rotation.y = 0.55;
          }
          if (u.running) anim.spinners.push({ obj: rotor, axis: 'z', speed: 0.32 });
          // Terminal box on the case and the illustrative 3-phase 380 V feeder from the panel (not graded).
          var tbox = mountedBox(unit, [0.16, 0.12, 0.12], [R + 0.07, 0, 0], 0x7d868c, 0x3b4248);
          fcap(unit, 'SAD-T8 · 3φ 380 V · 3–4 kW', 0, -R - 0.09, depth / 2 + 0.05, 0.055);
          fcap(unit, L('Động cơ chịu nhiệt 250–300 °C / 2 h', '耐熱馬達 250–300 °C / 2 h', 'Fire-rated motor 250–300 °C / 2 h'), 0, -R - 0.17, depth / 2 + 0.05, 0.05);
          fcap(unit, title, 0, R + 0.11, depth / 2 + 0.05, 0.075);
          var px = -0.15 + X;
          tube(g, [[px + 0.28, 1.03 + PH / 2 + 0.04, -0.02], [px + 0.28, 1.95, -0.02], [px + 0.66, 1.95, -0.02], [px + 0.66, 2.62, -0.02], [px + R + 0.15, 2.62, -0.10]], 0.022, 0x1f2328);
          fcap(g, '3φ 380 V', px + 0.66, 2.28, 0.06, 0.05, { color: '#cbd5e1' });
          if (open) {
            unit.userData.inspect = 'fan-' + k;
            details['fan-' + k] = { part: unit, anchor: unit, name: 'SAD-T8 · ' + title, minHeight: 1.30 };
          }
        });
        break;
      }
      case 'dual_dampers': {
        var d = sim.dampers, exposed = s.coversOpen;
        var rows = ['LA+', 'LA-', 'LB+', 'LB-', 'S+', 'S-'];
        var block = buildDomino(rows.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
        block.group.position.set(-2.47, 1.36, -0.05);
        block.group.scale.setScalar(1.7); block.group.userData.inspect = 'domino'; g.add(block.group);
        root.FAWired.DamperWiring.align(block.group, block.poles[0][0], 0);
        rows.forEach(function (pin, i) {
          screws.push({ key: 'DOM:' + pin, mesh: block.poles[i][0] });
          terminalSides['DOM:' + pin] = block.poles[i][1];
        });
        details.domino = { part: block.group, anchor: block.cover, name: 'GD40-25A-12P' };

        function caption(parent, text, x, y, z, height) {
          var tag = label(text, { h: height || 0.065 });
          tag.position.set(x, y, z); parent.add(tag);
        }
        function lug(parent, key, x, y, z, text, labelDy) {
          var pin = screw(key, !!key); pin.scale.setScalar(0.48); pin.position.set(x,y,z); parent.add(pin);
          if (key) {
            screws.push({ key: key, mesh: pin });
            if (!exposed && !key.startsWith('EOL')) {
              var gland = cyl(0.019,0.019,0.055,12,0x46535c);
              var edgeX = key.startsWith('PUSH') ? (key === 'PUSH:PARK' ? 0.38 : -0.38) : -0.225;
              gland.rotation.z = Math.PI / 2;
              gland.position.set(edgeX, y, z);
              parent.add(gland); cableEntries.push({ key: key, mesh: gland });
              if (/^(INLET|EXHAUST):/.test(key) && !(key.startsWith('EXHAUST:FB'))) {
                var outlet = gland.clone();
                outlet.position.x = 0.225;
                parent.add(outlet);
                terminalSides[key] = outlet;
              }
            }
          }
          if (exposed && text) caption(parent,text,x + 0.082,y + (labelDy || 0),z + 0.035,0.048);
        }
        function internalEol(parent, id, x, y, vertical) {
          var body = buildResistor(6800,0.16,0.026);
          body.position.set(x,y,0.115); parent.add(body);
          if (vertical) body.rotation.z = -Math.PI / 2;
          var dx = vertical ? 0 : 0.09, dy = vertical ? 0.09 : 0;
          lug(parent, id + ':A', x - dx, y + dy, 0.106, '');
          lug(parent, id + ':B', x + dx, y - dy, 0.106, '');
          if (exposed) caption(parent, '6.8 kΩ', x, y + (vertical ? 0.166 : 0.069), 0.15, 0.047);
        }
        // Damper units follow the site photos (DS-25001-2 / HINH ANH THU TE DAMPER):
        // a cream steel frame with parallel louvre blades and a full-width control box.
        // The make-up air damper (進風) has its box on top; the exhaust damper (排煙) has it at the bottom.
        // Lesson 11 (single: true) has one ceiling damper, white, with its control box along the bottom edge.
        var single = !!lesson.single;
        (single ? ['EXHAUST'] : ['INLET','EXHAUST']).forEach(function (id, k) {
          var i = single ? 1 : k;
          var unit = new THREE.Group(); unit.position.set(single ? 1.90 : 0.97 + i * 2.40, 2.63, 0);
          unit.scale.setScalar(1.18); g.add(unit);
          var cream = single ? 0xf5f5f1 : 0xeee8d8, creamEdge = single ? 0x9da3a6 : 0x9a9584, inner = single ? 0xe1e3e2 : 0xd9d3c3;
          var W = 1.40, cx = -0.36, hC = 0.56, hv = single ? 0.86 : i ? 0.98 : 0.60, rim = 0.05, boxY = -0.70;
          var louvreTop = boxY + (i ? hC / 2 + hv : -hC / 2), louvreBottom = louvreTop - hv;
          var top = i ? louvreTop : boxY + hC / 2, bottom = i ? boxY - hC / 2 : louvreBottom;
          // Wall panel around the recess.
          mountedBox(unit, [W + 0.34, top - bottom + 0.34, 0.02], [cx, (top + bottom) / 2, -0.095], single ? 0xe8e8e3 : 0xc99b6b, single ? 0xa7aaa8 : 0x8a6a48);
          // Outer frame.
          [[W + 2 * rim, rim, cx, top + rim / 2], [W + 2 * rim, rim, cx, bottom - rim / 2]].forEach(function (b) {
            mountedBox(unit, [b[0], b[1], 0.20], [b[2], b[3], 0.02], cream, creamEdge);
          });
          [-1, 1].forEach(function (side) {
            mountedBox(unit, [rim, top - bottom, 0.20], [cx + side * (W + rim) / 2, (top + bottom) / 2, 0.02], cream, creamEdge);
          });
          // Louvre section: dark gaps behind parallel blades.
          mountedBox(unit, [W, hv, 0.012], [cx, (louvreTop + louvreBottom) / 2, -0.075], 0x2a2e31, false);
          var pitch = 0.098, n = Math.round(hv / pitch); pitch = hv / n;
          var target = (i ? d.exhaustTarget : d.inletTarget) ? 1.05 : 0;
          for (var j = 0; j < n; j++) {
            var pivot = new THREE.Group(); pivot.position.set(cx, louvreTop - pitch * (j + 0.5), 0.0); unit.add(pivot);
            var blade = mountedBox(pivot, [W - 0.04, pitch * 0.94, 0.026], [0, 0, 0], cream, creamEdge);
            blade.rotation.x = 0.22;
            [-1, 1].forEach(function (side) {
              var rivet = cyl(0.008, 0.008, 0.01, 8, 0x5d6166, { noEdge: true });
              rivet.rotation.x = Math.PI / 2; rivet.position.set(side * (W / 2 - 0.09), -pitch * 0.25, 0.02); pivot.add(rivet);
            });
            anim.lerps.push({ key: id + j, target: target,
              apply: (function (p) { return function (v) { p.rotation.x = v; }; })(pivot) });
          }
          // Control box: back, walls and the parts seen in the opened box.
          mountedBox(unit, [W, hC, 0.012], [cx, boxY, -0.06], inner, false);
          mountedBox(unit, [W, 0.016, 0.18], [cx, boxY + (i ? hC / 2 : -hC / 2), 0.03], cream, creamEdge);
          var actuator = mountedBox(unit, [0.24, 0.34, 0.15], [cx + W / 2 - 0.17, boxY - 0.02, 0.02], 0x1f2326, 0x0c0e10);
          mountedBox(unit, [0.07, 0.09, 0.004], [cx + W / 2 - 0.22, boxY - 0.04, 0.097], 0xf2c230, false);
          mountedBox(unit, [0.20, 0.20, 0.04], [cx + 0.14, boxY + 0.02, -0.03], 0xf4f4f1, 0x8a9096);
          mountedBox(unit, [0.07, 0.13, 0.05], [cx - 0.12, boxY + 0.02, -0.025], 0x2e3438, 0x15191c);
          mountedBox(unit, [0.055, 0.08, 0.05], [cx - 0.12, boxY + 0.04, 0.025], 0xdfe6ea, 0x7d8a92);
          if (exposed) {
            caption(unit, i ? 'IO' : 'IO', cx + 0.14, boxY + 0.17, 0.09, 0.04);
            caption(unit, L('Mô-tơ', '馬達', 'Motor'), cx + W / 2 - 0.17, boxY + 0.20, 0.12, 0.04);
            caption(unit, L('Rơ-le', '繼電器', 'Relay'), cx - 0.12, boxY + 0.13, 0.09, 0.04);
          }
          var motor = new THREE.Group(); motor.position.set(-0.74, -0.79, 0); unit.add(motor);
          mountedBox(motor, [0.11, 0.48, 0.05], [-0.135, 0.09, 0.055], 0xf0c419, 0x7a6410);
          ['CLOSE','COM','OPEN','FBA','FBB'].forEach(function (pin,k) {
            var pinLabel = [L('Đóng','關','Close'), 'COM', L('Mở','開','Open'), 'FB A', 'FB B'][k];
            lug(motor, id + ':' + pin, -0.135, 0.29 - k * 0.10, 0.106, pinLabel, 0.044);
          });
          if (!i || single) internalEol(motor, 'EOLV', 0.20, 0.09, true);
          // Hinged front cover with nameplate, indicator and (make-up air) push plate.
          var angle = exposed ? 1.35 : 0;
          var hinge = new THREE.Group(); hinge.position.set(cx, boxY + hC / 2, 0.16); hinge.rotation.x = -angle; unit.add(hinge);
          var cover = mountedBox(hinge, [W, hC, 0.03], [0, -hC / 2, 0], cream, creamEdge);
          cover.userData.clickAction = 'toggle:coversOpen';
          mountedBox(hinge, [0.40, 0.11, 0.008], [-0.12, -hC / 2 + 0.09, 0.02], 0xffffff, 0xc8312e);
          mountedBox(hinge, [0.34, 0.05, 0.008], [-0.12, -hC / 2 - 0.06, 0.02], 0x9aa0a4, 0x5e6468);
          mountedBox(hinge, [0.04, 0.035, 0.012], [-0.01, -hC / 2 - 0.06, 0.026], d.command ? 0xff3b30 : 0x8e2a26, false);
          if (!i) {
            mountedBox(hinge, [0.12, 0.17, 0.014], [W / 2 - 0.28, -hC / 2 + 0.04, 0.022], 0xf6f7f8, 0x9aa2a8);
            var knob = cyl(0.035, 0.035, 0.02, 18, 0xd8322b, { noEdge: true });
            knob.rotation.x = Math.PI / 2; knob.position.set(W / 2 - 0.28, -hC / 2 + 0.02, 0.036); hinge.add(knob);
          }
          if (!exposed) caption(hinge, single ? '室內排煙閘門' : i ? '排煙閘門' : '進風防火閘門', -0.12, -hC / 2 + 0.09, 0.06, 0.045);
          var valveName = single ? L('Van hút khói hành lang','室內排煙閘門','Indoor smoke damper') : i ? L('Van hút khói','排煙閘門','Exhaust') : L('Van lấy gió','進風閘門','Inlet');
          root.FAWired.DamperWiring.align(unit, screws.find(function (p) { return p.key === id + ':CLOSE'; }).mesh, 0);
          caption(unit, valveName, cx, top + 0.14, 0.20, 0.11);
          if (exposed) {
            var detailKey = 'damper-' + id.toLowerCase();
            unit.userData.inspect = detailKey;
            details[detailKey] = { part: motor, anchor: motor, name: valveName, minHeight: 1.85 };
          }
          if (!exposed) caption(unit, 'DC 24 V', cx + W / 2 - 0.17, boxY - 0.17, 0.21, 0.042);
        });
        var station=new THREE.Group(); station.position.set(3.12, 0.53, 0); station.scale.set(0.97, 1.12, 1); g.add(station);
        mountedBox(station,[0.73,0.76,0.17],[0,0,-0.02],0x5c6971,0x34434d);
        var contacts = single ? [['3', 'COM', 0.12], ['4', 'NO', -0.12], ['5', 'NC', -0.214]] : [
          ['1', '1 +', 0.302], ['2', '2 −', 0.211], ['3', '3 COM', 0.12],
          ['4', '4 NO', -0.12], ['5', '5 NC', -0.214], ['PARK', 'CHỜ', -0.309]
        ];
        contacts.forEach(function (contact) {
          var pin = contact[0], x = pin === 'PARK' ? 0.12 : -0.245;
          lug(station, pin === '5' ? null : 'PUSH:' + pin, x, contact[2], 0.106, contact[1],
            pin === '3' || pin === 'PARK' ? 0.041 : pin === '4' ? -0.041 : 0);
        });
        root.FAWired.DamperWiring.align(station, screws.find(function (p) { return p.key === (single ? 'PUSH:3' : 'PUSH:1'); }).mesh, 0);
        internalEol(station, 'EOLP', 0.15, 0, true);
        var plate = new THREE.Group();
        var lidAngle = exposed ? 1.40 : 0;
        plate.rotation.y = lidAngle;
        plate.position.set(0.365 * (1 - Math.cos(lidAngle)), 0, 0.156 + 0.365 * Math.sin(lidAngle));
        station.add(plate);
        mountedBox(plate,[0.73,0.76,0.035],[0,0,0],0xd0d4d5,0x69747c);
        var push=mountedBox(plate,[0.36,0.45,0.04],[0,-0.015,0.033],(single ? d.manual : d.indication)?0xe45348:0x9a3734,0x632e2b);
        push.userData.clickAction='toggle:manualPress';
        caption(plate,'PUSH',0,0.02,0.063,0.073);
        caption(station,single ? L('Hộp mở tay','手動開關','Manual switch') : L('Nút mở tại chỗ','排煙手動開關','Manual station'),0,0.493,0.14,0.101);
        plate.userData.clickAction='toggle:manualPress';
        break;
      }
      case 'smoke_damper': {
        var n = 1;
        var open = !!(s.power24On && (s.relayActive || s.manualOpen));
        for (var k2 = 0; k2 < n; k2++) {
          var oy = n === 2 ? 0.55 + k2 * 0.85 : 0.9;
          var frm = box(1.1, 0.7, 0.4, 0x94a3b8, 0x334155); frm.position.set(0, oy, -0.1); g.add(frm);
          for (var b = 0; b < 4; b++) {
            var bp = new THREE.Group(); bp.position.set(0, oy - 0.24 + b * 0.16, 0.11);
            var blade = box(0.98, 0.13, 0.02, 0xe2e8f0, 0x475569); bp.add(blade);
            bp.userData = {}; blade.userData = { clickAction: 'toggle:relayActive' };
            g.add(bp);
            anim.lerps.push({ key: 'blade' + k2 + '_' + b, target: open ? 1.35 : 0, apply: (function (o) { return function (v) { o.rotation.x = v; }; })(bp) });
          }
          var act = box(0.18, 0.18, 0.18, 0x1e293b); act.position.set(0.66, oy, 0); g.add(act);
          var dl = label(n === 2 ? (k2 === 0 ? L('進風閘門 Cấp gió', '進風閘門', '進風閘門 Make-up') : L('排煙閘門 Hút khói', '排煙閘門', '排煙閘門 Exhaust')) : '室內排煙閘門', { h: 0.07 });
          dl.position.set(0, oy + 0.45, 0); g.add(dl);
        }
        if (lesson.sceneType === 'smoke_damper') {
          var mbox = box(0.3, 0.4, 0.1, 0xdc2626); mbox.position.set(-0.75, 0.4, 0.1);
          mbox.userData = { clickAction: 'toggle:manualOpen' }; g.add(mbox);
          var ml = label('手動開關', { h: 0.06 }); ml.position.set(-0.75, 0.7, 0.1); g.add(ml);
        }
        break;
      }

      case 'exhaust_fan': {
        var housing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 12, 32), std(0x64748b, { metal: 0.5 }));
        housing.position.set(0, 1.0, 0); g.add(housing);
        var drum = cyl(0.55, 0.55, 0.5, 32, 0x475569, { opacity: 0.4 }); drum.rotation.x = Math.PI / 2; drum.position.set(0, 1.0, -0.25); g.add(drum);
        var rotor = new THREE.Group(); rotor.position.set(0, 1.0, 0.02);
        for (var bb = 0; bb < 6; bb++) {
          var bl2 = box(0.12, 0.46, 0.02, s.fanStartCmd ? 0xf59e0b : 0xcbd5e1, 0x334155);
          bl2.position.y = 0.24; var arm = new THREE.Group(); arm.rotation.z = bb * Math.PI / 3; arm.add(bl2); rotor.add(arm);
        }
        var hub = cyl(0.08, 0.08, 0.06, 14, 0x1e293b); hub.rotation.x = Math.PI / 2; rotor.add(hub);
        g.add(rotor);
        if (sim.loadActive) anim.spinners.push({ obj: rotor, axis: 'z', speed: 0.32 });
        var stand = box(0.8, 0.45, 0.4, 0x334155); stand.position.y = 0.22; g.add(stand);
        var st = [['DAMPER', s.damperOpen], ['5-10s', s.delayDone], ['FAULT', s.fanFault]];
        st.forEach(function (x, i) {
          var l = glowLamp(i === 2 ? 0xef4444 : 0x22c55e, !!x[1], 0.04); l.position.set(-0.2 + i * 0.2, 0.3, 0.21); g.add(l);
        });
        var lb = label('排煙機 Smoke Exhaust Fan', { h: 0.08 }); lb.position.set(0, 1.75, 0); g.add(lb);
        break;
      }

      case 'multi_shutter':
      case 'fire_shutter': {
        function assembly(g, shutter, suffix) {
          function device(name) {
            if (!suffix) return name;
            var towerNames = { SHUTTER: 'PANEL', EOL10: 'R10_', EOL68: 'R68_' };
            return (towerNames[name] || name) + suffix;
          }
          function shutterLabel(text, x, y, z, size) {
            var tag = label(text, { h: size || 0.064 });
            tag.position.set(x, y, z);
            g.add(tag);
          }
          function shutterPin(dev, pin, x, y, z, connected, parent) {
            var key = connected ? device(dev) + ':' + pin : null;
            var terminal = screw(key, connected);
            terminal.scale.setScalar(0.56);
            terminal.position.set(x, y, z);
            (parent || g).add(terminal);
            if (key) screws.push({ key: key, mesh: terminal });
          }
          var xDoor = 1.52;
          mountedBox(g, [1.81, 0.24, 0.34], [xDoor, 2.28, 0.02], 0x727d85, 0x334155);
          [-1, 1].forEach(function (side) {
            mountedBox(g, [0.075, 1.99, 0.13], [xDoor + side * 0.85, 1.17, 0.02], 0x697784, 0x334155);
          });
          var slats = new THREE.Group();
          slats.name = 'Rolling shutter curtain';
          g.add(slats);
          for (var i = 0; i < 25; i++) {
            mountedBox(slats, [1.65, 0.069, 0.045], [xDoor, -i * 0.075, 0.048], i % 2 ? 0xb5bcc2 : 0xa6afb6, 0x727d85);
          }
          var cam = mountedBox(g, [0.109, 0.046, 0.061], [2.37, 2.05, 0.083], 0x64748b, 0x334155);
          anim.lerps.push({ key: 'fire-shutter-height' + suffix, initial: 2, target: shutter.atLimit || shutter.descending ? 25 : 2, apply: function (value) {
            slats.position.y = 2.13;
            slats.children.forEach(function (slat, index) { slat.visible = index < value; });
            cam.position.y = slats.position.y - (Math.ceil(value) - 1) * 0.075;
          } });
          shutterLabel(suffix ? L('Cửa ', '捲門 ', 'Shutter ') + suffix : '60A · C1-A6-03-01', xDoor, 2.50, 0.23);
          if (!suffix) {
            mountedBox(g, [0.29, 0.24, 0.20], [2.60, 2.27, 0.02], 0x4b5563, 0x273343);
            ['DOWN', 'COM'].forEach(function (pin, i) {
              shutterPin('MOTOR', pin, 2.54 + i * 0.13, 2.24, 0.14, true);
            });
            shutterLabel(L('Mô-tơ', '馬達', 'Motor'), 2.60, 2.48, 0.20);
          }
          var buttonX = 2.63, buttonY = 1.08;
          var station = new THREE.Group();
          station.name = 'Local shutter button station';
          station.position.set(buttonX, buttonY, 0.015);
          g.add(station);
          mountedBox(station, [0.19, 0.34, 0.13], [0, 0, 0.035], 0xc5c9c7, 0x414e54);
          mountedBox(station, [0.145, 0.295, 0.025], [0, 0, 0.106], 0x403d39, 0x222926);
          [['up', '▲', 0x487751], ['stop', '■', 0xb3362e], ['down', '▼', 0x456884]].forEach(function (entry, i) {
            var y = 0.088 - i * 0.088;
            var key = mountedBox(station, [0.094, 0.056, 0.044], [0, y, 0.136], entry[2], 0x1c2326);
            key.name = 'Shutter button ' + entry[0];
            var icon = label(entry[1], { h: 0.037, fontSize: 35, bg: 'rgba(0,0,0,0)' });
            icon.position.set(0, y, 0.162); station.add(icon);
          });
          shutterLabel(L('Nút nhấn · chưa đấu', '現場按鈕 · 未接線', 'Local buttons · unwired'), buttonX, buttonY + 0.23, 0.17, 0.050);

          // XCKD2118N12, Schneider catalogue 21-14: metal housing and plastic roller lever.
          var limit = new THREE.Group();
          limit.name = 'Schneider XCKD2118N12';
          limit.position.set(2.51, 0.13, 0.06);
          limit.userData.inspect = 'shutter-limit' + suffix;
          g.add(limit);
          mountedBox(limit, [0.125, 0.256, 0.124], [0, 0, 0], 0x23476a, 0x132a3f, { metal: 0.28 });
          mountedBox(limit, [0.104, 0.158, 0.018], [0, -0.025, 0.069], 0x315b7b, 0x142d41);
          mountedBox(limit, [0.123, 0.049, 0.125], [0, 0.120, 0], 0x75828a, 0x39464d, { metal: 0.50 });
          [-1, 1].forEach(function (side) {
            var fastener = cyl(0.009, 0.009, 0.006, 12, 0x9ba9b3);
            fastener.rotation.x = Math.PI / 2;
            fastener.position.set(side * 0.042, 0.097, 0.068);
            limit.add(fastener);
          });
          var lever = new THREE.Group();
          lever.position.set(-0.015, 0.129, 0.070);
          lever.rotation.z = shutter.atLimit ? 1.08 : 0.55;
          if (!suffix) lever.userData.clickAction = 'toggle:shutterClosedPos';
          limit.add(lever);
          mountedBox(lever, [0.039, 0.104, 0.021], [0, 0.042, 0], 0xb4bfc4, 0x4b5860, { metal: 0.6 });
          var roller = cyl(0.036, 0.036, 0.030, 24, 0x272d31);
          roller.rotation.x = Math.PI / 2;
          roller.position.set(0, 0.095, 0.009);
          lever.add(roller);
          var axle = cyl(0.012, 0.012, 0.035, 16, 0xb9c4c9, { metal: 0.55 });
          axle.rotation.x = Math.PI / 2;
          axle.position.copy(roller.position);
          lever.add(axle);
          var gland = cyl(0.028, 0.024, 0.060, 14, 0x2b333a);
          gland.rotation.z = Math.PI / 2;
          gland.position.set(0.080, -0.094, 0.010);
          limit.add(gland);
          // Cutaway of the limit enclosure, with distinct command and position terminals.
          mountedBox(g, [0.41, 0.32, 0.06], [2.74, 0.205, 0.023], 0x899aa3, 0x3b4c55);
          [-1, 1].forEach(function (side) {
            mountedBox(g, [0.014, 0.32, 0.11], [2.74 + side * 0.20, 0.205, 0.071], 0x60737f, 0x344554);
            mountedBox(g, [0.40, 0.014, 0.11], [2.74, 0.205 + side * 0.155, 0.071], 0x60737f, 0x344554);
          });
          ['IN1', 'IN2'].forEach(function (pin, i) {
            var x = 2.66 + 0.13 * i;
            shutterPin('LIMIT', pin, x, 0.309, 0.124, !!suffix);
            if (suffix) shutterLabel(pin, x, 0.342, 0.148, 0.030);
          });
          var breakout = mountedBox(g, [0.203, 0.064, 0.052], [2.747, 0.16, 0.098], 0x334b5c, 0x243549);
          var leadPath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(2.608, 0.036, 0.070), new THREE.Vector3(2.670, 0.036, 0.070),
            new THREE.Vector3(2.748, 0.072, 0.090), new THREE.Vector3(2.748, 0.131, 0.090)
          ]);
          g.add(new THREE.Mesh(new THREE.TubeGeometry(leadPath, 12, 0.012, 8, false), std(0x25323b)));
          ['14', '13'].forEach(function (pin, i) {
            var x = 2.70 + i * 0.092;
            shutterPin('LIMIT', pin, x, 0.16, 0.137, true);
            shutterLabel(pin + ' NO', x, 0.212, 0.15, 0.033);
          });
          shutterLabel('XCKD2118N12', 2.72, 0.39, 0.16, 0.046);
          details['shutter-limit' + suffix] = { part: limit, anchor: breakout, name: 'XCKD2118N12' + (suffix ? ' · ' + suffix : '') };

          var panelSize = 0.64;
          var panel = new THREE.Group();
          panel.name = 'Shutter control cabinet';
          panel.position.set(xDoor + 0.47, 2.28, 0.247);
          panel.scale.set(0.59, 0.34, 0.64);
          g.add(panel);
          var shell = 0xe4e0d3, rim = 0x8a928f;
          mountedBox(panel, [panelSize, panelSize, 0.055], [0, 0, -0.055], shell, rim);
          [-1, 1].forEach(function (side) {
            mountedBox(panel, [0.031, panelSize, 0.20], [side * 0.305, 0, 0.024], shell, rim);
            mountedBox(panel, [0.61, 0.031, 0.20], [0, side * 0.305, 0.024], shell, rim);
          });
          mountedBox(panel, [0.56, 0.47, 0.028], [0, -0.013, -0.012], 0x38594e, 0x243732);
          mountedBox(panel, [0.14, 0.105, 0.10], [0.15, 0.185, 0.054], 0x74818b, 0x364353);
          mountedBox(panel, [0.185, 0.101, 0.04], [-0.15, 0.180, 0.028], 0x536578, 0x243447);
          var inputEol = buildResistor(10000, 0.088, 0.021);
          inputEol.position.set(-0.15, 0.180, 0.073);
          panel.add(inputEol);
          shutterPin('EOL10', 'A', -0.222, 0.180, 0.086, true, panel);
          shutterPin('EOL10', 'B', -0.078, 0.180, 0.086, true, panel);
          var eolTag = label('10 kΩ', { h: 0.042 });
          eolTag.position.set(-0.15, 0.248, 0.100);
          panel.add(eolTag);
          var door = new THREE.Group();
          door.position.set(0.314, 0, 0.127);
          door.rotation.y = s.shutterPanelOpen ? 1.8 : 0;
          door.userData.clickAction = 'toggle:shutterPanelOpen';
          panel.add(door);
          mountedBox(door, [0.63, 0.63, 0.041], [-0.314, 0, 0], shell, rim, { metal: 0.22 });
          mountedBox(door, [0.48, 0.23, 0.012], [-0.32, 0.129, 0.028], 0x333e44, 0x242b30);
          var title = label('鐵捲門控制盤', { h: 0.053, fontSize: 30, bg: '#333e44' });
          title.position.set(-0.32, 0.174, 0.046); door.add(title);
          ['POWER', 'FIRE', 'FAULT'].forEach(function (name, i) {
            var x = -0.46 + i * 0.14;
            var light = glowLamp([0x38a96a, 0xff322b, 0xf4ab31][i], i === 0 || i === 1 && shutter.branches.command, 0.022);
            light.position.set(x, 0.104, 0.053); door.add(light);
            var status = label(name, { h: 0.025, fontSize: 25, bg: '#333e44' });
            status.position.set(x, 0.062, 0.046); door.add(status);
          });
          mountedBox(door, [0.042, 0.12, 0.024], [-0.55, -0.10, 0.037], 0x525d64, 0x313a43);
          var cabinetPins = [
            ['L+', 'L+'], ['L-', 'L−'], ['BATT+', 'BAT+'], ['BATT-', 'BAT−'], ['AC 1', 'AC1'],
            ['FB NO', 'FB NO'], ['FB COM', 'FB C'], ['DOWN NO', 'DN NO'], ['DOWN NC', 'DN NC'], ['DOWN COM', 'DN C'],
            ['AC 2', 'AC2']
          ];
          var connectedPins = new Set(lesson.terminalPairs.flatMap(function (wire) { return [wire.from, wire.to]; }));
          cabinetPins.forEach(function (pin, i) {
            var key = device('SHUTTER') + ':' + pin[0], connected = connectedPins.has(key);
            var x = -0.224 + (i % 5) * 0.112;
            var y = 0.050 - Math.floor(i / 5) * 0.110;
            mountedBox(panel, [0.100, 0.061, 0.043], [x, y, 0.061], 0x2d353c, 0x161e24);
            shutterPin('SHUTTER', pin[0], x, y, 0.086, connected, panel);
            if (s.shutterPanelOpen) {
              var pinTag = label(pin[1], { h: 0.030 });
              pinTag.position.set(x, y + 0.046, 0.108);
              panel.add(pinTag);
            }
            if (connected && !s.shutterPanelOpen) {
              var gland = cyl(0.012, 0.012, 0.026, 16, 0x313b41);
              var input = pin[0] === 'L+' || pin[0] === 'L-';
              gland.rotation.z = Math.PI / 2;
              gland.position.set(input ? -0.328 : 0.328, (pin[0] === 'L+' || pin[0] === 'DOWN NO') ? 0.11 : -0.11, 0.094);
              panel.add(gland); cableEntries.push({ key: key, mesh: gland });
            }
          });

          var resistors = [['EOL68', '6.8 kΩ', 2.77, 0.238]];
          if (!suffix) resistors.push(['EOL33', '3.3 kΩ', 0.01, 0.99]);
          resistors.forEach(function (r) {
            var x = r[2], y = r[3];
            var depth = r[0] === 'EOL68' ? 0.072 : 0;
            var widthScale = r[0] === 'EOL33' ? 1.65 : 1;
            mountedBox(g, [0.185 * widthScale, 0.101 * widthScale, 0.04], [x, y, 0.03 + depth], 0x536578, 0x243447);
            var body = buildResistor(r[0] === 'EOL33' ? 3300 : 6800, 0.088 * widthScale, 0.021);
            body.position.set(x, y, 0.076 + depth); g.add(body);
            shutterPin(r[0], 'A', x - 0.072 * widthScale, y, 0.073 + depth, true);
            shutterPin(r[0], 'B', x + 0.072 * widthScale, y, 0.073 + depth, true);
            shutterLabel(r[1], x, y + (r[0] === 'EOL68' ? 0.033 : 0.095) * widthScale, 0.13 + depth, 0.042);
          });
        }
        if (sim.tower) {
          var dominoPins = ['LA+', 'LA-', 'LB+', 'LB-', 'P+', 'P-', 'S+', 'S-'];
          var built = buildDomino(dominoPins.map(function (pin) {
            return { key: pin[0] === 'P' ? null : 'DOM:' + pin, label: pin };
          }), false);
          built.group.position.set(-1.60, 1.66, -0.04);
          built.group.scale.setScalar(1.6);
          built.group.userData.inspect = 'domino';
          g.add(built.group);
          dominoPins.forEach(function (pin, i) {
            if (pin[0] === 'P') return;
            screws.push({ key: 'DOM:' + pin, mesh: built.poles[i][0] });
            terminalSides['DOM:' + pin] = built.poles[i][1];
          });
          details.domino = { part: built.group, anchor: built.cover, name: 'GD40-25A-12P' };
          sim.tower.doors.forEach(function (doorState, i) {
            var group = new THREE.Group();
            group.position.set(-0.68 + i * 2.08, 0.13, 0);
            group.scale.setScalar(0.77);
            g.add(group);
            assembly(group, { atLimit: doorState.closed, descending: doorState.moving, branches: { command: doorState.command } }, String(i + 1));
            buildRelaySample(group, details, screws, cableEntries, internalWires, i + 1, doorState.coil, s['relayOpen' + (i + 1)]);
          });
        } else {
          var shutter = sim.shutterState;
          assembly(g, shutter, '');
          // Bài 14 · domino as in 2.SO DO DAU DAY CUA SAP.dwg: LA± LB± P± between the 4100ES and the modules.
          var pins14 = ['LA+', 'LA-', 'LB+', 'LB-', 'P+', 'P-'];
          var block14 = buildDomino(pins14.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
          block14.group.position.set(-2.21, 1.37, -0.04);
          block14.group.scale.setScalar(1.4);
          block14.group.userData.inspect = 'domino';
          g.add(block14.group);
          pins14.forEach(function (pin, i) {
            screws.push({ key: 'DOM:' + pin, mesh: block14.poles[i][0] });
            terminalSides['DOM:' + pin] = block14.poles[i][1];
          });
          details.domino = { part: block14.group, anchor: block14.cover, name: 'GD40-25A-12P' };
          [-0.60, 0.01].forEach(function (x, i) {
            detector({ heat: true }, { id: 'DET' + (i + 1), x: x, y: 0.55, scale: 0.55, fitted: true,
              alarm: shutter.detectorAlarm && i === 0, pins: ['L1', 'C1', 'L2', 'C2'], title: 'CM-WS25L · ' + (i + 1) });
          });
        }
        break;
      }

      case 'atrium_panel': {
        var pnl = box(1.1, 1.5, 0.3, 0xb91c1c, 0x450a0a); pnl.position.y = 0.95; g.add(pnl);
        var lamps = [['電源', true, 0x22c55e], ['火災', s.startTrigger, 0xef4444], ['放水', s.panelRunning, 0x38bdf8]];
        lamps.forEach(function (lp, i) {
          var l = glowLamp(lp[2], !!lp[1], 0.06); l.position.set(-0.3 + i * 0.3, 1.45, 0.17); g.add(l);
          var t = label(lp[0], { h: 0.055 }); t.position.set(-0.3 + i * 0.3, 1.3, 0.2); g.add(t);
        });
        var sb = cyl(0.08, 0.08, 0.05, 14, 0xfacc15); sb.rotation.x = Math.PI / 2; sb.position.set(-0.2, 0.8, 0.17);
        sb.userData = { clickAction: 'toggle:startTrigger' }; g.add(sb);
        var rb = cyl(0.08, 0.08, 0.05, 14, 0x38bdf8); rb.rotation.x = Math.PI / 2; rb.position.set(0.2, 0.8, 0.17);
        rb.userData = { clickAction: 'toggle:panelRunning' }; g.add(rb);
        var lb = label('放水型設備控制盤 (AC220V)', { h: 0.08 }); lb.position.set(0, 1.9, 0); g.add(lb);
        break;
      }

      case 'deluge_zone': {
        var riser2 = cyl(0.13, 0.13, 1.6, 16, 0xdc2626); riser2.position.set(-0.3, 0.8, 0); g.add(riser2);
        var dv = cyl(0.26, 0.26, 0.34, 18, 0xb91c1c, { metal: 0.4 }); dv.position.set(-0.3, 0.6, 0); g.add(dv);
        var sol = box(0.18, 0.2, 0.18, 0xd4a017, 0x713f12, { metal: 0.6 }); sol.position.set(-0.05, 0.95, 0); g.add(sol);
        var discharge = !!(s.power24On && s.smokeCond && s.flameIr3 && !s.abortStop);
        var sl = glowLamp(0xf59e0b, discharge, 0.035); sl.position.set(-0.05, 1.1, 0.1); g.add(sl);
        var hpipe = cyl(0.07, 0.07, 1.0, 12, 0xdc2626); hpipe.rotation.z = Math.PI / 2; hpipe.position.set(0.2, 1.62, 0); g.add(hpipe);
        var noz = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 12), std(0x94a3b8, { metal: 0.6 })); noz.position.set(0.65, 1.52, 0); g.add(noz);
        if (discharge) {
          var spr = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 20, 1, true), std(0x38bdf8, { opacity: 0.45 }));
          spr.position.set(0.65, 0.78, 0); g.add(spr);
          anim.pulses.push({ mat: spr.material, base: 0.4, amp: 0.15 });
        }
        var ir = box(0.22, 0.18, 0.2, 0x1e293b); ir.position.set(0.55, 2.0, 0.1); ir.userData = { clickAction: 'toggle:flameIr3' }; g.add(ir);
        var irl = glowLamp(0xef4444, !!s.flameIr3, 0.035); irl.position.set(0.55, 2.0, 0.22); g.add(irl);
        detector({ heat: false }, { id: 'ZONE-SMOKE', x: 0.1, y: 2.05, scale: 0.39,
          fitted: true, pins: [], alarm: !!s.smokeCond, clickAction: 'toggle:smokeCond' });
        if (s.flameIr3) {
          var flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 10), std(0xf97316, { emissive: 0xf97316, ei: 1.6, opacity: 0.85 }));
          flame.position.set(0.65, 0.2, 0.2); g.add(flame);
          anim.pulses.push({ mat: flame.material, base: 0.75, amp: 0.2 });
        }
        var ab = cyl(0.07, 0.07, 0.05, 14, s.abortStop ? 0xfacc15 : 0x334155); ab.rotation.x = Math.PI / 2; ab.position.set(-0.7, 1.0, 0.1);
        ab.userData = { clickAction: 'toggle:abortStop' }; g.add(ab);
        var abl = label('放水停止', { h: 0.055 }); abl.position.set(-0.7, 1.15, 0.1); g.add(abl);
        var lb = label('放水模組箱 · 4090-9005 SRP · IR3', { h: 0.08 }); lb.position.set(0, 2.35, 0); g.add(lb);
        break;
      }

      case 'co2_system': {
        var released2 = !!(s.zone1Heat && s.zone2Heat);
        for (var cy = 0; cy < 3; cy++) {
          var bottle = cyl(0.16, 0.16, 1.2, 18, 0xdc2626, { metal: 0.3 }); bottle.position.set(-0.4 + cy * 0.38, 0.6, -0.1); g.add(bottle);
          var neck = cyl(0.07, 0.12, 0.14, 14, 0x9ca3af, { metal: 0.7 }); neck.position.set(-0.4 + cy * 0.38, 1.27, -0.1); g.add(neck);
        }
        var manifold = cyl(0.04, 0.04, 1.0, 10, 0x94a3b8, { metal: 0.7 }); manifold.rotation.z = Math.PI / 2; manifold.position.set(-0.02, 1.4, -0.1); g.add(manifold);
        var p4004 = box(0.5, 0.55, 0.18, 0xb91c1c); p4004.position.set(0.0, 1.85, -0.2); g.add(p4004);
        var lp = [['故障', s.co2Fault, 0xeab308], ['警報', s.zone1Heat || s.zone2Heat, 0xf59e0b], ['釋放', released2, 0xef4444]];
        lp.forEach(function (x, i) { var l = glowLamp(x[2], !!x[1], 0.035); l.position.set(-0.14 + i * 0.14, 1.95, -0.1); g.add(l); });
        var z1 = cyl(0.1, 0.12, 0.08, 14, s.zone1Heat ? 0xf97316 : 0xe5e7eb); z1.position.set(0.65, 1.9, 0); z1.userData = { clickAction: 'toggle:zone1Heat' }; g.add(z1);
        var z2 = cyl(0.1, 0.12, 0.08, 14, s.zone2Heat ? 0xf97316 : 0xe5e7eb); z2.position.set(0.65, 1.55, 0); z2.userData = { clickAction: 'toggle:zone2Heat' }; g.add(z2);
        var zl = label('135°F / 194°F', { h: 0.055 }); zl.position.set(0.65, 2.08, 0); g.add(zl);
        if (released2) {
          var mist = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), std(0xf8fafc, { opacity: 0.4 }));
          mist.position.set(0, 0.6, 0.4); g.add(mist);
          anim.pulses.push({ mat: mist.material, base: 0.35, amp: 0.15 });
        }
        var lb = label('CO2 · Simplex 4004R Cross-Zone', { h: 0.08 }); lb.position.set(0, 2.3, 0); g.add(lb);
        break;
      }

      case 'gas_detector': {
        var wall = box(1.2, 1.8, 0.05, 0xe5e7eb, 0x94a3b8); wall.position.set(0, 0.9, -0.3); g.add(wall);
        var det = box(0.34, 0.44, 0.12, 0xf8fafc, 0x64748b); det.position.set(-0.25, 0.5, -0.2); det.userData = { clickAction: 'toggle:gasLeak' }; g.add(det);
        var dl = glowLamp(s.gasLeak ? 0xef4444 : 0x22c55e, !!s.power24On, 0.03); dl.position.set(-0.25, 0.62, -0.13); g.add(dl);
        var flasher = sphere(0.12, (s.lampRelay && s.power24On) ? 0xf59e0b : 0x78350f, !!(s.lampRelay && s.power24On));
        flasher.position.set(0.3, 1.5, -0.18); g.add(flasher);
        if (s.lampRelay && s.power24On) anim.blinkers.push({ mat: flasher.material, hi: 2.4, lo: 0.1, freq: 7 });
        if (s.gasLeak) {
          var gas = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), std(0xa3e635, { opacity: 0.25 }));
          gas.position.set(-0.25, 0.3, 0.1); g.add(gas);
          anim.pulses.push({ mat: gas.material, base: 0.22, amp: 0.1 });
        }
        var lb = label('瓦斯漏氣檢知器 · G-Line', { h: 0.08 }); lb.position.set(0, 1.95, 0); g.add(lb);
        break;
      }

      case 'generator': {
        var gen = box(1.4, 0.9, 0.7, 0xeab308, 0x713f12); gen.position.y = 0.5; g.add(gen);
        var exh = cyl(0.06, 0.06, 0.5, 12, 0x334155, { metal: 0.6 }); exh.position.set(0.5, 1.2, 0); g.add(exh);
        var grill = new THREE.Group(); grill.position.set(-0.71, 0.5, 0);
        for (var fb = 0; fb < 4; fb++) {
          var fbl = box(0.02, 0.5, 0.08, 0x1e293b); var ar = new THREE.Group(); ar.rotation.x = fb * Math.PI / 4; ar.add(fbl); grill.add(ar);
        }
        g.add(grill);
        if (s.genRun) {
          anim.spinners.push({ obj: grill, axis: 'x', speed: 0.4 });
          var smoke = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), std(0x6b7280, { opacity: 0.4 }));
          smoke.position.set(0.5, 1.6, 0); g.add(smoke);
          anim.pulses.push({ mat: smoke.material, base: 0.35, amp: 0.2 });
        }
        var gl = glowLamp(s.genFault ? 0xef4444 : 0x22c55e, !!(s.genRun || s.genFault), 0.05); gl.position.set(0, 0.8, 0.36); g.add(gl);
        var sbtn = cyl(0.06, 0.06, 0.05, 14, 0x22c55e); sbtn.rotation.x = Math.PI / 2; sbtn.position.set(0.2, 0.7, 0.36);
        sbtn.userData = { clickAction: 'toggle:genStart' }; g.add(sbtn);
        var outlet = box(0.4, 0.5, 0.15, 0x64748b); outlet.position.set(0.0, 1.4, -0.3); g.add(outlet);
        var ol = glowLamp(s.outletFault ? 0xef4444 : 0x22c55e, true, 0.035); ol.position.set(0, 1.5, -0.21); g.add(ol);
        var olb = label('緊急電源插座 SC1 22mm²', { h: 0.055 }); olb.position.set(0, 1.75, -0.3); g.add(olb);
        var lb = label('發電機 Generator', { h: 0.08 }); lb.position.set(0, 2.0, 0); g.add(lb);
        break;
      }

      case 'em_exit': {
        var acOn = !!s.acMainsOn;
        var exit = box(0.8, 0.32, 0.1, 0x16a34a, 0x14532d, { emissive: 0x22c55e, ei: 0.9 }); exit.position.set(0, 1.85, 0); g.add(exit);
        var et = label('EXIT 安全門', { h: 0.12, bg: 'rgba(22,101,52,0.95)', border: 'rgba(240,253,244,0.9)' }); et.position.set(0, 1.85, 0.08); g.add(et);
        var em = box(0.7, 0.2, 0.18, 0xf1f5f9); em.position.set(0, 1.2, 0); em.userData = { clickAction: 'toggle:acMainsOn' }; g.add(em);
        [-0.22, 0.22].forEach(function (x) {
          var hd2 = cyl(0.09, 0.07, 0.14, 16, acOn ? 0xe5e7eb : 0xfffbeb, { emissive: acOn ? 0 : 0xfde68a, ei: acOn ? 0 : 2 });
          hd2.rotation.x = Math.PI / 2; hd2.position.set(x, 1.05, 0.08); g.add(hd2);
        });
        if (!acOn) {
          var beam = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.0, 18, 1, true), std(0xfef3c7, { opacity: 0.25 }));
          beam.position.set(0, 0.5, 0.15); g.add(beam);
          var pl2 = new THREE.PointLight(0xfef3c7, 1.5, 4); pl2.position.set(0, 1.0, 0.5); g.add(pl2);
        }
        var chg = glowLamp(acOn ? 0x22c55e : 0xef4444, true, 0.03); chg.position.set(0.3, 1.25, 0.1); g.add(chg);
        var ant = cyl(0.015, 0.015, 0.6, 8, 0x334155); ant.position.set(-0.6, 0.6, 0); g.add(ant);
        var rep = box(0.3, 0.3, 0.15, 0x1e3a8a); rep.position.set(-0.6, 0.15, 0); rep.userData = { clickAction: 'toggle:radioActive' }; g.add(rep);
        var rl2 = glowLamp(0x38bdf8, !!s.radioActive, 0.03); rl2.position.set(-0.6, 0.92, 0); g.add(rl2);
        var rlb = label('LS Radio', { h: 0.055 }); rlb.position.set(-0.6, 1.05, 0); g.add(rlb);
        var pe = label(s.peGroundOn ? 'PE 2.0mm² G/Y ✓' : 'PE 2.0mm² ✕', { h: 0.055, color: s.peGroundOn ? '#86efac' : '#fca5a5' });
        pe.position.set(0.5, 0.75, 0); g.add(pe);
        break;
      }

      default: {
        var fbox = box(1.2, 1.4, 0.6, 0x334155, 0x0f172a); fbox.position.y = 0.7; g.add(fbox);
        var ind = glowLamp(0xef4444, active, 0.1); ind.position.set(0, 1.1, 0.32); g.add(ind);
      }
    }
    return { group: g, anim: anim, screws: screws, cableEntries: cableEntries, internalWires: internalWires, details: details, terminalSides: terminalSides };
  }

  root.FAWired.StageModels = {
    parseEndpoint: parseEndpoint,
    PIN_DEFS: PIN_DEFS,
    label: label,
    build4100ES: build4100ES,
    buildEPS: buildEPS,
    buildResistor: buildResistor,
    buildDB: buildDB,
    buildModule: buildModule,
    buildStrip: buildStrip,
    buildFieldDevice: buildFieldDevice,
    // Hàm dựng chuẩn dùng chung cho các cảnh tách file (Bài 9 alarm-valve-scene.js).
    prims: { L: L, std: std, box: box, cyl: cyl, sphere: sphere, label: label, screw: screw, mountedBox: mountedBox,
      buildDomino: buildDomino, buildResistor: buildResistor, buildPowerIsolator: buildPowerIsolator }
  };
})(window);
