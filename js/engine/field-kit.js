/* Bộ dựng chung cho các bài dựng lại (4, 5, 7, 8, 16–17, 18, 20, 21, 22).
 * - Mỗi bài đăng ký một cảnh bằng FAWired.registerKitScene(sceneType, {...}); xem các tệp js/engine/*-scene.js.
 * - Thiết bị chuẩn (4100ES, EPS, domino, module 4090) vẫn dùng hàm dựng chung của StageModels.
 * - Dây được tìm đường tự động trên một mặt phẳng: chỉ đi ngang hoặc dọc, mỗi dây một làn, không đè lên cọc
 *   của dây khác và không đi xuyên thân thiết bị. Chỗ buộc phải giao nhau do DamperWiring.plan bắc cầu
 *   (docs/QUY_TAC_HIEN_THI_DAY_3D.md). */
(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired;
  var SCENES = {};

  function lang() { return (FA.I18n && FA.I18n.lang) || 'vi'; }
  function L(vi, zh, en) { var l = lang(); return l === 'zh' ? zh : (l === 'en' ? en : vi); }
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }
  function pick(v) { return v && typeof v === 'object' ? L(v.vi, v.zh, v.en) : v; }

  /* ------------------------------------------------------------------
   * Dữ liệu bài học: tạo danh sách dây và nút điều khiển
   * ------------------------------------------------------------------ */
  function wireList(groups) {
    var wires = [];
    function wire(from, to, code, branch, pole, extra) {
      wires.push(Object.assign({ id: from + '>' + to, from: from, to: to, code: code, cableSpecified: true, branch: branch,
        traceGroup: groups[branch] || branch, pole: pole, label: from + ' → ' + to }, extra));
    }
    // Dây hồ sơ không ghi mã cáp (nối trong tủ, trở EOL): không chấm sai loại cáp ở chế độ đấu dây.
    wire.free = function (from, to, code, branch, pole) { wire(from, to, code, branch, pole, { cableSpecified: false }); };
    wire.pair = function (from, to, code, branch) { wire(from + '+', to + '+', code, branch, 0); wire(from + '-', to + '-', code, branch, 1); };
    // Vòng IDNet Class A: FACP → domino.
    wire.loop = function () { wire.pair('FACP:IDNet LA', 'DOM:LA', 'L', 'bus'); wire.pair('FACP:IDNet LB', 'DOM:LB', 'L', 'bus'); };
    wire.list = wires;
    return wire;
  }
  function toggle(key, vi, zh, en) { return { key: key, type: 'toggle', label: tr(vi, zh, en) }; }
  function select(key, label, options) {
    return { key: key, type: 'select', label: label, options: options.map(function (o) { return { value: o[0], label: tr(o[1], o[2], o[3]) }; }) };
  }
  var resetControl = { key: 'panelReset', type: 'action', label: tr('Reset tại tủ FACP', '總機復歸', 'Reset at FACP') };

  /* ------------------------------------------------------------------
   * Mô phỏng: kết quả chung cho mọi cảnh
   * ------------------------------------------------------------------ */
  // Mức đo trên một đường giám sát tiếp điểm khô có trở cuối tuyến.
  function supervised(opts) {
    if (opts.open) return { state: 'open', ohms: '∞' };
    if (opts.closed) return { state: 'closed', ohms: '≈ 0 Ω' };
    return { state: 'normal', ohms: (opts.eol || 6.8) + ' kΩ' };
  }
  function part(name, detail, status, cls) { return { name: name, detail: detail, status: status, cls: cls }; }
  function evaluate(lesson, s, idnetV, dcV) {
    var scene = SCENES[lesson.sceneType];
    var res = scene.evaluate(s, s.kitMissing || {}, { idnetV: idnetV, dcV: dcV, lesson: lesson });
    res.state.sceneType = lesson.sceneType;
    res.bannerClass = res.bannerClass || res.sysState.toLowerCase();
    return res;
  }

  /* ------------------------------------------------------------------
   * Tìm đường dây trên lưới ngang/dọc
   * ------------------------------------------------------------------ */
  var STEP = 0.054, CLEAR = 0.045;
  function gridLines(from, to, fixed) {
    var lines = [];
    fixed.slice().sort(function (a, b) { return a - b; }).forEach(function (v) {
      if (!lines.length || v - lines[lines.length - 1] > 0.004) lines.push(v);
    });
    var own = lines.slice();
    for (var v = from; v <= to; v += STEP) {
      if (!own.some(function (f) { return Math.abs(f - v) < 0.03; })) lines.push(v);
    }
    return lines.sort(function (a, b) { return a - b; });
  }
  function nearest(lines, v) {
    var lo = 0, hi = lines.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (lines[m] <= v) lo = m; else hi = m; }
    return Math.abs(lines[lo] - v) <= Math.abs(lines[hi] - v) ? lo : hi;
  }

  function solve(wires, rects, screws, bounds) {
    var fx = [], fy = [];
    wires.forEach(function (w) { fx.push(w.a.x, w.b.x); fy.push(w.a.y, w.b.y); });
    var X = gridLines(bounds[0], bounds[2], fx), Y = gridLines(bounds[1], bounds[3], fy);
    var nx = X.length, ny = Y.length, n = nx * ny;
    var body = new Float32Array(n).fill(1);
    rects.forEach(function (r) {
      for (var j = 0; j < ny; j++) if (Y[j] > r[1] && Y[j] < r[3]) for (var i = 0; i < nx; i++) {
        if (X[i] > r[0] && X[i] < r[2]) body[j * nx + i] = Math.max(body[j * nx + i], r[4] || 9);
      }
    });
    var hot = new Map();
    screws.forEach(function (p) {
      for (var j = 0; j < ny; j++) if (Math.abs(Y[j] - p.y) < 0.05) for (var i = 0; i < nx; i++) {
        if (Math.abs(X[i] - p.x) < 0.05) { var k = j * nx + i; (hot.get(k) || hot.set(k, []).get(k)).push(p); }
      }
    });
    // Chiếm chỗ: pen[0] cho đoạn ngang i→i+1, pen[1] cho đoạn dọc j→j+1; use[] để đếm chỗ giao nhau.
    var pen = [new Float32Array(n), new Float32Array(n)], use = [new Int16Array(n), new Int16Array(n)];
    function mark(path, sign) {
      for (var s = 1; s < path.length; s++) {
        var p = path[s - 1], q = path[s], i, j;
        if (p[1] === q[1]) {
          var i0 = Math.min(p[0], q[0]), i1 = Math.max(p[0], q[0]);
          for (j = Math.max(0, p[1] - 6); j < Math.min(ny, p[1] + 7); j++) {
            var dy = Math.abs(Y[j] - Y[p[1]]);
            if (dy < CLEAR) for (i = i0; i < i1; i++) pen[0][j * nx + i] += sign * (dy < 0.014 ? 60 : 14);
          }
          for (i = i0; i <= i1; i++) use[0][p[1] * nx + i] += sign;
        } else {
          var j0 = Math.min(p[1], q[1]), j1 = Math.max(p[1], q[1]);
          for (i = Math.max(0, p[0] - 6); i < Math.min(nx, p[0] + 7); i++) {
            var dx = Math.abs(X[i] - X[p[0]]);
            if (dx < CLEAR) for (j = j0; j < j1; j++) pen[1][j * nx + i] += sign * (dx < 0.014 ? 60 : 14);
          }
          for (j = j0; j <= j1; j++) use[1][j * nx + p[0]] += sign;
        }
      }
    }
    var dist = new Float64Array(n * 2), prev = new Int32Array(n * 2), seen = new Int32Array(n * 2), stamp = 0;
    var heapK = [], heapV = [];
    function push(k, v) {
      var i = heapK.length; heapK.push(k); heapV.push(v);
      while (i) { var p = (i - 1) >> 1; if (heapK[p] <= k) break; heapK[i] = heapK[p]; heapV[i] = heapV[p]; i = p; }
      heapK[i] = k; heapV[i] = v;
    }
    function pop() {
      var top = heapV[0], k = heapK.pop(), v = heapV.pop(), len = heapK.length, i = 0;
      if (len) {
        for (;;) {
          var c = 2 * i + 1; if (c >= len) break;
          if (c + 1 < len && heapK[c + 1] < heapK[c]) c++;
          if (heapK[c] >= k) break;
          heapK[i] = heapK[c]; heapV[i] = heapV[c]; i = c;
        }
        heapK[i] = k; heapV[i] = v;
      }
      return top;
    }
    function find(w) {
      var ai = nearest(X, w.a.x), aj = nearest(Y, w.a.y), bi = nearest(X, w.b.x), bj = nearest(Y, w.b.y);
      var goal = bj * nx + bi, start = aj * nx + ai;
      if (goal === start) return [[ai, aj], [bi, bj]];
      stamp++; heapK.length = 0; heapV.length = 0;
      function h(i, j) { return Math.abs(X[i] - X[bi]) + Math.abs(Y[j] - Y[bj]); }
      [0, 1].forEach(function (d) { dist[start * 2 + d] = 0; seen[start * 2 + d] = stamp; prev[start * 2 + d] = -1; push(h(ai, aj), start * 2 + d); });
      var end = -1;
      while (heapK.length) {
        var st = pop(), node = st >> 1, dir = st & 1, i = node % nx, j = (node - i) / nx, base = dist[st];
        if (node === goal) { end = st; break; }
        for (var m = 0; m < 4; m++) {
          var ni = i + (m === 0 ? 1 : m === 1 ? -1 : 0), nj = j + (m === 2 ? 1 : m === 3 ? -1 : 0);
          if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
          var nd = m < 2 ? 0 : 1, nn = nj * nx + ni;
          var len = nd ? Math.abs(Y[nj] - Y[j]) : Math.abs(X[ni] - X[i]);
          var edge = nd ? Math.min(j, nj) * nx + i : j * nx + Math.min(i, ni);
          var near = Math.min(Math.abs(X[i] - w.a.x) + Math.abs(Y[j] - w.a.y), Math.abs(X[ni] - w.b.x) + Math.abs(Y[nj] - w.b.y)) < 0.10;
          var cost = base + len * ((body[node] + body[nn]) / 2 + pen[nd][edge] * (near ? 0.15 : 1));
          if (nd !== dir && node !== start) cost += 0.10;
          if (nn !== goal) {
            cost += 0.13 * use[1 - nd][nn];
            var hs = hot.get(nn);
            if (hs) hs.forEach(function (p) {
              if (Math.abs(p.x - w.a.x) + Math.abs(p.y - w.a.y) > 0.01 && Math.abs(p.x - w.b.x) + Math.abs(p.y - w.b.y) > 0.01) cost += 3;
            });
          }
          var ns = nn * 2 + nd;
          if (seen[ns] !== stamp || cost < dist[ns] - 1e-9) {
            seen[ns] = stamp; dist[ns] = cost; prev[ns] = st; push(cost + h(ni, nj), ns);
          }
        }
      }
      var cells = [];
      for (var c = end; c >= 0; c = prev[c]) { var cn = c >> 1; cells.push([cn % nx, (cn - cn % nx) / nx]); }
      cells.reverse();
      return cells.filter(function (p, k) {
        if (!k || k === cells.length - 1) return true;
        var a = cells[k - 1], b = cells[k + 1];
        return !(a[0] === p[0] && p[0] === b[0] || a[1] === p[1] && p[1] === b[1]);
      });
    }
    var order = wires.slice().sort(function (p, q) {
      return Math.abs(p.a.x - p.b.x) + Math.abs(p.a.y - p.b.y) - Math.abs(q.a.x - q.b.x) - Math.abs(q.a.y - q.b.y);
    });
    var paths = new Map();
    order.forEach(function (w) { var p = find(w); paths.set(w, p); mark(p, 1); });
    // Hai lượt sửa lại: gỡ từng dây rồi đi lại khi đã biết đường của các dây khác.
    for (var pass = 0; pass < 2; pass++) order.forEach(function (w) {
      mark(paths.get(w), -1); var p = find(w); paths.set(w, p); mark(p, 1);
    });
    var out = {};
    wires.forEach(function (w) { out[w.id] = paths.get(w).map(function (p) { return [X[p[0]], Y[p[1]]]; }); });
    return out;
  }

  var cache = { key: '', routes: null };
  function routeAll(lesson, endpointOf, rects, screws, bounds) {
    var wires = [];
    lesson.terminalPairs.forEach(function (p) {
      var a = endpointOf(p.from, p.to), b = endpointOf(p.to, p.from);
      if (a && b) wires.push({ id: p.id, a: a, b: b });
    });
    var key = lesson.slug + wires.map(function (w) {
      return [w.a.x, w.a.y, w.b.x, w.b.y].map(function (v) { return v.toFixed(3); }).join(',');
    }).join(';');
    if (cache.key !== key) cache = { key: key, routes: solve(wires, rects, screws, bounds) };
    return cache.routes;
  }
  // Điểm uốn 3D của một dây: cọc → mặt phẳng đi dây → các đoạn ngang/dọc → cọc.
  function points3D(path, start, end, plane) {
    var pts = [start];
    path.forEach(function (p, i) {
      var last = i === path.length - 1;
      pts.push(new THREE.Vector3(!i ? start.x : last ? end.x : p[0], !i ? start.y : last ? end.y : p[1], plane));
    });
    // Lưới gộp hai cọc cách nhau dưới 4 mm mô hình: kéo điểm uốn sát cọc về đúng hàng của cọc.
    if (pts.length > 3) {
      if (Math.abs(pts[2].x - start.x) < 0.005) pts[2].x = start.x; else if (Math.abs(pts[2].y - start.y) < 0.005) pts[2].y = start.y;
      var q = pts[pts.length - 2];
      if (Math.abs(q.x - end.x) < 0.005) q.x = end.x; else if (Math.abs(q.y - end.y) < 0.005) q.y = end.y;
    }
    pts.push(end);
    return pts;
  }

  /* ------------------------------------------------------------------
   * Đồ nghề dựng thiết bị hiện trường. Gốc z = 0 là mặt phẳng đi dây; thân thiết bị nằm phía sau.
   * ------------------------------------------------------------------ */
  function textFace(lines, w, h, opts) {
    opts = opts || {};
    var c = document.createElement('canvas'), k = 300;
    c.width = Math.max(32, Math.round(w * k)); c.height = Math.max(24, Math.round(h * k));
    var x = c.getContext('2d');
    x.fillStyle = opts.bg || '#e5e7eb'; x.fillRect(0, 0, c.width, c.height);
    if (opts.border) { x.strokeStyle = opts.border; x.lineWidth = 6; x.strokeRect(3, 3, c.width - 6, c.height - 6); }
    x.fillStyle = opts.color || '#111827'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var fs = Math.min(c.height / lines.length * 0.72, opts.max ? opts.max * k : 999);
    lines.forEach(function (line, i) {
      x.font = 'bold ' + fs + 'px "Noto Sans TC","Microsoft JhengHei","WenQuanYi Zen Hei",sans-serif';
      var tw = x.measureText(line).width, size = tw > c.width * 0.92 ? fs * c.width * 0.92 / tw : fs;
      x.font = 'bold ' + size + 'px "Noto Sans TC","Microsoft JhengHei","WenQuanYi Zen Hei",sans-serif';
      x.fillText(line, c.width / 2, c.height * (i + 0.5) / lines.length);
    });
    var tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  }

  function Builder(state, sim, P) {
    this.s = state; this.sim = sim; this.k = sim.kit; this.P = P; this.open = !!state.coversOpen;
    this.g = new THREE.Group(); this.screws = []; this.terminalSides = {}; this.details = {}; this.rects = [];
    this.anim = { spinners: [], blinkers: [], lerps: [], pulses: [] };
  }
  Builder.prototype = {
    L: L,
    group: function (x, y, z, parent) { var g = new THREE.Group(); g.position.set(x, y, z || 0); (parent || this.g).add(g); return g; },
    box: function (parent, size, pos, color, edge, finish) { return this.P.mountedBox(parent, size, pos, color, edge === undefined ? 0x1f2937 : edge, finish); },
    cylZ: function (parent, r, h, x, y, z, color, opts) {
      var m = this.P.cyl(r, r, h, 28, color, opts || { metal: 0.35, rough: 0.45 });
      m.rotation.x = Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m;
    },
    cylY: function (parent, r, h, x, y, z, color, opts) {
      var m = this.P.cyl(r, r, h, 28, color, opts || { metal: 0.35, rough: 0.45 }); m.position.set(x, y, z); parent.add(m); return m;
    },
    cylX: function (parent, r, h, x, y, z, color, opts) { var m = this.cylY(parent, r, h, x, y, z, color, opts); m.rotation.z = Math.PI / 2; return m; },
    tag: function (parent, text, x, y, z, h, opts) {
      var t = this.P.label(text, Object.assign({ h: (h || 0.06) * 1.4 }, opts)); t.position.set(x, y, z == null ? 0.12 : z); parent.add(t); return t;
    },
    face: function (parent, lines, w, h, x, y, z, opts) { var f = textFace([].concat(lines), w, h, opts); f.position.set(x, y, z); parent.add(f); return f; },
    lamp: function (parent, x, y, z, color, on, r) {
      var m = this.P.sphere(r || 0.022, on ? color : 0x4b5563, on); m.position.set(x, y, z); parent.add(m); return m;
    },
    blink: function (mesh, freq) { this.anim.blinkers.push({ mat: mesh.material, hi: 1.7, lo: 0.1, freq: freq || 9 }); },
    // Thân thiết bị: hộp nằm sau mặt phẳng đi dây, tự khai báo vùng dây phải tránh.
    body: function (x, y, w, h, color, opts) {
      opts = opts || {};
      var g = this.group(x, y, 0), d = opts.d || 0.24;
      this.box(g, [w, h, d], [0, 0, -0.03 - d / 2], color, opts.edge, opts.finish || { rough: 0.55, metal: 0.2 });
      this.avoid(x, y, w, h);
      if (opts.title) this.tag(g, opts.title, 0, h / 2 + (opts.titleGap || 0.09), 0.08, opts.titleH || 0.075, { color: '#fbbf24' });
      if (opts.id) { g.userData.inspect = 'kit-' + opts.id; this.detail(opts.id, g, opts.name || opts.title, Math.max(h * 1.25, 0.8), w); }
      return g;
    },
    avoid: function (x, y, w, h, cost) { this.rects.push([x - w / 2 - 0.02, y - h / 2 - 0.02, x + w / 2 + 0.02, y + h / 2 + 0.02, cost]); },
    detail: function (id, part, name, minHeight, w) {
      var a = new THREE.Object3D(), b = new THREE.Object3D();
      a.position.x = -(w || 0.6) / 2; b.position.x = (w || 0.6) / 2; part.add(a); part.add(b);
      this.details['damper-' + id] = { part: a, anchor: b, name: name, minHeight: minHeight };
      part.userData.inspect = 'damper-' + id;
    },
    /* Hàng cọc của thiết bị. pins: ['+','-'] hoặc [['key','nhãn'],...]; tọa độ tuyệt đối của cọc đầu.
     * dir 'v' xếp từ trên xuống, 'h' từ trái sang; side: phía đặt nhãn (l, r, u, d). */
    strip: function (dev, pins, x, y, opts) {
      opts = opts || {};
      var self = this, dir = opts.dir || 'v', pitch = opts.pitch || 0.095, side = opts.side || (dir === 'v' ? 'r' : 'u');
      var n = pins.length, len = pitch * (n - 1) + 0.09, g = this.group(x, y, 0);
      var cx = dir === 'h' ? pitch * (n - 1) / 2 : 0, cy = dir === 'v' ? -pitch * (n - 1) / 2 : 0;
      this.box(g, dir === 'h' ? [len, 0.085, 0.03] : [0.085, len, 0.03], [cx, cy, -0.018], 0x14191f, 0x475569);
      pins.forEach(function (p, i) {
        var name = Array.isArray(p) ? p[0] : p, text = Array.isArray(p) ? p[1] : p, key = dev + ':' + name;
        var px = dir === 'h' ? i * pitch : 0, py = dir === 'v' ? -i * pitch : 0;
        var pin = self.P.screw(key, true); pin.scale.setScalar(0.44); pin.position.set(px, py, 0); g.add(pin);
        self.screws.push({ key: key, mesh: pin });
        if (opts.labels === false || !(self.open || opts.always)) return;
        var t = self.P.label(text.replace('-', '−'), { h: (opts.labelH || 0.045) * 1.35, fontSize: 26 });
        var off = 0.055 + t.scale.x / 2;
        t.position.set(px + (side === 'l' ? -off : side === 'r' ? off : 0), py + (side === 'u' ? 0.085 : side === 'd' ? -0.085 : 0), 0.05);
        g.add(t);
      });
      if (opts.cover !== false) {
        // Nắp che cọc: đóng thì phủ kín hàng cọc, mở thì lật ra sau mép trên.
        var pivot = this.group(cx, cy + (dir === 'v' ? len / 2 : 0.05), 0.03, g);
        var cw = dir === 'h' ? len + 0.03 : 0.11, ch = dir === 'h' ? 0.11 : len + 0.03;
        var lid = this.box(pivot, [cw, ch, 0.012], [0, -ch / 2, 0.012], opts.coverColor || 0x64748b, 0x1e293b, { rough: 0.6 });
        pivot.rotation.x = this.open ? -1.75 : 0;
        lid.userData.clickAction = 'toggle:coversOpen';
        if (this.open) { lid.material.transparent = true; lid.material.opacity = 0.35; lid.raycast = function () {}; }
      }
      return g;
    },
    // Cầu đấu hai mặt (domino, TB1–18): mặt trái và mặt phải cùng một cực.
    twoSided: function (dev, pins, x, y, opts) {
      opts = opts || {};
      var self = this, pitch = opts.pitch || 0.095, gap = opts.gap || 0.13, g = this.group(x, y, 0), len = pitch * (pins.length - 1);
      this.box(g, [gap + 0.09, len + 0.11, 0.03], [0, -len / 2, -0.018], 0x14191f, 0x475569);
      this.avoid(x, y - len / 2, gap - 0.02, len + 0.06, 30);
      pins.forEach(function (p, i) {
        var name = Array.isArray(p) ? p[0] : p, text = Array.isArray(p) ? p[1] : p, key = dev + ':' + name;
        var sides = [-1, 1].map(function (sd) {
          var pin = self.P.screw(key, true); pin.scale.setScalar(0.40); pin.position.set(sd * gap / 2, -i * pitch, 0); g.add(pin); return pin;
        });
        self.screws.push({ key: key, mesh: sides[0] });
        self.terminalSides[key] = sides[1];
        var t = self.P.label(text, { h: opts.labelH || 0.040, fontSize: 24 }); t.position.set(0, -i * pitch, 0.055); g.add(t);
      });
      return g;
    },
    // Trở cuối tuyến gắn tại thiết bị; hai đầu là hai cọc A, B.
    eol: function (dev, ohms, x, y, vertical) {
      if (!this.open) { this.screwsHidden(dev, x, y, vertical); return; }
      var g = this.group(x, y, 0), r = this.P.buildResistor(ohms, 0.10, 0.017);
      if (vertical) r.rotation.z = Math.PI / 2; g.add(r);
      this.screwsHidden(dev, x, y, vertical);
      this.tag(g, (ohms / 1000) + ' kΩ', vertical ? 0.13 : 0, vertical ? 0 : 0.055, 0.05, 0.04, { color: '#e9d5ff' });
    },
    screwsHidden: function (dev, x, y, vertical) {
      var self = this;
      ['A', 'B'].forEach(function (p, i) {
        var pin = self.P.screw(dev + ':' + p, true), o = (i ? 1 : -1) * 0.085;
        pin.scale.setScalar(0.26); pin.position.set(x + (vertical ? 0 : o), y - (vertical ? o : 0), 0); pin.visible = self.open;
        self.g.add(pin); self.screws.push({ key: dev + ':' + p, mesh: pin });
      });
    },
    // Domino GD40-25A-12P đặt đúng chỗ chuẩn của Bài 12.
    domino: function (rows) {
      var self = this, block = this.P.buildDomino(rows.map(function (pin) { return { key: 'DOM:' + pin, label: pin }; }), false);
      block.group.position.set(-2.47, 1.36, -0.05); block.group.scale.setScalar(1.7); this.g.add(block.group);
      FA.DamperWiring.align(block.group, block.poles[0][0], 0);
      block.group.userData.inspect = 'domino';
      this.details.domino = { part: block.group, anchor: block.cover, name: 'GD40-25A-12P' };
      rows.forEach(function (pin, i) {
        self.screws.push({ key: 'DOM:' + pin, mesh: block.poles[i][0] });
        self.terminalSides['DOM:' + pin] = block.poles[i][1];
      });
      this.avoid(-2.47, 1.36, 0.10, 1.12, 40);
    },
    // Đầu báo tròn kiểu khói/nhiệt/lửa trên đế; đèn sáng khi báo.
    detector: function (parent, x, y, r, on, opts) {
      opts = opts || {};
      this.cylZ(parent, r, 0.05, x, y, 0.03, opts.base || 0xe7e5e0, { rough: 0.6 });
      this.cylZ(parent, r * 0.78, 0.07, x, y, 0.08, opts.head || 0xf5f5f0, { rough: 0.6 });
      this.cylZ(parent, r * 0.42, 0.03, x, y, 0.13, opts.core || 0xd6d3cc, { rough: 0.6 });
      var led = this.lamp(parent, x + r * 0.55, y - r * 0.35, 0.12, 0xff2d2d, on, 0.018);
      if (on) this.blink(led, 6);
    },
    smoke: function (parent, x, y, z, color, n) {
      for (var i = 0; i < (n || 3); i++) {
        var m = new THREE.Mesh(new THREE.SphereGeometry(0.09 + i * 0.03, 12, 10),
          new THREE.MeshBasicMaterial({ color: color || 0x9ca3af, transparent: true, opacity: 0.3, depthWrite: false }));
        m.position.set(x + (i % 2 ? 0.05 : -0.05), y + i * 0.11, z); m.raycast = function () {}; parent.add(m);
        this.anim.pulses.push({ mat: m.material, base: 0.3 - i * 0.05, amp: 0.12 });
      }
    },
    flame: function (parent, x, y, z, k) {
      var self = this; k = k || 1;
      [[0.085, 0.24, 0xf97316], [0.05, 0.15, 0xfacc15]].forEach(function (f, i) {
        var m = new THREE.Mesh(new THREE.ConeGeometry(f[0] * k, f[1] * k, 16), new THREE.MeshBasicMaterial({ color: f[2], transparent: true, opacity: 0.85 }));
        m.position.set(x, y + f[1] * k / 2, z + i * 0.03); parent.add(m); self.anim.pulses.push({ mat: m.material, base: 0.75, amp: 0.2 });
      });
    },
    done: function () {
      return { group: this.g, anim: this.anim, screws: this.screws, cableEntries: [], internalWires: [], details: this.details,
        terminalSides: this.terminalSides, rects: this.rects };
    }
  };

  /* ------------------------------------------------------------------
   * Cổng nối với stage3d-core.js
   * ------------------------------------------------------------------ */
  var MODULE_SIZE = { IM: [0.86, 0.90], IO: [1.0, 1.06], RM: [1.0, 1.06], ISO: [1.0, 1.06], MM: [0.88, 0.90] };
  function view(sceneType) { return (SCENES[sceneType] && SCENES[sceneType].view) || { cx: 0.07, cy: 1.51, w: 8.5, h: 3.42 }; }
  function bounds(sceneType) { var v = view(sceneType); return [v.cx - v.w / 2 + 0.05, v.cy - v.h / 2 + 0.05, v.cx + v.w / 2 - 0.05, v.cy + v.h / 2 - 0.05]; }
  function modulePose(sceneType, dev) { return (SCENES[sceneType].modules || {})[dev]; }
  function standardRects(sceneType, topo) {
    var list = [];
    if (!SCENES[sceneType].noFacp) list.push([-4.02, 0.25, -2.99, 2.70, 40]);
    if (topo.eps) list.push([-2.81, 0.09, -1.99, 0.63, 12]);
    topo.modules.forEach(function (m) {
      var p = modulePose(sceneType, m.dev), z = MODULE_SIZE[m.type];
      list.push([p[0] - z[0] * p[2] / 2, p[1] - z[1] * p[2] / 2, p[0] + z[0] * p[2] / 2, p[1] + z[1] * p[2] / 2, 9]);
    });
    return list;
  }
  function buildField(lesson, state, sim, P) {
    var b = new Builder(state, sim, P);
    SCENES[lesson.sceneType].build(b, state, sim.kit);
    return b.done();
  }

  FA.registerKitScene = function (sceneType, scene) { SCENES[sceneType] = scene; };
  FA.FieldKit = {
    scenes: SCENES, evaluate: evaluate, buildField: buildField, routeAll: routeAll, points3D: points3D,
    view: view, bounds: bounds, modulePose: modulePose, standardRects: standardRects,
    titles: function (sceneType, dev) { var t = (SCENES[sceneType] && SCENES[sceneType].titles || {})[dev]; return t && [pick(t[0]), pick(t[1]) || '']; },
    pinNames: function (sceneType) {
      var out = {}, t = SCENES[sceneType].titles || {};
      Object.keys(t).forEach(function (k) { out[k] = pick(t[k][0]); });
      return out;
    },
    L: L, tr: tr, wireList: wireList, toggle: toggle, select: select, resetControl: resetControl, supervised: supervised, part: part
  };
})(window);
