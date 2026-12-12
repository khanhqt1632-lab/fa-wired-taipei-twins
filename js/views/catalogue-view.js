(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  var activeCat = 'all';
  var searchQuery = '';

  function L(vi, zh, en) {
    var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi';
    return lang === 'zh' ? zh : (lang === 'en' ? en : vi);
  }

  function render(container, onOpenLesson) {
    if (!container) return;
    var I18n = root.FAWired.I18n;
    var cats = root.FAWired.CATALOGUE_CATEGORIES;
    var devs = root.FAWired.CATALOGUE_DEVICES;
    var cables = root.FAWired.CABLE_SERIES;
    var circuits = root.FAWired.CIRCUIT_CABLES;

    var filtered = devs.filter(function (d) {
      if (activeCat !== 'all' && d.category !== activeCat) return false;
      if (searchQuery) {
        var q = searchQuery.toLowerCase();
        var hay = (d.model + ' ' + d.brand + ' ' + I18n.pick(d.name) + ' ' + I18n.pick(d.specs)).toLowerCase();
        return hay.indexOf(q) >= 0;
      }
      return true;
    });

    var html = [
      '<div class="hiw-subpage-head">',
      '  <div><h1>' + L('Catalogue Thiết bị &amp; Cáp Dự án Taipei Twins (1.FA)', '台北雙星 (1.FA) 消防火警設備與電纜型錄總覽', 'Taipei Twins (1.FA) Equipment &amp; Cable Catalogue') + '</h1>',
      '  <p style="margin:4px 0 0;color:var(--text-secondary)">' + L('Tổng hợp đầy đủ Simplex 4100ES, 4090, 4098, Bosch PRAESENSA, Protector, Walsin Lihwa &amp; Ta Ya', '完整收錄 Simplex 4100ES、4090、4098、Bosch PRAESENSA、Protector、華新麗華與大亞電纜', 'Complete inventory of Simplex 4100ES, 4090, 4098, Bosch PRAESENSA, Protector, Walsin Lihwa &amp; Ta Ya') + '</p></div>',
      '  <input type="search" id="cat-search-input" class="hiw-search-input" style="width:280px" placeholder="' + L('Tìm mã model (4090-9118, PRA-AD608...)', '搜尋設備型號 (4090-9118, PRA-AD608...)', 'Search model (4090-9118, PRA-AD608...)') + '" value="' + searchQuery.replace(/"/g, '&quot;') + '"/>',
      '</div>',
      '<div class="hiw-filter-pills">' + cats.map(function (c) {
        return '<button class="hiw-filter-pill ' + (c.id === activeCat ? 'active' : '') + '" data-cat="' + c.id + '">' + I18n.pick(c.label) + '</button>';
      }).join('') + '</div>',
      '<div class="hiw-cat-grid">' + filtered.map(function (d) {
        return [
          '<div class="hiw-dev-card">',
          d.image ? '<img class="hiw-catalogue-photo" loading="lazy" src="' + d.image + '" alt="' + d.model + '">' : '',
          '  <div class="hiw-dev-top"><span class="hiw-dev-model">' + d.model + '</span><span class="hiw-dev-brand">' + d.brand + '</span></div>',
          '  <strong>' + I18n.pick(d.name) + '</strong>',
          '  <div style="font-size:11.5px;color:var(--text-secondary)">' + I18n.pick(d.specs) + '</div>',
          '  <div style="font-size:11px;font-family:var(--font-mono);color:#38bdf8">Pinout: ' + I18n.pick(d.pinout) + '</div>',
          '  <div style="font-size:11px;color:#c084fc">EOL: ' + I18n.pick(d.eol) + '</div>',
          '  <div class="hiw-dev-actions">',
          (root.FAWired.isLessonLocked && root.FAWired.isLessonLocked(d.lessonSlug)
            ? '    <button class="hiw-action-btn" disabled style="opacity:.55;cursor:not-allowed">🔒 ' + I18n.t('lessonLocked') + '</button>'
            : '    <button class="hiw-action-btn" data-open-lesson="' + d.lessonSlug + '">⚡ ' + L('Mở bài mô phỏng', '開啟 3D 模擬', 'Open Simulator') + '</button>'),
          '    <button class="hiw-foot-btn" style="padding:4px 10px;font-size:11.5px" data-detail="' + d.id + '">' + L('Chi tiết', '詳細規格', 'Details') + '</button>',
          '  </div>',
          '</div>'
        ].join('');
      }).join('') + '</div>',

      '<h2 style="margin:26px 0 10px">' + L('Bảng Quy chuẩn Cáp Walsin Lihwa &amp; Ta Ya (3. Cable)', '華新麗華 &amp; 大亞消防電線電纜規範 (3. Cable)', 'Walsin Lihwa &amp; Ta Ya Fire Cable Series (3. Cable)') + '</h2>',
      '<div class="hiw-cat-grid" style="margin-bottom:18px">' + cables.map(function (c) {
        return '<div class="hiw-dev-card"><div class="hiw-dev-top"><span class="hiw-dev-model">' + c.code + '</span><span class="hiw-dev-brand">' + c.brand + '</span></div><strong>' + I18n.pick(c.name) + '</strong><div style="font-size:11.5px;color:var(--text-secondary)">' + I18n.pick(c.rating) + '</div><div style="font-size:11.5px;color:var(--accent)">' + I18n.pick(c.usage) + '</div></div>';
      }).join('') + '</div>',

      '<h2 style="margin:20px 0 10px">' + L('Bảng cáp theo tuyến (3.Cable.dwg và bảng size cáp)', '各系統迴路線徑統計表 (FA / PA / EM / SC / 放水型)', 'Circuit Cable Sizing Schedule (FA / PA / EM / SC / Deluge)') + '</h2>',
      '<div class="hiw-table-wrap"><table class="hiw-table"><thead><tr>' +
      '<th>' + L('Hệ thống', '系統', 'System') + '</th>' +
      '<th>' + L('Mã tuyến', '線型代號', 'Code') + '</th>' +
      '<th>' + L('Tên mạch', '迴路用途', 'Circuit Function') + '</th>' +
      '<th>' + L('Cỡ cáp', '線徑規格', 'Cable Size') + '</th>' +
      '<th>' + L('Loại cách nhiệt', '耐熱/耐燃等級', 'Insulation Rating') + '</th>' +
      '<th>' + L('Điện trở (Ω/km)', '導體電阻 (Ω/km)', 'Resistance (Ω/km)') + '</th>' +
      '<th>' + L('Màu dây (+ / -)', '線色 (+ / -)', 'Conductor Color') + '</th>' +
      '</tr></thead><tbody>' +
      circuits.map(function (r) {
        return '<tr><td><strong>' + r.sys + '</strong></td><td style="font-family:var(--font-mono);color:var(--accent)">' + r.code + (r.aliases && r.aliases.length ? '<small class="hiw-cable-note">' + r.aliases.join(' / ') + '</small>' : '') + '</td><td>' + I18n.pick(r.name) + '</td><td>' + r.spec + '</td><td>' + r.type + '</td><td style="font-family:var(--font-mono)">' + (r.ohmPerKm == null ? '—' : r.ohmPerKm) + '</td><td>' + I18n.pick(r.color) + (r.note ? '<small class="hiw-cable-note">' + r.note + '</small>' : '') + '</td></tr>';
      }).join('') +
      '</tbody></table></div>'
    ].join('\n');

    container.innerHTML = html;

    var searchEl = document.getElementById('cat-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', function (e) {
        searchQuery = e.target.value;
        render(container, onOpenLesson);
      });
    }
    container.querySelectorAll('[data-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCat = btn.getAttribute('data-cat');
        render(container, onOpenLesson);
      });
    });
    container.querySelectorAll('[data-open-lesson]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (onOpenLesson) onOpenLesson(btn.getAttribute('data-open-lesson'));
      });
    });
    container.querySelectorAll('[data-detail]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dev = devs.filter(function (x) { return x.id === btn.getAttribute('data-detail'); })[0];
        if (dev && root.FAWired.openDeviceModal) root.FAWired.openDeviceModal(dev);
      });
    });
  }

  root.FAWired.CatalogueView = { render: render };
})(window);
