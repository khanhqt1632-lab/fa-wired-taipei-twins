(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  function L(vi, zh, en) { var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; return lang === 'zh' ? zh : (lang === 'en' ? en : vi); }

  var viewports = new WeakMap();

  function applyViewport(container) {
    var viewport = viewports.get(container);
    if (!viewport) return;
    var svg = container.querySelector('svg.hiw-schematic');
    if (!svg) return;
    if (viewport.svg !== svg) {
      viewport.svg = svg;
      var base = svg.viewBox.baseVal;
      var signature = [base.x, base.y, base.width, base.height].join(' ');
      if (signature !== viewport.signature) {
        viewport.signature = signature;
        viewport.bounds = [base.x, base.y, base.width, base.height];
        viewport.frame = viewport.bounds.slice();
      }
    }
    svg.setAttribute('viewBox', viewport.frame.join(' '));
  }

  function initViewport(container, onTerminal) {
    var viewport = { lastMiddle: null, drag: null };
    viewports.set(container, viewport);
    function reset() {
      if (!viewport.bounds) return;
      viewport.frame = viewport.bounds.slice();
      applyViewport(container);
    }
    function middle(e) {
      return e.button === 1 && e.target.closest('svg.hiw-schematic');
    }

    container.addEventListener('wheel', function (e) {
      if (!e.target.closest('svg.hiw-schematic') || !viewport.svg) return;
      e.preventDefault();
      var svg = viewport.svg;
      var frame = viewport.frame;
      var scale = viewport.bounds[2] / frame[2];
      var next = Math.max(0.6, Math.min(12, scale * Math.exp(-Math.sign(e.deltaY) * 0.17)));
      var factor = scale / next;
      var point = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      viewport.frame = [point.x + (frame[0] - point.x) * factor, point.y + (frame[1] - point.y) * factor,
        frame[2] * factor, frame[3] * factor];
      applyViewport(container);
    }, { passive: false });
    container.addEventListener('mousedown', function (e) { if (middle(e)) e.preventDefault(); });
    container.addEventListener('auxclick', function (e) { if (middle(e)) e.preventDefault(); });
    container.addEventListener('pointerdown', function (e) {
      if (!middle(e) || !viewport.svg) return;
      e.preventDefault();
      var matrix = viewport.svg.getScreenCTM().inverse();
      viewport.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, originX: e.clientX, originY: e.clientY, matrix: matrix, moved: false };
      container.setPointerCapture(e.pointerId);
    });
    container.addEventListener('pointermove', function (e) {
      var drag = viewport.drag;
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.originX, e.clientY - drag.originY) < 3) return;
      drag.moved = true;
      viewport.frame[0] -= (e.clientX - drag.x) * drag.matrix.a;
      viewport.frame[1] -= (e.clientY - drag.y) * drag.matrix.d;
      drag.x = e.clientX;
      drag.y = e.clientY;
      container.classList.add('hiw-schematic-panning');
      applyViewport(container);
    });
    container.addEventListener('pointerup', function (e) {
      var drag = viewport.drag;
      if (!drag || drag.id !== e.pointerId || e.button !== 1) return;
      viewport.drag = null;
      container.classList.remove('hiw-schematic-panning');
      var last = viewport.lastMiddle;
      if (!drag.moved && last && e.timeStamp - last.time < 425 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 12) {
        viewport.lastMiddle = null;
        reset();
      } else {
        viewport.lastMiddle = drag.moved ? null : { time: e.timeStamp, x: e.clientX, y: e.clientY };
      }
    });
    container.addEventListener('lostpointercapture', function () {
      viewport.drag = null;
      container.classList.remove('hiw-schematic-panning');
    });
    container.addEventListener('click', function (e) {
      var pin = e.target.closest('[data-wire-terminal]');
      if (pin && e.button === 0) onTerminal(pin.dataset.wireTerminal);
    });
    container.addEventListener('keydown', function (e) {
      var pin = e.target.closest('[data-wire-terminal]');
      if (pin && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onTerminal(pin.dataset.wireTerminal);
      }
    });
    return {
      reset: function () { viewport.lastMiddle = null; reset(); },
      select: function (key) {
        container.querySelectorAll('[data-wire-terminal]').forEach(function (pin) {
          pin.classList.toggle('selected', pin.dataset.wireTerminal === key);
          pin.setAttribute('aria-pressed', String(pin.dataset.wireTerminal === key));
        });
      }
    };
  }

  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  // Orthogonal wires as point lists → SVG path data. Where a vertical run crosses a horizontal run of another
  // conductor (no connection), the vertical one jumps over it with a small semicircle, so a crossing never reads as a joint.
  function parsePath(d) {
    var pts = [], x = 0, y = 0;
    String(d).replace(/([MLHV])\s*([-\d.\s]+)/g, function (_, c, v) {
      v = v.trim().split(/[\s,]+/).map(Number);
      if (c === 'M' || c === 'L') { x = v[0]; y = v[1]; } else if (c === 'H') x = v[0]; else y = v[0];
      pts.push([x, y]);
    });
    return pts;
  }
  function hopPaths(polys, radius) {
    var r = radius || 5;
    var horiz = [];
    polys.forEach(function (pts, i) {
      for (var k = 1; k < pts.length; k++) {
        var a = pts[k - 1], b = pts[k];
        if (Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[0] - b[0]) > 0.01) horiz.push({ i: i, y: a[1], x1: Math.min(a[0], b[0]), x2: Math.max(a[0], b[0]) });
      }
    });
    return polys.map(function (pts, i) {
      if (!pts.length) return '';
      var d = 'M ' + pts[0][0] + ' ' + pts[0][1];
      for (var k = 1; k < pts.length; k++) {
        var a = pts[k - 1], b = pts[k];
        var vertical = Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) > 0.01;
        if (!vertical) { d += ' L ' + b[0] + ' ' + b[1]; continue; }
        var down = b[1] > a[1], x = a[0];
        var ys = horiz.filter(function (h) {
          return h.i !== i && x > h.x1 + 0.5 && x < h.x2 - 0.5 &&
            h.y > Math.min(a[1], b[1]) + r + 0.5 && h.y < Math.max(a[1], b[1]) - r - 0.5;
        }).map(function (h) { return h.y; }).sort(function (p, q) { return down ? p - q : q - p; });
        // crossings closer than one hop are bridged together by one longer hop
        var groups = [];
        ys.forEach(function (y) {
          var g = groups[groups.length - 1];
          if (g && Math.abs(y - g[1]) < 2 * r + 2) g[1] = y; else groups.push([y, y]);
        });
        groups.forEach(function (g) {
          var half = Math.abs(g[1] - g[0]) / 2 + r, mid = (g[0] + g[1]) / 2;
          d += ' L ' + x + ' ' + (down ? mid - half : mid + half) + ' a ' + r + ' ' + half + ' 0 0 ' + (down ? 1 : 0) + ' 0 ' + (down ? 2 * half : -2 * half);
        });
        d += ' L ' + b[0] + ' ' + b[1];
      }
      return d;
    });
  }

  function wireTerminal(key, x, y, radius) {
    return '<g class="hiw-wire-terminal" data-wire-terminal="' + escapeXml(key) + '" role="button" tabindex="0" aria-pressed="false" aria-label="' +
      escapeXml(key) + '"><circle cx="' + x + '" cy="' + y + '" r="' + (radius || 6.5) + '"/><title>' +
      escapeXml(key) + '</title></g>';
  }

  function drawUserWires(wiring, pins, routeFor, referenceFor) {
    if (!wiring) return '';
    return wiring.wireResults.map(function (wire, i) {
      var from = pins[wire.from], to = pins[wire.to];
      if (!from || !to) return '';
      var route = routeFor ? routeFor(wire) : '';
      if (!route) {
        var x = (from[0] + to[0]) / 2 + ((i % 5) - 2) * 4;
        if (Math.abs(from[0] - to[0]) < 5) x += 24;
        route = 'M ' + from.slice(0, 2).join(' ') + ' H ' + x + ' V ' + to[1] + ' H ' + to[0];
      }
      var reference = referenceFor ? referenceFor(wire) : null;
      var style = root.FAWired.getCableInsulation(reference && reference.code === wire.code ? reference : wire, reference ? reference.pole : undefined);
      var color = !wire.valid ? '#fb7185' : wire.wrongCable ? '#facc15' : style.color;
      return '<path class="hiw-user-wire" data-user-wire="' + escapeXml(wire.id) + '" d="' + route + '" fill="none" stroke="' + color +
        '" stroke-width="2.7"' + (!wire.valid || wire.wrongCable ? ' stroke-dasharray="5 3"' : '') + '><title>' +
        escapeXml(wire.from + ' ↔ ' + wire.to + ' · ' + wire.code) + '</title></path>';
    }).join('');
  }

  function renderTerminalLayout(container, lesson, wiring) {
    var model = root.FAWired.StageModels;
    var devices = new Map();
    root.FAWired.Simulator.getRequiredPairs(lesson).forEach(function (wire) {
      [wire.from, wire.to].forEach(function (raw) {
        var endpoint = model.parseEndpoint(raw);
        if (!devices.has(endpoint.dev)) devices.set(endpoint.dev, new Map());
        devices.get(endpoint.dev).set(endpoint.key, raw.split(':').slice(1).join(':') || raw);
      });
    });
    var pins = {};
    var heights = [16, 16, 16];
    var boxes = Array.from(devices.entries()).map(function (entry, i) {
      var col = i % 3;
      var x = 14 + col * 184, y = heights[col], w = 158, h = 32 + entry[1].size * 24;
      heights[col] += h + 17;
      var dots = Array.from(entry[1].entries()).map(function (pin, j) {
        var py = y + 38 + j * 24;
        pins[pin[0]] = [x + 12, py];
        return '<text x="' + (x + 25) + '" y="' + (py + 4) + '" font-size="12">' + escapeXml(pin[1]) + '</text>';
      }).join('');
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="#16243a" stroke="#64748b"/>' +
        '<text x="' + (x + 12) + '" y="' + (y + 19) + '" font-size="14" font-weight="700">' + escapeXml(entry[0]) + '</text>' + dots;
    }).join('');
    container.innerHTML = '<svg class="hiw-schematic" viewBox="0 0 565 ' + Math.max(220, Math.max.apply(null, heights)) +
      '" role="group" aria-label="' + L('Sơ đồ cọc đấu dây', '接線端子圖', 'Terminal wiring diagram') +
      '" xmlns="http://www.w3.org/2000/svg"><g fill="#e2e8f0" font-family="system-ui">' + boxes + drawUserWires(wiring, pins) +
      Object.keys(pins).map(function (key) { return wireTerminal(key, pins[key][0], pins[key][1]); }).join('') + '</g></svg>';
  }

  function renderTower(container, lesson, sim, wiring) {
    var art = [], pins = {}, domOut = {};
    function caption(x, y, value, size, anchor) {
      art.push('<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="' + (anchor || 'start') + '">' + escapeXml(value) + '</text>');
    }
    function box(x, y, w, h, title) {
      art.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#16243a" stroke="#64748b"/>');
      caption(x + w / 2, y + 19, title, 13, 'middle');
    }
    function pin(key, x, y, name, right) {
      pins[key] = [x, y];
      var inside = /^(PANEL[12]:L|LIMIT)/.test(key);
      caption(x + (right ? -10 : 10), y + (inside ? -4 : 4), name, 11, right ? 'end' : 'start');
    }
    function resistor(id, x, y, value) {
      pins[id + ':A'] = [x, y];
      pins[id + ':B'] = [x, y + 22];
      art.push('<path d="M ' + x + ' ' + y + ' h 15 v 3 l -4 2 8 3 -8 3 8 3 -8 3 4 2 v 3 h -15" fill="none" stroke="#cbd5e1"/>');
      caption(x + 25, y + 15, value, 11);
    }
    box(24, 18, 145, 133, '4100ES');
    box(24, 161, 145, 78, 'EPS · 24 VDC');
    box(249, 18, 147, 221, 'GD40-25A-12P');
    box(476, 18, 148, 140, '4090-9118 IO');
    ['LA+', 'LA-', 'LB+', 'LB-', 'S+', 'S-'].forEach(function (name, i) {
      var y = i < 4 ? 53 + i * 24 : 201 + (i - 4) * 23;
      pin(i < 4 ? 'FACP:IDNet ' + name : 'EPS:' + name, 169, y, name, true);
      pin('DOM:' + name, 249, y, name, false);
      domOut['DOM:' + name] = [396, y];
      art.push('<path d="M 292 ' + y + ' H 396" stroke="#64748b"/>');
    });
    pin('IO:3', 476, 53, '3 IDNet+', false);
    pin('IO:4', 476, 77, '4 IDNet−', false);
    pin('IO:6', 624, 96, '6', true);
    pin('IO:7', 624, 123, '7', true);
    pin('IO:1', 624, 49, '1 MON+', true);
    pin('IO:2', 624, 71, '2 MON−', true);
    caption(487, 147, sim.tower.alarmCommand ? '5–7 ✓' : '6–7 ✓', 11);
    [1, 2].forEach(function (i) {
      var y = 270 + (i - 1) * 153;
      var door = sim.tower.doors[i - 1];
      box(194, y, 160, 105, 'K' + i + ' · LY2NJ');
      pin('K' + i + ':13', 194, y + 47, '13 (+)', false);
      pin('K' + i + ':14', 194, y + 72, '14 (−)', false);
      caption(341, y + 92, door.coil ? 'ON' : 'OFF', 11, 'end');
      pin('K' + i + ':8', 354, y + 44, '8', true);
      pin('K' + i + ':12', 354, y + 66, '12', true);
      caption(252, y + 93, door.coil ? '4–12 ✓' : '8–12 ✓', 10);
      box(470, y, 210, 111, L('Tủ cửa ', '捲門盤 ', 'Cabinet ') + i);
      pin('PANEL' + i + ':L+', 482, y + 44, 'L+', false);
      pin('PANEL' + i + ':L-', 482, y + 66, 'L−', false);
      resistor('R10_' + i, 520, y + 44, '10 kΩ');
      pin('PANEL' + i + ':DOWN NO', 680, y + 44, 'DN NO', true);
      pin('PANEL' + i + ':DOWN COM', 680, y + 66, 'DN COM', true);
      box(760, y, 242, 116, L('Hộp hành trình ', '定位盒 ', 'Limit box ') + i);
      pin('LIMIT' + i + ':IN1', 760, y + 44, 'IN1', false);
      pin('LIMIT' + i + ':IN2', 760, y + 66, 'IN2', false);
      pin('LIMIT' + i + ':14', 838, y + 44, '14', false);
      pin('LIMIT' + i + ':13', 838, y + 66, '13', false);
      resistor('R68_' + i, 911, y + 44, '6.8 kΩ');
      art.push('<path d="M 838 ' + (y + 44) + ' h -12 l ' + (door.closed ? '0 22' : '-8 17') + ' M 826 ' + (y + 66) + ' h 12" fill="none" stroke="#e2e8f0"/>');
      caption(881, y + 99, 'XCKD2118N12', 11, 'middle');
    });
    function reference(w) {
      return lesson.terminalPairs.find(function (p) {
        return (p.from === w.from && p.to === w.to) || (p.from === w.to && p.to === w.from);
      });
    }
    function route(w) {
      var p = reference(w);
      if (!p) return '';
      var a = domOut[p.from] || pins[p.from], b = pins[p.to];
      var path = 'M ' + a.join(' ');
      if (p.branch === 'feedback') {
        var exitY = p.pole ? 407 : 398, outer = p.pole ? 1036 : 1020;
        return path + ' V ' + exitY + ' H ' + outer + ' V ' + b[1] + ' H ' + b[0];
      }
      if (p.id === 'common') return path + ' H 650 V ' + b[1] + ' H ' + b[0];
      if (p.id === 'k1+' || p.id === 'k1-') {
        var pos = p.id === 'k1+';
        return path + ' H ' + (pos ? 671 : 410) + ' V ' + (pos ? 249 : 258) + ' H ' + (pos ? 140 : 155) + ' V ' + b[1] + ' H ' + b[0];
      }
      if (p.branch === 'extension') {
        // K1 → K2 leaves the K1 screw with a short offset so it is not drawn on top of the incoming feed
        var ext = p.pole ? 162 : 130;
        return path + ' L ' + (a[0] - 6) + ' ' + (a[1] + 6) + ' H ' + ext + ' V ' + b[1] + ' H ' + b[0];
      }
      var lane = (a[0] + b[0]) / 2 + (p.pole ? 4 : -4);
      return path + ' H ' + lane + ' V ' + b[1] + ' H ' + b[0];
    }
    var baseRoute = route, hopped = {};
    hopPaths(lesson.terminalPairs.map(function (w) { return parsePath(baseRoute(w)); }), 5)
      .forEach(function (d, i) { hopped[lesson.terminalPairs[i].id] = d; });
    route = function (w) { var p = reference(w); return p ? hopped[p.id] : ''; };
    var wires = wiring ? drawUserWires(wiring, pins, route, reference) : lesson.terminalPairs.map(function (wire) {
      return '<path data-guide-wire="' + wire.id + '" d="' + route(wire) + '" stroke="' + root.FAWired.getCableInsulation(wire, wire.pole).color +
        '" stroke-width="2.3" fill="none" class="' + (sim.tower.branches[wire.branch] ? 'hiw-wire-flow' : '') + '"><title>' + escapeXml(wire.label) + '</title></path>';
    }).join('');
    // Text and terminal markings stay legible above the conductors inside each cabinet.
    container.innerHTML = '<svg class="hiw-schematic hiw-tower-schematic" viewBox="0 0 1050 558" role="group" aria-label="' +
      escapeXml(lesson.title[root.FAWired.I18n.lang] || lesson.title.vi) + '"><g fill="#e2e8f0" font-family="system-ui">' +
      art.join('') + wires + [pins, domOut].map(function (ports) {
        return Object.keys(ports).map(function (key) { return wireTerminal(key, ports[key][0], ports[key][1], 4.5); }).join('');
      }).join('') + '</g></svg>';
  }

  function renderShutter(container, lesson, sim, wiring) {
    var pins = {};
    var boxes = [
      ['FACP', '4100ES FACP', 20, 180, 110, 190, [], [['IDNet LA+', 'LA+'], ['IDNet LA-', 'LA−'], ['IDNet LB+', 'LB+'], ['IDNet LB-', 'LB−'], ['P+', 'P+'], ['P-', 'P−']]],
      ['DOM', 'GD40-25A-12P', 156, 180, 88, 190, [['LA+', 'LA+'], ['LA-', 'LA−'], ['LB+', 'LB+'], ['LB-', 'LB−'], ['P+', 'P+'], ['P-', 'P−']], []],
      ['IO', '4090-9118 · IO', 383, 56, 151, 140, [['1', '1 MON+'], ['2', '2 MON−'], ['3', '3 IDNet+'], ['4', '4 IDNet−']], [['5', '5 NC'], ['6', '6 COM'], ['7', '7 NO']]],
      ['MM', '4090-9101 · MM', 383, 359, 151, 140, [['1', '1 +24 V'], ['2', '2 0 V'], ['3', '3 IDNet+'], ['4', '4 IDNet−']], [['5', '5'], ['6', '6'], ['7', '7 IDC+'], ['8', '8 IDC−']]],
      ['SHUTTER', L('Tủ điều khiển cửa', '鐵捲門控制盤', 'Shutter control panel'), 693, 56, 185, 194,
        ['L+', 'L-', 'BATT+', 'BATT-', 'FB NO', 'FB COM'], ['DOWN NO', 'DOWN NC', 'DOWN COM', 'AC 1', 'AC 2']],
      ['MOTOR', L('Cụm cửa 60A', '60A 捲門', '60A shutter'), 941, 56, 150, 95, ['DOWN', 'COM'], []],
      ['LIMIT', 'Schneider XCKD2118N12', 929, 203, 171, 95, [['13', '13 NO'], ['14', '14 NO']], []],
      ['BUTTON', L('Nút nhấn tại cửa', '現場按鈕', 'Local buttons'), 929, 360, 171, 79, [], []],
      ['DET1', L('Đầu nhiệt 1', '感熱探測器 1', 'Heat detector 1'), 629, 473, 111, 111, ['L1', 'C1'], ['L2', 'C2']],
      ['DET2', L('Đầu nhiệt 2', '感熱探測器 2', 'Heat detector 2'), 779, 473, 111, 111, ['L1', 'C1'], ['L2', 'C2']],
      ['EOL68', '6.8 kΩ', 793, 360, 85, 93, [], ['B', 'A']],
      ['EOL33', '3.3 kΩ', 929, 473, 85, 93, ['A', 'B'], []]
    ];
    var required = new Set(lesson.terminalPairs.flatMap(function (wire) { return [wire.from, wire.to]; }));
    var domOut = {};
    var deviceArt = boxes.map(function (device) {
      var id = device[0], x = device[2], y = device[3], w = device[4];
      var art = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + device[5] + '" rx="7" fill="#16243a" stroke="#64748b"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + 21) + '" text-anchor="middle" font-size="' + (id === 'DOM' ? 10 : 13) + '" font-weight="700">' + escapeXml(device[1]) + '</text>';
      if (id === 'DOM') {
        // Bài 14 domino (2.SO DO DAU DAY CUA SAP.dwg): FACP lands on the left, modules leave from the right.
        device[6].forEach(function (pin, i) {
          var py = y + 43 + i * 25;
          pins['DOM:' + pin[0]] = [x, py];
          domOut['DOM:' + pin[0]] = [x + w, py];
          art += '<path d="M ' + (x + 32) + ' ' + py + ' H ' + (x + w) + '" stroke="#64748b"/>' +
            '<text x="' + (x + 9) + '" y="' + (py + 4) + '" font-size="11">' + escapeXml(pin[1]) + '</text>';
        });
        return art;
      }
      device.slice(6).forEach(function (terminals, side) {
        terminals.forEach(function (pin, i) {
          var key = id + ':' + (Array.isArray(pin) ? pin[0] : pin);
          var name = Array.isArray(pin) ? pin[1] : pin;
          var px = side ? x + w : x, py = y + 43 + i * 25;
          if (required.has(key)) pins[key] = [px, py];
          else art += '<circle cx="' + px + '" cy="' + py + '" r="3" fill="#627287"/>';
          // the 10 kΩ EOL sits on the L+/L− rows, so those captions go above the conductor
          var above = id === 'SHUTTER' && !side && i < 2;
          art += '<text x="' + (px + (side ? -11 : 11)) + '" y="' + (py + (above ? -6 : 4)) + '" text-anchor="' +
            (side ? 'end' : 'start') + '" font-size="' + (above ? 10 : 11) + '">' + escapeXml(name) + '</text>';
        });
      });
      if (id.indexOf('EOL') === 0) {
        var resistor = id === 'EOL68' ? ' h -16 v 3 l -4 2 l 8 3 l -8 3 l 8 3 l -8 3 l 4 2 v 7 h 16' :
          ' h 16 v 3 l -4 2 l 8 3 l -8 3 l 8 3 l -8 3 l 4 2 v 7 h -16';
        art += '<path d="M ' + (x + (id === 'EOL68' ? w - 26 : 26)) + ' ' + (y + 43) + resistor + '" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>';
      }
      if (id === 'SHUTTER') {
        var a = pins['EOL10:A'] = [x + 48, y + 43];
        pins['EOL10:B'] = [a[0], a[1] + 25];
        art += '<text x="' + (a[0] + 29) + '" y="' + (a[1] + 16) + '" font-size="10">10 kΩ</text>' +
          '<path d="M ' + a.join(' ') + ' h 21 v 3 l -4 2 l 8 3 l -8 3 l 8 3 l -8 3 l 4 2 v 6 h -21" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>';
      }
      if (id === 'LIMIT') {
        var closed = sim.shutterState.atLimit;
        art += '<path d="M 984 246 h 30 l ' + (closed ? '0 25' : '12 21') +
          ' M 984 271 h 30" fill="none" stroke="' + (closed ? '#4ade80' : '#e2e8f0') + '" stroke-width="1.8"/>';
      }
      if (id === 'BUTTON') {
        art += '<text x="1014.5" y="403" text-anchor="middle" font-size="11">' +
          L('▲ Lên · ■ Dừng · ▼ Xuống', '▲ 上升 · ■ 停止 · ▼ 下降', '▲ Up · ■ Stop · ▼ Down') + '</text>' +
          '<text x="1014.5" y="422" text-anchor="middle" font-size="10" fill="#94a3b8">' +
          L('Chưa đấu dây', '未接線', 'Unwired') + '</text>';
      }
      return art;
    }).join('');

    var lanes = { d1: 252, d2: 264, r1: 288, r2: 300, q1: 312, q2: 324, l1: 358, l2: 370,
      c1: 657, c2: 677,
      m1: 888, m2: 906, f3: 908, f4: 894, z1: 597, z2: 612 };
    function referenceFor(wire) {
      return lesson.terminalPairs.find(function (pair) {
        return (wire.from === pair.from && wire.to === pair.to) || (wire.from === pair.to && wire.to === pair.from);
      });
    }
    function route(wire) {
      var spec = referenceFor(wire);
      if (!spec) return '';
      var from = (!/^FACP:/.test(spec.to) && domOut[spec.from]) || pins[spec.from], to = pins[spec.to];
      var lane = lanes[spec.id] || (from[0] + to[0]) / 2;
      if (spec.id === 'f1' || spec.id === 'f2') {
        var x = spec.id === 'f1' ? 335 : 347;
        var y = spec.id === 'f1' ? 325 : 305;
        var approach = spec.id === 'f1' ? 906 : 888;
        return 'M ' + from.join(' ') + ' H ' + approach + ' V ' + y + ' H ' + x + ' V ' + to[1] + ' H ' + to[0];
      }
      return 'M ' + from.join(' ') + ' H ' + lane + ' V ' + to[1] + ' H ' + to[0];
    }

    var baseRoute = route, hopped = {};
    hopPaths(lesson.terminalPairs.map(function (w) { return parsePath(baseRoute(w)); }), 5)
      .forEach(function (d, i) { hopped[lesson.terminalPairs[i].id] = d; });
    route = function (w) { var p = referenceFor(w); return p ? hopped[p.id] : ''; };
    var wires = wiring ? drawUserWires(wiring, pins, route, referenceFor) : lesson.terminalPairs.map(function (wire) {
      var color = root.FAWired.getCableInsulation(wire, wire.pole).color;
      var active = sim.shutterState.branches[wire.branch];
      return '<path data-guide-wire="' + wire.id + '" d="' + route(wire) + '" fill="none" stroke="' + color +
        '" stroke-width="2.4" class="' + (active ? 'hiw-wire-flow' : '') + '"><title>' + escapeXml(wire.label + ' · Line ' + wire.code) + '</title></path>';
    }).join('');
    container.innerHTML = '<svg class="hiw-schematic hiw-shutter-schematic" viewBox="0 0 1120 605" role="group" aria-label="' +
      L('Sơ đồ đấu dây cửa cuốn tầng hầm', '停車場捲門接線圖', 'Parking shutter wiring diagram') +
      '" xmlns="http://www.w3.org/2000/svg"><g fill="#e2e8f0" font-family="system-ui">' + deviceArt + wires +
      [pins, domOut].map(function (ports) {
        return Object.keys(ports).map(function (key) { return wireTerminal(key, ports[key][0], ports[key][1], 5); }).join('');
      }).join('') + '</g></svg>';
  }

  var pblPaired = false;

  function renderPbl(container, lesson, state, sim, wiringCheck) {
    var domino = root.FAWired.PBL_DOMINO;
    var routes = lesson.terminalPairs;
    var yByRoute = [101, 150, 220, 295];
    var manualPins = {};
    routes.forEach(function (route, index) {
      manualPins[route.from] = [81, yByRoute[index]];
      manualPins[route.to] = [137, yByRoute[index]];
    });

    function text(x, y, value, options) {
      return '<text x="' + x + '" y="' + y + '" ' + (options || '') + '>' + value + '</text>';
    }

    function terminal(x, y, value, position, color) {
      return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#0f172a" stroke="' + color + '" stroke-width="1.5"/>' +
        text(x + (position === 'end' ? -8 : 8), y + 4, value, 'text-anchor="' + position + '"');
    }

    var wires = routes.map(function (route, index) {
      var complete = !wiringCheck;
      var active = route.direction ? state.idnetOn : route.part === 'lamp' ? sim.loadActive : state.phonePlugged;
      var pairedView = pblPaired || !!wiringCheck;
      var count = pairedView ? 1 : 2;
      return Array.from({ length: count }, function (_, pin) {
        var y = yByRoute[index] + (pairedView ? 0 : pin === 0 ? -8 : 8);
        var color = root.FAWired.getCableInsulation(route, pairedView ? 0 : pin).color;
        function name(pins) {
          return pairedView ? pins.join('/') : pins[pin];
        }
        var arrow = route.direction && active && complete && (pblPaired || pin === 0)
          ? '<path d="M ' + (route.direction > 0 ? 100 : 108) + ' ' + (y - 4) +
            ' L ' + (route.direction > 0 ? 108 : 100) + ' ' + y +
            ' L ' + (route.direction > 0 ? 100 : 108) + ' ' + (y + 4) + ' Z" fill="' + color + '"/>'
          : '';
        return '<g class="pbl-conductor" data-component="' + route.part + '" data-circuit="' +
          ['LA', 'LB', 'F1', 'F2'][index] + '" data-connected="' + complete + '">' +
          (complete ? '<path d="M 81 ' + y + ' H 137" fill="none" stroke="' + color + '" stroke-width="2" opacity="' + (active ? 1 : 0.58) + '"/>' : '') +
          arrow +
          (complete ? '<path d="M 137 ' + y + ' H 268" fill="none" stroke="' + color + '" stroke-width="2"/>' : '') +
          terminal(81, y, name(route.sourcePins), 'end', color) +
          '<circle cx="137" cy="' + y + '" r="3" fill="#0f172a" stroke="' + color + '"/>' +
          text(146, y - 3, name(route.contacts), 'font-size="9"') +
          '<circle cx="218" cy="' + y + '" r="3" fill="#0f172a" stroke="' + color + '"/>' +
          terminal(268, y, name(route.devicePins), 'start', color) + '</g>';
      }).join('');
    }).join('');

    var trackDivider = [119, 184, 257, 331].map(function (y) {
      return '<path d="M 127 ' + y + ' H 217" stroke="#475569" stroke-width="1"/>';
    }).join('');
    var spareContacts = Array.from({ length: domino.poles - routes.length * 2 }, function (_, index) {
      var y = 354 + index * 8;
      return '<path data-spare-pole="' + index + '" d="M 155 ' + y + ' H 190" stroke="#8492a6"/>' +
        '<circle cx="155" cy="' + y + '" r="2" fill="#0f172a" stroke="#8492a6"/>' +
        '<circle cx="190" cy="' + y + '" r="2" fill="#0f172a" stroke="#8492a6"/>';
    }).join('');


    container.innerHTML = [
      wiringCheck ? '' : '<div class="hiw-pbl-schematic-toolbar"><button type="button" class="hiw-pbl-schematic-toggle" aria-pressed="' + pblPaired + '">' +
        (pblPaired ? L('Xem từng lõi', '顯示各芯線', 'Show conductors') : L('Gộp theo cặp', '依線對合併', 'Show pairs')) + '</button></div>',
      '<svg class="hiw-schematic hiw-pbl-schematic" viewBox="0 0 407 445" role="img" aria-label="' +
        L('Sơ đồ đấu dây hộp báo cháy PBL', 'PBL 火警綜合盤接線圖', 'PBL fire alarm box wiring diagram') + '" xmlns="http://www.w3.org/2000/svg">',
      '<g font-family="system-ui,sans-serif" fill="#e2e8f0" font-size="11">',
      '<rect x="6" y="50" width="75" height="278" rx="5" fill="#16223a" stroke="#64748b"/>',
      '<rect x="113" y="8" width="287" height="396" rx="8" fill="#0f172a" stroke="#64748b" stroke-dasharray="5 3"/>',
      '<rect x="126" y="50" width="92" height="336" rx="5" fill="#1e293b" stroke="#64748b"/>',
      '<rect x="268" y="60" width="122" height="108" rx="5" fill="#16223a" stroke="#fb923c"/>',
      '<rect x="268" y="191" width="122" height="57" rx="5" fill="#16223a" stroke="#64748b"/>',
      '<rect x="268" y="265" width="122" height="61" rx="5" fill="#16223a" stroke="#64748b"/>',
      text(44, 36, 'FACP', 'text-anchor="middle" font-weight="700"'),
      text(44, 70, '4100ES', 'text-anchor="middle" font-weight="700"'),
      text(388, 32, 'PBL', 'text-anchor="end" font-weight="700" font-size="16"'),
      text(172, 66, domino.model, 'text-anchor="middle" font-weight="700" font-size="10"') +
      text(172, 79, '12P · 25 A / 300 VAC', 'text-anchor="middle" fill="#cbd5e1" font-size="8"'),
      text(377, 82, '4099-9004', 'text-anchor="end" font-weight="700"'),
      text(377, 121, 'IDNet · ' + sim.sysState, 'text-anchor="end" fill="#fdba74" font-size="10"'),
      text(377, 213, 'CM-FL1', 'text-anchor="end" font-weight="700"'),
      text(377, 233, '24 VDC · 12 mA', 'text-anchor="end" fill="#cbd5e1" font-size="10"'),
      text(377, 287, L('Ổ điện thoại', '消防電話插孔', 'Phone jack'), 'text-anchor="end" font-weight="700"'),
      text(377, 307, L('Hai đầu dây', '兩條引線', 'Two leads'), 'text-anchor="end" fill="#cbd5e1" font-size="10"'),
      trackDivider,
      spareContacts,
      text(172, 345, L('4 cực chưa đấu', '4 個未接線極', '4 unused poles'), 'text-anchor="middle" font-size="9" fill="#cbd5e1"'),
      wires,
      drawUserWires(wiringCheck, manualPins),
      wiringCheck ? Object.keys(manualPins).map(function (key) { return wireTerminal(key, manualPins[key][0], manualPins[key][1]); }).join('') : '',
      text(203, 421, L('A/B tại ổ điện thoại: ký hiệu minh họa hai đầu dây.', '電話插孔 A/B：兩條引線的示意標記。', 'Phone jack A/B: diagram labels for the two leads.'), 'text-anchor="middle" font-size="10" fill="#94a3b8"'),
      text(203, 436, L('Domino: giữ nhãn cực theo DWG. Không có số cọc trong vùng PBL.', '端子排沿用 DWG 極性，PBL 區域未標端子編號。', 'Domino polarities follow the DWG. PBL terminal numbers are unspecified.'), 'text-anchor="middle" font-size="9" fill="#94a3b8"'),
      '</g></svg>'
    ].join('');
    if (!wiringCheck) container.querySelector('.hiw-pbl-schematic-toggle').onclick = function () {
      pblPaired = !pblPaired;
      renderPbl(container, lesson, state, sim, wiringCheck);
      applyViewport(container);
      container.querySelector('.hiw-pbl-schematic-toggle').focus();
    };
  }

  root.FAWired.isDetectorWireVisible = function (state, wire) {
    if (state.traceWire) return state.traceWire === wire.id;
    var group = state.detectorTrace;
    return !group || group === 'all' || group === wire.branch ||
      group === 'mm' && wire.branch === 'p' || group === 'bus' && wire.branch === 'mm';
  };

  root.FAWired.formatDetectorTerminal = function (lesson, endpoint) {
    var parts = endpoint.split(':');
    var device = parts[0], pin = parts[1].replace('IDNet ', '');
    var config = lesson.detector;
    var names = {
      FACP: 'FACP', DOM: 'DOMINO', MM: 'MM', EOL: 'EOL',
      ADDR1: config.head, ADDR2: config.heat ? 'COA' : '4098-9794',
      DET1: config.conventional + ' ①', DET2: config.conventional + ' ②'
    };
    if (device === 'ADDR1' || device === 'ADDR2' && !config.heat) {
      pin = pin.replace('IDNet', 'COMM').replace(/^Z([+-])$/, '$1V');
    }
    if (device === 'ADDR2' && config.heat) pin = pin.replace('IDNet', 'L');
    if (device === 'EOL') pin = pin === 'A' ? 'L2' : 'C2';
    return names[device] + ' ' + pin;
  };

  function renderDetector(container, lesson, state, sim, wiringCheck) {
    var d = lesson.detector;
    var active = sim.detectorState.branches;
    var colors = { L: '#a6adb5', Z: '#d62732', P: '#d62732', L1: '#d62732' };
    var rows = ['LA+', 'LA-', 'LB+', 'LB-', 'Z+', 'Z-', 'P+', 'P-'];
    var positions = {};
    rows.forEach(function (pin, i) {
      var y = [176, 193, 219, 236, 262, 279, 305, 322][i];
      positions['FACP:' + (i < 4 ? 'IDNet ' : '') + pin] = [86, y];
      positions['DOM:' + pin] = [126, y, 200, y];
    });
    // Signal flows left → right: panel → domino → addressable heads → MM → conventional heads → EOL.
    // Every conductor has its own lane; the few unavoidable crossings are drawn as insulated hops.
    Object.assign(positions, {
      'ADDR1:IDNet+': [257, 78, 342, 78], 'ADDR1:IDNet-': [257, 100, 342, 100],
      'ADDR2:IDNet+': [398, 78, 520, 78], 'ADDR2:IDNet-': [398, 100, 520, 100],
      'ADDR2:Z+': [430, 161], 'ADDR2:Z-': [482, 161],
      'MM:3': [580, 78], 'MM:4': [580, 100], 'MM:1': [580, 140], 'MM:2': [580, 160],
      'MM:7': [660, 140], 'MM:8': [660, 160],
      'DET1:L1': [500, 374], 'DET1:C1': [500, 404], 'DET1:L2': [578, 374], 'DET1:C2': [578, 404],
      'DET2:L1': [610, 374], 'DET2:C1': [610, 404], 'DET2:L2': [688, 374], 'DET2:C2': [688, 404],
      'EOL:A': [716, 374], 'EOL:B': [716, 404]
    });
    function hopsLeft(y, xs) {               // horizontal run to the left, jumping over the given x positions
      return xs.map(function (x) { return ' H ' + (x + 6) + ' a 6 6 0 0 0 -12 0'; }).join('');
    }

    function points(wire, start, end) {
      var y1 = start[1], y2 = end[1];
      var x1 = start[0], x2 = end[0];
      if (wire.from.indexOf('MM:') === 0 && wire.to.indexOf('DOM:LB') === 0) {
        // the loop returns from the MM screw itself (short offset), never tapped onto the incoming L wire
        var plus = wire.to.endsWith('+');
        return ' L ' + (x1 - 6) + ' ' + (y1 + 6) + ' H ' + (plus ? 545 : 553) +
          (plus ? ' V 94 a 6 6 0 0 1 0 12' : '') + ' V ' + (plus ? 200 : 208) + hopsLeft(0, [482, 430]) + ' H ' + (plus ? 214 : 222) + ' V ' + y2;
      }
      if (wire.from.indexOf('FACP:') === 0 || y1 === y2) return '';
      if (wire.to.indexOf('ADDR1:') === 0) return ' H ' + (y2 === 78 ? 236 : 244) + ' V ' + y2;
      if (wire.branch === 'z') return ' H ' + x2;
      if (wire.branch === 'p') return ' H ' + (y2 === 140 ? 560 : 568) + ' V ' + y2;
      if (wire.from === 'MM:7') return ' H 680 V 300 H 486 V ' + y2;
      if (wire.from === 'MM:8') return ' H 672 V 290 H 478 V ' + y2;
      return '';
    }

    function scheduledRoute(wire) {
      var from = positions[wire.from], to = positions[wire.to];
      var isDomOutput = wire.from.indexOf('DOM:') === 0 && wire.to.indexOf('FACP:') !== 0;
      var isReturn = wire.from.indexOf('MM:') === 0 && wire.to.indexOf('DOM:LB') === 0;
      var start = isDomOutput || wire.from.indexOf('ADDR') === 0 ? from.slice(2) : from.slice(0, 2);
      var end = isReturn ? to.slice(2) : to.slice(0, 2);
      return 'M ' + start.join(' ') + points(wire, start, end) + ' L ' + end.join(' ');
    }
    function path(wire) {
      var route = scheduledRoute(wire);
      var insulation = root.FAWired.getCableInsulation(wire);
      var selected = root.FAWired.isDetectorWireVisible(state, wire);
      var opacity = !selected ? 0.15 : state.traceWire ? 1 : active[wire.branch] ? 1 : 0.45;
      return '<path data-branch="' + wire.branch + '" d="' + route + '" stroke="' + insulation.color +
        '" opacity="' + opacity + '" stroke-width="' + (state.traceWire && selected ? 3.8 : 2) + '" fill="none"><title>' + root.FAWired.formatDetectorTerminal(lesson, wire.from) + ' → ' + root.FAWired.formatDetectorTerminal(lesson, wire.to) + '</title></path>';
    }
    function text(x, y, value, size, center) {
      return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 12) + '"' + (center ? ' text-anchor="middle"' : '') + '>' + value + '</text>';
    }
    function node(x, y, w, h, name, detail, alarm) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="#142033" stroke="' +
        (alarm ? '#ef4444' : '#64748b') + '"/>' + text(x + w / 2, y + 19, name, 13, true) +
        (detail ? '<text x="' + (x + w / 2) + '" y="' + (y + 34) + '" font-size="9.5" text-anchor="middle" fill="#94a3b8">' + detail + '</text>' : '');
    }
    function dot(x, y) {
      return '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="#0f172a" stroke="#cbd5e1"/>';
    }
    var terminals = Object.keys(positions).map(function (key) {
      var xy = positions[key];
      var pin = key.split(':')[1].replace(/^IDNet /, '').replace('IDNet', 'L');
      if (key.indexOf('ADDR1:IDNet') === 0 || (!d.heat && key.indexOf('ADDR2:IDNet') === 0)) pin = key.endsWith('+') ? 'COMM+' : 'COMM−';
      if (!d.heat && key.indexOf('ADDR2:Z') === 0) pin = key.endsWith('+') ? '+V' : '−V';
      if (key.indexOf('EOL:') === 0) return dot(xy[0], xy[1]);
      var label;
      if (key.indexOf('FACP:') === 0) label = '<text x="' + (xy[0] - 7) + '" y="' + (xy[1] + 4) + '" font-size="10" text-anchor="end">' + pin + '</text>';
      else if (key.indexOf('DOM:') === 0) label = text(xy[0] + 7, xy[1] + 4, pin, 10);
      else if (/^(MM:[78]|DET\d:[LC]2)$/.test(key)) label = '<text x="' + (xy[0] - 6) + '" y="' + (xy[1] - 5) + '" font-size="10" text-anchor="end">' + pin + '</text>';
      else label = text(xy[0] + 6, xy[1] - 5, pin, 10);
      return dot(xy[0], xy[1]) + (xy.length === 4 ? dot(xy[2], xy[3]) : '') + label;
    }).join('');
    var dominoLinks = rows.map(function (pin, i) {
      var y = positions['DOM:' + pin][1];
      var color = i < 4 ? colors.L : i < 6 ? colors.Z : colors.P;
      return '<path d="M 156 ' + y + ' H 200" stroke="' + color + '" opacity=".55" stroke-width="1"/>';
    }).join('');
    var language = root.FAWired.I18n;
    container.innerHTML = [
      '<svg class="hiw-schematic hiw-detector-schematic" viewBox="0 0 800 470" role="img" aria-label="' + language.pick(lesson.title) + '" xmlns="http://www.w3.org/2000/svg">',
      '<rect width="800" height="470" rx="8" fill="#0f172a"/>',
      '<g font-family="system-ui,sans-serif" fill="#e2e8f0">',
      node(7, 118, 79, 220, '4100ES', 'FACP'),
      node(126, 118, 74, 220, 'DOMINO', 'GD40-25A-12P'),
      node(257, 21, 85, 99, d.head, d.heat ? '4098-9792E' : '4098-9792', sim.detectorState.primaryAlarm),
      node(398, 21, 122, 140, d.heat ? 'COA' : '4098-9794', d.heat ? 'L + Z' : '4098-9714', sim.detectorState.accessoryAlarm || sim.detectorState.sounder),
      node(580, 21, 80, 159, '4090-9101', 'MM', sim.detectorState.zoneAlarm),
      node(500, 330, 78, 92, d.conventional, '1', sim.detectorState.zoneAlarm),
      node(610, 330, 78, 92, d.conventional, '2', sim.detectorState.zoneAlarm),
      '<g font-size="11" fill="#94a3b8">', text(14, 372, 'L · IDNet', 11), text(14, 390, 'Z · ' + (d.heat ? 'COA' : '4098-9794'), 11),
      text(14, 408, 'P · 24 VDC → MM', 11), text(14, 426, 'L1 · MM → EOL', 11), '</g>',
      text(300, 114, d.heat ? 'T · 1 A' : 'S · 1 A', 10, true),
      text(459, 128, d.heat ? 'COA' : 'S · 1 A', 10, true),
      wiringCheck ? drawUserWires(wiringCheck, positions, function (wire) {
        var reference = lesson.terminalPairs.find(function (item) {
          return item.from === wire.from && item.to === wire.to || item.from === wire.to && item.to === wire.from;
        });
        return reference ? scheduledRoute(reference) : '';
      }) : lesson.terminalPairs.map(path).join(''),
      dominoLinks,
      terminals,
      wiringCheck ? Object.keys(positions).map(function (key) {
        var xy = positions[key];
        return wireTerminal(key, xy[0], xy[1]) + (xy.length === 4 ? wireTerminal(key, xy[2], xy[3]) : '');
      }).join('') : '',
      state.eolFault !== 'open'
        ? '<path d="M 716 374 v 6 l -5 3 10 4 -10 4 10 4 -5 3 V 404" fill="none" stroke="' + (active.zone ? colors.L1 : '#64748b') + '" stroke-width="2"/>'
        : '',
      text(724, 393, 'EOL 3.3 kΩ', 10),
      '</g></svg>'
    ].join('');
  }

  // Lesson 12 · 6.1 DAMPER. Terminal assignments are unchanged; only the drawing layout is arranged so that
  // the IDNet loop, the 24 V drive, the shared feedback and the station loop each run in their own lanes.
  function renderDampers(container, lesson, sim, wiring) {
    var art = [], pins = {}, domOut = {}, outlets = {}, dots = [], d = sim.dampers;
    function text(x,y,value,size,anchor,fill) {
      return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+(anchor || 'start')+'"'+(fill?' fill="'+fill+'"':'')+'>'+escapeXml(value)+'</text>';
    }
    function box(x,y,w,h,title,status,sub) {
      art.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="#17243a" stroke="'+(status?'#34d399':'#697e99')+'"/>',
        text(x+w/2,y+18,title,12,'middle'));
      if (sub) art.push(text(x+w/2,y+31,sub,9.5,'middle','#94a3b8'));
    }
    function pin(key,x,y,caption,side,above) {
      pins[key]=[x,y];
      if (caption) art.push(text(x+(side==='right'?-7:7),above?y-5:y+4,caption,10,side==='right'?'end':'start'));
    }
    // Left: panel, power and the GD40 terminal block (through terminals)
    box(14,92,110,124,'4100ES');
    box(14,274,110,75,'EPS · 24 VDC');
    box(170,92,97,257,'GD40 · 12P');
    var domY = { 'LA+':128, 'LA-':148, 'LB+':176, 'LB-':196, 'S+':300, 'S-':320 };
    ['LA+','LA-','LB+','LB-','S+','S-'].forEach(function (name,i) {
      var y = domY[name];
      pin(i<4?'FACP:IDNet '+name:'EPS:'+name,124,y,name,'right');
      pin('DOM:'+name,170,y,name);
      domOut['DOM:'+name]=[267,y];
      art.push('<path d="M 204 '+y+' H 267" stroke="#55657a" fill="none" stroke-width="1"/>');
    });
    // Modules: IDNet on the left, field outputs on the right (5 · 6 · 7 drive, 1 · 2 feedback)
    box(375,92,124,168,'4090-9118 · IO',d.command);
    pin('IO:3',375,128,'3 L+'); pin('IO:4',375,148,'4 L−');
    [['IO:5','5 關'],['IO:6','6 COM'],['IO:7','7 開'],['IO:1','1 MON+'],['IO:2','2 MON−']].forEach(function (v,i) {
      pin(v[0],499,[128,152,176,206,226][i],v[1],'right');
    });
    art.push(text(437,250,L('Tiếp điểm: 6–','接點：6–','Contact: 6–')+(d.command?lesson.openPin:lesson.closePin),10,'middle','#fbbf24'));
    box(375,346,124,90,'4090-9001 · IM',d.imReported);
    pin('IM:1',375,384,'1 L+'); pin('IM:2',375,404,'2 L−');
    pin('IM:4',499,384,'4 IN+','right'); pin('IM:3',499,404,'3 IN−','right');

    // Dampers: inlet terminals pass straight through to the exhaust damper (same row = same conductor)
    var rowY = { CLOSE:152, COM:176, OPEN:196, FBA:218, FBB:240 };
    var single = !!lesson.single;
    (single ? ['EXHAUST'] : ['INLET','EXHAUST']).forEach(function (id,k) {
      var i = single ? 0 : k, open = id === 'EXHAUST' ? d.exhaust : d.inlet;
      var x=612+i*200, y=104;
      box(x,y,150,190,single ? L('Van hút khói hành lang','室內排煙閘門','Indoor smoke damper') : i ? L('Van hút khói','排煙閘門','Exhaust damper') : L('Van lấy gió','進風閘門','Inlet damper'),open);
      ['CLOSE','COM','OPEN','FBA','FBB'].forEach(function (v,j) {
        // the EOL sits on the FB rows of the inlet, so those captions go above the conductor
        pin(id+':'+v,x,rowY[v],['關 · CLOSE','共 · COM','開 · OPEN','FB A','FB B'][j],null,!i && j>2);
        outlets[id+':'+v]=[x+150,rowY[v]];
        art.push('<path d="M '+(x+80)+' '+rowY[v]+' H '+(x+150)+'" stroke="#475569" stroke-width="1" fill="none"/>');
      });
      if (!i) {
        pin('EOLV:A',x+112,rowY.FBA);pin('EOLV:B',x+112,rowY.FBB);
        art.push(text(x+124,rowY.FBB+30,'EOL 6.8 kΩ',10,'middle','#d8b4fe'));
      }
      art.push(text(x+75,y+180,open?'OPEN':'CLOSE',10,'middle',open?'#34d399':'#94a3b8'));
    });
    box(612,346,250,128,single ? L('Hộp mở tay','手動開關','Manual switch') : L('Nút mở tại chỗ','排煙手動開關','Manual station'),d.imReported);
    pin('PUSH:3',612,384,single ? 'COM' : '3 COM',null,true);pin('PUSH:4',612,404,single ? 'NO' : '4 NO',null,true);
    art.push(text(619,452,single ? 'NC · spare' : '5 NC · spare',10,'start','#94a3b8'));
    if (!single) { pin('PUSH:1',862,384,'1 +','right');pin('PUSH:2',862,404,'2 −','right');pin('PUSH:PARK',862,436,L('Cọc chờ','預留','Parked'),'right'); }
    pin('EOLP:A',752,384);pin('EOLP:B',752,404);art.push(text(752,452,'EOL 6.8 kΩ',10,'middle','#d8b4fe'));
    function resistor(x,y,endY) {
      art.push('<path d="M '+x+' '+y+' v 3 l -5 2 10 4 -10 4 10 4 -5 2 V '+endY+'" stroke="#d8b4fe" fill="none" stroke-width="2"/>');
    }
    resistor(724,rowY.FBA,rowY.FBB);resistor(752,384,404);

    // One lane per conductor. The IDNet L pair is a true loop, terminal to terminal:
    // GD40 LA± → IO 3/4 → IM 1/2 → GD40 LB±. A second conductor on a screw leaves it with a short offset,
    // so two wires never share a line and nothing is tapped onto the middle of another wire.
    var LANE = { ioimP: 355, ioimN: 343, retP: 329, retN: 320, feed: 309, common: 298, feedLow: 452, commonLow: 464,
      feedUp: 520, commonUp: 590, ioOut: 556, ind: [1004, 1012, 1020] };
    function points(w) {
      var A=w.from, B=w.to, k=w.pole, br=w.branch;
      var a=pins[A], b=pins[B];
      switch (br) {
        case 'bus':
          if (A.indexOf('DOM:LA')===0) return [domOut[A], b];
          if (A==='IO:3'||A==='IO:4') {
            var lane = k ? LANE.ioimN : LANE.ioimP;
            var off = k ? 12 : 6;
            return [a, [a[0]-6, a[1]+off], [lane, a[1]+off], [lane, b[1]], b];
          }
          if (A==='IM:1'||A==='IM:2') {
            var back = k ? LANE.retN : LANE.retP, end = domOut[B];
            return [a, [a[0]-6, a[1]+6], [back, a[1]+6], [back, end[1]], end];
          }
          return [a, b];
        case 'supply': return [a, b];
        case 'feed': { var o=domOut[A]; return [o, [LANE.feed,o[1]], [LANE.feed,LANE.feedLow], [LANE.feedUp,LANE.feedLow], [LANE.feedUp,b[1]], b]; }
        case 'common': { var c=domOut[A]; return [c, [LANE.common,c[1]], [LANE.common,LANE.commonLow], [LANE.commonUp,LANE.commonLow], [LANE.commonUp,b[1]], b]; }
        case 'close': case 'open': case 'feedback':
          return [a, [LANE.ioOut,a[1]], [LANE.ioOut,b[1]], b];
        case 'linkCLOSE': case 'linkCOM': case 'linkOPEN': case 'fbLink':
          return [outlets[A], b];
        case 'indicator': case 'park': {
          // the deepest target takes the outer lane, so the three drops never cross
          var lane2 = br==='park' ? LANE.ind[2] : (k ? LANE.ind[1] : LANE.ind[0]), out=outlets[A];
          return [out, [lane2,out[1]], [lane2,b[1]], b];
        }
      }
      return [a, b];
    }
    var hopped = hopPaths(lesson.terminalPairs.map(points), 5), dById = {};
    lesson.terminalPairs.forEach(function (w, i) { dById[w.id] = hopped[i]; });
    function match(w) {
      return lesson.terminalPairs.find(function (p) { return p.from===w.from && p.to===w.to || p.from===w.to && p.to===w.from; });
    }
    function route(input) { var w = match(input); return w ? dById[w.id] : ''; }
    var paths=wiring ? drawUserWires(wiring,pins,route,match) : lesson.terminalPairs.map(function (w) {
      var color=root.FAWired.getCableInsulation(w,w.pole).color;
      var dark = /171a20/i.test(color);
      var dd = dById[w.id];
      return '<path d="'+dd+'" stroke="'+(dark?'#94a3b8':'#09101d')+'" fill="none" stroke-width="4.6" stroke-linejoin="round"/>'+
        '<path d="'+dd+'" stroke="'+color+'" fill="none" stroke-width="2.2" stroke-linejoin="round"><title>'+escapeXml(w.label)+'</title></path>'+
        (d.branches[w.branch] ? '<path d="'+dd+'" class="hiw-wire-current" fill="none" stroke-width="1.2"/>' : '');
    }).join('');
    var junctionDots = '';
    var outletDots = Object.keys(outlets).map(function (k) { var o=outlets[k]; return '<circle cx="'+o[0]+'" cy="'+o[1]+'" r="2.6" fill="#0f172a" stroke="#94a3b8" stroke-width="1.2"/>'; }).join('');
    var sockets=[pins,domOut].map(function (set) {
      return Object.keys(set).map(function (k) {return wireTerminal(k,set[k][0],set[k][1],4);}).join('');
    }).join('');
    container.innerHTML='<svg class="hiw-schematic hiw-damper-schematic" viewBox="0 70 1035 420" role="group" aria-label="'+(single ? '6. DAMPER' : '6.1 DAMPER')+'"><g fill="#e2e8f0" font-family="system-ui">'+art.join('')+paths+junctionDots+outletDots+sockets+'</g></svg>';
  }

  // Lesson 10 · 4. SO DO DAU DAY PHONG BOM.dwg: FACP + domino on the left, IO#1, IO#2, IM#1, IM#2 in one column,
  // pump control panel on the right with its 12 terminals in drawing order. Pump-panel rows line up with the module pins.
  function renderPumpRoom(container, lesson, sim, wiring) {
    var art = [], pins = {}, domOut = {}, d = sim.pumpRoom;
    function text(x,y,value,size,anchor,fill) {
      return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+(anchor || 'start')+'"'+(fill?' fill="'+fill+'"':'')+'>'+escapeXml(value)+'</text>';
    }
    function box(x,y,w,h,title,status,sub) {
      art.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="#17243a" stroke="'+(status?'#34d399':'#697e99')+'"/>',
        text(x+w/2,y+16,title,11.5,'middle'));
      if (sub) art.push(text(x+w/2,y+29,sub,9.5,'middle','#94a3b8'));
    }
    function pin(key,x,y,caption,side) {
      pins[key]=[x,y];
      if (caption) art.push(text(x+(side==='right'?-7:7),y+4,caption,9.5,side==='right'?'end':'start'));
    }
    box(14,330,110,120,'4100ES',d.latched,'火警總機 / FACP');
    box(170,92,97,140,'GD40 · 12P',false,'接線端子 / DOMINO');
    var domY = { 'LA+':140, 'LA-':160, 'LB+':188, 'LB-':208 };
    ['LA+','LA-','LB+','LB-'].forEach(function (name,i) {
      var y = domY[name], fy = 360 + i * 20;
      pin('FACP:IDNet '+name,124,fy,name,'right');
      pin('DOM:'+name,170,y,name);
      domOut['DOM:'+name]=[267,y];
      art.push('<path d="M 204 '+y+' H 267" stroke="#55657a" fill="none" stroke-width="1"/>');
    });
    function io(dev, y, active, title) {
      box(375,y,124,120,title,active);
      pin(dev+':1',375,y+22,'1 MON+'); pin(dev+':2',375,y+42,'2 MON−');
      pin(dev+':3',375,y+70,'3 L+'); pin(dev+':4',375,y+90,'4 L−');
      art.push(text(492,y+26,'5 NC',9.5,'end','#64748b'));
      pin(dev+':6',499,y+42,'6 COM','right'); pin(dev+':7',499,y+62,'7 NO','right');
    }
    io('IO1', 60, d.startClosed, 'IO#1 · 4090-9118');
    io('IO2', 210, d.stopClosed, 'IO#2 · 4090-9118');
    function im(dev, y, active, title) {
      box(375,y,124,70,title,active);
      pin(dev+':2',375,y+25,'2 L−'); pin(dev+':1',375,y+50,'1 L+');
      pin(dev+':4',499,y+25,'4 IN+','right'); pin(dev+':3',499,y+50,'3 IN−','right');
    }
    im('IM1', 340, d.points.ovl.reported, 'IM#1 · 4090-9001');
    im('IM2', 425, d.points.pwr.reported, 'IM#2 · 4090-9001');
    // Pump control panel
    box(760,30,262,470,L('Tủ điều khiển bơm','泵浦控制盤','Pump control panel'),d.running,'EVERGUSH FF · '+(d.auto?'AUTO':L('KHÔNG Ở AUTO','非自動','NOT AUTO')));
    var rows = [['RUN','運轉監視',66,84,'run'],['START','泵浦啟動',102,122,null],['LOW','缺水監視',186,204,'low'],
      ['STOP','泵浦停止',252,272,null],['OVL','過載監視',365,390,'ovl'],['PWR','電源故障',450,475,'pwr']];
    rows.forEach(function (r) {
      pin('PUMP:'+r[0]+'1',760,r[2]); pin('PUMP:'+r[0]+'2',760,r[3]);
      art.push(text(846,r[2]+4,r[0]+'1',9.5), text(846,r[3]+4,r[0]+'2',9.5));
      var on = r[4] ? d.points[r[4]].reported : r[0]==='START' ? d.startClosed : d.stopClosed;
      art.push(text(900,(r[2]+r[3])/2+4,r[1]+(r[4]?' · '+d.points[r[4]].ohms:''),10,'start',on?'#34d399':r[4]&&d.points[r[4]].open?'#fb7185':'#cbd5e1'));
      if (r[4]) {
        var id='EOL'+r[0], missing = d.eolRemoved === r[4];
        pin(id+':A',830,r[2]); pin(id+':B',830,r[3]);
        if (!missing) art.push('<path d="M 830 '+r[2]+' v 2 l -4 1.5 8 3 -8 3 8 3 -4 1.5 V '+r[3]+'" stroke="#d8b4fe" fill="none" stroke-width="1.8"/>');
        art.push(text(822,(r[2]+r[3])/2+3,missing?'EOL —':'6.8 kΩ',8,'end',missing?'#fb7185':'#d8b4fe'));
      }
    });
    art.push(text(14,30,'4. SO DO DAU DAY PHONG BOM',10,'start','#94a3b8'));

    function points(w) {
      var A=w.from, B=w.to, k=w.pole, br=w.branch, a=pins[A], b=pins[B];
      if (br==='bus') {
        if (A.indexOf('FACP:')===0 || B.indexOf('FACP:')===0) {
          var f = A.indexOf('FACP:')===0 ? A : B, fp = pins[f], dp = pins[f===A ? B : A];
          var fl = 146 + ['LA+','LA-','LB+','LB-'].indexOf(f.split(' ')[1]) * 6;
          var pts = [fp,[fl,fp[1]],[fl,dp[1]],dp];
          return f===A ? pts : pts.reverse();
        }
        if (A.indexOf('DOM:LA')===0) { var o=domOut[A]; return [o,[300+(k?8:0),o[1]],[300+(k?8:0),b[1]],b]; }
        if (B.indexOf('DOM:LB')===0) { var e=domOut[B]; return [a,[285-(k?8:0),a[1]],[285-(k?8:0),e[1]],e]; }
        var lane = 330 - (k?0:8);
        return [a,[a[0]-6,a[1]+5],[lane,a[1]+5],[lane,b[1]+5],[b[0]-6,b[1]+5],b];
      }
      if (/^eol/.test(br)) return [a,b];
      if (br==='run') {
        var x1 = 360 - k*8, over = 48 - k*8, down = 724 + k*10;
        return [a,[x1,a[1]],[x1,over],[down,over],[down,b[1]],b];
      }
      if (br==='low') { var x2 = 360 - k*8; return [a,[x2,a[1]],[x2,b[1]],b]; }
      if (Math.abs(a[1]-b[1])<0.5) return [a,b];
      var mid=(a[0]+b[0])/2; return [a,[mid,a[1]],[mid,b[1]],b];
    }
    var hopped = hopPaths(lesson.terminalPairs.map(points), 5), dById = {};
    lesson.terminalPairs.forEach(function (w, i) { dById[w.id] = hopped[i]; });
    function match(w) {
      return lesson.terminalPairs.find(function (p) { return p.from===w.from && p.to===w.to || p.from===w.to && p.to===w.from; });
    }
    function route(input) { var w = match(input); return w ? dById[w.id] : ''; }
    var paths = wiring ? drawUserWires(wiring,pins,route,match) : lesson.terminalPairs.map(function (w) {
      var color=root.FAWired.getCableInsulation(w,w.pole).color;
      var dark = /171a20/i.test(color);
      var dd = dById[w.id];
      return '<path d="'+dd+'" stroke="'+(dark?'#94a3b8':'#09101d')+'" fill="none" stroke-width="4.6" stroke-linejoin="round"/>'+
        '<path d="'+dd+'" stroke="'+color+'" fill="none" stroke-width="2.2" stroke-linejoin="round"><title>'+escapeXml(w.label)+'</title></path>'+
        (d.branches[w.branch] ? '<path d="'+dd+'" class="hiw-wire-current" fill="none" stroke-width="1.2"/>' : '');
    }).join('');
    var sockets=[pins,domOut].map(function (set) {
      return Object.keys(set).map(function (k) {return wireTerminal(k,set[k][0],set[k][1],4);}).join('');
    }).join('');
    container.innerHTML='<svg class="hiw-schematic hiw-damper-schematic" viewBox="0 14 1035 500" role="group" aria-label="4. SO DO DAU DAY PHONG BOM"><g fill="#e2e8f0" font-family="system-ui">'+art.join('')+paths+sockets+'</g></svg>';
  }

  // Lesson 13 · 7. FAN.dwg. Two identical sets on one IDNet loop; each field conductor runs straight
  // from its module terminal to the panel terminal on the same row.
  function renderFans(container, lesson, sim, wiring) {
    var art = [], pins = {}, domOut = {}, f = sim.fans;
    function text(x,y,value,size,anchor,fill) {
      return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+(anchor || 'start')+'"'+(fill?' fill="'+fill+'"':'')+'>'+escapeXml(value)+'</text>';
    }
    function box(x,y,w,h,title,status,sub) {
      art.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="6" fill="#17243a" stroke="'+(status?'#34d399':'#697e99')+'"/>',
        text(x+w/2,y+18,title,12,'middle'));
      if (sub) art.push(text(x+w/2,y+31,sub,9.5,'middle','#94a3b8'));
    }
    function pin(key,x,y,caption,side,above) {
      pins[key]=[x,y];
      if (caption) art.push(text(x+(side==='right'?-7:7),above?y-5:y+4,caption,10,side==='right'?'end':'start'));
    }
    box(14,92,110,124,'4100ES',f.latched,f.latched?'FIRE':'');
    box(170,92,97,124,'GD40 · 12P');
    var domY = { 'LA+':128, 'LA-':148, 'LB+':176, 'LB-':196 };
    Object.keys(domY).forEach(function (name) {
      var y = domY[name];
      pin('FACP:IDNet '+name,124,y,name,'right');
      pin('DOM:'+name,170,y,name);
      domOut['DOM:'+name]=[267,y];
      art.push('<path d="M 204 '+y+' H 267" stroke="#55657a" fill="none" stroke-width="1"/>');
    });
    var mode = { auto: L('Tự động','自動','Auto'), off: L('Tắt','停止','Off'), hand: L('Tay','手動','Hand') };
    f.units.forEach(function (u, i) {
      var k = i + 1, X = i * 360, io = 'IO'+k, im = 'IM'+k, fan = 'FAN'+k;
      box(330+X,92,120,140,'4090-9118 · '+io,u.startClosed);
      pin(io+':3',330+X,128,'3 L+'); pin(io+':4',330+X,148,'4 L−');
      [[':6','6 COM',128],[':7','7 NO',148],[':1','1 MON+',180],[':2','2 MON−',200]].forEach(function (v) { pin(io+v[0],450+X,v[2],v[1],'right'); });
      art.push(text(390+X,224,'6–7 '+(u.startClosed?L('đóng','閉合','closed'):L('hở','開路','open')),10,'middle',u.startClosed?'#fbbf24':'#94a3b8'));
      box(330+X,266,120,80,'4090-9001 · '+im,u.faultReported);
      pin(im+':1',330+X,300,'1 L+'); pin(im+':2',330+X,320,'2 L−');
      pin(im+':4',450+X,300,'4 IN+','right'); pin(im+':3',450+X,320,'3 IN−','right');
      box(520+X,92,120,254,i ? L('Tủ quạt cấp khí bù','補風機控制盤','Make-up fan panel') : L('Tủ quạt hút khói','排煙機控制盤','Exhaust fan panel'),u.running);
      art.push(text(580+X,276,'排煙風機控制盤',9.5,'middle','#94a3b8'));
      [['START1','啟動點 1',128],['START2','啟動點 2',148],['RUN1','運轉 1',180],['RUN2','運轉 2',200],['FLT1','故障 1',300],['FLT2','故障 2',320]].forEach(function (v) {
        pin(fan+':'+v[0],520+X,v[2],v[1],null,true);
      });
      pin('EOLR'+k+':A',612+X,180); pin('EOLR'+k+':B',612+X,200);
      pin('EOLF'+k+':A',612+X,300); pin('EOLF'+k+':B',612+X,320);
      [[180,200],[300,320]].forEach(function (r) {
        art.push('<path d="M '+(612+X)+' '+r[0]+' v 3 l -5 2 10 3 -10 3 10 3 -5 2 V '+r[1]+'" stroke="#d8b4fe" fill="none" stroke-width="2"/>');
        art.push(text(603+X,(r[0]+r[1])/2+4,'6.8k',9,'end','#d8b4fe'));
      });
      var stat = u.tripped ? 'TRIP' : u.running ? 'RUN' : 'STOP';
      art.push(text(580+X,236,mode[u.mode]+' · '+stat,11,'middle',u.tripped?'#f59e0b':u.running?'#34d399':'#94a3b8'));
      art.push(text(580+X,256,'SAD-T8 · 380 V',10,'middle','#94a3b8'));
      art.push(text(390+X,372,'IO '+u.runOhms+' · IM '+u.faultOhms,10,'middle','#cbd5e1'));
    });
    function points(w) {
      var A=w.from, B=w.to, k=w.pole, a=pins[A], b=pins[B];
      if (w.branch === 'bus') {
        if (A.indexOf('FACP:')===0) return [a, b];
        if (B.indexOf('FACP:')===0) return [a, b];
        if (A.indexOf('DOM:LA')===0) return [domOut[A], b];
        if (/^IO\d:/.test(A)) {
          var lane = (A.charAt(2)==='2' ? 676 : 312) + k*7, off = k ? 12 : 6;
          return [a, [a[0]-6, a[1]+off], [lane, a[1]+off], [lane, b[1]], b];
        }
        if (A.indexOf('IM1:')===0) {
          var ex = 296 + k*7, lv = 384 + k*10, en = 648 + k*7;
          return [a, [a[0]-6, a[1]+6], [ex, a[1]+6], [ex, lv], [en, lv], [en, b[1]], b];
        }
        var ex2 = 662 + k*6, lv2 = 404 + k*10, en2 = 278 + k*7, end = domOut[B];
        return [a, [a[0]-6, a[1]+6], [ex2, a[1]+6], [ex2, lv2], [en2, lv2], [en2, end[1]], end];
      }
      return [a, b];
    }
    var hopped = hopPaths(lesson.terminalPairs.map(points), 5), dById = {};
    lesson.terminalPairs.forEach(function (w, i) { dById[w.id] = hopped[i]; });
    function match(w) {
      return lesson.terminalPairs.find(function (p) { return p.from===w.from && p.to===w.to || p.from===w.to && p.to===w.from; });
    }
    function route(input) { var w = match(input); return w ? dById[w.id] : ''; }
    var paths = wiring ? drawUserWires(wiring,pins,route,match) : lesson.terminalPairs.map(function (w) {
      var color=root.FAWired.getCableInsulation(w,w.pole).color;
      var dark = /171a20/i.test(color);
      var dd = dById[w.id];
      return '<path d="'+dd+'" stroke="'+(dark?'#94a3b8':'#09101d')+'" fill="none" stroke-width="4.6" stroke-linejoin="round"/>'+
        '<path d="'+dd+'" stroke="'+color+'" fill="none" stroke-width="2.2" stroke-linejoin="round"><title>'+escapeXml(w.label)+'</title></path>'+
        (f.branches[w.branch] ? '<path d="'+dd+'" class="hiw-wire-current" fill="none" stroke-width="1.2"/>' : '');
    }).join('');
    var sockets=[pins,domOut].map(function (set) {
      return Object.keys(set).map(function (k) {return wireTerminal(k,set[k][0],set[k][1],4);}).join('');
    }).join('');
    container.innerHTML='<svg class="hiw-schematic hiw-damper-schematic" viewBox="0 70 1045 370" role="group" aria-label="7. FAN"><g fill="#e2e8f0" font-family="system-ui">'+art.join('')+paths+sockets+'</g></svg>';
  }

  function renderContent(container, lesson, state, sim, wiringCheck) {
    if (!container) return;
    if (sim.fans) return renderFans(container, lesson, sim, wiringCheck);
    if (sim.pumpRoom) return renderPumpRoom(container, lesson, sim, wiringCheck);
    if (sim.dampers) return renderDampers(container, lesson, sim, wiringCheck);
    if (sim.alarmValve && root.FAWired.AlarmValveScene) return root.FAWired.AlarmValveScene.render2D(container, lesson, sim, wiringCheck);
    if (sim.doorHolder && root.FAWired.DoorHolderScene) return root.FAWired.DoorHolderScene.render2D(container, lesson, sim, wiringCheck);
    if (lesson.detector) return renderDetector(container, lesson, state, sim, wiringCheck);
    if (lesson.sceneType === 'multi_shutter') return renderTower(container, lesson, sim, wiringCheck);
    if (lesson.sceneType === 'fire_shutter') return renderShutter(container, lesson, sim, wiringCheck);
    if (lesson.sceneType === 'pbl') return renderPbl(container, lesson, state, sim, wiringCheck);
    if (root.FAWired.SchematicAuto) return root.FAWired.SchematicAuto.render(container, lesson, state, sim, wiringCheck);
    if (wiringCheck) return renderTerminalLayout(container, lesson, wiringCheck);
  }

  root.FAWired.Schematic2D = {
    _wireTerminal: wireTerminal,
    _hopPaths: hopPaths,
    _parsePath: parsePath,
    initViewport: initViewport,
    render: function (container, lesson, state, sim, wiringCheck) {
      renderContent(container, lesson, state, sim, wiringCheck);
      applyViewport(container);
    }
  };
})(window);
