(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  function L(vi, zh, en) { var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; return lang === 'zh' ? zh : (lang === 'en' ? en : vi); }

  var pblPaired = false;

  function renderPbl(container, state, sim) {
    var routes = [
      { y: 95, from: 'LA', terminal: 'L', to: 'LA', direction: -1, color: state.idnetOn ? '#fb923c' : '#8492a6' },
      { y: 145, from: 'LB', terminal: 'L', to: 'LB', direction: 1, color: state.idnetOn ? '#fb923c' : '#8492a6' },
      { y: 220, from: 'F', terminal: 'F', to: '', color: sim.loadActive ? '#facc15' : '#8492a6' },
      { y: 295, from: 'F', terminal: 'F', to: '', color: state.phonePlugged ? '#38bdf8' : '#8492a6' }
    ];

    function text(x, y, value, options) {
      return '<text x="' + x + '" y="' + y + '" ' + (options || '') + '>' + value + '</text>';
    }

    function terminal(x, y, value, position, color) {
      return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#0f172a" stroke="' + color + '" stroke-width="1.5"/>' +
        text(x + (position === 'end' ? -8 : 8), y + 4, value, 'text-anchor="' + position + '"');
    }

    var wires = routes.map(function (route, index) {
      var signs = pblPaired ? ['+/−'] : ['+', '−'];
      return signs.map(function (sign, pin) {
        var y = route.y + (pblPaired ? 0 : pin === 0 ? -8 : 8);
        var color = route.color;
        var componentPin = index === 3 ? (pblPaired ? 'A/B' : pin === 0 ? 'A' : 'B') : route.to + sign;
        var arrow = route.direction && state.idnetOn && (pblPaired || pin === 0)
          ? '<path d="M ' + (route.direction > 0 ? 100 : 108) + ' ' + (y - 4) +
            ' L ' + (route.direction > 0 ? 108 : 100) + ' ' + y +
            ' L ' + (route.direction > 0 ? 100 : 108) + ' ' + (y + 4) + ' Z" fill="' + color + '"/>'
          : '';
        return '<g class="pbl-conductor" data-circuit="' + ['LA', 'LB', 'F1', 'F2'][index] + '">' +
          '<path d="M 81 ' + y + ' H 126 M 218 ' + y + ' H 268" fill="none" stroke="' + color + '" stroke-width="2"/>' + arrow +
          '<path d="M 169 ' + y + ' H 218" fill="none" stroke="' + color + '" stroke-width="1" opacity=".55"/>' +
          terminal(81, y, route.from + sign, 'end', color) +
          terminal(126, y, route.terminal + sign, 'start', color) +
          terminal(268, y, componentPin, 'start', color) + '</g>';
      }).join('');
    }).join('');

    var trackDivider = [119, 184, 257, 331].map(function (y) {
      return '<path d="M 127 ' + y + ' H 217" stroke="#475569" stroke-width="1"/>';
    }).join('');
    var spareContacts = [141, 162, 183, 204].map(function (x) {
      return '<circle cx="' + x + '" cy="366" r="4" fill="#0f172a" stroke="#8492a6" stroke-width="1.5"/>';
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
      '<rect x="268" y="191" width="122" height="57" rx="5" fill="#16223a" stroke="' + routes[2].color + '"/>',
      '<rect x="268" y="265" width="122" height="61" rx="5" fill="#16223a" stroke="' + routes[3].color + '"/>',
      text(44, 36, 'FACP', 'text-anchor="middle" font-weight="700"'),
      text(44, 70, '4100ES', 'text-anchor="middle" font-weight="700"'),
      text(388, 32, 'PBL', 'text-anchor="end" font-weight="700" font-size="16"'),
      text(172, 70, 'DOMINO · 12', 'text-anchor="middle" font-weight="700"'),
      text(377, 82, '4099-9004', 'text-anchor="end" font-weight="700"'),
      text(377, 121, 'IDNet · ' + sim.sysState, 'text-anchor="end" fill="#fdba74" font-size="10"'),
      text(377, 213, 'CM-FL1', 'text-anchor="end" font-weight="700"'),
      text(377, 233, '24 VDC · 12 mA', 'text-anchor="end" fill="#cbd5e1" font-size="10"'),
      text(377, 287, L('Ổ điện thoại', '消防電話插孔', 'Phone jack'), 'text-anchor="end" font-weight="700"'),
      text(377, 307, L('Hai đầu dây', '兩條引線', 'Two leads'), 'text-anchor="end" fill="#cbd5e1" font-size="10"'),
      trackDivider,
      spareContacts,
      text(172, 350, L('4 chân chưa ghi', '4 個未標記端子', '4 unmarked terminals'), 'text-anchor="middle" font-size="9" fill="#cbd5e1"'),
      wires,
      text(203, 421, L('A/B tại ổ điện thoại: ký hiệu minh họa hai đầu dây.', '電話插孔 A/B：兩條引線的示意標記。', 'Phone jack A/B: diagram labels for the two leads.'), 'text-anchor="middle" font-size="10" fill="#94a3b8"'),
      text(203, 436, L('Domino: giữ nhãn cực theo DWG. Không có số cọc trong vùng PBL.', '端子排沿用 DWG 極性，PBL 區域未標端子編號。', 'Domino polarities follow the DWG. PBL terminal numbers are unspecified.'), 'text-anchor="middle" font-size="9" fill="#94a3b8"'),
      '</g></svg>'
    ].join('');
    container.querySelector('.hiw-pbl-schematic-toggle').onclick = function () {
      pblPaired = !pblPaired;
      renderPbl(container, state, sim);
      container.querySelector('.hiw-pbl-schematic-toggle').focus();
    };
  }

  function render(container, lesson, state, sim) {
    if (!container) return;
    if (lesson.sceneType === 'pbl') return renderPbl(container, state, sim);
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
