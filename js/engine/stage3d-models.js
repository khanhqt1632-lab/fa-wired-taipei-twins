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
  var MODULE_RE = /^(IM|IO|RM|MM|ISO|SRP)(\d*)$/;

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
    RM: { count: 8, model: '4090-9002', pins: { 1: null, 2: null, 3: '+IDNET', 4: '-IDNET', 5: 'N.C.', 6: 'COM', 7: 'N.O.', 8: null } },
    IO: { count: 8, model: '4090-9118', pins: { 1: 'MON+', 2: 'MON-', 3: '+IDNET', 4: '-IDNET', 5: 'N.C.', 6: 'COM', 7: 'N.O.', 8: null } },
    MM: { count: 8, model: '4090-9101', pins: { 1: '+24V', 2: '0V', 3: '+IDNET', 4: '-IDNET', 5: 'ZPWR+', 6: 'ZPWR-', 7: 'IDC+', 8: 'IDC-' } },
    ISO: { count: 8, model: '4090-9116', pins: { 1: null, 2: null, 3: '+IDNET A', 4: '-IDNET A', 5: null, 6: null, 7: '+IDNET B', 8: '-IDNET B' } },
    SRP: { count: 8, model: '4090-9005', pins: { 1: 'SOL+', 2: 'SOL-', 3: '+IDNET', 4: '-IDNET', 5: '24V+', 6: '24V-', 7: null, 8: null } }
  };

  /* Addressable module with every screw position 1..8 per datasheet */
  function buildModule(dev, type, sim) {
    var def = PIN_DEFS[type] || PIN_DEFS.IO;
    var g = new THREE.Group();
    var screws = [];
    var small = def.count === 4;
    var W = small ? 0.8 : 1.15, H = small ? 0.8 : 1.15;

    g.add(box(W, H, 0.06, 0xa8b4c4, 0x334155, { metal: 0.6, rough: 0.35 }));
    var body = box(small ? 0.5 : 0.62, small ? 0.62 : 0.98, 0.26, 0x111827, 0x020617);
    body.position.z = 0.15;
    g.add(body);

    var ledColor = sim.sysState === 'ALARM' ? 0xef4444 : (sim.sysState === 'TROUBLE' ? 0xeab308 : 0x22c55e);
    var led = sphere(0.045, ledColor, true);
    led.position.set(0, H / 2 - 0.12, 0.3);
    g.add(led);

    var perCol = def.count / 2;
    var colX = small ? 0.29 : 0.43;
    var top = small ? 0.16 : 0.36, step = small ? 0.32 : 0.24;
    for (var p = 1; p <= def.count; p++) {
      var col = p <= perCol ? -1 : 1;
      var row = (p - 1) % perCol;
      var y = top - row * step;
      var fn = def.pins[p];
      var key = fn ? dev + ':' + p : null;
      var s = screw(key, !!fn);
      s.position.set(col * colX, y, 0.12);
      g.add(s);
      if (fn) screws.push({ mesh: s, key: key });
      var lb = label(p + ' ' + (fn || '—'), { h: small ? 0.07 : 0.065, fontSize: 30, bg: fn ? 'rgba(2,6,23,0.9)' : 'rgba(51,65,85,0.85)', border: fn ? 'rgba(245,158,11,0.6)' : 'rgba(100,116,139,0.6)' });
      lb.position.set(col * (colX - (small ? 0.16 : 0.2)), y, 0.32);
      g.add(lb);
    }
    var title = label(dev + ' · ' + def.model, { h: 0.085, color: '#fbbf24' });
    title.position.set(0, -H / 2 - 0.09, 0.1);
    g.add(title);
    return { group: g, screws: screws, height: H };
  }

  /* Vertical terminal strip with labelled screws (source side / field side) */
  function buildStrip(endpoints, side, titleText) {
    var g = new THREE.Group();
    var screws = [];
    var n = Math.max(1, endpoints.length);
    var step = 0.24;
    var h = n * step + 0.16;
    var rail = box(0.2, h, 0.08, 0x1f2937, 0x0f172a);
    rail.position.y = h / 2;
    g.add(rail);
    endpoints.forEach(function (ep, i) {
      var y = h - 0.16 - i * step;
      var s = screw(ep.key, true);
      s.position.set(0, y, 0.08);
      g.add(s);
      screws.push({ mesh: s, key: ep.key });
      var txt = ep.raw.replace(/:/, ' ');
      var lb = label(txt, { h: 0.07, fontSize: 30 });
      lb.position.set(side * (0.16 + lb.scale.x / 2), y, 0.1);
      g.add(lb);
    });
    if (titleText) {
      var t = label(titleText, { h: 0.08, color: '#93c5fd', border: 'rgba(56,189,248,0.6)' });
      t.position.set(0, h + 0.12, 0.05);
      g.add(t);
    }
    return { group: g, screws: screws };
  }

  /* ------------------------------------------------------------------
   * Source-side hardware
   * ------------------------------------------------------------------ */
  function build4100ES(sim) {
    var g = new THREE.Group();
    var cab = box(1.5, 2.0, 0.6, 0xc81e1e, 0x450a0a);
    cab.position.y = 1.0;
    g.add(cab);
    var bezel = box(1.2, 0.9, 0.06, 0x1e293b);
    bezel.position.set(0, 1.4, 0.32);
    g.add(bezel);
    var fg = sim.sysState === 'ALARM' ? '#ef4444' : (sim.sysState === 'TROUBLE' ? '#eab308' : (sim.sysState === 'SUPERVISORY' ? '#f59e0b' : '#22c55e'));
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.55),
      new THREE.MeshBasicMaterial({ map: screenTex('SIMPLEX 4100ES', 'STATUS: ' + sim.sysState, 'IDNet ' + sim.idnetV + 'V / ' + sim.idnetMa.toFixed(1) + 'mA', fg) }));
    scr.position.set(0, 1.45, 0.36);
    g.add(scr);
    var leds = [0xef4444, 0xf59e0b, 0xeab308, 0x22c55e];
    var on = [sim.sysState === 'ALARM', sim.sysState === 'SUPERVISORY', sim.sysState === 'TROUBLE', true];
    leds.forEach(function (c, i) {
      var l = sphere(0.035, on[i] ? c : 0x334155, on[i]);
      l.position.set(-0.36 + i * 0.24, 0.88, 0.33);
      g.add(l);
    });
    return g;
  }

  function buildEPS(dcV) {
    var g = new THREE.Group();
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
  function buildFieldDevice(lesson, state, sim) {
    var g = new THREE.Group();
    var screws = [], cableEntries = [];
    var anim = { spinners: [], blinkers: [], lerps: [], pulses: [] };
    var active = !!(sim.loadActive || sim.sysState === 'ALARM');
    var s = state;

    function glowLamp(color, on, r) {
      var m = sphere(r || 0.1, on ? color : 0x475569, on);
      if (on) anim.blinkers.push({ mat: m.material, hi: 1.8, lo: 0.2, freq: 8 });
      return m;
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
        [-0.63, -0.25, 0.13].forEach(function (x) {
          part(g, 0.26, 0.32, 0.13, 0x27323f, x, centerY, -0.05);
          part(g, 0.21, 0.08, 0.032, 0x53697e, x, centerY - 0.12, 0.027);
        });
        part(g, 0.46, 0.45, 0.1, 0x24292f, 0.61, centerY, -0.06);
        var pins = ['LA±', 'LB±', 'F± (1)', 'F± (2)'];
        for (var n = 0; n < 12; n++) {
          var px = 0.465 + n % 3 * 0.145;
          var py = centerY + 0.165 - Math.floor(n / 3) * 0.11;
          var key = n % 3 === 1 ? 'DOMINO:' + pins[Math.floor(n / 3)] : null;
          var terminal = screw(key, true);
          terminal.scale.setScalar(key ? 0.83 : 0.60);
          terminal.position.set(px, py, 0.025);
          g.add(terminal);
          if (key) {
            screws.push({ key: key, mesh: terminal });
            var collar = cyl(0.037, 0.037, 0.04, 16, 0x263544);
            collar.rotation.z = Math.PI / 2;
            collar.position.set(-1.10, py, 0.045);
            g.add(collar);
            cableEntries.push({ key: key, mesh: collar });
            if (s.coverOpen) {
              var tag = label(pins[Math.floor(n / 3)], { h: 0.054, fontSize: 24 });
              tag.position.set(0.89, py, 0.077);
              g.add(tag);
            }
          }
        }
        var internal = label(L('Tấm đế · 3 vị trí module · Domino 12 chân', '底板 · 3 個模組位置 · 12 位端子排', 'Mounting plate · 3 module positions · 12-position strip'), { h: 0.07 });
        internal.position.set(0, centerY + 0.37, 0.17);
        if (s.coverOpen) g.add(internal);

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

      case 'smoke_co': {
        [-0.5, 0.5].forEach(function (x, i) {
          var base = cyl(0.42, 0.44, 0.1, 28, 0xe2e8f0); base.position.set(x, 1.65, 0); g.add(base);
          var ceil = box(0.95, 0.04, 0.95, 0xf1f5f9, 0xcbd5e1); ceil.position.set(x, 1.72, 0); g.add(ceil);
          if (s.headFitted) {
            var head = cyl(0.36, 0.4, 0.24, 28, 0xf8fafc); head.position.set(x, 1.48, 0);
            head.userData = { clickAction: 'toggle:headFitted' }; g.add(head);
            var louver = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 6, 28), std(0xcbd5e1));
            louver.rotation.x = Math.PI / 2; louver.position.set(x, 1.46, 0); g.add(louver);
            var alarmed = i === 0 ? s.smokeTest : (s.coTest && s.auxCoPowerOn);
            var l = sphere(0.04, alarmed ? 0xef4444 : 0x22c55e, true);
            l.position.set(x + 0.3, 1.42, 0.12); g.add(l);
            if (alarmed) anim.blinkers.push({ mat: l.material, hi: 2, lo: 0.2, freq: 6 });
          }
          var lb = label(i === 0 ? L('4098-9714 (2 dây)', '4098-9714 (2線)', '4098-9714 (2-Wire)') : L('Smoke+CO (4 dây)', 'Smoke+CO (4線)', 'Smoke+CO (4-Wire)'), { h: 0.08 });
          lb.position.set(x, 1.95, 0); g.add(lb);
          if ((i === 0 && s.smokeTest) || (i === 1 && s.coTest)) {
            var cloud = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), std(i === 0 ? 0x9ca3af : 0x93c5fd, { opacity: 0.35 }));
            cloud.position.set(x, 1.05, 0.1); g.add(cloud);
            anim.pulses.push({ mat: cloud.material, base: 0.3, amp: 0.15 });
          }
        });
        break;
      }

      case 'zam_zone': {
        [-0.45, 0.45].forEach(function (x, i) {
          var base = cyl(0.33, 0.35, 0.1, 24, 0xf1f5f9); base.position.set(x, 1.6, 0); g.add(base);
          var head = cyl(0.22, 0.3, 0.2, 24, 0xf8fafc); head.position.set(x, 1.45, 0);
          head.userData = { clickAction: 'toggle:heatTriggered' }; g.add(head);
          var cage = cyl(0.08, 0.08, 0.1, 10, 0x94a3b8, { metal: 0.6 }); cage.position.set(x, 1.32, 0); g.add(cage);
          var on = !!s.heatTriggered;
          var l = sphere(0.035, on ? 0xef4444 : 0x22c55e, true); l.position.set(x + 0.24, 1.42, 0.1); g.add(l);
          if (on) anim.blinkers.push({ mat: l.material, hi: 2, lo: 0.3, freq: 5 });
        });
        var eol = box(0.22, 0.06, 0.06, 0xd6b48c, false); eol.position.set(0.45, 1.2, 0.2); g.add(eol);
        var el = label(s.eolFault === 'open' ? 'EOL 3.3kΩ ✕' : 'EOL 3.3kΩ', { h: 0.07, color: s.eolFault === 'open' ? '#fca5a5' : '#d8b4fe' });
        el.position.set(0.45, 1.08, 0.2); g.add(el);
        var lb = label(L('Đầu báo nhiệt thường L1/C1', '傳統差動探測器 L1/C1', 'Conv. Heat Detector L1/C1'), { h: 0.08 }); lb.position.set(0, 1.9, 0); g.add(lb);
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
            var d = cyl(0.14, 0.16, 0.1, 18, 0xf8fafc); d.position.set(x, 0.4 + k * 0.4, 0.08); g.add(d);
            var l = sphere(0.03, (isB && shortB && s.isolatorEnabled) ? 0x475569 : (isB && shortB ? 0xef4444 : 0x22c55e), true);
            l.position.set(x + 0.12, 0.4 + k * 0.4, 0.15); g.add(l);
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

      case 'mag_lock': {
        var count = s.doorMode === 'dual' ? 2 : 1;
        var released = !(s.power24On && !(s.idnetOn && s.relayActive));
        for (var d = 0; d < count; d++) {
          var ox = count === 2 ? (d === 0 ? -0.46 : 0.46) : 0;
          var frame = box(0.84, 1.8, 0.1, 0x475569); frame.position.set(ox, 0.9, -0.25); g.add(frame);
          var pivot = new THREE.Group();
          pivot.position.set(ox + (d === 0 ? -0.38 : 0.38), 0, -0.15);
          var door = box(0.74, 1.66, 0.06, 0x94a3b8, 0x334155);
          door.position.set(d === 0 ? 0.37 : -0.37, 0.85, 0);
          door.userData = { clickAction: 'toggle:relayActive' };
          pivot.add(door);
          var plate = box(0.18, 0.12, 0.04, 0x64748b); plate.position.set(d === 0 ? 0.37 : -0.37, 0.4, 0.05); pivot.add(plate);
          g.add(pivot);
          var dir = d === 0 ? -1 : 1;
          anim.lerps.push({ key: 'door' + d, target: released ? 0.9 * dir : 0, apply: (function (pv) { return function (v) { pv.rotation.y = v; }; })(pivot) });
          var mag = box(0.3, 0.16, 0.14, released ? 0x64748b : 0x22c55e, 0x0f172a, { emissive: released ? 0 : 0x16a34a, ei: released ? 0 : 0.5 });
          mag.position.set(ox, 0.4, -0.38); g.add(mag);
        }
        var lb = label(released ? L('ER_D: ĐÃ NHẢ CỬA', 'ER_D: 門扣已釋放', 'ER_D: DOOR RELEASED') : L('ER_D: ĐANG HÚT (24V)', 'ER_D: 通電吸合 (24V)', 'ER_D: LOCKED (24V)'), { h: 0.08, color: released ? '#fca5a5' : '#86efac' });
        lb.position.set(0, 1.95, 0); g.add(lb);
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

      case 'smoke_damper':
      case 'dual_dampers': {
        var n = lesson.sceneType === 'dual_dampers' ? 2 : 1;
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
          if (n === 2) {
            var showR = s.eolCount === 'two' || k2 === 1;
            if (showR) {
              var r = box(0.2, 0.05, 0.05, 0xd6b48c, false); r.position.set(-0.68, oy, 0.15); g.add(r);
              var rl = label('6.8kΩ', { h: 0.06, color: s.eolCount === 'two' ? '#fca5a5' : '#d8b4fe' }); rl.position.set(-0.68, oy - 0.12, 0.15); g.add(rl);
            }
          }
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

      case 'fire_shutter':
      case 'multi_shutter': {
        var multi = lesson.sceneType === 'multi_shutter';
        var nS = multi ? 4 : 1;
        var down = multi ? !!(s.power24On && s.relayActive) : !!s.shutterDescendCmd;
        for (var q = 0; q < nS; q++) {
          var w = multi ? 0.32 : 1.2;
          var ox2 = multi ? -0.54 + q * 0.36 : 0;
          var hd = box(w + 0.06, 0.22, 0.3, 0x475569); hd.position.set(ox2, 1.85, 0); g.add(hd);
          var postL = box(0.04, 1.75, 0.08, 0x334155); postL.position.set(ox2 - w / 2, 0.88, 0); g.add(postL);
          var postR = box(0.04, 1.75, 0.08, 0x334155); postR.position.set(ox2 + w / 2, 0.88, 0); g.add(postR);
          var curtain = box(w - 0.04, 1, 0.03, 0x9ca3af, 0x4b5563); curtain.userData = { clickAction: multi ? 'toggle:relayActive' : 'toggle:shutterDescendCmd' }; g.add(curtain);
          anim.lerps.push({
            key: 'curtain' + q, target: down ? (multi ? 1.72 : (s.shutterClosedPos ? 1.72 : 1.25)) : 0.12,
            apply: (function (cm, x) { return function (v) { cm.scale.y = Math.max(0.02, v); cm.position.set(x, 1.74 - v / 2, 0.02); }; })(curtain, ox2)
          });
          if (multi) {
            var rly = box(0.14, 0.16, 0.08, down ? 0x22c55e : 0x1e293b, 0x0f172a, { emissive: down ? 0x16a34a : 0, ei: down ? 0.7 : 0 });
            rly.position.set(ox2, 2.12, 0); g.add(rly);
          }
        }
        if (!multi) {
          var det = cyl(0.14, 0.16, 0.1, 18, 0xf8fafc); det.position.set(-0.85, 1.9, 0.1);
          det.userData = { clickAction: 'toggle:localDetectorAlarm' }; g.add(det);
          var dl2 = glowLamp(0xef4444, !!s.localDetectorAlarm, 0.03); dl2.position.set(-0.75, 1.85, 0.15); g.add(dl2);
          var lim = box(0.12, 0.1, 0.1, s.shutterClosedPos ? 0x22c55e : 0xfacc15); lim.position.set(0.68, 0.08, 0.05);
          lim.userData = { clickAction: 'toggle:shutterClosedPos' }; g.add(lim);
          var ll = label('定位 6.8kΩ', { h: 0.06 }); ll.position.set(0.68, 0.25, 0.1); g.add(ll);
        }
        var lb = label(multi ? '4× 防火鐵捲門 + 4× Relay DC24V' : '防火鐵捲門 L+/L- 10kΩ', { h: 0.08 });
        lb.position.set(0, multi ? 2.35 : 2.12, 0); g.add(lb);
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
        var smk = cyl(0.14, 0.16, 0.1, 16, 0xf8fafc); smk.position.set(0.1, 2.05, 0.1); smk.userData = { clickAction: 'toggle:smokeCond' }; g.add(smk);
        var sml = glowLamp(0xef4444, !!s.smokeCond, 0.03); sml.position.set(0.22, 2.0, 0.15); g.add(sml);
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

      case 'bosch_pa': {
        var rack = box(0.95, 2.0, 0.7, 0x0f172a, 0x334155); rack.position.set(-0.25, 1.0, 0); g.add(rack);
        var units = ['PLL-FMCP-TW', 'PLL-ZSP-TW', 'PRA-AD608', 'PRA-MPS3', 'PRA-SCL'];
        units.forEach(function (u, i) {
          var faulty = u === 'PRA-AD608' && s.ampFault;
          var un = box(0.85, 0.22, 0.06, faulty ? 0xf59e0b : 0x1e293b, 0x475569); un.position.set(-0.25, 1.65 - i * 0.3, 0.36); g.add(un);
          var ul = label(u + (faulty ? ' ⇄ 600W spare' : ''), { h: 0.05, fontSize: 28 }); ul.position.set(-0.25, 1.65 - i * 0.3, 0.42); g.add(ul);
        });
        var att = box(0.18, 0.28, 0.06, 0xf8fafc); att.position.set(0.6, 1.1, 0.1); g.add(att);
        var knob = cyl(0.06, 0.06, 0.05, 14, 0x334155); knob.rotation.x = Math.PI / 2; knob.position.set(0.6, 1.1, 0.15); g.add(knob);
        anim.lerps.push({ key: 'knob', target: (s.faTrigger ? 2.6 : (s.volLevel === 'muted' ? -2.2 : 0)), apply: function (v) { knob.rotation.y = v; } });
        var spk = cyl(0.22, 0.16, 0.14, 22, active ? 0xef4444 : 0xe2e8f0); spk.position.set(0.6, 1.9, 0); spk.userData = { clickAction: 'toggle:faTrigger' }; g.add(spk);
        if (s.faTrigger) {
          for (var wv = 0; wv < 3; wv++) {
            var ring = new THREE.Mesh(new THREE.TorusGeometry(0.28 + wv * 0.13, 0.012, 6, 28), std(0xf59e0b, { emissive: 0xf59e0b, ei: 1, opacity: 0.6 }));
            ring.rotation.x = Math.PI / 2; ring.position.set(0.6, 1.75 - wv * 0.04, 0); g.add(ring);
            anim.pulses.push({ mat: ring.material, base: 0.4, amp: 0.3 });
          }
        }
        var al = label('LBC14x0 S/0/Z', { h: 0.055 }); al.position.set(0.6, 0.88, 0.1); g.add(al);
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
    return { group: g, anim: anim, screws: screws, cableEntries: cableEntries };
  }

  root.FAWired.StageModels = {
    parseEndpoint: parseEndpoint,
    PIN_DEFS: PIN_DEFS,
    label: label,
    build4100ES: build4100ES,
    buildEPS: buildEPS,
    buildDB: buildDB,
    buildModule: buildModule,
    buildStrip: buildStrip,
    buildFieldDevice: buildFieldDevice
  };
})(window);
