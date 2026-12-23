(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  var LESSONS = root.FAWired.LESSONS || [];
  var I18n = root.FAWired.I18n;
  var AudioFX = root.FAWired.Audio;
  var Sim = root.FAWired.Simulator;
  var Stage3D = root.FAWired.Stage3D;
  var Schematic = root.FAWired.Schematic2D;
  var schematicViewport;

  // Bài tạm khóa do chưa đủ thông tin. Muốn mở lại bài nào thì xóa số bài đó khỏi danh sách này.
  var LOCKED_LESSON_IDS = [];
  // Bài 17 cũ đã gộp vào Bài 16 (câu 1, CAU_HOI_BAI_16): liên kết cũ vẫn mở đúng bài.
  var MOVED_SLUGS = { 'atrium-deluge-zone': 'atrium-panel-link' };
  function lessonNumber(l) { return l.numberLabel || l.id; }
  function isLocked(lesson) { return !!lesson && LOCKED_LESSON_IDS.indexOf(lesson.id) >= 0; }
  function firstOpenLesson() {
    for (var i = 0; i < LESSONS.length; i++) if (!isLocked(LESSONS[i])) return LESSONS[i];
    return LESSONS[0];
  }
  function stepOpenLesson(from, dir) {
    for (var i = LESSONS.indexOf(from) + dir; i >= 0 && i < LESSONS.length; i += dir) {
      if (!isLocked(LESSONS[i])) return LESSONS[i];
    }
    return null;
  }
  root.FAWired.isLessonLocked = function (slug) {
    for (var i = 0; i < LESSONS.length; i++) if (LESSONS[i].slug === slug) return isLocked(LESSONS[i]);
    return false;
  };

  var currentLesson = firstOpenLesson();
  var currentView = 'workbench';
  var state = {};
  var wireMode = false;
  var selectedCableCode = 'L';
  var wireEol = 0;
  var cableLengthM = 120;
  var damperTimers = {};
  var shutterTravelTimer = null;
  var towerTimers = [null, null];
  var kitTimer = null;
  var completedGoals = {};
  try {
    completedGoals = JSON.parse(localStorage.getItem('fawired_goals_v1') || '{}');
  } catch (e) { completedGoals = {}; }

  function saveProgress() {
    try { localStorage.setItem('fawired_goals_v1', JSON.stringify(completedGoals)); } catch (e) {}
  }

  function getLessonBySlug(slug) {
    slug = MOVED_SLUGS[slug] || slug;
    for (var i = 0; i < LESSONS.length; i++) {
      if (LESSONS[i].slug === slug) return isLocked(LESSONS[i]) ? firstOpenLesson() : LESSONS[i];
    }
    return firstOpenLesson();
  }

  function selectLesson(slug, pushUrl) {
    Object.values(damperTimers).forEach(function (t) { clearTimeout(t.timer); });
    damperTimers = {};
    clearTimeout(shutterTravelTimer);
    shutterTravelTimer = null;
    towerTimers.forEach(clearTimeout);
    towerTimers = [null, null];
    if (kitTimer) clearTimeout(kitTimer.timer);
    kitTimer = null;
    currentLesson = getLessonBySlug(slug);
    if (schematicViewport) schematicViewport.reset();
    state = Object.assign({ facpOpen: false, detectorTrace: 'bus', traceWire: '' }, currentLesson.defaults);
    wireMode = false;
    wireEol = 0;
    selectedCableCode = currentLesson.cableCode || 'L';
    Stage3D.setWireMode(false);
    Stage3D.setCableCode(selectedCableCode);
    Stage3D.clearCustomWires();
    var wmBtn = document.getElementById('tb-wire-mode');
    if (wmBtn) wmBtn.classList.remove('active');
    var wb = document.getElementById('wiring-mode-banner');
    if (wb) wb.hidden = true;

    if (pushUrl && window.history && window.history.replaceState) {
      try { window.history.replaceState(null, '', '?lesson=' + currentLesson.slug); } catch (e) {}
    }
    renderAll();
  }

  function evaluateGoals(effectiveState, sim) {
    var doneCount = 0;
    var key = currentLesson.slug;
    if (!completedGoals[key]) completedGoals[key] = {};
    (currentLesson.goals || []).forEach(function (g) {
      if (g.check && g.check(effectiveState, sim)) {
        if (!completedGoals[key][g.id]) AudioFX.success();
        completedGoals[key][g.id] = true;
      }
      if (completedGoals[key][g.id]) doneCount++;
    });
    saveProgress();
    return doneCount;
  }

  function completedGoalCount(lesson) {
    var saved = completedGoals[lesson.slug] || {};
    return lesson.goals.filter(function (goal) { return saved[goal.id]; }).length;
  }

  function renderSidebar() {
    var listEl = document.getElementById('lesson-list');
    var q = (document.getElementById('lesson-search') && document.getElementById('lesson-search').value || '').toLowerCase();
    var chapters = {};
    LESSONS.forEach(function (l) {
      var hay = (I18n.pick(l.title) + ' ' + l.modules.join(' ') + ' ' + l.sourceRef).toLowerCase();
      if (q && hay.indexOf(q) < 0) return;
      if (!chapters[l.chapter]) chapters[l.chapter] = { title: I18n.pick(l.chapterTitle), items: [] };
      chapters[l.chapter].items.push(l);
    });

    var html = '';
    Object.keys(chapters).forEach(function (ch) {
      html += '<div class="hiw-chapter-group"><div class="hiw-chapter-title">' + chapters[ch].title + '</div>';
      chapters[ch].items.forEach(function (l) {
        var isDone = completedGoalCount(l) === l.goals.length;
        var isActive = l.slug === currentLesson.slug;
        if (isLocked(l)) {
          html += '<button class="hiw-lesson-item locked" disabled aria-disabled="true" title="' + I18n.t('lessonLocked') + '" data-slug="' + l.slug + '">';
          html += '<span class="hiw-lesson-num">🔒</span>';
          html += '<span class="hiw-lesson-meta"><span class="hiw-lesson-name">' + l.id + '. ' + I18n.pick(l.title).replace(/^\d+(–\d+)?\.\s*/, '') + '</span>';
          html += '<span class="hiw-lesson-lock-note">' + I18n.t('lessonLocked') + '</span>';
          html += '</span></button>';
          return;
        }
        html += '<button class="hiw-lesson-item ' + (isActive ? 'active ' : '') + (isDone ? 'completed' : '') + '" data-slug="' + l.slug + '">';
        html += '<span class="hiw-lesson-num">' + (isDone ? '✓' : lessonNumber(l)) + '</span>';
        html += '<span class="hiw-lesson-meta"><span class="hiw-lesson-name">' + I18n.pick(l.title).replace(/^\d+(–\d+)?\.\s*/, '') + '</span>';
        html += '<span class="hiw-lesson-tags">' + l.modules.slice(0, 3).map(function (m) { return '<span class="hiw-mod-tag">' + m + '</span>'; }).join('') + '</span>';
        html += '</span></button>';
      });
      html += '</div>';
    });
    listEl.innerHTML = html;

    listEl.querySelectorAll('.hiw-lesson-item:not(.locked)').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AudioFX.click();
        selectLesson(btn.getAttribute('data-slug'), true);
        var sb = document.getElementById('lesson-sidebar');
        if (sb) sb.classList.remove('open');
      });
    });

    var totalGoalsDone = 0;
    var lessonsDone = 0;
    LESSONS.forEach(function (l) {
      var c = completedGoalCount(l);
      totalGoalsDone += Math.min(3, c);
      if (c >= 3) lessonsDone++;
    });
    document.getElementById('sidebar-done-counter').textContent = lessonsDone + ' / ' + LESSONS.length;
    document.getElementById('mobile-lesson-count').textContent = lessonsDone + '/' + LESSONS.length;
    document.getElementById('sidebar-progress-fill').style.width = ((lessonsDone / LESSONS.length) * 100) + '%';
    document.getElementById('global-progress-text').textContent = 'Goals ' + totalGoalsDone + '/' + (LESSONS.length * 3);
  }

  function makeControlHtml(ctrl) {
    var val = state[ctrl.key];
    var label = I18n.pick(ctrl.label);
    if (ctrl.type === 'action') return '<button type="button" class="hiw-action-btn" data-panel-reset>' + label + '</button>';
    if (ctrl.type === 'toggle') {
      return [
        '<div class="hiw-control-row" data-key="' + ctrl.key + '">',
        '  <span>' + label + '</span>',
        '  <div class="hiw-seg">',
        '    <button data-val="false" class="' + (!val ? 'active-off' : '') + '">OFF</button>',
        '    <button data-val="true" class="' + (val ? 'active-on' : '') + '">ON</button>',
        '  </div>',
        '</div>'
      ].join('');
    }
    if (ctrl.type === 'select') {
      return [
        '<div class="hiw-control-row" data-key="' + ctrl.key + '">',
        '  <span>' + label + '</span>',
        '  <select class="hiw-select-sm">' + ctrl.options.map(function (o) {
          return '<option value="' + o.value + '" ' + (val === o.value ? 'selected' : '') + '>' + I18n.optionLabel(currentLesson, ctrl.key, o) + '</option>';
        }).join('') + '</select>',
        '</div>'
      ].join('');
    }
    return '';
  }

  function bindControls(container) {
    var reset = container.querySelector('[data-panel-reset]');
    if (reset) reset.onclick = function () {
      state.panelLatched = false; state.manualInitiated = false;
      Object.assign(state, currentLesson.resetState || {});
      renderAll();
    };
    container.querySelectorAll('.hiw-seg button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.closest('[data-key]').getAttribute('data-key');
        state[key] = btn.getAttribute('data-val') === 'true';
        if (key === 'headFitted' && currentLesson.detector) state.detectorExploded = state[key] ? '' : 'ADDR1';
        if (key === 'doorPush') state.leafHeld1 = state.leafHeld2 = state.doorPush;
        AudioFX.relay();
        renderAll();
        if (state[key] && (key === 'relayOpen1' || key === 'relayOpen2')) Stage3D.inspectPart(key === 'relayOpen1' ? 'relay-sample' : 'relay-k2');
      });
    });
    container.querySelectorAll('.hiw-select-sm').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var row = sel.closest('[data-key]');
        if (!row) return;
        var key = row.getAttribute('data-key');
        state[key] = sel.value;
        if (key === 'detectorExploded') state.headFitted = sel.value !== 'ADDR1';
        AudioFX.click();
        renderAll();
        if (key === 'detectorExploded' && sel.value) Stage3D.inspectPart('base-' + sel.value);
      });
    });
  }

  function renderWiringValidationCard(wiringCheck) {
    var card = document.getElementById('wiring-validation-card');
    if (!card) return;
    if (!wireMode || !wiringCheck) {
      card.hidden = true;
      card.innerHTML = '';
      return;
    }
    card.hidden = false;
    var pillCls = wiringCheck.allComplete ? 'ok' : (wiringCheck.score >= 50 ? 'warn' : 'err');
    var chipsHtml = wiringCheck.wireResults.map(function (r) {
      var cls = !r.valid ? 'invalid' : (r.wrongCable ? 'warn' : 'valid');
      return '<span class="hiw-wire-chip ' + cls + '"><span>[' + r.code + '] ' + r.from + ' ↔ ' + r.to + '</span><button data-del-wire="' + r.id + '" title="Xóa dây">✕</button></span>';
    }).join('');

    var diagHtml = wiringCheck.diagnostics.map(function (d) {
      return '<li class="hiw-diag-item ' + d.cls + '">' + d.text + '</li>';
    }).join('');

    card.innerHTML = [
      '<div class="hiw-wiring-score-row">',
      '  <h3 style="margin:0;font-size:12.5px">' + I18n.t('wiringCheckTitle') + '</h3>',
      '  <span class="hiw-score-pill ' + pillCls + '">' + wiringCheck.matchedCount + '/' + wiringCheck.totalRequired + ' · ' + wiringCheck.score + '%</span>',
      '</div>',
      chipsHtml ? ('<div class="hiw-wire-chips">' + chipsHtml + '</div>') : '',
      '<ul class="hiw-diag-list">' + diagHtml + '</ul>'
    ].join('');

    card.querySelectorAll('[data-del-wire]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        Stage3D.removeCustomWire(btn.getAttribute('data-del-wire'));
        AudioFX.click();
        renderAll();
      });
    });
  }

  function renderQuickBar() {
    var bar = document.getElementById('quick-controls-bar');
    if (wireMode) {
      var codes = Array.from(new Set(root.FAWired.CIRCUIT_CABLES.map(function (cable) { return cable.code; })
        .concat((currentLesson.terminalPairs || []).map(function (wire) { return wire.code; }), [selectedCableCode])));
      var eols = [
        { val: 0, text: I18n.t('eolNone') },
        { val: 3300, text: '3.3 kΩ (MM / Zone)' },
        { val: 6800, text: '6.8 kΩ (IM / IO)' },
        { val: 10000, text: '10 kΩ (Shutter / NAC)' }
      ];
      var reqPairs = Sim.getRequiredPairs ? Sim.getRequiredPairs(currentLesson) : (currentLesson.terminalPairs || []);
      bar.innerHTML = [
        '<div class="hiw-quick-group"><label>' + I18n.t('cableTypeLabel') + '</label><select id="wire-cable-select" class="hiw-select-sm">' +
        codes.map(function (c) { return '<option value="' + c + '" ' + (c === selectedCableCode ? 'selected' : '') + '>Line ' + c + '</option>'; }).join('') +
        '</select></div>',
        (currentLesson.kit || currentLesson.sceneType === 'dual_dampers' || currentLesson.sceneType === 'pump_room' || currentLesson.sceneType === 'fan_panel' || currentLesson.sceneType === 'alarm_valve' || currentLesson.sceneType === 'door_holder' || currentLesson.sceneType === 'fire_shutter' || currentLesson.sceneType === 'multi_shutter') ? '' : '<div class="hiw-quick-group"><label>' + I18n.t('eolSelectLabel') + '</label><select id="wire-eol-select" class="hiw-select-sm">' +
        eols.map(function (eo) { return '<option value="' + eo.val + '" ' + (Number(wireEol) === eo.val ? 'selected' : '') + '>' + eo.text + '</option>'; }).join('') +
        '</select></div>',
        '<button class="hiw-action-btn" id="btn-auto-wire">⚡ ' + I18n.t('autoWire') + '</button>',
        '<button class="hiw-action-btn danger" id="btn-clear-wire">✕ ' + I18n.t('clearWires') + '</button>',
        '<span style="font-size:11.5px;color:var(--text-secondary)"><strong>' + I18n.t('wiringHint') + '</strong> ' + (currentLesson.detector || currentLesson.sceneType === 'fire_shutter' || currentLesson.sceneType === 'multi_shutter' ? currentLesson.sourceRef : reqPairs.map(function (p) { return p.from + '↔' + p.to + ' (' + p.code + ')'; }).join(' · ')) + '</span>'
      ].join('');

      document.getElementById('wire-cable-select').addEventListener('change', function (e) {
        selectedCableCode = e.target.value;
        Stage3D.setCableCode(selectedCableCode);
      });
      var eolSelect = document.getElementById('wire-eol-select');
      if (eolSelect) eolSelect.addEventListener('change', function (e) {
        wireEol = parseInt(e.target.value, 10) || 0;
        AudioFX.click();
        renderAll();
      });
      document.getElementById('btn-auto-wire').addEventListener('click', function () {
        Stage3D.autoWireLesson(currentLesson);
        wireEol = currentLesson.eolValue || 0;
        AudioFX.success();
        renderAll();
      });
      document.getElementById('btn-clear-wire').addEventListener('click', function () {
        Stage3D.clearCustomWires();
        wireEol = 0;
        AudioFX.click();
        renderAll();
      });
      return;
    }

    bar.innerHTML = (currentLesson.controls || []).slice(0, 4).map(function (ctrl) {
      if (ctrl.type === 'toggle') {
        var v = state[ctrl.key];
        return '<div class="hiw-quick-group" data-key="' + ctrl.key + '"><label>' + I18n.pick(ctrl.label) + '</label><div class="hiw-seg"><button data-val="false" class="' + (!v ? 'active-off' : '') + '">OFF</button><button data-val="true" class="' + (v ? 'active-on' : '') + '">ON</button></div></div>';
      }
      return '<div class="hiw-quick-group" data-key="' + ctrl.key + '"><label>' + I18n.pick(ctrl.label) + '</label><select class="hiw-select-sm">' + ctrl.options.map(function (o) { return '<option value="' + o.value + '" ' + (state[ctrl.key] === o.value ? 'selected' : '') + '>' + I18n.optionLabel(currentLesson, ctrl.key, o) + '</option>'; }).join('') + '</select></div>';
    }).join('');
    bindControls(bar);
  }

  function renderDetectorTrace() {
    var panel = document.getElementById('detector-trace');
    panel.hidden = !currentLesson.detector || wireMode;
    if (panel.hidden) return;
    var groups = [
      { id: 'bus', label: { vi: 'L · Vòng địa chỉ', zh: 'L · 定址迴路', en: 'L · Addressable loop' }, path: 'FACP LA → DOMINO → ' + currentLesson.detector.head + ' → ' + (currentLesson.detector.heat ? 'COA' : '4098-9794') + ' → MM 3/4 → DOMINO LB → FACP LB' },
      { id: 'mm', label: { vi: 'P/L · Vào MM', zh: 'P/L · 至 MM', en: 'P/L · MM inputs' }, path: 'FACP P+/P− → DOMINO → MM 1/2 · L: ' + (currentLesson.detector.heat ? 'COA' : '4098-9794') + ' → MM 3/4 → DOMINO LB' },
      { id: 'z', label: { vi: 'Z · Nguồn phụ', zh: 'Z · 輔助電源', en: 'Z · Auxiliary supply' }, path: 'FACP Z+/Z− → DOMINO → ' + (currentLesson.detector.heat ? 'COA' : '4098-9794 (+V/−V)') },
      { id: 'zone', label: { vi: 'L1 · Đầu thường', zh: 'L1 · 傳統探測器', en: 'L1 · Conventional detectors' }, path: 'MM 7/8 → ' + currentLesson.detector.conventional + ' ① → ' + currentLesson.detector.conventional + ' ② → EOL 3.3 kΩ' },
      { id: 'all', label: { vi: 'Tất cả', zh: '全部', en: 'All wires' }, path: '' }
    ];
    var group = groups.find(function (item) { return item.id === state.detectorTrace; });
    var visible = currentLesson.terminalPairs.filter(function (wire) {
      return root.FAWired.isDetectorWireVisible({ detectorTrace: group.id }, wire);
    });
    var chips = groups.map(function (item) {
      return '<button type="button" data-route="' + item.id + '" aria-pressed="' + (item === group) + '">' + I18n.pick(item.label) + '</button>';
    }).join('');
    var all = I18n.pick({ vi: 'Các dây của tuyến', zh: '顯示選定迴路', en: 'All leads in this view' });
    var choose = I18n.pick({ vi: 'Xem một dây', zh: '查看單一芯線', en: 'Trace one conductor' });
    panel.innerHTML = '<div class="hiw-trace-groups" role="group" aria-label="' + choose + '">' + chips + '</div>' +
      (group.path ? '<div class="hiw-trace-path">' + group.path + '</div>' : '') +
      '<label class="hiw-trace-lead">' + choose + '<select id="detector-trace-wire" class="hiw-select-sm"><option value="">' + all + '</option></select></label>';
    var selector = panel.querySelector('select');
    visible.forEach(function (wire) {
      var option = new Option(root.FAWired.formatDetectorTerminal(currentLesson, wire.from) + ' → ' +
        root.FAWired.formatDetectorTerminal(currentLesson, wire.to), wire.id);
      selector.add(option);
    });
    selector.value = state.traceWire;
    selector.onchange = function () {
      state.traceWire = selector.value;
      renderAll();
      panel.querySelector('select').focus();
    };
    panel.querySelectorAll('button[data-route]').forEach(function (button) {
      button.onclick = function () {
        var id = button.dataset.route;
        state.detectorTrace = id;
        state.traceWire = '';
        renderAll();
        panel.querySelector('[data-route="' + id + '"]').focus();
      };
    });
  }

  function renderAll() {
    var wiringCheck = wireMode ? Sim.validateWiring(currentLesson, Stage3D.getCustomWires(), wireEol) : null;
    var effectiveState = Object.assign({ showDetectorTerminals: wireMode }, state);
    if (wireMode) {
      effectiveState.detectorTrace = 'all';
      effectiveState.traceWire = '';
    }
    renderDetectorTrace();
    if (wiringCheck && wiringCheck.overrides) {
      Object.assign(effectiveState, wiringCheck.overrides);
    }

    var sim = Sim.evaluate(currentLesson, state, cableLengthM, wiringCheck);
    if (sim.fans) state.panelLatched = sim.fans.latched;
    if (sim.dampers) {
      state.panelLatched = sim.dampers.latched;
      if (sim.dampers.manual) state.manualInitiated = true;
      ['inlet','exhaust'].forEach(function (id,i) {
        var target = sim.dampers[id+'Target'], key = id+'Open', pending = damperTimers[id];
        if (pending && pending.target !== target) {
          clearTimeout(pending.timer); delete damperTimers[id];
        }
        if (!!state[key] !== target && !damperTimers[id]) {
          damperTimers[id] = { target: target, timer: setTimeout(function () {
            delete damperTimers[id]; state[key] = target; renderAll();
          }, 1050 + i*300) };
        }
      });
    }
    if (sim.pumpRoom) state.panelLatched = sim.pumpRoom.latched;
    if (sim.kit) {
      // Bài dựng lại: tủ chốt báo cháy (và các chốt riêng của cảnh); cảnh có diễn biến theo thời gian trả về bước kế tiếp.
      Object.assign(state, sim.kit.latch || {});
      var step = sim.kit.next;
      if (!kitTimer || !step || kitTimer.id !== step.id) {
        if (kitTimer) clearTimeout(kitTimer.timer);
        kitTimer = step ? { id: step.id, timer: setTimeout(function () {
          kitTimer = null; Object.assign(state, step.set); renderAll();
        }, step.ms) } : null;
      }
    }
    if (sim.alarmValve) state.panelLatched = sim.alarmValve.latched;
    if (sim.doorHolder) {
      // Bài 6: FACP chốt tín hiệu cháy đến khi Reset; cánh đã nhả thì giữ đóng đến khi người đẩy lại vào hít.
      state.panelLatched = sim.doorHolder.latched;
      if (sim.doorHolder.latched) state.holderFired = true;
      state.leafHeld1 = sim.doorHolder.held[0];
      state.leafHeld2 = sim.doorHolder.held[1];
      state.doorPush = state.leafHeld1 || state.leafHeld2;
    }
    if (sim.shutterState && sim.shutterState.descending) {
      if (shutterTravelTimer === null) {
        shutterTravelTimer = setTimeout(function () {
          shutterTravelTimer = null;
          state.shutterClosedPos = true;
          renderAll();
        }, 850);
      }
    } else {
      clearTimeout(shutterTravelTimer);
      shutterTravelTimer = null;
    }
    if (sim.tower) sim.tower.doors.forEach(function (door, i) {
      if (!door.moving) {
        clearTimeout(towerTimers[i]);
        towerTimers[i] = null;
      } else if (towerTimers[i] === null) {
        towerTimers[i] = setTimeout(function () {
          towerTimers[i] = null;
          state['closed' + (i + 1)] = true;
          renderAll();
        }, 850);
      }
    });
    var goalsDone = evaluateGoals(effectiveState, sim);

    if (sim.sysState === 'ALARM') {
      if (currentLesson.sceneType === 'bosch_pa') AudioFX.paChime();
      else AudioFX.alarmTemporal3();
    } else if (sim.sysState === 'TROUBLE') {
      AudioFX.beepTrouble();
    }

    // HUD
    document.getElementById('hud-lesson-badge').textContent = 'CH' + currentLesson.chapter + ' · #' + lessonNumber(currentLesson);
    document.getElementById('hud-lesson-title').textContent = I18n.pick(currentLesson.title);
    document.getElementById('hud-idnet').textContent = 'IDNet ' + sim.idnetV + 'V' + (sim.dampers ? '' : ' · ' + sim.idnetMa.toFixed(1) + ' mA');
    document.getElementById('hud-dc').textContent = sim.dcV + 'VDC' + (sim.dampers ? '' : ' · ' + sim.dcMa + ' mA');
    document.getElementById('hud-eol').textContent = 'EOL ' + sim.eolText;
    var stEl = document.getElementById('hud-state');
    stEl.textContent = sim.sysState;
    stEl.className = 'hiw-telemetry-pill pill-state state-' + sim.sysState.toLowerCase();
    document.getElementById('hud-goals').textContent = 'Goals ' + goalsDone + '/3';

    // Inspector: Circuit Tab
    var banner = document.getElementById('circuit-status-banner');
    banner.className = 'hiw-status-banner ' + sim.bannerClass;
    banner.textContent = sim.bannerText;

    renderWiringValidationCard(wiringCheck);

    var inspCtrl = document.getElementById('inspector-controls');
    inspCtrl.innerHTML = (currentLesson.controls || []).map(makeControlHtml).join('');
    bindControls(inspCtrl);

    document.getElementById('schematic-source-tag').textContent = currentLesson.sourceRef;
    Schematic.render(document.getElementById('schematic-2d-wrap'), currentLesson, effectiveState, sim, wiringCheck);
    if (schematicViewport) schematicViewport.select(Stage3D.getSelectedTerminal());

    document.getElementById('inspector-goals-count').textContent = goalsDone + '/3';
    var gObj = completedGoals[currentLesson.slug] || {};
    document.getElementById('inspector-goals-list').innerHTML = (currentLesson.goals || []).map(function (g) {
      var done = !!gObj[g.id];
      return '<li class="hiw-goal-item ' + (done ? 'done' : '') + '"><span class="hiw-goal-check">' + (done ? '✓' : '') + '</span><span>' + I18n.pick(g.text) + '</span></li>';
    }).join('');

    // Inspector: Parts Tab
    document.getElementById('parts-live-list').innerHTML = sim.parts.map(function (p) {
      return '<div class="hiw-part-row"><div><strong>' + p.name + '</strong><div style="font-size:11px;color:var(--text-secondary)">' + p.detail + '</div></div><span class="hiw-part-badge badge-' + p.cls + '">' + p.status + '</span></div>';
    }).join('');
    document.getElementById('parts-specs-list').innerHTML = root.FAWired.lessonDevices(currentLesson).map(function (dev) {
      return '<button type="button" class="hiw-device-ref" data-device="' + dev.id + '">' +
        (dev.image ? '<img loading="lazy" src="' + dev.image + '" alt="">' : '') +
        '<span><strong>' + dev.model + '</strong>' + I18n.pick(dev.specs) + '</span></button>';
    }).join('') + I18n.lessonArr(currentLesson, 'specs').map(function (sp) {
      return '<div class="hiw-spec-item"><strong>' + currentLesson.sourceRef + '</strong>' + sp + '</div>';
    }).join('');

    document.getElementById('parts-specs-list').onclick = function (event) {
      var ref = event.target.closest('[data-device]');
      if (ref) root.FAWired.openDeviceModal(root.FAWired.CATALOGUE_DEVICES.find(function (dev) { return dev.id === ref.dataset.device; }));
    };

    // Inspector: Maths Tab
    document.getElementById('maths-length-val').textContent = cableLengthM + ' m';
    document.getElementById('maths-formulas-list').innerHTML = sim.maths.map(function (m) {
      return '<div class="hiw-math-card"><h4>' + m.title + '</h4><div class="hiw-math-formula">' + m.formula + '</div><div class="hiw-math-note">' + m.note + '</div></div>';
    }).join('');

    // Inspector: Overview Tab
    document.getElementById('overview-summary').textContent = I18n.pick(currentLesson.summary);
    document.getElementById('overview-sequence').innerHTML = I18n.lessonArr(currentLesson, 'sequence').map(function (s) { return '<li>' + s + '</li>'; }).join('');
    document.getElementById('overview-notes').innerHTML = I18n.lessonArr(currentLesson, 'notes').map(function (n) { return '<li>' + n + '</li>'; }).join('');

    // Footer Prev/Next
    document.getElementById('footer-lesson-counter').textContent = I18n.t('lessonOf').replace('{n}', lessonNumber(currentLesson)).replace('{total}', LESSONS[LESSONS.length - 1].id);
    document.getElementById('btn-prev-lesson').disabled = !stepOpenLesson(currentLesson, -1);
    document.getElementById('btn-next-lesson').disabled = !stepOpenLesson(currentLesson, 1);

    renderQuickBar();
    renderSidebar();
    Stage3D.renderScene(currentLesson, effectiveState, sim, wiringCheck);
  }

  function applyStaticI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = I18n.t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', I18n.t(el.getAttribute('data-i18n-placeholder')));
    });
    var wb = document.getElementById('wiring-banner-text');
    if (wb) wb.textContent = I18n.t('wiringBanner');
  }

  root.FAWired.openDeviceModal = function (dev) {
    var modal = document.getElementById('device-modal');
    document.getElementById('modal-device-title').textContent = dev.model + ' — ' + dev.brand;
    document.getElementById('modal-device-body').innerHTML = [
      dev.image ? '<img class="hiw-catalogue-photo" src="' + dev.image + '" alt="' + dev.model + '">' : '',
      '<p><strong>' + I18n.t('modalName') + '</strong> ' + I18n.pick(dev.name) + '</p>',
      '<p><strong>' + I18n.t('modalSpecs') + '</strong> ' + I18n.pick(dev.specs) + '</p>',
      '<p><strong>' + I18n.t('modalPinout') + '</strong> <code>' + I18n.pick(dev.pinout) + '</code></p>',
      '<p><strong>' + I18n.t('modalEol') + '</strong> ' + I18n.pick(dev.eol) + '</p>',
      '<p><strong>' + I18n.t('modalSource') + '</strong> ' + (dev.url ? '<a href="' + dev.url + '" target="_blank" rel="noopener noreferrer">' + dev.source + '</a>' : dev.source) + '</p>',
      root.FAWired.isLessonLocked(dev.lessonSlug)
        ? '<button class="hiw-action-btn" disabled style="opacity:.55;cursor:not-allowed">🔒 ' + I18n.t('lessonLocked') + '</button>'
        : '<button class="hiw-action-btn" id="modal-go-lesson">⚡ ' + I18n.t('modalGoLesson') + '</button>'
    ].join('');
    modal.hidden = false;
    var goBtn = document.getElementById('modal-go-lesson');
    if (goBtn) goBtn.addEventListener('click', function () {
      modal.hidden = true;
      switchView('workbench');
      selectLesson(dev.lessonSlug, true);
    });
  };

  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.hiw-view').forEach(function (v) { v.classList.remove('active'); });
    document.querySelectorAll('.hiw-nav-btn').forEach(function (b) { b.classList.remove('active'); });
    document.getElementById('view-' + viewName).classList.add('active');
    document.getElementById('nav-' + viewName).classList.add('active');

    if (viewName === 'catalogue') {
      root.FAWired.CatalogueView.render(document.getElementById('catalogue-container'), function (slug) {
        switchView('workbench');
        selectLesson(slug, true);
      });
    } else if (viewName === 'riser') {
      root.FAWired.RiserView.render(document.getElementById('riser-container'));
    }
  }

  function init() {
    schematicViewport = Schematic.initViewport(document.getElementById('schematic-2d-wrap'), Stage3D.selectWireTerminal);
    (function () {
      var card = document.getElementById('schematic-card'), btn = document.getElementById('schematic-expand-btn');
      if (!card || !btn) return;
      function setExpanded(on) {
        card.classList.toggle('expanded', on);
        document.body.classList.toggle('hiw-schematic-open', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('data-i18n', on ? 'schematicCollapse' : 'schematicExpand');
        btn.textContent = I18n.t(on ? 'schematicCollapse' : 'schematicExpand');
      }
      btn.addEventListener('click', function () { setExpanded(!card.classList.contains('expanded')); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && card.classList.contains('expanded')) setExpanded(false); });
    })();
    Stage3D.init(document.getElementById('fa-stage-canvas'), document.getElementById('stage-canvas-wrap'), {
      onInspect: function (id) {
        var diagram = document.getElementById('schematic-2d-wrap');
        if (id) diagram.dataset.inspected = id;
        else delete diagram.dataset.inspected;
      },
      onInteract: function (action) {
        if ((currentLesson.detector || currentLesson.sceneType === 'fire_shutter') && action.indexOf('detector-base:') === 0) {
          var id = action.split(':')[1];
          state.detectorExploded = state.detectorExploded === id ? '' : id;
          if (id === 'ADDR1') state.headFitted = !state.detectorExploded;
          else if (currentLesson.detector) state.headFitted = true;
          renderAll();
          if (state.detectorExploded) Stage3D.inspectPart('base-' + id);
          return;
        }
        if (action && action.indexOf('toggle:') === 0) {
          var key = action.split(':')[1];
          if (key in state) {
            state[key] = !state[key];
            if (key === 'doorPush') state.leafHeld1 = state.leafHeld2 = state.doorPush;
            AudioFX.relay();
            renderAll();
            if (state[key] && (key === 'relayOpen1' || key === 'relayOpen2')) Stage3D.inspectPart(key === 'relayOpen1' ? 'relay-sample' : 'relay-k2');
          }
        }
      },
      onWireConnect: function (evt, info, code) {
        AudioFX.click();
        var wb = document.getElementById('wiring-banner-text');
        schematicViewport.select(Stage3D.getSelectedTerminal());
        if (evt === 'selected') {
          if (wb) wb.textContent = I18n.t('selectedPinMsg').replace('{pin}', info);
        } else if (evt === 'cleared') {
          if (wb) wb.textContent = I18n.t('wiringBanner');
        } else if (evt === 'connected') {
          if (wb) wb.textContent = I18n.t('connectedWireMsg').replace('{code}', 'Line ' + (code || selectedCableCode)).replace('{info}', info);
          renderAll();
        }
      }
    });

    document.querySelectorAll('.hiw-nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        AudioFX.click();
        switchView(btn.getAttribute('data-view'));
      });
    });

    document.querySelectorAll('.hiw-tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.hiw-tab-btn').forEach(function (b) { b.classList.remove('active'); });
        document.querySelectorAll('.hiw-tab-pane').forEach(function (p) { p.classList.remove('active'); });
        btn.classList.add('active');
        document.getElementById('pane-' + btn.getAttribute('data-tab')).classList.add('active');
      });
    });

    document.getElementById('tb-rot-left').addEventListener('click', Stage3D.rotateLeft);
    document.getElementById('tb-rot-right').addEventListener('click', Stage3D.rotateRight);
    document.getElementById('tb-zoom-in').addEventListener('click', Stage3D.zoomIn);
    document.getElementById('tb-zoom-out').addEventListener('click', Stage3D.zoomOut);
    document.getElementById('tb-view-reset').addEventListener('click', Stage3D.resetView);
    document.getElementById('tb-labels').addEventListener('click', function () {
      var on = Stage3D.toggleLabels();
      this.classList.toggle('active', on);
    });
    document.getElementById('tb-wire-mode').addEventListener('click', function () {
      wireMode = !wireMode;
      if (wireMode) {
        Stage3D.clearCustomWires();
        wireEol = 0;
        state.facpOpen = true;
        if (currentLesson.sceneType === 'pbl') state.coverOpen = true;
        if (currentLesson.kit || currentLesson.sceneType === 'dual_dampers' || currentLesson.sceneType === 'pump_room' || currentLesson.sceneType === 'fan_panel' || currentLesson.sceneType === 'alarm_valve' || currentLesson.sceneType === 'door_holder') state.coversOpen = true;
        if (currentLesson.sceneType === 'fire_shutter' || currentLesson.sceneType === 'multi_shutter') state.shutterPanelOpen = true;
      }
      this.classList.toggle('active', wireMode);
      selectedCableCode = currentLesson.cableCode || 'L';
      Stage3D.setCableCode(selectedCableCode);
      Stage3D.setWireMode(wireMode);
      var wb = document.getElementById('wiring-mode-banner');
      wb.hidden = !wireMode;
      document.getElementById('wiring-banner-text').textContent = I18n.t('wiringBanner');
      renderAll();
    });
    document.getElementById('tb-reset-circuit').addEventListener('click', function () {
      AudioFX.click();
      selectLesson(currentLesson.slug, false);
    });

    document.getElementById('btn-prev-lesson').addEventListener('click', function () {
      var prev = stepOpenLesson(currentLesson, -1);
      if (prev) selectLesson(prev.slug, true);
    });
    document.getElementById('btn-next-lesson').addEventListener('click', function () {
      var next = stepOpenLesson(currentLesson, 1);
      if (next) selectLesson(next.slug, true);
    });

    document.getElementById('lesson-search').addEventListener('input', renderSidebar);
    document.getElementById('maths-length-slider').addEventListener('input', function (e) {
      cableLengthM = parseInt(e.target.value, 10) || 120;
      renderAll();
    });
    document.getElementById('btn-theme-toggle').addEventListener('click', function () {
      var isDark = document.documentElement.classList.toggle('dark');
      this.textContent = isDark ? '☀️' : '🌙';
    });
    document.getElementById('btn-audio-toggle').addEventListener('click', function () {
      var on = AudioFX.toggle();
      this.textContent = on ? '🔊' : '🔇';
    });
    document.getElementById('lang-select').addEventListener('change', function (e) {
      I18n.setLang(e.target.value);
      applyStaticI18n();
      renderAll();
      if (currentView === 'catalogue') {
        root.FAWired.CatalogueView.render(document.getElementById('catalogue-container'), function (slug) {
          switchView('workbench');
          selectLesson(slug, true);
        });
      } else if (currentView === 'riser') {
        root.FAWired.RiserView.render(document.getElementById('riser-container'));
      }
    });
    document.getElementById('modal-close-btn').addEventListener('click', function () {
      document.getElementById('device-modal').hidden = true;
    });
    document.getElementById('btn-mobile-lessons').addEventListener('click', function () {
      document.getElementById('lesson-sidebar').classList.toggle('open');
    });

    var params = new URLSearchParams(window.location.search);
    var startSlug = params.get('lesson') || 'light-a-lamp';
    applyStaticI18n();
    selectLesson(startSlug, false);
  }

  window.addEventListener('DOMContentLoaded', init);
})(window);
