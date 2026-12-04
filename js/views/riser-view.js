(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  var cutLinkId = null;
  var activeBldg = 'ALL';

  function L(vi, zh, en) {
    var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi';
    return lang === 'zh' ? zh : (lang === 'en' ? en : vi);
  }

  function render(container) {
    if (!container) return;
    var ring = root.FAWired.TYPE1_RING;
    var racks = root.FAWired.PA_RACKS.filter(function (r) {
      return activeBldg === 'ALL' || r.bldg === activeBldg;
    });

    var panelY = {};
    ring.panels.forEach(function (p, idx) {
      panelY[p.id] = 360 - idx * 32;
    });

    var svgLinks = ring.links.map(function (lnk) {
      var y1 = panelY[lnk.from];
      var y2 = panelY[lnk.to];
      var x = lnk.path === 'A' ? 58 : (lnk.path === 'B' ? 290 : 268);
      var isCut = cutLinkId === lnk.id;
      var midY = (y1 + y2) / 2;
      var d = lnk.path === 'Jumper'
        ? ('M 205 ' + y1 + ' H ' + x + ' V ' + y2 + ' H 205')
        : ('M ' + (lnk.path === 'A' ? 145 : 205) + ' ' + y1 + ' H ' + x + ' V ' + y2 + ' H ' + (lnk.path === 'A' ? 145 : 205));
      return [
        '<g class="ring-link-g" data-link-id="' + lnk.id + '" style="cursor:pointer">',
        '  <path d="' + d + '" stroke="' + (isCut ? '#ef4444' : lnk.color) + '" stroke-width="' + (isCut ? 2.5 : 3.2) + '" stroke-dasharray="' + (isCut ? '5 5' : 'none') + '" fill="none"/>',
        '  <circle cx="' + x + '" cy="' + midY + '" r="8" fill="' + (isCut ? '#ef4444' : '#0f172a') + '" stroke="' + lnk.color + '" stroke-width="1.5"/>',
        '  <text x="' + x + '" y="' + (midY + 3) + '" text-anchor="middle" fill="#fff" font-size="8">' + (isCut ? '✕' : lnk.id) + '</text>',
        '</g>'
      ].join('');
    }).join('');

    var svgPanels = ring.panels.map(function (p) {
      var y = panelY[p.id];
      return [
        '<rect x="145" y="' + (y - 11) + '" width="60" height="22" rx="4" fill="#b91c1c" stroke="#fca5a5" stroke-width="1"/>',
        '<text x="175" y="' + (y + 3) + '" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="700">' + p.id + '</text>',
        '<text x="12" y="' + (y + 3) + '" fill="#94a3b8" font-size="8.5">' + p.elev + '</text>'
      ].join('');
    }).join('');

    var ringMsg = cutLinkId
      ? L(
          '⚠️ ĐÃ CẮT ĐOẠN ' + cutLinkId + ': Mạng vòng tự động chuyển sang cấu hình Class A/X hở 1 nhánh — Cả 11 tủ 4100ES vẫn liên lạc bình thường!',
          '⚠️ 已切斷區段 ' + cutLinkId + '：交錯式環形網路自動切換雙向容錯路由 — 全部 11 台 4100ES 主機維持正常連線！',
          '⚠️ SEGMENT ' + cutLinkId + ' CUT: Interleaved Class-A ring self-healed — All 11 × 4100ES panels remain online!'
        )
      : L(
          '✅ Vòng Ring 11 tủ 4100ES thông suốt (Click vào bất kỳ nút A1..A5, B1..B4, J1..J2 trên sơ đồ để thử cắt đứt cáp).',
          '✅ 11 台 4100ES 環形網路全線導通正常 (點擊圖上任一 A1..A5、B1..B4、J1..J2 節點可模擬斷線容錯)。',
          '✅ 11-Panel 4100ES Ring healthy (Click any A1..A5, B1..B4, J1..J2 node on the diagram to simulate a conduit break).'
        );

    container.innerHTML = [
      '<div class="hiw-subpage-head"><div><h1>' + L('Sơ đồ Trục Mạng Báo cháy (TYPE 1) &amp; 20 Tủ Rack Bosch PA (1131226)', '火警環形骨幹昇位圖 (TYPE 1) 與 20 座 Bosch 廣播機櫃配置 (1131226)', 'Fire Network Riser (TYPE 1) &amp; 20 Bosch PA Racks (1131226)') + '</h1>',
      '<p style="margin:4px 0 0;color:var(--text-secondary)">' + L('Mô phỏng mạng vòng chịu lỗi 11 tủ 4100ES (0m–300m) và bảng phân bổ tủ âm thanh C1/D1', '模擬 11 台 4100ES 交錯式環形網路 (0m–300m) 與 C1/D1 緊急廣播機櫃容量表', 'Interactive 11-panel 4100ES fault-tolerant ring (0m–300m) &amp; C1/D1 PA rack schedule') + '</p></div></div>',
      '<div class="hiw-riser-grid">',
      '  <div class="hiw-riser-panel">',
      '    <h3 style="margin-top:0">' + L('1. Mạng Vòng Xen Kẽ 11 Tủ 4100ES (TYPE 1 · 0m–300m)', '1. SIMPLEX 4100ES 交錯式環形網路 (TYPE 1 · 0m–300m)', '1. 11× 4100ES Interleaved Ring Network (TYPE 1 · 0m–300m)') + '</h3>',
      '    <div class="hiw-status-banner ' + (cutLinkId ? 'supervisory' : 'normal') + '">' + ringMsg + '</div>',
      '    <div class="hiw-schematic-wrap"><svg viewBox="0 0 340 400" class="hiw-schematic"><text x="58" y="18" text-anchor="middle" fill="#3b82f6" font-size="9" font-weight="700">' + L('Trục A (Lẻ)', '管道間 A (奇數)', 'Shaft A (Odd)') + '</text><text x="285" y="18" text-anchor="middle" fill="#22c55e" font-size="9" font-weight="700">' + L('Trục B (Chẵn)', '管道間 B (偶數)', 'Shaft B (Even)') + '</text>' + svgLinks + svgPanels + '</svg></div>',
      '    ' + (cutLinkId ? '<button class="hiw-action-btn" id="btn-heal-ring" style="margin-top:10px">↺ ' + L('Nối lại đoạn cáp bị đứt', '修復斷線區段', 'Restore Cut Conduit') + '</button>' : ''),
      '  </div>',
      '  <div class="hiw-riser-panel">',
      '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px">',
      '      <h3 style="margin:0">' + L('2. Hệ thống 20 Tủ Rack Bosch PRAESENSA (41U)', '2. Bosch PRAESENSA 緊急廣播 20 座機櫃表 (41U)', '2. 20× Bosch PRAESENSA 41U Racks') + '</h3>',
      '      <div class="hiw-filter-pills" style="margin:0">',
      '        <button class="hiw-filter-pill ' + (activeBldg === 'ALL' ? 'active' : '') + '" data-bldg="ALL">' + L('Tất cả', '全部', 'All') + '</button>',
      '        <button class="hiw-filter-pill ' + (activeBldg === 'C1' ? 'active' : '') + '" data-bldg="C1">' + L('C1棟 (9 Rack)', 'C1棟 (9櫃)', 'C1 Tower (9)') + '</button>',
      '        <button class="hiw-filter-pill ' + (activeBldg === 'D1' ? 'active' : '') + '" data-bldg="D1">' + L('D1棟 (11 Rack)', 'D1棟 (11櫃)', 'D1 Tower (11)') + '</button>',
      '      </div>',
      '    </div>',
      '    <div class="hiw-table-wrap"><table class="hiw-table"><thead><tr>' +
      '<th>' + L('Tòa/Tầng', '棟別/樓層', 'Bldg/Floor') + '</th>' +
      '<th>' + L('Vùng loa', '廣播迴路', 'Speaker Zones') + '</th>' +
      '<th>FMCP/ZSP</th>' +
      '<th>' + L('Công suất Amp', '600W 擴大機', '600W Amps') + '</th>' +
      '<th>' + L('MPS3 &amp; Pin', 'MPS3 與電池', 'MPS3 &amp; Battery') + '</th>' +
      '</tr></thead><tbody>' +
      racks.map(function (r) {
        return '<tr><td><strong>' + r.bldg + ' · ' + r.floor + '</strong><br><small style="color:var(--text-muted)">' + r.special + '</small></td><td>' + r.zones + '</td><td>' + r.fmcp + ' / ' + r.zsp + '</td><td style="color:var(--accent);font-weight:700">' + r.amps600w + '×600W</td><td>' + r.mps3 + ' · ' + r.batt + '</td></tr>';
      }).join('') +
      '</tbody></table></div>',
      '  </div>',
      '</div>'
    ].join('\n');

    container.querySelectorAll('.ring-link-g').forEach(function (g) {
      g.addEventListener('click', function () {
        var id = g.getAttribute('data-link-id');
        cutLinkId = (cutLinkId === id) ? null : id;
        if (root.FAWired.Audio) root.FAWired.Audio.relay();
        render(container);
      });
    });
    var healBtn = document.getElementById('btn-heal-ring');
    if (healBtn) {
      healBtn.addEventListener('click', function () { cutLinkId = null; render(container); });
    }
    container.querySelectorAll('[data-bldg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeBldg = btn.getAttribute('data-bldg');
        render(container);
      });
    });
  }

  root.FAWired.RiserView = { render: render };
})(window);
