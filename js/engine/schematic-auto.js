/* Auto-laid-out 2D wiring schematic.
 * Builds a readable left-to-right terminal diagram from a lesson's real terminal pairs:
 *  - devices are placed in columns by distance from the panel / power source (signal flows left → right)
 *  - every conductor is drawn orthogonally (H-V-H) with its own vertical track, so no two wires overlap
 *  - track order is chosen so parallel runs do not cross; spans over several columns use a free row or a bottom corridor
 *  - wires keep the real insulation colour (same as the 3D cable) with a contrasting halo; every conductor runs terminal to terminal
 *    (no taps), and a crossing without a connection is drawn as a hop
 *  - hovering any wire highlights its whole electrical net and dims everything else
 */
(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  function L(vi, zh, en) { var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; return lang === 'zh' ? zh : (lang === 'en' ? en : vi); }
  function pick(v) { return v && typeof v === 'object' ? (L(v.vi, v.zh || v.en, v.en) || v.en || v.vi) : (v || ''); }
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function textWidth(s, size) { return String(s).length * size * 0.6; }
  function natural(a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true }); }
  // Terminal order: by name, '+' before '−', and 0 V / neutral last (power on top, return at the bottom)
  function pinOrder(a, b) {
    function parts(p) {
      var t = p.label;
      var neg = /(^0V$|^N$|[−-]\s*$|[−-]\)|COM-|^C[12]$)/.test(t) ? 1 : 0;
      var base = /^0V$/.test(t) ? 'zzz0V' : t.replace(/[+−-]/g, '').trim();
      return [base, neg];
    }
    if (a.dev.kind === 'module') return natural(a.key, b.key);
    var x = parts(a), y = parts(b);
    return natural(x[0], y[0]) || x[1] - y[1];
  }

  var ROW = 22, HEAD = 36, PAD_B = 10, GAP_Y = 28, MARGIN = 18, TRACK = 9, CH_MIN = 34, STUB = 12;

  function deviceTitle(dev, lesson) {
    var own = lesson && lesson.kit && root.FAWired.FieldKit.titles(lesson.sceneType, dev);
    if (own) return own;
    var M = root.FAWired.StageModels;
    var mod = /^(IM|IO|RM|MM|ISO)(\d*)$/.exec(dev);
    if (mod && M && M.PIN_DEFS[mod[1]]) return [M.PIN_DEFS[mod[1]].model + ' · ' + mod[1] + (mod[2] || ''), L('Module địa chỉ', '定址模組', 'Addressable module')];
    var names = {
      FACP: ['4100ES FACP', L('Tủ trung tâm', '火警總機', 'Fire alarm panel')],
      FA: ['FACP · Relay', L('Tiếp điểm báo cháy', '火警接點', 'Fire relay contact')],
      EPS: ['EPS 24 VDC', L('Nguồn phụ', '輔助電源', 'Aux power supply')],
      DB: [L('Tủ điện DB', '配電盤 DB', 'Distribution board'), 'AC 220 V'],
      DOM: ['Domino GD40', L('Cầu đấu trung gian', '中繼端子台', 'Terminal block')],
      DOMINO: ['Domino GD40', L('Cầu đấu trung gian', '中繼端子台', 'Terminal block')],
      '4004R': ['4004R', L('Tủ xả khí CO₂', 'CO₂ 釋放盤', 'CO₂ release panel')],
      HORN: ['HRL / SSM24-6', L('Còi đèn chớp', '聲光警報器', 'Horn strobe')],
      ERD: ['ER_D', L('Khóa từ cửa', '磁力門扣', 'Magnetic door lock')],
      ELEV: [L('Tủ thang máy', '電梯控制盤', 'Elevator controller'), L('Tiếp điểm khô', '乾接點', 'Dry contact')],
      FLOAT: [L('Phao báo cạn', '水位浮球', 'Low-level float'), L('Bể nước PCCC', '消防水池', 'Fire water tank')],
      PS10: ['PS10-1A', L('Công tắc áp lực', '壓力開關', 'Pressure switch')],
      TAMPER: [L('Van chặn', '制水閥', 'Tamper valve'), L('Giám sát van', '閥門監視', 'Valve supervision')],
      BUZZER: [L('Còi cục bộ', '現場警報器', 'Local buzzer'), '24 VDC'],
      PUMP: [L('Tủ bơm PCCC', '消防泵浦控制盤', 'Fire pump panel'), L('Điều khiển & phản hồi', '控制與回報', 'Control & status')],
      DAMPER: [L('Van gió khói', '排煙閘門', 'Smoke damper'), '24 VDC'],
      MANUAL: [L('Nút mở tại chỗ', '手動開關', 'Manual station'), ''],
      MCC: [L('Tủ MCC quạt', '排煙風機 MCC', 'Fan MCC panel'), L('Quạt hút khói', '排煙風機', 'Smoke exhaust fan')],
      ATRIUM: [L('Tủ điều khiển atrium', '中庭控制盤', 'Atrium panel'), ''],
      BRANCH_B: [L('Nhánh B', 'B 分支', 'Branch B'), L('Thiết bị phía sau', '後段設備', 'Downstream devices')],
      IR3: [L('Đầu báo lửa IR3', 'IR3 火焰探測器', 'IR3 flame detector'), ''],
      SOLENOID: [L('Van điện từ', '電磁閥', 'Solenoid valve'), L('Van xả nước', '一齊開放閥', 'Deluge valve')],
      PS: [L('Công tắc áp lực', '壓力開關', 'Pressure switch'), ''],
      ZSP: ['Bosch PLL-FMCP', L('Bộ ưu tiên loa', '廣播強制插播', 'PA override')],
      ATT: [L('Chiết áp loa', '音量控制器', 'Volume attenuator'), '100 V'],
      GAS: [L('Đầu dò gas', '瓦斯偵測器', 'Gas detector'), ''],
      GASLAMP: [L('Đèn báo gas', '瓦斯警示燈', 'Gas warning lamp'), '24 VDC'],
      GEN: [L('Máy phát điện', '發電機', 'Generator'), ''],
      OUTLET: [L('Ổ cắm khẩn cấp', '緊急插座', 'Emergency outlet'), ''],
      EM: [L('Đèn exit / khẩn cấp', '出口 / 緊急照明', 'Exit / emergency light'), '']
    };
    if (names[dev]) return names[dev];
    if (/^TB/.test(dev)) return [L('Tủ xả nước', '一齊開放盤', 'Deluge panel'), ''];
    return [dev, ''];
  }

  function pinLabel(ep) {
    var M = root.FAWired.StageModels;
    var rest = ep.raw.indexOf(':') >= 0 ? ep.raw.slice(ep.raw.indexOf(':') + 1) : ep.raw;
    if (ep.kind === 'module') {
      var mod = /^(IM|IO|RM|MM|ISO)/.exec(ep.dev);
      var def = mod && M.PIN_DEFS[mod[1]];
      var m = /^(\d+)(?:\(([^)]*)\))?(.*)$/.exec(rest);
      if (m) {
        if (m[3]) return m[1] + m[3];                                   // "6-7", "3-4": contact pair
        var name = m[2] || (def && def.pins[m[1]]) || '';
        return m[1] + (name ? ' ' + name : '');
      }
    }
    return rest.replace(/^IDNet\s*/, 'IDNet ');
  }

  function cableColor(wire) {
    try { return root.FAWired.getCableInsulation(wire, wire.pole).color; } catch (e) { return '#94a3b8'; }
  }
  function luminance(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
  }

  function build(lesson, pairs) {
    var M = root.FAWired.StageModels;
    var devices = new Map(), pins = new Map(), edges = [];
    function dev(id, kind) {
      if (!devices.has(id)) devices.set(id, { id: id, kind: kind, pins: new Map(), order: devices.size });
      return devices.get(id);
    }
    pairs.forEach(function (w, i) {
      var a = M.parseEndpoint(w.from), b = M.parseEndpoint(w.to);
      [a, b].forEach(function (ep) {
        // Bare panel terminals (e.g. "TB11-12") belong to one panel box, not one box each
        var d = dev(ep.kind === 'source' && ep.raw.indexOf(':') < 0 ? 'TB' : ep.dev, ep.kind);
        if (!d.pins.has(ep.key)) {
          var p = { key: ep.key, dev: d, label: pinLabel(ep), links: [] };
          d.pins.set(ep.key, p); pins.set(ep.key, p);
        }
      });
      if (a.key === b.key) return;
      var e = { id: w.id || ('w' + i), wire: w, a: pins.get(a.key), b: pins.get(b.key) };
      e.a.links.push(e); e.b.links.push(e);
      edges.push(e);
    });
    return { lesson: lesson, devices: Array.from(devices.values()), pins: pins, edges: edges };
  }

  function layer(g) {
    var queue = [];
    g.devices.forEach(function (d) { d.col = Infinity; if (d.kind === 'source') { d.col = 0; queue.push(d); } });
    if (!queue.length && g.devices.length) { g.devices[0].col = 0; queue.push(g.devices[0]); }
    var adj = new Map();
    g.edges.forEach(function (e) {
      var A = e.a.dev, B = e.b.dev;
      if (A === B) return;
      (adj.get(A) || adj.set(A, []).get(A)).push(B);
      (adj.get(B) || adj.set(B, []).get(B)).push(A);
    });
    function spread() {
      while (queue.length) {
        var d = queue.shift();
        (adj.get(d) || []).forEach(function (n) { if (n.col > d.col + 1) { n.col = d.col + 1; n.feeder = d; queue.push(n); } });
      }
    }
    spread();
    // Kit lessons can hold a second system with no wire to the first: lay it out from its own first device.
    if (g.lesson && g.lesson.kit) g.devices.forEach(function (d) { if (d.col === Infinity) { d.col = 0; queue.push(d); spread(); } });
    g.devices.forEach(function (d) { if (d.col === Infinity) d.col = 0; });
    // Field devices always sit to the right of the module / terminal block that drives them
    for (var pass = 0; pass < 6; pass++) {
      var moved = false;
      g.edges.forEach(function (e) {
        [[e.a.dev, e.b.dev], [e.b.dev, e.a.dev]].forEach(function (pr) {
          var f = pr[0], m = pr[1];
          if (f.kind === 'field' && (m.kind === 'module' || /^DOM/.test(m.id)) && !/^DOM/.test(f.id) && f.col <= m.col) { f.col = m.col + 1; moved = true; }
        });
      });
      // Kit lessons: a panel pushed to the right takes the devices it feeds along.
      if (g.lesson && g.lesson.kit) g.devices.forEach(function (d) {
        if (d.kind === 'field' && d.feeder && d.feeder.kind === 'field' && d.col <= d.feeder.col) { d.col = d.feeder.col + 1; moved = true; }
      });
      if (!moved) break;
    }
    // Resistors / end-of-line parts stay on the column of the device they terminate (no extra column for one part)
    g.cols = [];
    g.devices.forEach(function (d) { (g.cols[d.col] = g.cols[d.col] || []).push(d); });
    for (var c = 0; c < g.cols.length; c++) g.cols[c] = g.cols[c] || [];
  }

  function assignSides(g) {
    g.pins.forEach(function (p) {
      var left = false, right = false;
      p.links.forEach(function (e) {
        var other = e.a === p ? e.b : e.a;
        if (other.dev.col < p.dev.col) left = true; else right = true;
      });
      p.left = left; p.right = right;
    });
    g.devices.forEach(function (d) {
      var all = Array.from(d.pins.values()).sort(pinOrder);
      var through = all.filter(function (p) { return p.left && p.right; });
      d.leftPins = through.concat(all.filter(function (p) { return p.left && !p.right; }));
      d.rightPins = through.concat(all.filter(function (p) { return p.right && !p.left; }));
      var title = deviceTitle(d.id, g.lesson);
      d.title = title[0]; d.subtitle = title[1];
      if (d.eol) d.subtitle = (d.subtitle ? d.subtitle + ' · ' : '') + d.eol;
      var lw = Math.max.apply(null, [0].concat(d.leftPins.map(function (p) { return textWidth(p.label, 10.5); })));
      var rw = Math.max.apply(null, [0].concat(d.rightPins.filter(function (p) { return !(p.left && p.right); }).map(function (p) { return textWidth(p.label, 10.5); })));
      d.w = Math.ceil(Math.max(textWidth(d.title, 12) + 20, textWidth(d.subtitle, 10) + 20, lw + rw + 34, 96));
      d.rows = Math.max(d.leftPins.length, d.rightPins.length, 1);
      d.h = HEAD + d.rows * ROW + PAD_B;
    });
  }

  function pinY(p, side) {
    var list = side === 'left' ? p.dev.leftPins : p.dev.rightPins;
    return p.dev.y + HEAD + ROW * (list.indexOf(p) + 0.5);
  }

  function place(g) {
    // Column 0: panel first, then the other sources in data order
    var y = MARGIN + 14;
    g.cols[0].sort(function (a, b) { return (b.id === 'FACP') - (a.id === 'FACP') || a.order - b.order; });
    g.cols[0].forEach(function (d) { d.y = y; y += d.h + GAP_Y; });
    for (var c = 1; c < g.cols.length; c++) {
      g.cols[c].forEach(function (d) {
        // Field devices: order input terminals like their sources so the incoming wires do not cross
        if (d.kind === 'field' && !/^DOM/.test(d.id)) {
          var key = function (p) {
            var ys = p.links.map(function (e) { var o = e.a === p ? e.b : e.a; return o.dev.col < c && o.dev.y != null ? pinY(o, 'right') : null; }).filter(function (v) { return v != null; });
            return ys.length ? ys.reduce(function (s, v) { return s + v; }, 0) / ys.length : Infinity;
          };
          var only = d.leftPins.filter(function (p) { return !p.right; });
          var thru = d.leftPins.filter(function (p) { return p.right; });
          only.sort(function (x, y) { return (key(x) - key(y)) || pinOrder(x, y); });
          d.leftPins = thru.concat(only);
        }
        var sum = 0, n = 0;
        d.leftPins.forEach(function (p, i) {
          p.links.forEach(function (e) {
            var o = e.a === p ? e.b : e.a;
            if (o.dev.col < c) { sum += pinY(o, 'right') - (HEAD + ROW * (i + 0.5)); n++; }
          });
        });
        d.want = n ? sum / n : Infinity;
      });
      g.cols[c].sort(function (a, b) { return (a.want - b.want) || a.order - b.order; });
      var bottom = MARGIN + 14 - GAP_Y;
      g.cols[c].forEach(function (d) {
        d.y = Math.max(isFinite(d.want) ? Math.round(d.want) : -Infinity, bottom + GAP_Y);
        bottom = d.y + d.h;
      });
    }
    var minY = Infinity;
    g.devices.forEach(function (d) { minY = Math.min(minY, d.y); });
    g.devices.forEach(function (d) { d.y += MARGIN + 14 - minY; });
  }

  function blocked(g, colFrom, colTo, y) {
    for (var c = colFrom; c <= colTo; c++) {
      if ((g.cols[c] || []).some(function (d) { return y > d.y - 6 && y < d.y + d.h + 6; })) return true;
    }
    return false;
  }

  function route(g) {
    var channels = g.cols.map(function () { return []; });   // vertical segments per channel (channel c is right of column c)
    var maxBottom = 0;
    g.devices.forEach(function (d) { maxBottom = Math.max(maxBottom, d.y + d.h); });
    var corridor = 0;
    g.edges.forEach(function (e) {
      var a = e.a, b = e.b;
      if (a.dev.col > b.dev.col) { var t = a; a = b; b = t; }
      e.from = a; e.to = b;
      var ca = a.dev.col, cb = b.dev.col;
      var ya = pinY(a, 'right');
      e.segs = [];
      if (ca === cb) {                       // same column: loop out on the right side
        var yb = pinY(b, 'right');
        e.kind = 'same'; e.ya = ya; e.yb = yb;
        channels[ca].push(e.v1 = { e: e, y1: ya, y2: yb });
        return;
      }
      var yB = pinY(b, 'left');
      e.ya = ya; e.yb = yB;
      if (cb === ca + 1) {
        e.kind = 'adjacent';
        if (Math.abs(ya - yB) > 0.5) channels[ca].push(e.v1 = { e: e, y1: ya, y2: yB });
        return;
      }
      // spans several columns: prefer a free straight row, else bottom corridor
      if (!blocked(g, ca + 1, cb - 1, ya)) {
        e.kind = 'late';                     // run straight at ya, drop in the channel before the target
        if (Math.abs(ya - yB) > 0.5) channels[cb - 1].push(e.v1 = { e: e, y1: ya, y2: yB });
      } else if (!blocked(g, ca + 1, cb - 1, yB)) {
        e.kind = 'early';                    // drop right after the source, then run straight at yB
        channels[ca].push(e.v1 = { e: e, y1: ya, y2: yB });
      } else {
        e.kind = 'corridor';
        e.yc = maxBottom + 22 + TRACK * corridor++;
        channels[ca].push(e.v1 = { e: e, y1: ya, y2: e.yc });
        channels[cb - 1].push(e.v2 = { e: e, y1: e.yc, y2: yB });
      }
    });
    g.corridorCount = corridor;
    g.maxBottom = maxBottom;
    // Track assignment: track 0 is right-most. Downward runs ordered top-first, upward runs bottom-first → no crossings among them.
    g.channelTracks = channels.map(function (segs) {
      var down = segs.filter(function (s) { return s.y2 > s.y1; }).sort(function (p, q) { return p.y1 - q.y1 || q.y2 - p.y2; });
      var up = segs.filter(function (s) { return s.y2 <= s.y1; }).sort(function (p, q) { return q.y1 - p.y1 || p.y2 - q.y2; });
      var tracks = [];
      down.concat(up).forEach(function (s) {
        var lo = Math.min(s.y1, s.y2) - 5, hi = Math.max(s.y1, s.y2) + 5;
        var net = s.e.net;
        for (var t = 0; ; t++) {
          tracks[t] = tracks[t] || [];
          var clash = tracks[t].some(function (r) { return lo < r.hi && hi > r.lo; });   // every conductor gets its own track, even within a net
          if (!clash) { tracks[t].push({ lo: lo, hi: hi, net: net }); s.track = t; break; }
        }
      });
      return tracks.length;
    });
  }

  function nets(g) {
    var parent = new Map();
    function find(k) { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; }
    g.pins.forEach(function (p, k) { parent.set(k, k); });
    g.edges.forEach(function (e) { parent.set(find(e.a.key), find(e.b.key)); });
    var ids = new Map();
    g.edges.forEach(function (e) {
      var r = find(e.a.key);
      if (!ids.has(r)) ids.set(r, 'n' + ids.size);
      e.net = ids.get(r);
    });
    g.pins.forEach(function (p, k) { p.net = ids.get(find(k)) || ''; });
  }

  function geometry(g) {
    var x = MARGIN;
    g.colX = []; g.chanX = [];
    g.cols.forEach(function (col, c) {
      var w = Math.max.apply(null, [96].concat(col.map(function (d) { return d.w; })));
      g.colX[c] = x; g.colW = g.colW || []; g.colW[c] = w;
      col.forEach(function (d) { d.x = x + (w - d.w) / 2; });
      var n = g.channelTracks[c] || 0;
      var cw = c === g.cols.length - 1 ? (n ? STUB + n * TRACK + 6 : 0) : Math.max(CH_MIN, 2 * STUB + n * TRACK);
      g.chanX[c] = { x: x + w, w: cw };
      x += w + cw;
    });
    g.width = x + MARGIN;
  }

  function trackX(g, c, t, d) {
    // right-most track sits closest to the next column; pins of narrower boxes extend to the column edge first
    var ch = g.chanX[c];
    return ch.x + ch.w - STUB - TRACK * t + (d || 0);
  }

  function pathFor(g, e) {
    var a = e.from, b = e.to;
    var ax = a.dev.x + a.dev.w, bxLeft = b.dev.x;
    if (e.kind === 'same') {
      var bx = b.dev.x + b.dev.w;
      var tx = trackX(g, a.dev.col, e.v1.track);
      return { d: 'M ' + ax + ' ' + e.ya + ' H ' + tx + ' V ' + e.yb + ' H ' + bx, fromTurn: tx, toTurn: tx };
    }
    if (e.kind === 'adjacent' || e.kind === 'late' || e.kind === 'early') {
      if (!e.v1) return { d: 'M ' + ax + ' ' + e.ya + ' H ' + bxLeft, fromTurn: bxLeft, toTurn: ax };
      var c = e.kind === 'late' ? b.dev.col - 1 : a.dev.col;
      var x = trackX(g, c, e.v1.track);
      return { d: 'M ' + ax + ' ' + e.ya + ' H ' + x + ' V ' + e.yb + ' H ' + bxLeft, fromTurn: x, toTurn: x };
    }
    var x1 = trackX(g, a.dev.col, e.v1.track), x2 = trackX(g, b.dev.col - 1, e.v2.track);
    return { d: 'M ' + ax + ' ' + e.ya + ' H ' + x1 + ' V ' + e.yc + ' H ' + x2 + ' V ' + e.yb + ' H ' + bxLeft, fromTurn: x1, toTurn: x2 };
  }

  function layout(lesson) {
    var pairs = root.FAWired.Simulator.getRequiredPairs(lesson);
    var g = build(lesson, pairs);
    layer(g);
    // The lesson's end-of-line resistor is shown on the first field device of the last column
    var last = g.cols[g.cols.length - 1] || [];
    if (lesson.eolValue && last[0] && last[0].kind === 'field') last[0].eol = 'EOL ' + (lesson.eolValue >= 1000 ? lesson.eolValue / 1000 + ' kΩ' : lesson.eolValue + ' Ω');
    assignSides(g); place(g); nets(g); route(g); geometry(g);
    var bottom = g.maxBottom + (g.corridorCount ? 22 + TRACK * g.corridorCount : 0);
    g.height = bottom + MARGIN;
    g.edges.forEach(function (e) { e.path = pathFor(g, e); });
    // Several conductors on one screw: the 2nd, 3rd… leave it with a short offset, so each one is its own line
    // from terminal to terminal and nothing looks tapped onto another wire. Crossings then get a hop.
    var S2D = root.FAWired.Schematic2D, ends = {};
    function endIndex(pin, side) { var k = pin.key + '|' + side; ends[k] = (ends[k] || 0) + 1; return ends[k] - 1; }
    var polys = g.edges.map(function (e) {
      var pts = S2D ? S2D._parsePath(e.path.d) : [];
      if (pts.length < 2) return pts;
      var dy0 = 6 * endIndex(e.from, 'right'), dy1 = 6 * endIndex(e.to, e.kind === 'same' ? 'right' : 'left');
      if (!dy0 && !dy1) return pts;
      var n = pts.length, a = pts[0], b = pts[n - 1];
      var s0 = Math.sign(pts[1][0] - a[0]) || 1, s1 = Math.sign(b[0] - pts[n - 2][0]) || 1;
      if (n === 2) return [a, [a[0] + 6 * s0, a[1] + dy0], [b[0] - 6 * s1, b[1] + dy1], b];
      pts[1][1] += dy0; pts[n - 2][1] += dy1;
      return [a, [a[0] + 6 * s0, a[1] + dy0]].concat(pts.slice(1, n - 1), [[b[0] - 6 * s1, b[1] + dy1], b]);
    });
    if (S2D && S2D._hopPaths) S2D._hopPaths(polys, 4.5).forEach(function (d, i) { g.edges[i].path.d = d; });
    g.anchor = {};
    g.pins.forEach(function (p, key) {
      var d = p.dev;
      g.anchor[key] = p.left ? [d.x, pinY(p, 'left')] : [d.x + d.w, pinY(p, 'right')];
    });
    return g;
  }

  // A junction dot goes wherever three or more conductor directions of the same net meet away from a terminal.
  function junctions(g) {
    var byNet = new Map(), terminals = new Set();
    g.pins.forEach(function (p) {
      if (p.left) terminals.add(p.dev.x + ',' + pinY(p, 'left'));
      if (p.right) terminals.add((p.dev.x + p.dev.w) + ',' + pinY(p, 'right'));
    });
    g.edges.forEach(function (e) {
      var nums = e.path.d.replace(/[MHV]/g, function (c) { return '|' + c; }).split('|').filter(Boolean);
      var x = 0, y = 0, pts = [];
      nums.forEach(function (tok) {
        var c = tok[0], v = tok.slice(1).trim().split(/\s+/).map(Number);
        if (c === 'M') { x = v[0]; y = v[1]; } else if (c === 'H') x = v[0]; else y = v[0];
        pts.push([x, y]);
      });
      var list = byNet.get(e.net) || byNet.set(e.net, []).get(e.net);
      for (var i = 1; i < pts.length; i++) if (pts[i][0] !== pts[i - 1][0] || pts[i][1] !== pts[i - 1][1]) list.push([pts[i - 1], pts[i]]);
    });
    var dots = [];
    byNet.forEach(function (segs) {
      var cand = {};
      segs.forEach(function (s) { cand[s[0].join(',')] = s[0]; cand[s[1].join(',')] = s[1]; });
      Object.keys(cand).forEach(function (k) {
        if (terminals.has(k)) return;
        var P = cand[k], dirs = {};
        segs.forEach(function (s) {
          var a = s[0], b = s[1];
          if (a[1] === b[1] && P[1] === a[1] && P[0] >= Math.min(a[0], b[0]) - 0.1 && P[0] <= Math.max(a[0], b[0]) + 0.1) {
            if (Math.min(a[0], b[0]) < P[0] - 0.1) dirs.W = 1;
            if (Math.max(a[0], b[0]) > P[0] + 0.1) dirs.E = 1;
          }
          if (a[0] === b[0] && P[0] === a[0] && P[1] >= Math.min(a[1], b[1]) - 0.1 && P[1] <= Math.max(a[1], b[1]) + 0.1) {
            if (Math.min(a[1], b[1]) < P[1] - 0.1) dirs.N = 1;
            if (Math.max(a[1], b[1]) > P[1] + 0.1) dirs.S = 1;
          }
        });
        if (Object.keys(dirs).length >= 3) dots.push(P);
      });
    });
    return dots;
  }

  function render(container, lesson, state, sim, wiringCheck) {
    var g = layout(lesson);
    var active = !!(sim.loadActive || sim.relayEnergized || sim.sysState === 'ALARM');
    var out = [];
    var W = Math.max(g.width, 320), H = g.height + 40;
    out.push('<svg class="hiw-schematic hiw-auto-schematic" viewBox="0 0 ' + Math.ceil(W) + ' ' + Math.ceil(H) + '" xmlns="http://www.w3.org/2000/svg" font-family="Inter, system-ui, sans-serif">');
    out.push('<rect x="0" y="0" width="' + Math.ceil(W) + '" height="' + Math.ceil(H) + '" fill="#09101d"/>');

    // Column captions: tell the reader where the signal goes (left → right)
    var caps = [L('Nguồn / Tủ', '電源 / 總機', 'Source / panel'), L('Trung gian / Module', '中繼 / 模組', 'Interface / module'), L('Thiết bị hiện trường', '現場設備', 'Field devices')];
    g.cols.forEach(function (col, c) {
      if (!col.length) return;
      var cap = c === 0 ? caps[0] : (c === g.cols.length - 1 ? caps[2] : (col.some(function (d) { return d.kind === 'module' || /^DOM/.test(d.id); }) ? caps[1] : caps[2]));
      out.push('<text x="' + (g.colX[c] + g.colW[c] / 2) + '" y="' + (MARGIN + 2) + '" text-anchor="middle" font-size="9.5" fill="#64748b" letter-spacing="0.06em">' + esc(cap.toUpperCase()) + '</text>');
      if (c < g.cols.length - 1) {
        var ax = g.colX[c] + g.colW[c] + 4, bx = g.colX[c + 1] - 4;
        if (bx - ax > 16) out.push('<path d="M ' + ax + ' ' + (MARGIN - 1) + ' H ' + bx + '" stroke="#334155" stroke-width="1" marker-end="url(#hiw-auto-arrow)"/>');
      }
    });
    out.push('<defs><marker id="hiw-auto-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L10 5 L0 9z" fill="#334155"/></marker></defs>');

    // Device boxes
    g.devices.forEach(function (d) {
      var isField = d.kind === 'field', isModule = d.kind === 'module';
      var kit = sim.kit, relayOn = kit ? !!(kit.relays || {})[d.id] : sim.relayEnergized;
      var stroke = isModule ? '#f59e0b' : (isField && (kit ? (kit.live || {})[d.id] : active) ? '#ef4444' : '#475569');
      out.push('<g class="hiw-auto-device">');
      out.push('<rect x="' + d.x + '" y="' + d.y + '" width="' + d.w + '" height="' + d.h + '" rx="7" fill="' + (isModule ? '#111a2c' : '#16223a') + '" stroke="' + stroke + '" stroke-width="1.4"/>');
      out.push('<text x="' + (d.x + d.w / 2) + '" y="' + (d.y + 15) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + (isModule ? '#fbbf24' : '#f1f5f9') + '">' + esc(d.title) + '</text>');
      var sub = d.subtitle;
      if (d.id === 'FACP') sub = sim.sysState || sub;
      if (isModule && d.pins.has(d.id + ':6')) sub = relayOn ? L('Rơ-le: 6–7 đóng', '繼電器：6–7 閉合', 'Relay: 6–7 closed') : L('Rơ-le: 6–5 đóng', '繼電器：6–5 閉合', 'Relay: 6–5 closed');
      var subColor = d.id === 'FACP' ? (sim.sysState === 'ALARM' ? '#f87171' : sim.sysState === 'TROUBLE' ? '#facc15' : '#4ade80') : (isModule && relayOn ? '#fca5a5' : '#94a3b8');
      if (sub) out.push('<text x="' + (d.x + d.w / 2) + '" y="' + (d.y + 28) + '" text-anchor="middle" font-size="9.5" fill="' + subColor + '">' + esc(sub) + '</text>');
      // through-terminals (domino style): draw the internal link
      d.leftPins.forEach(function (p, i) {
        var y = d.y + HEAD + ROW * (i + 0.5);
        if (p.left && p.right) out.push('<path d="M ' + d.x + ' ' + y + ' H ' + (d.x + d.w) + '" stroke="#334155" stroke-width="1"/>');
        out.push('<text x="' + (d.x + 9) + '" y="' + (y + 3.5) + '" font-size="10.5" fill="#cbd5e1">' + esc(p.label) + '</text>');
      });
      d.rightPins.forEach(function (p, i) {
        if (p.left && p.right) return;
        var y = d.y + HEAD + ROW * (i + 0.5);
        out.push('<text x="' + (d.x + d.w - 9) + '" y="' + (y + 3.5) + '" text-anchor="end" font-size="10.5" fill="#cbd5e1">' + esc(p.label) + '</text>');
      });
      out.push('</g>');
    });

    // Wires
    var wires = [];
    var refPath = {};
    g.edges.forEach(function (e) {
      refPath[e.from.key + '|' + e.to.key] = e.path.d;
      refPath[e.to.key + '|' + e.from.key] = e.path.d;
    });
    function wireMarkup(d, color, net, cls, title, dashed) {
      var halo = luminance(color) < 0.25 ? '#94a3b8' : '#09101d';
      return '<g class="hiw-net ' + (cls || '') + '" data-net="' + net + '">' +
        '<path d="' + d + '" fill="none" stroke="' + halo + '" stroke-width="' + (halo === '#09101d' ? 5 : 4.2) + '" stroke-linejoin="round"/>' +
        '<path class="hiw-net-core" d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round"' + (dashed ? ' stroke-dasharray="5 3"' : '') + '/>' +
        '<path d="' + d + '" fill="none" stroke="transparent" stroke-width="11"><title>' + esc(title) + '</title></path></g>';
    }
    if (wiringCheck) {
      (wiringCheck.wireResults || []).forEach(function (w, i) {
        var a = g.anchor[w.from], b = g.anchor[w.to];
        if (!a || !b) return;
        var d = refPath[w.from + '|' + w.to];
        if (!d) { var x = (a[0] + b[0]) / 2 + ((i % 5) - 2) * 4; d = 'M ' + a.join(' ') + ' H ' + x + ' V ' + b[1] + ' H ' + b[0]; }
        var ref = g.edges.find(function (e) { return (e.from.key === w.from && e.to.key === w.to) || (e.from.key === w.to && e.to.key === w.from); });
        var color = !w.valid ? '#fb7185' : w.wrongCable ? '#facc15' : cableColor(ref && ref.wire.code === w.code ? ref.wire : w);
        wires.push(wireMarkup(d, color, ref ? ref.net : 'u' + i, 'hiw-user-wire', w.from + ' ↔ ' + w.to + ' · ' + w.code, !w.valid || w.wrongCable).replace('<g class="hiw-net', '<g data-user-wire="' + esc(w.id) + '" class="hiw-net'));
      });
    } else {
      g.edges.forEach(function (e) {
        var color = cableColor(e.wire);
        var flow = sim.kit ? !!sim.kit.branches[e.wire.branch] && e.wire.code !== 'L' : active && e.wire.code !== 'L' && luminance(color) < 0.6 && /d62732/i.test(color);
        wires.push(wireMarkup(e.path.d, color, e.net, flow ? 'hiw-net-live' : '', (e.wire.label || (e.wire.from + ' → ' + e.wire.to)) + ' · Line ' + e.wire.code));
      });
    }
    out.push('<g class="hiw-auto-wires">' + wires.join('') + '</g>');

    // Terminal dots (and clickable terminals in wiring mode)
    g.pins.forEach(function (p, key) {
      var d = p.dev;
      var pts = [];
      if (p.left) pts.push([d.x, pinY(p, 'left')]);
      if (p.right) pts.push([d.x + d.w, pinY(p, 'right')]);
      pts.forEach(function (pt) {
        out.push('<circle class="hiw-auto-pin" data-net="' + p.net + '" cx="' + pt[0] + '" cy="' + pt[1] + '" r="3.6" fill="#0f172a" stroke="#e2e8f0" stroke-width="1.4"/>');
      });
    });
    if (wiringCheck && root.FAWired.Schematic2D && root.FAWired.Schematic2D._wireTerminal) {
      Object.keys(g.anchor).forEach(function (key) { out.push(root.FAWired.Schematic2D._wireTerminal(key, g.anchor[key][0], g.anchor[key][1], 6)); });
    }

    // Legend: only the cables used here, with real core colours
    var seen = {}, legend = [];
    g.edges.forEach(function (e) {
      var code = e.wire.code;
      if (seen[code]) return;
      seen[code] = 1;
      var item = root.FAWired.getCableByCode ? root.FAWired.getCableByCode(code) : null;
      var c0 = cableColor(Object.assign({}, e.wire, { pole: 0 })), c1 = cableColor(Object.assign({}, e.wire, { pole: 1 }));
      legend.push({ code: code, name: item ? pick(item.name) : '', c0: c0, c1: c1 });
    });
    var lx = MARGIN, ly = g.height + 14;
    legend.forEach(function (it) {
      var label = 'Line ' + it.code + (it.name ? ' · ' + it.name : '');
      var w = 34 + textWidth(label, 10);
      if (lx + w > W - MARGIN && lx > MARGIN) { lx = MARGIN; ly += 16; }
      out.push('<rect x="' + (lx - 1.5) + '" y="' + (ly - 3) + '" width="29" height="6" rx="2" fill="#334155"/>' +
        '<path d="M ' + lx + ' ' + ly + ' h 12" stroke="' + it.c0 + '" stroke-width="3"/><path d="M ' + (lx + 14) + ' ' + ly + ' h 12" stroke="' + it.c1 + '" stroke-width="3"/>');
      out.push('<text x="' + (lx + 31) + '" y="' + (ly + 3.5) + '" font-size="10" fill="#94a3b8">' + esc(label) + '</text>');
      lx += w + 14;
    });
    if (ly + 12 > H) { H = ly + 12; out[0] = out[0].replace(/viewBox="[^"]*"/, 'viewBox="0 0 ' + Math.ceil(W) + ' ' + Math.ceil(H) + '"'); out[1] = out[1].replace(/height="[^"]*"/, 'height="' + Math.ceil(H) + '"'); }
    out.push('</svg>');
    container.innerHTML = out.join('');
    bindHighlight(container);
    return g;
  }

  function bindHighlight(container) {
    var svg = container.querySelector('svg.hiw-auto-schematic');
    if (!svg) return;
    function set(net) {
      svg.classList.toggle('hiw-net-focus', !!net);
      svg.querySelectorAll('[data-net]').forEach(function (el) { el.classList.toggle('hl', !!net && el.getAttribute('data-net') === net); });
    }
    svg.addEventListener('pointerover', function (ev) {
      var el = ev.target.closest && ev.target.closest('.hiw-net');
      set(el ? el.getAttribute('data-net') : '');
    });
    svg.addEventListener('pointerleave', function () { set(''); });
  }

  root.FAWired.SchematicAuto = { render: render, layout: layout };
})(window);
