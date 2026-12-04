(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  function L(vi, zh, en) { var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi'; return lang === 'zh' ? zh : (lang === 'en' ? en : vi); }

  function renderPbl(container, lesson, state, sim) {
    var ys = [54, 80, 120, 146];
    var routes = lesson.terminalPairs.map(function (pair, index) {
      var y = ys[index];
      var isSignal = pair.code === 'L';
      var live = isSignal ? state.idnetOn : sim.loadActive;
      var color = live ? (isSignal ? '#fb923c' : '#facc15') : '#64748b';
      var label = ['LA+/LA−', 'LB+/LB−', 'F+/F− (1)', 'F+/F− (2)'][index];
      var end = index === 3 ? 305 : 326;
      return '<text x="138" y="' + (y - 4) + '" text-anchor="end" fill="#cbd5e1" font-size="9">' + label + '</text>' +
        '<path d="M 84 ' + y + ' H 157 M 231 ' + y + ' H ' + end + '" fill="none" stroke="' + color + '" stroke-width="2.4"/>' +
        '<circle cx="157" cy="' + y + '" r="3" fill="' + color + '"/><circle cx="231" cy="' + y + '" r="3" fill="' + color + '"/>';
    }).join('');
    container.innerHTML = [
      '<svg class="hiw-schematic" viewBox="0 0 460 233" role="img" aria-label="PBL / IDNet / 24 VDC" xmlns="http://www.w3.org/2000/svg">',
      '<rect x="7" y="18" width="77" height="154" rx="7" fill="#16223a" stroke="#64748b"/>',
      '<text x="45" y="38" fill="#f1f5f9" font-size="11" text-anchor="middle">4100ES</text>',
      '<text x="45" y="101" fill="#94a3b8" font-size="10" text-anchor="middle">FACP</text>',
      '<rect x="148" y="7" width="305" height="188" rx="8" fill="#0f172a" stroke="#64748b"/>',
      '<text x="432" y="28" fill="#f8fafc" font-size="12" text-anchor="end">PBL</text>',
      '<rect x="157" y="22" width="74" height="148" rx="5" fill="#1e293b" stroke="#475569"/>',
      '<text x="194" y="39" fill="#f8fafc" font-size="9" text-anchor="middle">DOMINO · 12</text>',
      routes,
      '<rect x="326" y="41" width="113" height="52" rx="5" fill="#16223a" stroke="#fb923c"/>',
      '<text x="382" y="62" fill="#f8fafc" font-size="11" text-anchor="middle">4099-9004</text>',
      '<text x="382" y="78" fill="#fdba74" font-size="9" text-anchor="middle">' + sim.sysState + ' · IDNet</text>',
      '<rect x="326" y="105" width="113" height="30" rx="5" fill="#16223a" stroke="' + (sim.loadActive ? '#facc15' : '#475569') + '"/>',
      '<text x="382" y="124" fill="#f8fafc" font-size="10" text-anchor="middle">CM-FL1 · 24 VDC</text>',
      '<text x="313" y="149" fill="#cbd5e1" font-size="9">F+/F− (2)</text>',
      '<text x="432" y="178" fill="#cbd5e1" font-size="10" text-anchor="end">' + L('Ổ điện thoại PCCC', '消防電話插孔', 'Firefighter phone jack') + '</text>',
      '<text x="230" y="220" text-anchor="middle" fill="#94a3b8" font-size="10">' + L('Mỗi nét biểu diễn một cặp hai lõi (+/−)', '每條線代表一對芯線 (+/−)', 'Each line represents one two-core pair (+/−)') + '</text>',
      '</svg>'
    ].join('');
  }

  function render(container, lesson, state, sim) {
    if (!container) return;
    if (lesson.sceneType === 'pbl') return renderPbl(container, lesson, state, sim);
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
