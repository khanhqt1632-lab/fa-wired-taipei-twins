(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  function L(vi, zh, en) { var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; return lang === 'zh' ? zh : (lang === 'en' ? en : vi); }

  var pblPaired = false;

  function renderPbl(container, lesson, state, sim, wiringCheck) {
    var domino = root.FAWired.PBL_DOMINO;
    var routes = lesson.terminalPairs;
    var yByRoute = [101, 150, 220, 295];
    function connected(route) {
      if (!wiringCheck) return true;
      return wiringCheck.wireResults.some(function (wire) {
        return wire.valid && !wire.wrongCable && ((wire.from === route.from && wire.to === route.to) ||
          (wire.to === route.from && wire.from === route.to));
      });
    }

    function text(x, y, value, options) {
      return '<text x="' + x + '" y="' + y + '" ' + (options || '') + '>' + value + '</text>';
    }

    function terminal(x, y, value, position, color) {
      return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#0f172a" stroke="' + color + '" stroke-width="1.5"/>' +
        text(x + (position === 'end' ? -8 : 8), y + 4, value, 'text-anchor="' + position + '"');
    }

    var wires = routes.map(function (route, index) {
      var complete = connected(route);
      var active = route.direction ? state.idnetOn : route.part === 'lamp' ? sim.loadActive : state.phonePlugged;
      var count = pblPaired ? 1 : 2;
      return Array.from({ length: count }, function (_, pin) {
        var y = yByRoute[index] + (pblPaired ? 0 : pin === 0 ? -8 : 8);
        var color = root.FAWired.getCableInsulation(route, pblPaired ? 0 : pin).color;
        function name(pins) {
          return pblPaired ? pins.join('/') : pins[pin];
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
          '<path d="M 137 ' + y + ' H 268" fill="none" stroke="' + color + '" stroke-width="2"/>' +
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
      '<div class="hiw-pbl-schematic-toolbar"><button type="button" class="hiw-pbl-schematic-toggle" aria-pressed="' + pblPaired + '">' +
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
      text(203, 421, L('A/B tại ổ điện thoại: ký hiệu minh họa hai đầu dây.', '電話插孔 A/B：兩條引線的示意標記。', 'Phone jack A/B: diagram labels for the two leads.'), 'text-anchor="middle" font-size="10" fill="#94a3b8"'),
      text(203, 436, L('Domino: giữ nhãn cực theo DWG. Không có số cọc trong vùng PBL.', '端子排沿用 DWG 極性，PBL 區域未標端子編號。', 'Domino polarities follow the DWG. PBL terminal numbers are unspecified.'), 'text-anchor="middle" font-size="9" fill="#94a3b8"'),
      '</g></svg>'
    ].join('');
    container.querySelector('.hiw-pbl-schematic-toggle').onclick = function () {
      pblPaired = !pblPaired;
      renderPbl(container, lesson, state, sim, wiringCheck);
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

    function path(wire) {
      if (wiringCheck && !wiringCheck.wireResults.some(function (r) {
        return r.valid && ((r.from === wire.from && r.to === wire.to) || (r.from === wire.to && r.to === wire.from));
      })) return '';
      var from = positions[wire.from], to = positions[wire.to];
      var isDomOutput = wire.from.indexOf('DOM:') === 0 && wire.to.indexOf('FACP:') !== 0;
      var isReturn = wire.from.indexOf('MM:') === 0 && wire.to.indexOf('DOM:LB') === 0;
      var start = isDomOutput || wire.from.indexOf('ADDR') === 0 ? from.slice(2) : from.slice(0, 2);
      var end = isReturn ? to.slice(2) : to.slice(0, 2);
      var route = 'M ' + start.join(' ') + points(wire, start, end) + ' L ' + end.join(' ');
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
      lesson.terminalPairs.map(path).join(''),
      dominoLinks,
      terminals,
      state.eolFault !== 'open'
        ? '<path d="M 477 534 h 3 l 3 -5 l 3 10 l 3 -10 l 3 10 l 3 -5 H 501" fill="none" stroke="' + (active.zone ? colors.L1 : '#64748b') + '" stroke-width="2"/>'
        : '',
      text(487, 525, 'EOL · 3.3 kΩ', 11, true),
      '</g></svg>'
    ].join('');
  }

  function render(container, lesson, state, sim, wiringCheck) {
    if (!container) return;
    if (lesson.detector) return renderDetector(container, lesson, state, sim, wiringCheck);
    if (lesson.sceneType === 'pbl') return renderPbl(container, lesson, state, sim, wiringCheck);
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

  root.FAWired.Schematic2D = { render: render };
})(window);
