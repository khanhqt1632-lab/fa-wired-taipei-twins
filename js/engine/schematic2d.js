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
      var style = root.FAWired.getCableInsulation(reference && !wire.wrongCable ? reference : wire, reference ? reference.pole : undefined);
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
      var lane = p.branch === 'extension' ? (p.pole ? 162 : 130) : (a[0] + b[0]) / 2 + (p.pole ? 4 : -4);
      return path + ' H ' + lane + ' V ' + b[1] + ' H ' + b[0];
    }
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
      ['FACP', '4100ES FACP', 24, 201, 151, 141, [], ['IDNet+', 'IDNet-', 'P+', 'P-']],
      ['IO', '4090-9118 · IO', 323, 56, 151, 140, [['1', '1 MON+'], ['2', '2 MON−'], ['3', '3 IDNet+'], ['4', '4 IDNet−']], [['5', '5 NC'], ['6', '6 COM'], ['7', '7 NO']]],
      ['MM', '4090-9101 · MM', 323, 359, 151, 140, [['1', '1 +24 V'], ['2', '2 0 V'], ['3', '3 IDNet+'], ['4', '4 IDNet−']], [['5', '5'], ['6', '6'], ['7', '7 IDC+'], ['8', '8 IDC−']]],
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
    var deviceArt = boxes.map(function (device) {
      var id = device[0], x = device[2], y = device[3], w = device[4];
      var art = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + device[5] + '" rx="7" fill="#16243a" stroke="#64748b"/>' +
        '<text x="' + (x + w / 2) + '" y="' + (y + 21) + '" text-anchor="middle" font-size="13" font-weight="700">' + escapeXml(device[1]) + '</text>';
      device.slice(6).forEach(function (terminals, side) {
        terminals.forEach(function (pin, i) {
          var key = id + ':' + (Array.isArray(pin) ? pin[0] : pin);
          var name = Array.isArray(pin) ? pin[1] : pin;
          var px = side ? x + w : x, py = y + 43 + i * 25;
          if (required.has(key)) pins[key] = [px, py];
          else art += '<circle cx="' + px + '" cy="' + py + '" r="3" fill="#627287"/>';
          art += '<text x="' + (px + (side ? -11 : 11)) + '" y="' + (py + 4) + '" text-anchor="' +
            (side ? 'end' : 'start') + '" font-size="11">' + escapeXml(name) + '</text>';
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

    var lanes = { la1: 217, la2: 236, l1: 267, l2: 281,
      p1: 216, p2: 228, c1: 657, c2: 677,
      m1: 888, m2: 906, f3: 908, f4: 894, z1: 597, z2: 612 };
    function referenceFor(wire) {
      return lesson.terminalPairs.find(function (pair) {
        return (wire.from === pair.from && wire.to === pair.to) || (wire.from === pair.to && wire.to === pair.from);
      });
    }
    function route(wire) {
      var spec = referenceFor(wire);
      if (!spec) return '';
      var from = pins[spec.from], to = pins[spec.to];
      var lane = lanes[spec.id] || (from[0] + to[0]) / 2;
      if (spec.id === 'f1' || spec.id === 'f2') {
        var x = spec.id === 'f1' ? 295 : 307;
        var y = spec.id === 'f1' ? 325 : 305;
        var approach = spec.id === 'f1' ? 906 : 888;
        return 'M ' + from.join(' ') + ' H ' + approach + ' V ' + y + ' H ' + x + ' V ' + to[1] + ' H ' + to[0];
      }
      return 'M ' + from.join(' ') + ' H ' + lane + ' V ' + to[1] + ' H ' + to[0];
    }

    var wires = wiring ? drawUserWires(wiring, pins, route, referenceFor) : lesson.terminalPairs.map(function (wire) {
      var color = root.FAWired.getCableInsulation(wire, wire.pole).color;
      var active = sim.shutterState.branches[wire.branch];
      return '<path data-guide-wire="' + wire.id + '" d="' + route(wire) + '" fill="none" stroke="' + color +
        '" stroke-width="2.4" class="' + (active ? 'hiw-wire-flow' : '') + '"><title>' + escapeXml(wire.label + ' · Line ' + wire.code) + '</title></path>';
    }).join('');
    container.innerHTML = '<svg class="hiw-schematic hiw-shutter-schematic" viewBox="0 0 1120 605" role="group" aria-label="' +
      L('Sơ đồ đấu dây cửa cuốn tầng hầm', '停車場捲門接線圖', 'Parking shutter wiring diagram') +
      '" xmlns="http://www.w3.org/2000/svg"><g fill="#e2e8f0" font-family="system-ui">' + deviceArt + wires +
      Object.keys(pins).map(function (key) { return wireTerminal(key, pins[key][0], pins[key][1], 5); }).join('') + '</g></svg>';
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
      var y = [156, 173, 199, 216, 242, 259, 285, 302][i];
      positions['FACP:' + (i < 4 ? 'IDNet ' : '') + pin] = [86, y];
      positions['DOM:' + pin] = [126, y, 200, y];
    });
    Object.assign(positions, {
      'ADDR1:IDNet+': [257, 65, 342, 65], 'ADDR1:IDNet-': [257, 91, 342, 91],
      'ADDR2:IDNet+': [398, 65, 520, 65], 'ADDR2:IDNet-': [398, 91, 520, 91],
      'ADDR2:Z+': [430, 130], 'ADDR2:Z-': [482, 130],
      'MM:1': [253, 292], 'MM:2': [253, 313], 'MM:3': [253, 342], 'MM:4': [253, 363],
      'MM:7': [329, 342], 'MM:8': [329, 363],
      'DET1:L1': [349, 451], 'DET1:C1': [349, 481], 'DET1:L2': [427, 451], 'DET1:C2': [427, 481],
      'DET2:L1': [448, 451], 'DET2:C1': [448, 481], 'DET2:L2': [526, 451], 'DET2:C2': [526, 481],
      'EOL:A': [477, 534], 'EOL:B': [501, 534]
    });

    function points(wire, start, end) {
      var y1 = start[1], y2 = end[1];
      var x1 = start[0], x2 = end[0];
      if (wire.from.indexOf('FACP:') === 0 || y1 === y2) return '';
      if (wire.to.indexOf('ADDR1:') === 0) {
        var up = y2 === 65 ? 219 : 230;
        return ' H ' + up + ' V ' + y2;
      }
      if (wire.from.indexOf('ADDR2:') === 0) {
        var plus = y1 === 65;
        return ' H ' + (plus ? 539 : 551) + ' V ' + (plus ? 184 : 224) + ' H ' + (plus ? 235 : 246) + ' V ' + y2;
      }
      if (wire.from.indexOf('MM:') === 0 && wire.to.indexOf('DOM:LB') === 0) {
        return ' H ' + (wire.to.endsWith('+') ? 209 : 219) + ' V ' + y2;
      }
      if (wire.branch === 'z') return ' H ' + x2;
      if (wire.to.indexOf('EOL:') === 0) return ' H ' + (y1 === 451 ? 551 : 539) + ' V ' + (y1 === 451 ? 556 : 570) + ' H ' + x2;
      var elbow = (x1 + x2) / 2 + ((y1 === 313 || y1 === 363 || y1 === 216) ? 4 : -4);
      return ' H ' + elbow + ' V ' + y2;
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
        (detail ? text(x + w / 2, y + 36, detail, 11, true) : '');
    }
    function dot(x, y) {
      return '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="#0f172a" stroke="#cbd5e1"/>';
    }
    var terminals = Object.keys(positions).map(function (key) {
      var xy = positions[key];
      var pin = key.split(':')[1].replace(/^IDNet /, '').replace('IDNet', 'L');
      if (key.indexOf('ADDR1:IDNet') === 0 || (!d.heat && key.indexOf('ADDR2:IDNet') === 0)) pin = key.endsWith('+') ? 'COMM+' : 'COMM−';
      if (!d.heat && key.indexOf('ADDR2:Z') === 0) pin = key.endsWith('+') ? '+V' : '−V';
      var side = xy[0] === 86 ? -12 : xy[0] >= 398 ? 5 : 6;
      if (key.indexOf('EOL:') === 0) return dot(xy[0], xy[1]);
      return dot(xy[0], xy[1]) + (xy.length === 4 ? dot(xy[2], xy[3]) : '') +
        text(xy[0] + side, xy[1] - 5, pin, 10, xy[0] === 86);
    }).join('');
    var dominoLinks = rows.map(function (pin, i) {
      var y = positions['DOM:' + pin][1];
      var color = i < 4 ? colors.L : i < 6 ? colors.Z : colors.P;
      return '<path d="M 126 ' + y + ' H 200" stroke="' + color + '" opacity=".65"/>';
    }).join('');
    var language = root.FAWired.I18n;
    container.innerHTML = [
      '<svg class="hiw-schematic hiw-detector-schematic" viewBox="0 0 565 595" role="img" aria-label="' + language.pick(lesson.title) + '" xmlns="http://www.w3.org/2000/svg">',
      '<rect width="565" height="595" rx="8" fill="#0f172a"/>',
      '<g font-family="system-ui,sans-serif" fill="#e2e8f0">',
      node(7, 120, 79, 211, '4100ES', 'FACP'),
      node(126, 120, 74, 211, 'DOMINO', 'GD40-25A-12P'),
      node(257, 21, 85, 96, d.head, d.heat ? '4098-9792E' : '4098-9792', sim.detectorState.primaryAlarm),
      node(398, 21, 122, 109, d.heat ? 'COA' : '4098-9794', d.heat ? 'L + Z' : '4098-9714', sim.detectorState.accessoryAlarm || sim.detectorState.sounder),
      node(253, 252, 76, 140, '4090-9101', 'MM', sim.detectorState.zoneAlarm),
      node(349, 407, 78, 102, d.conventional, '1', sim.detectorState.zoneAlarm),
      node(448, 407, 78, 102, d.conventional, '2', sim.detectorState.zoneAlarm),
      text(54, 358, 'L · IDNet', 12), text(54, 382, 'Z · ' + (d.heat ? 'COA' : '4098-9794'), 12),
      text(54, 405, 'P · 24 VDC → MM', 12), text(54, 428, 'L1 · MM → EOL', 12),
      text(300, 112, d.heat ? 'T · 1 A' : 'S · 1 A', 10, true),
      text(460, 115, d.heat ? 'COA' : 'S · 1 A', 10, true),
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
        ? '<path d="M 477 534 h 3 l 3 -5 l 3 10 l 3 -10 l 3 10 l 3 -5 H 501" fill="none" stroke="' + (active.zone ? colors.L1 : '#64748b') + '" stroke-width="2"/>'
        : '',
      text(487, 525, 'EOL · 3.3 kΩ', 11, true),
      '</g></svg>'
    ].join('');
  }

  function renderContent(container, lesson, state, sim, wiringCheck) {
    if (!container) return;
    if (lesson.detector) return renderDetector(container, lesson, state, sim, wiringCheck);
    if (lesson.sceneType === 'multi_shutter') return renderTower(container, lesson, sim, wiringCheck);
    if (lesson.sceneType === 'fire_shutter') return renderShutter(container, lesson, sim, wiringCheck);
    if (lesson.sceneType === 'pbl') return renderPbl(container, lesson, state, sim, wiringCheck);
    if (wiringCheck) return renderTerminalLayout(container, lesson, wiringCheck);
    var active = sim.loadActive || sim.relayEnergized || sim.sysState === 'ALARM';
    var flowCls = active ? 'hiw-wire-flow' : '';
    var idnetColor = state.idnetOn !== false ? '#f97316' : '#475569';
    var dcColor = state.power24On !== false ? '#ef4444' : '#475569';
    var comColor = '#38bdf8';
    var monColor = sim.sysState === 'TROUBLE' ? '#eab308' : (sim.sysState === 'ALARM' ? '#ef4444' : '#22c55e');

    var modLabel = (lesson.modules && lesson.modules[0]) ? lesson.modules[0] : '4090-9001';
    var hasRelay = /9002|9118|9005|PA/.test(modLabel + lesson.sceneType);
    var isNc = lesson.sceneType === 'mag_lock' || lesson.sceneType === 'smoke_damper' || lesson.sceneType === 'dual_dampers';
    var armY = sim.relayEnergized ? 148 : (isNc ? 116 : 148);
    if (lesson.sceneType === 'mag_lock') armY = sim.relayEnergized ? 148 : 116;
    else if (hasRelay) armY = sim.relayEnergized ? 148 : 116;

    var eolLabel = lesson.eolValue ? (lesson.eolValue >= 1000 ? (lesson.eolValue / 1000) + 'kΩ' : lesson.eolValue + 'Ω') : L('KHÔNG EOL', '無終端電阻', 'NO EOL');
    if (lesson.sceneType === 'dual_dampers' && state.eolCount === 'two') eolLabel = '3.4kΩ ERR!';

    var svg = [
      '<svg class="hiw-schematic" viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">',
      '      <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>',
      '    </marker>',
      '  </defs>',
      // Left: 4100ES FACP + EPS
      '  <rect x="8" y="16" width="84" height="72" rx="6" fill="#16223a" stroke="#475569" stroke-width="1.5"/>',
      '  <text x="50" y="34" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="700">4100ES FACP</text>',
      '  <text x="50" y="48" text-anchor="middle" fill="#fb923c" font-size="9">IDNet ' + sim.idnetV + 'V</text>',
      '  <text x="50" y="64" text-anchor="middle" fill="#94a3b8" font-size="8">Line L (1.25mm²)</text>',
      '  <circle cx="92" cy="36" r="3.5" fill="' + idnetColor + '"/>',
      '  <circle cx="92" cy="56" r="3.5" fill="' + idnetColor + '"/>',

      '  <rect x="8" y="106" width="84" height="72" rx="6" fill="#16223a" stroke="#475569" stroke-width="1.5"/>',
      '  <text x="50" y="124" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="700">EPS 24VDC</text>',
      '  <text x="50" y="138" text-anchor="middle" fill="#38bdf8" font-size="9">' + sim.dcV + 'V · ' + sim.dcMa + 'mA</text>',
      '  <text x="50" y="154" text-anchor="middle" fill="#94a3b8" font-size="8">Line ' + (lesson.cableCode || 'S') + '</text>',
      '  <circle cx="92" cy="126" r="3.5" fill="' + dcColor + '"/>',
      '  <circle cx="92" cy="162" r="3.5" fill="' + comColor + '"/>',

      // Wires from Left to Center Module
      '  <path d="M 92 36 H 136" stroke="' + idnetColor + '" stroke-width="2.2" fill="none" class="' + (state.idnetOn !== false ? 'hiw-wire-flow' : '') + '"/>',
      '  <path d="M 92 56 H 136" stroke="' + idnetColor + '" stroke-width="2.2" fill="none" class="' + (state.idnetOn !== false ? 'hiw-wire-flow' : '') + '"/>',
      '  <path d="M 92 126 H 136" stroke="' + dcColor + '" stroke-width="2.2" fill="none" class="' + (active ? flowCls : '') + '"/>',
      '  <path d="M 92 162 H 312 V 144" stroke="' + comColor + '" stroke-width="2" fill="none"/>',

      // Center: Simplex 4090 Module
      '  <rect x="136" y="16" width="98" height="162" rx="7" fill="#0f172a" stroke="#f59e0b" stroke-width="1.6"/>',
      '  <text x="185" y="34" text-anchor="middle" fill="#f59e0b" font-size="10" font-weight="700">' + modLabel.slice(0, 14) + '</text>',
      '  <text x="144" y="40" fill="#cbd5e1" font-size="8">3: +IDNET</text>',
      '  <text x="144" y="59" fill="#cbd5e1" font-size="8">4: -IDNET</text>',
      '  <text x="144" y="84" fill="#86efac" font-size="8">1/2: MON±</text>',

      // Form-C Relay Contact Arm inside Module
      '  <text x="144" y="132" fill="#fca5a5" font-size="8">6: COM</text>',
      '  <circle cx="176" cy="130" r="3" fill="#f8fafc"/>',
      '  <text x="206" y="114" fill="#94a3b8" font-size="8">5:NC</text>',
      '  <circle cx="222" cy="116" r="3" fill="#94a3b8"/>',
      '  <text x="206" y="152" fill="#94a3b8" font-size="8">7:NO</text>',
      '  <circle cx="222" cy="148" r="3" fill="#94a3b8"/>',
      '  <line x1="176" y1="130" x2="222" y2="' + armY + '" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"/>',

      // Wires from Module to Field Device
      '  <path d="M 234 80 H 276" stroke="' + monColor + '" stroke-width="2.2" fill="none" class="' + (sim.sysState !== 'TROUBLE' ? 'hiw-wire-flow' : '') + '"/>',
      '  <path d="M 234 116 H 254 V 104 H 276" stroke="' + (isNc && !sim.relayEnergized ? dcColor : '#475569') + '" stroke-width="2" fill="none"/>',
      '  <path d="M 234 148 H 276" stroke="' + (sim.relayEnergized ? '#ef4444' : '#475569') + '" stroke-width="2.2" fill="none" class="' + (sim.relayEnergized ? 'hiw-wire-flow' : '') + '"/>',

      // Right: Field Equipment + EOL
      '  <rect x="276" y="16" width="76" height="128" rx="7" fill="#16223a" stroke="' + (active ? '#ef4444' : '#475569') + '" stroke-width="1.6"/>',
      '  <text x="314" y="36" text-anchor="middle" fill="#f8fafc" font-size="9.5" font-weight="700">' + L('THIẾT BỊ', '現場設備', 'DEVICE') + '</text>',
      '  <text x="314" y="50" text-anchor="middle" fill="#94a3b8" font-size="8.5">' + sim.sysState + '</text>',
      '  <circle cx="314" cy="76" r="12" fill="' + (active ? 'rgba(239,68,68,0.35)' : 'rgba(148,163,184,0.12)') + '" stroke="' + (active ? '#ef4444' : '#64748b') + '" stroke-width="1.5"/>',
      '  <text x="314" y="80" text-anchor="middle" fill="' + (active ? '#fca5a5' : '#94a3b8') + '" font-size="8" font-weight="700">' + (active ? 'ON' : 'IDLE') + '</text>',

      // EOL Badge
      '  <rect x="282" y="114" width="64" height="22" rx="4" fill="#09101d" stroke="#a855f7" stroke-width="1.2"/>',
      '  <text x="314" y="128" text-anchor="middle" fill="#d8b4fe" font-size="8.5" font-weight="700">' + eolLabel + '</text>',

      // Bottom status bar inside SVG
      '  <text x="180" y="198" text-anchor="middle" fill="#94a3b8" font-size="9">' + L('Tham chiếu: ', '參考圖說：', 'Ref: ') + lesson.sourceRef + '</text>',
      '</svg>'
    ].join('\n');

    container.innerHTML = svg;
  }

  root.FAWired.Schematic2D = {
    initViewport: initViewport,
    render: function (container, lesson, state, sim, wiringCheck) {
      renderContent(container, lesson, state, sim, wiringCheck);
      applyViewport(container);
    }
  };
})(window);
