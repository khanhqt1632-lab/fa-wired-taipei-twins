(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  function L(vi, zh, en) {
    var lang = (root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi';
    return lang === 'zh' ? zh : (lang === 'en' ? en : vi);
  }

  /* ------------------------------------------------------------------
   * Real Terminal-to-Terminal Wiring Validator (TT-2506068 Standard)
   * ------------------------------------------------------------------ */
  function getRequiredPairs(lesson) {
    var M = root.FAWired.StageModels;
    var pairs = (lesson.terminalPairs || []).slice();
    if (!M) return pairs;

    var modMap = {}, modList = [];
    pairs.forEach(function (p) {
      [p.from, p.to].forEach(function (raw) {
        var ep = M.parseEndpoint(raw);
        if (ep.kind === 'module' && !modMap[ep.dev]) {
          modMap[ep.dev] = { dev: ep.dev, type: ep.type };
          modList.push(modMap[ep.dev]);
        }
      });
    });

    if (modList.length > 0 && !pairs.some(function (p) { return p.from.indexOf('IDNet') >= 0 || p.to.indexOf('IDNet') >= 0; })) {
      modList.forEach(function (mInfo) {
        var pPlus = mInfo.type === 'IM' ? 1 : 3;
        var pMinus = mInfo.type === 'IM' ? 2 : 4;
        pairs.unshift({ id: 'idn_m_' + mInfo.dev, from: 'FACP:IDNet-', to: mInfo.dev + ':' + pMinus, code: 'L', label: 'IDNet- -> ' + mInfo.dev + ':' + pMinus });
        pairs.unshift({ id: 'idn_p_' + mInfo.dev, from: 'FACP:IDNet+', to: mInfo.dev + ':' + pPlus, code: 'L', label: 'IDNet+ -> ' + mInfo.dev + ':' + pPlus });
      });
    }
    return pairs;
  }

  function endpointMatches(userKey, specRaw) {
    var M = root.FAWired.StageModels;
    if (!M) return userKey === specRaw;
    var specEp = M.parseEndpoint(specRaw);
    if (userKey === specEp.key) return true;
    if (specEp.kind === 'module') {
      var colon = specRaw.indexOf(':');
      var pinPart = colon >= 0 ? specRaw.slice(colon + 1) : '';
      var nums = pinPart.match(/\d+/g) || [];
      for (var i = 0; i < nums.length; i++) {
        if (userKey === specEp.dev + ':' + nums[i]) return true;
      }
    }
    return false;
  }

  function isSwappedRelayPin(userKey, specRaw) {
    var M = root.FAWired.StageModels;
    if (!M) return null;
    var specEp = M.parseEndpoint(specRaw);
    if (specEp.kind !== 'module') return null;
    if (specEp.pinNum === 5 && userKey === specEp.dev + ':7') return 'no_instead_of_nc';
    if ((specEp.pinNum === 7 || specRaw.indexOf('6-7') >= 0) && userKey === specEp.dev + ':5') return 'nc_instead_of_no';
    return null;
  }

  function validateWiring(lesson, customWires, wireEol) {
    var reqs = getRequiredPairs(lesson);
    var matchedReq = {};
    var wireResults = [];
    var diagnostics = [];
    var wrongCount = 0;
    var earnedPoints = 0;
    var hasNcNoSwap = false;

    (customWires || []).forEach(function (w) {
      var matchedIdx = -1;
      var swapKind = null;

      for (var i = 0; i < reqs.length; i++) {
        if (matchedReq[i]) continue;
        var r = reqs[i];
        var fwd = endpointMatches(w.from, r.from) && endpointMatches(w.to, r.to);
        var rev = endpointMatches(w.from, r.to) && endpointMatches(w.to, r.from);
        if (fwd || rev) {
          matchedIdx = i;
          break;
        }
      }

      if (matchedIdx >= 0) {
        var expectedCode = reqs[matchedIdx].code || lesson.cableCode || 'L';
        var wrongCable = reqs[matchedIdx].cableSpecified !== false && w.code !== expectedCode;
        matchedReq[matchedIdx] = { wrongCable: wrongCable };
        earnedPoints += wrongCable ? 0.85 : 1.0;
        wireResults.push({ id: w.id, from: w.from, to: w.to, code: w.code, valid: true, wrongCable: wrongCable, expectedCode: expectedCode });
        if (wrongCable) {
          diagnostics.push({
            cls: 'warn',
            text: L(
              '⚠️ Đúng chân (' + w.from + ' ↔ ' + w.to + ') nhưng chọn cáp Line ' + w.code + ' thay vì chuẩn Line ' + expectedCode + '.',
              '⚠️ 腳位正確 (' + w.from + ' ↔ ' + w.to + ')，但線種選為 Line ' + w.code + ' (規範應為 Line ' + expectedCode + ')。',
              '⚠️ Correct pins (' + w.from + ' ↔ ' + w.to + '), but cable Line ' + w.code + ' used instead of spec Line ' + expectedCode + '.'
            )
          });
        }
      } else {
        // Check specifically for NC (Pin 5) vs NO (Pin 7) swap!
        for (var j = 0; j < reqs.length; j++) {
          var rq = reqs[j];
          var s1 = (isSwappedRelayPin(w.from, rq.from) && endpointMatches(w.to, rq.to)) ? isSwappedRelayPin(w.from, rq.from) : null;
          var s2 = (isSwappedRelayPin(w.to, rq.from) && endpointMatches(w.from, rq.to)) ? isSwappedRelayPin(w.to, rq.from) : null;
          var s3 = (isSwappedRelayPin(w.from, rq.to) && endpointMatches(w.to, rq.from)) ? isSwappedRelayPin(w.from, rq.to) : null;
          var s4 = (isSwappedRelayPin(w.to, rq.to) && endpointMatches(w.from, rq.from)) ? isSwappedRelayPin(w.to, rq.from) : null;
          swapKind = s1 || s2 || s3 || s4;
          if (swapKind) break;
        }

        wrongCount++;
        wireResults.push({ id: w.id, from: w.from, to: w.to, code: w.code, valid: false, swapKind: swapKind });
        if (swapKind === 'no_instead_of_nc') {
          hasNcNoSwap = true;
          diagnostics.push({
            cls: 'err',
            text: L(
              '❌ SAI NGUYÊN TẮC FAIL-SAFE (' + w.from + ' ↔ ' + w.to + '): Đấu nhầm chân 7 (NO) thay vì chân 5 (NC)! Khóa từ sẽ khóa chặt khi cháy!',
              '❌ 違反 Fail-Safe 原則 (' + w.from + ' ↔ ' + w.to + ')：誤接端子 7 (NO)，應接端子 5 (NC) 常閉接點！',
              '❌ FAIL-SAFE VIOLATION (' + w.from + ' ↔ ' + w.to + '): Wired Pin 7 (NO) instead of Pin 5 (NC)!'
            )
          });
        } else if (swapKind === 'nc_instead_of_no') {
          hasNcNoSwap = true;
          diagnostics.push({
            cls: 'err',
            text: L(
              '❌ ĐẤU NGƯỢC TIẾP ĐIỂM (' + w.from + ' ↔ ' + w.to + '): Đấu nhầm chân 5 (NC) thay vì chân 7 (NO)! Thiết bị sẽ kêu/chạy ngược ngay lúc bình thường!',
              '❌ 接點極性顛倒 (' + w.from + ' ↔ ' + w.to + ')：誤接端子 5 (NC)，應接端子 7 (NO) 常開接點！',
              '❌ CONTACT REVERSED (' + w.from + ' ↔ ' + w.to + '): Wired Pin 5 (NC) instead of Pin 7 (NO)!'
            )
          });
        } else {
          diagnostics.push({
            cls: 'err',
            text: L(
              '❌ Dây đấu sai sơ đồ: ' + w.from + ' ↔ ' + w.to + ' (' + lesson.sourceRef + ').',
              '❌ 接線不符圖說：' + w.from + ' ↔ ' + w.to + ' (' + lesson.sourceRef + ')。',
              '❌ Incorrect connection: ' + w.from + ' ↔ ' + w.to + ' (' + lesson.sourceRef + ').'
            )
          });
        }
      }
    });

    // Missing required wires
    var missingLabels = [];
    var missingBranches = {};
    var idnetMissing = false;
    var powerMissing = false;
    var lampConnected = false;
    var coPowerConnected = false;
    var hornNoConnected = false;
    var peConnected = false;

    reqs.forEach(function (r, idx) {
      var isMatched = !!matchedReq[idx];
      if (r.branch && (!isMatched || matchedReq[idx].wrongCable)) missingBranches[r.branch] = true;
      var pairStr = r.from + ' ' + r.to;
      if (pairStr.indexOf('IDNet') >= 0 && (!isMatched || (lesson.sceneType === 'pbl' && matchedReq[idx].wrongCable))) idnetMissing = true;
      if ((pairStr.indexOf('EPS:') >= 0 || pairStr.indexOf('DB:AC_') >= 0) && !isMatched) powerMissing = true;
      if (isMatched && (pairStr.indexOf('LAMP:L+') >= 0 || (lesson.sceneType === 'pbl' && r.id === 'fa' && !matchedReq[idx].wrongCable))) lampConnected = true;
      if (pairStr.indexOf('CO:') >= 0 && isMatched) coPowerConnected = true;
      if (pairStr.indexOf('HORN:+') >= 0 && isMatched) hornNoConnected = true;
      if (pairStr.indexOf('EM:PE') >= 0 && isMatched) peConnected = true;
      var isVi = ((root.FAWired.I18n && root.FAWired.I18n.lang) || 'vi') === 'vi';
      if (!isMatched) missingLabels.push((isVi && r.label) ? r.label : (r.from + ' ↔ ' + r.to));
    });

    if (missingLabels.length > 0) {
      diagnostics.push({
        cls: 'warn',
        text: L(
          '🔌 Còn thiếu ' + missingLabels.length + ' dây: ' + missingLabels.slice(0, 3).join(' · ') + (missingLabels.length > 3 ? '...' : ''),
          '🔌 尚缺 ' + missingLabels.length + ' 條線路：' + missingLabels.slice(0, 3).join(' · ') + (missingLabels.length > 3 ? '...' : ''),
          '🔌 Missing ' + missingLabels.length + ' wire(s): ' + missingLabels.slice(0, 3).join(' · ') + (missingLabels.length > 3 ? '...' : '')
        )
      });
    }

    // EOL check
    var eolNum = Number(wireEol) || 0;
    var eolOk = true;
    if (lesson.eolValue > 0) {
      if (eolNum === 0) {
        eolOk = false;
        diagnostics.push({
          cls: 'err',
          text: L(
            '❌ Chưa lắp điện trở cuối tuyến EOL (' + (lesson.eolValue / 1000) + ' kΩ) -> Hở mạch giám sát (OPEN TROUBLE)!',
            '❌ 未安裝終端電阻 (' + (lesson.eolValue / 1000) + ' kΩ) -> 監視迴路開路故障 (OPEN TROUBLE)！',
            '❌ Missing required ' + (lesson.eolValue / 1000) + ' kΩ EOL resistor -> OPEN TROUBLE!'
          )
        });
      } else if (eolNum !== lesson.eolValue) {
        eolOk = false;
        diagnostics.push({
          cls: 'err',
          text: L(
            '❌ Lắp sai trị số trở EOL (' + (eolNum / 1000) + ' kΩ thay vì chuẩn ' + (lesson.eolValue / 1000) + ' kΩ)!',
            '❌ 終端電阻阻值錯誤 (目前 ' + (eolNum / 1000) + ' kΩ，規範應為 ' + (lesson.eolValue / 1000) + ' kΩ)！',
            '❌ Wrong EOL value (' + (eolNum / 1000) + ' kΩ fitted; requires ' + (lesson.eolValue / 1000) + ' kΩ)!'
          )
        });
      } else {
        earnedPoints += 1.0;
      }
    } else if (eolNum > 0) {
      diagnostics.push({
        cls: 'warn',
        text: L(
          '⚠️ Mạch này không sử dụng điện trở EOL (hãy chọn "Chưa lắp EOL").',
          '⚠️ 本迴路無需終端電阻 (請切換為「未裝終端電阻」)。',
          '⚠️ This circuit does not use an EOL resistor (select "No EOL fitted").'
        )
      });
    }

    var totalChecks = reqs.length + (lesson.eolValue > 0 ? 1 : 0);
    var matchedCount = Object.keys(matchedReq).length;
    var rawScore = totalChecks > 0 ? ((earnedPoints - wrongCount * 0.25) / totalChecks) * 100 : 100;
    var score = Math.max(0, Math.min(100, Math.round(rawScore)));
    var allComplete = matchedCount === reqs.length && wrongCount === 0 && eolOk;
    if (lesson.sceneType === 'dual_dampers' || lesson.sceneType === 'alarm_valve' || lesson.sceneType === 'fan_panel' || lesson.sceneType === 'pump_room' || lesson.sceneType === 'pbl' || lesson.sceneType === 'fire_shutter' || lesson.sceneType === 'multi_shutter' || lesson.detector) allComplete = allComplete && !wireResults.some(function (r) { return r.wrongCable; });
    var allPerfect = allComplete && (lesson.eolValue > 0 || eolNum === 0);

    if (allPerfect) {
      diagnostics.unshift({
        cls: 'ok',
        text: L(
          '✅ Đấu nối chính xác 100% theo bản vẽ tham chiếu! Hãy thử tác động các nút điều khiển để kiểm tra liên động.',
          '✅ 100% 符合 參考圖說！現在可操作控制開關測試實際連動。',
          '✅ 100% verified against the reference drawing! Toggle lesson controls to test live operation.'
        )
      });
    }

    // Derived live state overrides so custom wiring genuinely drives simulation
    var overrides = {};
    if (idnetMissing && lesson.sceneType !== 'multi_shutter') overrides.idnetOn = false;
    if (powerMissing) {
      if ('acMainsOn' in (lesson.defaults || {})) overrides.acMainsOn = false;
      else overrides.power24On = false;
    }
    if ('lampWireOn' in (lesson.defaults || {})) overrides.lampWireOn = lampConnected;
    if ('auxCoPowerOn' in (lesson.defaults || {})) overrides.auxCoPowerOn = coPowerConnected;
    if ('wireNoOn' in (lesson.defaults || {})) overrides.wireNoOn = hornNoConnected;
    if ('peGroundOn' in (lesson.defaults || {})) overrides.peGroundOn = peConnected;
    if (lesson.eolValue > 0 && !eolOk) overrides.eolFault = 'open';
    if (lesson.sceneType === 'fire_shutter') overrides.shutterMissing = missingBranches;
    if (lesson.sceneType === 'multi_shutter') overrides.towerMissing = missingBranches;
    if (lesson.sceneType === 'dual_dampers') overrides.damperMissing = missingBranches;
    if (lesson.sceneType === 'alarm_valve') overrides.valveMissing = missingBranches;
    if (lesson.sceneType === 'fan_panel') overrides.fanMissing = missingBranches;
    if (lesson.sceneType === 'pump_room') overrides.pumpMissing = missingBranches;
    if (lesson.detector) {
      if (missingBranches.bus || missingBranches.mm) overrides.idnetOn = false;
      if (missingBranches.mm) overrides.mmConnected = false;
      if (missingBranches.p) overrides.power24On = false;
      if (missingBranches.z) overrides.zOn = false;
      if (missingBranches.zone) overrides.eolFault = 'open';
    }

    return {
      score: score,
      matchedCount: matchedCount,
      totalRequired: reqs.length,
      wrongCount: wrongCount,
      wireEol: eolNum,
      eolOk: eolOk,
      hasNcNoSwap: hasNcNoSwap,
      allComplete: allComplete,
      wireResults: wireResults,
      diagnostics: diagnostics,
      overrides: overrides
    };
  }

  /* ------------------------------------------------------------------
   * Real-time Trilingual Circuit & Telemetry Evaluator
   * ------------------------------------------------------------------ */
  function evaluate(lesson, rawState, lengthMeters, wiringCheck) {
    var s = Object.assign({}, rawState || {});
    if (wiringCheck && wiringCheck.overrides) {
      Object.assign(s, wiringCheck.overrides);
    }

    var lenKm = (lengthMeters || 120) / 1000;
    var cable = root.FAWired.getCableByCode(lesson.cableCode || 'L');

    var idnetV = s.idnetOn === false ? 0 : 35.0;
    var idnetMa = s.idnetOn === false ? 0 : 0.8 * (lesson.modules ? lesson.modules.length : 1);
    var dcV = s.power24On === false ? 0 : 24.0;
    var dcMa = 0;
    var eolText = lesson.eolValue ? (lesson.eolValue >= 1000 ? (lesson.eolValue / 1000) + ' kΩ' : lesson.eolValue + ' Ω') : L('Không dùng', '無需使用', 'None');
    var sysState = 'NORMAL';
    var bannerClass = 'normal';
    var bannerText = L(
      'Mạch giám sát bình thường · Dòng IDNet & điện trở EOL ổn định.',
      '迴路監視正常 · IDNet 通訊與終端電阻穩定。',
      'Circuit normal · IDNet SLC & EOL supervision stable.'
    );
    var parts = [];
    var detectorState = null, shutterState = null, tower = null, dampers = null, pumpRoom = null, fans = null, alarmValve = null, avMaths = null;
    var relayEnergized = false;
    var loadActive = false;

    switch (lesson.sceneType) {
      case 'pbl': {
        loadActive = !!(s.lampWireOn && s.power24On);
        dcMa = loadActive ? 12 : 0;
        idnetMa = s.idnetOn ? 2 : 0;
        if (!s.idnetOn) {
          sysState = 'TROUBLE'; bannerClass = 'trouble';
          bannerText = L('Mất đường truyền IDNet tới PBL.', 'PBL 的 IDNet 通訊中斷。', 'IDNet communication to the PBL is lost.');
        } else if (s.mcpTriggered) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('4099-9004 gửi tín hiệu báo cháy qua IDNet.', '4099-9004 經 IDNet 回報火警。', '4099-9004 reports fire over IDNet.');
        } else {
          bannerText = L('Đường truyền IDNet tới PBL bình thường.', 'PBL 的 IDNet 通訊正常。', 'IDNet communication to the PBL is normal.');
        }
        parts = [
          { name: '4099-9004', detail: 'IDNet', status: sysState, cls: bannerClass },
          { name: 'CM-FL1', detail: '24 VDC · 12 mA', status: loadActive ? 'LIVE' : 'OFF', cls: loadActive ? 'live' : 'off' },
          { name: L('Ổ điện thoại PCCC', '消防電話插孔', 'Firefighter phone jack'), detail: s.phonePlugged ? L('Đã cắm', '已插入', 'Connected') : L('Chờ', '待機', 'Standby'), status: s.phonePlugged ? 'LIVE' : 'OK', cls: s.phonePlugged ? 'live' : 'ok' }
        ];
        break;
      }

      case 'detector_loop': {
        var primaryReady = s.idnetOn && s.headFitted;
        var zoneReady = s.idnetOn && s.mmConnected && s.power24On && s.eolFault === 'normal';
        var primaryAlarm = primaryReady && s.detectorTest === 'address';
        var accessoryAlarm = s.idnetOn && s.detectorExploded !== 'ADDR2' && (!lesson.detector.heat || s.zOn) && s.detectorTest === 'accessory';
        var zoneAlarm = zoneReady && !/^DET/.test(s.detectorExploded || '') && s.detectorTest === 'zone';
        var alarm = primaryAlarm || accessoryAlarm || zoneAlarm;
        var sounder = !lesson.detector.heat && s.idnetOn && s.zOn && alarm;
        var normal = primaryReady && zoneReady && s.zOn && s.detectorExploded !== 'ADDR2';
        detectorState = { primaryAlarm: primaryAlarm, accessoryAlarm: accessoryAlarm, zoneAlarm: zoneAlarm, sounder: sounder,
          branches: { bus: s.idnetOn, mm: s.idnetOn && s.mmConnected, p: s.power24On, z: s.zOn, zone: zoneReady } };
        idnetMa = s.idnetOn ? (s.headFitted ? 0.8 : 0.4) : 0;
        dcMa = (s.power24On ? (zoneAlarm ? 72 : 16) : 0) + (sounder ? 20 : 0);
        dcV = s.power24On || s.zOn ? 24 : 0;
        loadActive = sounder;
        if (alarm) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = zoneAlarm ? L('Báo cháy từ tuyến thường L1 qua MM.', 'MM 回報 L1 傳統迴路火警。', 'Alarm from conventional Line L1 via MM.')
            : L('Đầu báo địa chỉ gửi báo động qua IDNet.', '定址探測器經 IDNet 回報警報。', 'The addressable detector reports an alarm via IDNet.');
        } else if (!normal) {
          sysState = 'TROUBLE'; bannerClass = 'trouble';
          bannerText = L('Kiểm tra IDNet, đầu báo đã lắp, nguồn Z/P và EOL 3,3 kΩ.', '檢查 IDNet、探頭、Z/P 電源及 3.3 kΩ 終端。', 'Check IDNet, detector head, Z/P supplies and the 3.3 kΩ EOL.');
        } else {
          bannerText = L('Vòng địa chỉ và tuyến thường L1 hoạt động bình thường.', '定址與 L1 傳統迴路正常。', 'Addressable loop and conventional Line L1 are normal.');
        }
        function detectorPart(name, detail, ready, active) {
          return { name: name, detail: detail, status: active ? 'ALARM' : ready ? 'OK' : 'TROUBLE', cls: active ? 'alarm' : ready ? 'ok' : 'off' };
        }
        parts = [
          detectorPart(lesson.detector.head, 'IDNet · LA/LB', primaryReady, primaryAlarm),
          detectorPart(root.FAWired.I18n.pick(lesson.detector.variant), sounder ? 'Z · 88 dBA / 20 mA' : 'L + Z', s.idnetOn && s.zOn, accessoryAlarm || sounder),
          detectorPart('4090-9101 MM', '1/2 P · 3/4 L · 7/8 L1', zoneReady, zoneAlarm),
          detectorPart(lesson.detector.conventional + ' × 2', 'L1/C1 → L2/C2 · EOL 3.3 kΩ', zoneReady, zoneAlarm)
        ];
        break;
      }

      case 'isolator':
        if (!s.idnetOn) {
          sysState = 'TROUBLE'; bannerClass = 'trouble'; bannerText = L('Mất tín hiệu IDNet đầu vào Port A!', 'Port A 失去輸入 IDNet 訊號！', 'IDNet input lost on Port A!');
        } else if (s.branchBShort && s.isolatorEnabled) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('CÁCH LY THÀNH CÔNG: 4090-9116 đã mở ngắt Port B (ngắn mạch), Port A vẫn hoạt động bình thường!', '隔離成功：4090-9116 已自動切斷短路的 Port B，Port A 維持正常運作！', 'ISOLATED: 4090-9116 disconnected shorted Port B while keeping Port A online!');
        } else if (s.branchBShort && !s.isolatorEnabled) {
          sysState = 'TROUBLE'; bannerClass = 'alarm'; idnetV = 0;
          bannerText = L('SẬP TOÀN TUYẾN: Chập nhánh B làm sập nguồn IDNet do chưa bật cách ly!', '全迴路癱瘓：未啟用隔離保護，Port B 短路導致整條 IDNet 斷訊！', 'LOOP COLLAPSE: Branch B short brought down the entire IDNet channel!');
        } else {
          bannerText = L('Port A <-> Port B thông suốt · Trở kháng tuyến < 10Ω.', 'Port A <-> Port B 雙向導通正常 · 線路阻抗 < 10Ω。', 'Port A <-> Port B closed and communicating · Line impedance < 10Ω.');
        }
        parts = [
          { name: L('Nhánh A (Port A)', 'A 分支 (Port A)', 'Branch A (Port A)'), detail: (s.idnetOn && (!s.branchBShort || s.isolatorEnabled)) ? L('Hoạt động bình thường', '正常運作中', 'Online & Polling') : L('Sập nguồn', '迴路癱瘓', 'Collapsed'), status: (s.idnetOn && (!s.branchBShort || s.isolatorEnabled)) ? 'OK' : 'OFF', cls: (s.idnetOn && (!s.branchBShort || s.isolatorEnabled)) ? 'ok' : 'off' },
          { name: '4090-9116 Isolator', detail: s.branchBShort ? L('Đang CÁCH LY Port B', '已隔離 Port B', 'Port B ISOLATED') : L('Đang thông mạch', '導通中', 'Closed / Thru'), status: s.branchBShort ? 'LIVE' : 'OK', cls: s.branchBShort ? 'live' : 'ok' },
          { name: L('Nhánh B (Port B)', 'B 分支 (Port B)', 'Branch B (Port B)'), detail: s.branchBShort ? L('NGẮN MẠCH (Đã cô lập)', '發生短路 (已隔離)', 'SHORTED (Isolated)') : L('Hoạt động bình thường', '正常運作中', 'Online & Polling'), status: s.branchBShort ? 'ALARM' : 'OK', cls: s.branchBShort ? 'alarm' : 'ok' }
        ];
        break;

      case 'horn_strobe':
        relayEnergized = !!(s.idnetOn && s.relayActive);
        loadActive = !!(relayEnergized && s.power24On && s.wireNoOn);
        if (loadActive) dcMa += 145;
        if (!s.power24On) { sysState = 'TROUBLE'; bannerClass = 'trouble'; bannerText = L('Mất nguồn EPS 24VDC (Line S/SS)!', '失去 EPS 24VDC 電源 (S/SS 線)！', 'EPS 24VDC power lost (Line S/SS)!'); }
        else if (loadActive) { sysState = 'ALARM'; bannerClass = 'alarm'; bannerText = L('ALARM: 4090-9002 đóng tiếp điểm NO (6-7) -> Còi hú & Đèn chớp 24VDC!', 'ALARM：4090-9002 閉合 NO (6-7) -> 24VDC 聲光警報器鳴響閃爍！', 'ALARM: 4090-9002 closed NO (6-7) -> 24VDC Horn/Strobes active!'); }
        else { bannerText = L('Chế độ chờ: Tiếp điểm 6-7 đang hở, còi đèn tắt.', '待機狀態：端子 6-7 開路，聲光警報器靜音。', 'Standby: Pins 6-7 (NO) open, horn/strobes silent.'); }
        parts = [
          { name: '4090-9002 (RM)', detail: relayEnergized ? L('Rơ-le ĐÓNG (6 -> 7 NO)', '繼電器閉合 (6 -> 7 NO)', 'Relay CLOSED (6 -> 7 NO)') : L('Rơ-le NHẢ (6 -> 5 NC)', '繼電器釋放 (6 -> 5 NC)', 'Relay IDLE (6 -> 5 NC)'), status: relayEnergized ? 'ALARM' : 'OK', cls: relayEnergized ? 'alarm' : 'ok' },
          { name: L('Còi đèn HRL / SSM24', '聲光警報器 HRL', 'Horn/Strobe HRL'), detail: loadActive ? L('Đang hú & chớp (145 mA)', '鳴響閃爍中 (145 mA)', 'Sounding & Flashing (145 mA)') : L('Tắt', '靜止', 'Silent'), status: loadActive ? 'ALARM' : 'OFF', cls: loadActive ? 'alarm' : 'off' }
        ];
        break;

      case 'mag_lock':
        relayEnergized = !!(s.idnetOn && s.relayActive);
        loadActive = !!(s.power24On && !relayEnergized);
        if (loadActive) dcMa += (s.doorMode === 'dual' ? 240 : 120);
        if (relayEnergized) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('FAIL-SAFE NHẢ CỬA: 4090-9002 mở chân 5 (NC) -> Ngắt 24V nhả khóa từ ER_D!', 'FAIL-SAFE 釋放門扣：4090-9002 斷開端子 5 (NC) -> 切斷 24V 打開逃生門！', 'FAIL-SAFE RELEASE: 4090-9002 opened Pin 5 (NC) -> De-energized ER_D door locks!');
        } else if (!s.power24On) {
          sysState = 'TROUBLE'; bannerClass = 'trouble';
          bannerText = L('Mất nguồn EPS Line R -> Khóa từ tự nhả an toàn!', '失去 EPS R線電源 -> 磁力門扣自動斷電釋放！', 'EPS R-Line lost -> Magnetic locks fail-safe released!');
        } else {
          bannerText = L(
            'Bình thường: Chân 6-5 (NC) đóng kín cấp 24VDC giữ ' + (s.doorMode === 'dual' ? '2 khóa từ.' : '1 khóa từ.'),
            '平時正常：端子 6-5 (NC) 導通供電 24VDC 吸住' + (s.doorMode === 'dual' ? '雙門磁力門扣。' : '單門磁力門扣。'),
            'Normal standby: Pins 6-5 (NC) supply 24VDC holding ' + (s.doorMode === 'dual' ? 'dual magnetic locks.' : 'single magnetic lock.')
          );
        }
        parts = [
          { name: '4090-9002 (RM)', detail: relayEnergized ? L('MỞ tiếp điểm 6-5 (NC)', '斷開 6-5 (NC)', 'OPENED 6-5 (NC)') : L('ĐÓNG tiếp điểm 6-5 (NC)', '導通 6-5 (NC)', 'CLOSED 6-5 (NC)'), status: relayEnergized ? 'ALARM' : 'LIVE', cls: relayEnergized ? 'alarm' : 'live' },
          { name: L('Khóa từ ER_D', '磁力門扣 ER_D', 'Mag-Lock ER_D'), detail: loadActive ? L('Đang HÚT GIỮ CỬA', '通電吸合鎖門中', 'ENERGIZED (Locked)') : L('ĐÃ NHẢ CỬA THOÁT HIỂM', '已斷電釋放逃生門', 'RELEASED (Unlocked)'), status: loadActive ? 'LIVE' : 'OK', cls: loadActive ? 'live' : 'ok' }
        ];
        break;

      case 'elevator':
        relayEnergized = !!(s.idnetOn && s.relayActive);
        loadActive = relayEnergized;
        if (relayEnergized) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('THU HỒI THANG MÁY: Tiếp điểm khô 6-7 đóng -> Cabin chạy về tầng 1 & mở cửa!', '電梯緊急迫降：6-7 乾接點閉合 -> 車廂迫降至 1F 避難層並開門！', 'ELEVATOR RECALL: Dry contact 6-7 closed -> Car homing to 1F refuge floor!');
        } else {
          bannerText = L('Thang máy phục vụ bình thường · Tiếp điểm khô 6-7 hở.', '電梯正常載客運行 · 6-7 乾接點開路。', 'Elevator in normal service · Dry contact 6-7 open.');
        }
        parts = [
          { name: '4090-9002 (RM)', detail: relayEnergized ? L('ĐÓNG khô 6-7 (NO)', '6-7 (NO) 乾接點閉合', 'Dry 6-7 (NO) CLOSED') : L('Hở 6-7', '6-7 開路', 'Open 6-7'), status: relayEnergized ? 'ALARM' : 'OK', cls: relayEnergized ? 'alarm' : 'ok' },
          { name: L('Tủ Thang máy 電梯', '電梯控制盤', 'Elevator Controller'), detail: relayEnergized ? L('Đang chạy thu hồi về 1F', '迫降至 1F 避難層', 'Recalling to 1F') : L('Phục vụ bình thường', '正常運行', 'Normal Service'), status: relayEnergized ? 'ALARM' : 'OK', cls: relayEnergized ? 'alarm' : 'ok' }
        ];
        break;

      case 'water_tank':
        if (s.eolFault === 'open') { sysState = 'TROUBLE'; bannerClass = 'trouble'; bannerText = L('TROUBLE: Hở mạch giám sát 6.8kΩ tại phao bể nước!', 'TROUBLE：水池浮球開關 6.8kΩ 監視迴路斷線！', 'TROUBLE: 6.8kΩ open-circuit fault on tank float loop!'); }
        else if (s.tankLow) { sysState = 'SUPERVISORY'; bannerClass = 'supervisory'; bannerText = L('CẢNH BÁO CẠN BỂ NƯỚC PCCC: Phao đóng tiếp điểm về 4090-9001!', '消防水池減水警報：低水位浮球閉合回報 4090-9001！', 'LOW WATER SUPERVISORY: Tank float closed into 4090-9001!'); }
        else { bannerText = L('Bể nước PCCC đầy · Giám sát 6.8kΩ bình thường.', '消防水池滿水正常 · 6.8kΩ 迴路監視穩定。', 'Fire water tank full · 6.8kΩ supervision normal.'); }
        parts = [
          { name: '4090-9001 (IM)', detail: s.tankLow ? L('Phao cạn ĐÓNG', '低水位接點閉合', 'Low Float CLOSED') : 'EOL 6.8kΩ OK', status: s.tankLow ? 'ALARM' : 'OK', cls: s.tankLow ? 'alarm' : 'ok' },
          { name: L('Bể nước PCCC', '消防水池', 'Fire Water Tank'), detail: s.tankLow ? L('Mức nước THẤP', '水位過低', 'LOW Water Level') : L('Mức nước ĐẦY', '滿水正常', 'Tank FULL'), status: s.tankLow ? 'ALARM' : 'OK', cls: s.tankLow ? 'alarm' : 'ok' }
        ];
        break;

      case 'sprinkler':
        relayEnergized = !!s.buzzerRelay;
        loadActive = !!(relayEnergized && s.power24On);
        if (loadActive) dcMa += 15;
        if (s.flowActive) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('WATERFLOW ALARM: Công tắc áp lực PS10-1A tác động qua 4090-9118 (1-2)!', 'WATERFLOW ALARM：流水壓力開關 PS10-1A 觸發 4090-9118 (1-2)！', 'WATERFLOW ALARM: PS10-1A pressure switch tripped 4090-9118 (1-2)!');
        } else if (s.valveTamper) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('TAMPER: Van chặn OS&Y đang bị đóng (4090-9001)!', 'TAMPER：制水閥 OS&Y 被關閉異常 (4090-9001)！', 'TAMPER: OS&Y control valve closed (4090-9001 supervisory)!');
        } else {
          bannerText = L('Cụm van Sprinkler bình thường · 2 mạch 6.8kΩ ổn định.', '自動撒水流水檢知組正常 · 兩組 6.8kΩ 監視穩定。', 'Sprinkler alarm valve trim normal · Dual 6.8kΩ loops OK.');
        }
        parts = [
          { name: '4090-9118 (IO)', detail: s.flowActive ? 'PS10-1A ALARM' : '6.8kΩ OK', status: s.flowActive ? 'ALARM' : 'OK', cls: s.flowActive ? 'alarm' : 'ok' },
          { name: '4090-9001 (IM)', detail: s.valveTamper ? L('Van đóng (Tamper)', '制水閥關閉異常', 'Valve Closed (Tamper)') : L('Van mở (6.8kΩ OK)', '制水閥全開 (6.8kΩ OK)', 'Valve Open (6.8kΩ OK)'), status: s.valveTamper ? 'LIVE' : 'OK', cls: s.valveTamper ? 'live' : 'ok' },
          { name: L('Còi MS_SR (6-7)', '現場蜂鳴器 MS_SR', 'Local Buzzer MS_SR'), detail: loadActive ? L('Đang hú tại tầng', '現場鳴響中', 'Sounding locally') : L('Tắt', '靜音', 'Silent'), status: loadActive ? 'ALARM' : 'OFF', cls: loadActive ? 'alarm' : 'off' }
        ];
        break;

      case 'fire_pump':
        relayEnergized = !!s.pumpStartCmd;
        loadActive = !!s.pumpRunning;
        if (s.lowWater || s.overload || s.powerFail) {
          sysState = 'TROUBLE'; bannerClass = 'trouble';
          bannerText = L('LỖI TỦ BƠM PCCC: ', '消防泵浦異常：', 'FIRE PUMP FAULT: ') +
            [s.lowWater && L('Cạn nước', '缺水', 'Low Water'), s.overload && L('Quá tải', '過載', 'Overload'), s.powerFail && L('Mất nguồn', '電源故障', 'Power Fail')].filter(Boolean).join(', ');
        } else if (s.pumpStartCmd || s.pumpRunning) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('BƠM PCCC ĐANG CHẠY: IO#1 (6-7) kích bơm & (1-2) xác nhận dòng!', '消防泵浦運轉中：IO#1 (6-7) 啟動輸出 & (1-2) 運轉確認！', 'FIRE PUMP RUNNING: IO#1 (6-7) start active & (1-2) run confirmed!');
        } else {
          bannerText = L('Tủ bơm ở chế độ Auto Standby · 4 trở 6.8kΩ bình thường.', '消防泵浦自動待機中 · 4 組 6.8kΩ 監視正常。', 'Fire pump in Auto Standby · All 4 × 6.8kΩ loops normal.');
        }
        parts = [
          { name: 'IO #1 (Start/Run)', detail: s.pumpRunning ? L('Đang chạy', '運轉中', 'Running') : (s.pumpStartCmd ? L('Đã xuất lệnh', '已送啟動命令', 'Start Sent') : L('Chờ', '待機', 'Standby')), status: s.pumpRunning ? 'ALARM' : 'OK', cls: s.pumpRunning ? 'alarm' : 'ok' },
          { name: 'IO #2 (Stop/Low)', detail: s.lowWater ? L('CẠN NƯỚC', '缺水警報', 'LOW WATER') : (s.pumpStopCmd ? L('Lệnh DỪNG', '停止指令', 'STOP Sent') : 'OK'), status: s.lowWater ? 'ALARM' : 'OK', cls: s.lowWater ? 'alarm' : 'ok' },
          { name: 'IM #1 & #2', detail: (s.overload || s.powerFail) ? L('CẢNH BÁO LỖI', '過載/電源異常', 'FAULT ACTIVE') : '6.8kΩ OK', status: (s.overload || s.powerFail) ? 'ALARM' : 'OK', cls: (s.overload || s.powerFail) ? 'alarm' : 'ok' }
        ];
        break;

      case 'pump_room': {
        // Lesson 10 · 4. SO DO DAU DAY PHONG BOM.dwg. Dry contacts only; the pump panel powers its own controls.
        var pg = s.pumpMissing || {};
        var pBus = !!idnetV && !pg.bus;
        var latchedFire = !!(s.panelLatched || s.fireInput) && pBus;
        var startClosed = latchedFire && !pg.start;
        var stopClosed = pBus && !!s.stopCmd && !pg.stop;
        var auto = (s.panelMode || 'auto') === 'auto';
        var panelPower = !s.powerFail;
        var accepted = startClosed && auto && panelPower;
        var running = accepted && !stopClosed && !s.overload;
        var fault = s.lineFault || 'none';
        function point(id, closed, wireGap, eolGap) {
          var cut = wireGap || fault === 'cut:' + id;
          var eolMissing = eolGap || fault === 'eol:' + id;
          var open = !pBus ? false : cut || (!closed && eolMissing);
          var reported = pBus && !cut && closed;
          return { closed: closed, reported: reported, open: open, ohms: !pBus ? '—' : cut ? 'OPEN' : closed ? '≈ 0 Ω' : eolMissing ? 'OPEN' : '6.8 kΩ',
            current: pBus && !cut && (closed || !eolMissing), eolCurrent: pBus && !cut && !closed && !eolMissing };
        }
        var pts = { run: point('run', running, pg.run, pg.eolRun), low: point('low', !!s.lowWater, pg.low, pg.eolLow),
          ovl: point('ovl', !!s.overload, pg.ovl, pg.eolOvl), pwr: point('pwr', !!s.powerFail, pg.pwr, pg.eolPwr) };
        var openFault = pBus && ['run', 'low', 'ovl', 'pwr'].some(function (k) { return pts[k].open; });
        var supervisory = pBus && (pts.low.reported || pts.ovl.reported || pts.pwr.reported);
        pumpRoom = { eolRemoved: /^eol:/.test(fault) ? fault.slice(4) : '', latched: !!(s.panelLatched || s.fireInput), startClosed: startClosed, stopClosed: stopClosed, auto: auto, accepted: accepted,
          running: running, panelPower: panelPower, points: pts, openFault: openFault, supervisory: supervisory,
          branches: { bus: pBus, start: startClosed, stop: stopClosed,
            run: pts.run.current, low: pts.low.current, ovl: pts.ovl.current, pwr: pts.pwr.current,
            eolRun: pts.run.eolCurrent, eolLow: pts.low.eolCurrent, eolOvl: pts.ovl.eolCurrent, eolPwr: pts.pwr.eolCurrent } };
        relayEnergized = startClosed || stopClosed; loadActive = running;
        dcV = 0;
        eolText = 'RUN ' + pts.run.ohms + ' · LOW ' + pts.low.ohms + ' · OVL ' + pts.ovl.ohms + ' · PWR ' + pts.pwr.ohms;
        var faultNames = [pts.low.reported && L('Cạn nước', '缺水', 'Low water'), pts.ovl.reported && L('Quá tải', '過載', 'Overload'),
          pts.pwr.reported && L('Mất nguồn tủ bơm', '電源故障', 'Power failure')].filter(Boolean).join(', ');
        if (!pBus) {
          sysState = 'TROUBLE'; bannerText = L('Mất vòng IDNet: FACP không thấy 4 module phòng bơm.', 'IDNet 迴路中斷：總機無法通訊泵浦室 4 顆模組。', 'IDNet loop lost: the FACP cannot see the four pump-room modules.');
        } else if (latchedFire) {
          sysState = 'ALARM';
          bannerText = (running ? L('BÁO CHÁY · IO#1 6–7 đóng vào 泵浦啟動 · Bơm đang chạy (IO#1 1–2 ≈ 0 Ω).', '火警 · IO#1 6–7 閉合泵浦啟動 · 泵浦運轉中 (IO#1 1–2 ≈ 0 Ω)。', 'FIRE · IO#1 6–7 closed into PUMP START · pump running (IO#1 1–2 ≈ 0 Ω).')
            : !startClosed ? L('BÁO CHÁY · Chưa có lệnh chạy: kiểm tra dây IO#1 6–7.', '火警 · 啟動指令未送達：檢查 IO#1 6–7。', 'FIRE · start not delivered: check IO#1 6–7.')
            : !auto ? L('BÁO CHÁY · Đã gửi lệnh chạy nhưng tủ bơm không ở Auto.', '火警 · 已送啟動指令，但泵浦盤不在 Auto。', 'FIRE · start sent but the pump panel is not in Auto.')
            : !panelPower ? L('BÁO CHÁY · Đã gửi lệnh chạy nhưng tủ bơm mất nguồn.', '火警 · 已送啟動指令，但泵浦盤無電源。', 'FIRE · start sent but the pump panel has no power.')
            : stopClosed ? L('BÁO CHÁY · Lệnh dừng IO#2 6–7 đang đóng, bơm dừng.', '火警 · IO#2 6–7 停止指令閉合，泵浦停止。', 'FIRE · stop IO#2 6–7 closed, pump stopped.')
            : L('BÁO CHÁY · Đã gửi lệnh chạy, bơm không chạy: kiểm tra quá tải.', '火警 · 已送啟動指令，泵浦未運轉：檢查過載。', 'FIRE · start sent, pump not running: check overload.'))
            + (faultNames ? ' · ' + faultNames : '') + (openFault ? L(' · Có mạch giám sát hở', ' · 監視迴路斷線', ' · open supervised circuit') : '');
        } else if (openFault) {
          sysState = 'TROUBLE'; bannerText = L('SỰ CỐ: mạch giám sát tủ bơm đọc OPEN (đứt dây hoặc thiếu EOL 6,8 kΩ).', '異常：泵浦監視迴路 OPEN (斷線或缺 6.8 kΩ 終端電阻)。', 'TROUBLE: a pump supervision circuit reads OPEN (cut wire or missing 6.8 kΩ EOL).');
        } else if (supervisory) {
          sysState = 'SUPERVISORY'; bannerText = L('GIÁM SÁT TỦ BƠM: ', '泵浦監視：', 'PUMP SUPERVISORY: ') + faultNames;
        } else if (running) {
          sysState = 'NORMAL'; bannerText = L('Bơm đang chạy (chạy tay tại tủ) · IO#1 1–2 báo về FACP.', '泵浦運轉中 (現場操作) · IO#1 1–2 回報總機。', 'Pump running (local start) · IO#1 1–2 reports to the FACP.');
        } else {
          bannerText = L('Chờ · 4 mạch giám sát đọc 6,8 kΩ · Tủ bơm ở ', '待機 · 4 組監視迴路 6.8 kΩ · 泵浦盤 ', 'Standby · four supervised circuits read 6.8 kΩ · pump panel in ') + (s.panelMode || 'auto').toUpperCase();
          if (stopClosed) bannerText += L(' · Lệnh dừng đang đóng', ' · 停止指令閉合', ' · stop contact closed');
        }
        bannerClass = sysState.toLowerCase();
        function row(name, detail, on, bad) { return { name: name, detail: detail, status: bad ? 'OPEN' : on ? 'ON' : 'OFF', cls: bad ? 'trouble' : on ? 'live' : 'off' }; }
        parts = [
          row('IO#1 6–7 · 泵浦啟動', startClosed ? L('Đóng', '閉合', 'Closed') : L('Mở', '開路', 'Open'), startClosed),
          row('IO#1 1–2 · 運轉監視', pts.run.ohms, pts.run.reported, pts.run.open),
          row('IO#2 6–7 · 泵浦停止', stopClosed ? L('Đóng', '閉合', 'Closed') : L('Mở', '開路', 'Open'), stopClosed),
          row('IO#2 1–2 · 缺水監視', pts.low.ohms, pts.low.reported, pts.low.open),
          row('IM#1 3–4 · 過載監視', pts.ovl.ohms, pts.ovl.reported, pts.ovl.open),
          row('IM#2 3–4 · 電源故障', pts.pwr.ohms, pts.pwr.reported, pts.pwr.open),
          row(L('Tủ bơm', '泵浦盤', 'Pump panel'), (s.panelMode || 'auto').toUpperCase() + ' · ' + (running ? 'RUN' : 'STOP'), running)
        ];
        break;
      }
      case 'fan_panel': {
        // Lesson 13 · 7. FAN.dwg. Dry start contact IO 6–7, run contact on IO 1/2, fault contact on IM 3/4,
        // 6.8 kΩ EOLs inside each panel. One fire input closes both IOs; the fans stop when the fire input clears (CAU_HOI_BAI_13 câu 14).
        var fgap = s.fanMissing || {};
        var fbus = !!idnetV && !fgap.bus;
        var fLatched = !!s.fireInput;
        var fCommand = fLatched && fbus;
        var fault = s.fanFault || 'none';
        var troubles = [];
        var units = [1, 2].map(function (k) {
          var mode = s['hoa' + k] || 'auto';
          var startClosed = fCommand && !fgap['start' + k];
          var tripped = fault === 'trip' + k;
          var noRun = fault === 'norun' + k;
          var runLineOpen = !!fgap['run' + k] || (fault === 'open1' && k === 1);
          var faultLineOpen = !!fgap['fault' + k] || (fault === 'open2' && k === 2);
          var wanted = mode === 'hand' || (mode === 'auto' && startClosed);
          var running = wanted && !tripped && !noRun;
          var runReported = fbus && running && !runLineOpen;
          var runOpen = fbus && (runLineOpen || (!running && !!fgap['eolRun' + k]));
          var faultReported = fbus && tripped && !faultLineOpen;
          var faultOpen = fbus && (faultLineOpen || (!tripped && !!fgap['eolFault' + k]));
          var noFeedback = fCommand && !runReported && !runOpen;
          var name = k === 1 ? L('Quạt hút khói', '排煙機', 'Exhaust fan') : L('Quạt cấp khí bù', '補風機', 'Make-up air fan');
          if (runOpen) troubles.push(name + ' · ' + L('hở mạch IO 1/2', 'IO 1/2 斷線', 'IO 1/2 open circuit'));
          if (faultOpen) troubles.push(name + ' · ' + L('hở mạch IM 3/4', 'IM 3/4 斷線', 'IM 3/4 open circuit'));
          if (faultReported) troubles.push(name + ' · ' + L('rơ-le nhiệt nhảy', '積熱電驛跳脫', 'overload trip'));
          if (noFeedback) troubles.push(name + ' · ' + L('không có phản hồi chạy', '無運轉回報', 'no run feedback'));
          return { id: 'FAN' + k, mode: mode, startClosed: startClosed, running: running, tripped: tripped, noRun: noRun,
            runReported: runReported, faultReported: faultReported, runOpen: runOpen, faultOpen: faultOpen, noFeedback: noFeedback,
            runOhms: !fbus || runOpen ? 'OPEN' : runReported ? '≈ 0 Ω' : '6.8 kΩ',
            faultOhms: !fbus || faultOpen ? 'OPEN' : faultReported ? '≈ 0 Ω' : '6.8 kΩ' };
        });
        var fBranches = { bus: fbus };
        units.forEach(function (u, i) {
          var k = i + 1;
          fBranches['start' + k] = u.startClosed;
          fBranches['run' + k] = fbus && !u.runOpen;
          fBranches['eolRun' + k] = fbus && !u.runOpen && !u.running;
          fBranches['fault' + k] = fbus && !u.faultOpen;
          fBranches['eolFault' + k] = fbus && !u.faultOpen && !u.tripped;
        });
        fans = { latched: fLatched, command: fCommand, units: units, troubles: troubles, branches: fBranches };
        dcV = 0; dcMa = 0;
        loadActive = units.some(function (u) { return u.running; }); relayEnergized = fCommand;
        eolText = units.map(function (u, i) { return 'IO' + (i + 1) + ' ' + u.runOhms + ' · IM' + (i + 1) + ' ' + u.faultOhms; }).join(' | ');
        sysState = !fbus ? 'TROUBLE' : fLatched ? 'ALARM' : troubles.length ? 'TROUBLE' : 'NORMAL';
        bannerClass = sysState.toLowerCase();
        bannerText = !fbus ? L('Mất vòng IDNet tới các module quạt.', '風機模組 IDNet 迴路中斷。', 'IDNet loop to the fan modules is lost.')
          : fLatched ? L('Có tín hiệu cháy · IO1, IO2 đóng 6–7, chạy quạt.', '火警訊號 · IO1、IO2 閉合 6–7，啟動風機。', 'Fire input · IO1 and IO2 close 6–7 to start the fans.')
            + (troubles.length ? ' ⚠ ' + troubles.join(' · ') : '')
          : troubles.length ? L('Sự cố: ', '故障：', 'Trouble: ') + troubles.join(' · ')
          : units.some(function (u) { return u.running; }) ? L('Chờ · Có quạt đang chạy ở chế độ Tay.', '待機 · 有風機以手動運轉。', 'Standby · a fan runs in Hand.')
          : L('Chờ · Hai quạt dừng, các mạch giám sát 6,8 kΩ bình thường.', '待機 · 兩台風機停止，6.8 kΩ 監視正常。', 'Standby · both fans stopped, 6.8 kΩ supervision normal.');
        var modeText = { auto: L('Tự động', '自動', 'Auto'), off: L('Tắt', '停止', 'Off'), hand: L('Tay', '手動', 'Hand') };
        parts = [];
        units.forEach(function (u, i) {
          var k = i + 1, name = k === 1 ? L('Quạt hút khói 排煙機', '排煙機', 'Exhaust fan 排煙機') : L('Quạt cấp khí bù 補風機', '補風機', 'Make-up fan 補風機');
          parts.push({ name: name, detail: modeText[u.mode] + ' · ' + (u.tripped ? 'TRIP' : u.running ? 'RUN' : 'STOP'),
            status: u.tripped ? 'TROUBLE' : u.running ? 'ON' : 'OFF', cls: u.tripped ? 'trouble' : u.running ? 'live' : 'off' });
          parts.push({ name: 'IO' + k + ' 6–7 · 1/2', detail: (u.startClosed ? '6–7 ✓' : '6–7 ✗') + ' · ' + u.runOhms,
            status: u.runOpen || u.noFeedback ? 'TROUBLE' : u.runReported ? 'ON' : 'OK', cls: u.runOpen || u.noFeedback ? 'trouble' : u.runReported ? 'live' : 'ok' });
          parts.push({ name: 'IM' + k + ' 3/4 · 故障', detail: u.faultOhms,
            status: u.faultOpen || u.faultReported ? 'TROUBLE' : 'OK', cls: u.faultOpen || u.faultReported ? 'trouble' : 'ok' });
        });
        break;
      }
      case 'alarm_valve': {
        // Bài 9: AlarmValveScene.evaluate (js/engine/alarm-valve-scene.js)
        var avr = root.FAWired.AlarmValveScene.evaluate(lesson, s, idnetV, dcV);
        alarmValve = avr.state; sysState = avr.sysState; bannerClass = avr.bannerClass; bannerText = avr.bannerText;
        parts = avr.parts; eolText = avr.eolText; loadActive = avr.loadActive; relayEnergized = avr.relayEnergized; dcMa = avr.dcMa; avMaths = avr.maths;
        break;
      }

      case 'dual_dampers': {
        var gap = s.damperMissing || {}, single = !!lesson.single;
        var bus = !!idnetV && !gap.bus;
        var manual = bus && !gap.manual && !!s.manualPress;
        var latched = !!(s.panelLatched || s.fireInput || manual);
        var command = latched && bus;
        var supply = !!dcV && !gap.supply;
        var drive = supply && !gap.feed && !gap.common && !(command ? gap.open : gap.close);
        var downstream = drive && !gap.linkCOM && !(command ? gap.linkOPEN : gap.linkCLOSE);
        var indication = !single && command && downstream && !gap.indicator;
        var inlet = !single && !!s.inletOpen && !s.inletJam, exhaust = !!s.exhaustOpen && !s.exhaustJam;
        var reported = bus && !gap.feedback && (single ? exhaust : inlet || (exhaust && !gap.fbLink));
        var imReported = bus && !gap.manual && (manual || indication);
        dampers = { latched: latched, manual: manual, command: command, inlet: inlet, exhaust: exhaust,
          inletTarget: single || s.inletJam ? false : drive ? command : inlet,
          exhaustTarget: s.exhaustJam ? false : downstream ? command : exhaust,
          reported: reported, imReported: imReported, indication: indication,
          valveOhms: gap.feedback ? 'OPEN' : reported ? '≈ 0 Ω' : gap.eolValve ? 'OPEN' : '6.8 kΩ',
          stationOhms: gap.manual ? 'OPEN' : imReported ? '≈ 0 Ω' : gap.eolPush ? 'OPEN' : '6.8 kΩ',
          branches: { bus: bus, supply: supply, feed: supply, common: drive, close: drive && !command, open: drive && command,
            linkCLOSE: downstream && !command, linkOPEN: downstream && command, linkCOM: downstream, indicator: indication,
            park: downstream && !command, feedback: reported, fbLink: exhaust && !gap.fbLink, manual: imReported,
            eolValve: bus && !gap.feedback && !gap.eolValve && !reported, eolPush: bus && !gap.manual && !gap.eolPush && !imReported } };
        loadActive = drive && command; relayEnergized = command;
        eolText = 'IO ' + dampers.valveOhms + ' · IM ' + dampers.stationOhms;
        sysState = !bus || !supply ? 'TROUBLE' : latched ? 'ALARM' : 'NORMAL';
        bannerClass = sysState.toLowerCase();
        bannerText = !bus || !supply ? L('Kiểm tra IDNet và nguồn EPS 24 VDC.', '檢查 IDNet 與 EPS 24 VDC。', 'Check IDNet and the 24 VDC EPS.')
          : !latched ? L('Chờ · IO cấp lệnh Đóng.', '待機 · IO 關閉命令。', 'Standby · IO selects CLOSE.')
          : reported ? (single ? L('FACP giữ lệnh Mở · IO đã nhận tiếp điểm 移報.', '總機保持開啟命令 · IO 已收到移報。', 'Open command latched · end switch received.')
            : L('FACP giữ lệnh Mở · IO đã nhận phản hồi chung.', '總機保持開啟命令 · IO 已收到共用回報。', 'Open command latched · shared feedback received.'))
          : L('FACP giữ lệnh Mở · IO đang chờ tín hiệu hết hành trình.', '保持開啟命令 · 等待閘門到位。', 'Open command latched · waiting for an end switch.');
        var on = L('Có', '有', 'On'), off = L('Chưa', '未動作', 'Off');
        parts = [
          ['4100ES → IO', '6–' + (command ? lesson.openPin : lesson.closePin), command],
          single ? null : [L('Van lấy gió', '進風閘門', 'Inlet'), inlet ? 'OPEN' : 'CLOSE', inlet],
          [L('Van hút khói', '排煙閘門', 'Exhaust'), exhaust ? 'OPEN' : 'CLOSE', exhaust],
          ['IO 1–2 · 移報', reported ? on : off, reported],
          ['IM 3–4 · PUSH', imReported ? on : off, imReported]
        ].filter(Boolean).map(function (p) { return { name: p[0], detail: p[1], status: p[2] ? 'ON' : 'OFF', cls: p[2] ? 'live' : 'off' }; });
        break;
      }
      case 'smoke_damper':
        relayEnergized = !!(s.relayActive || s.manualOpen);
        loadActive = !!(s.power24On && relayEnergized);
        if (s.power24On) dcMa += loadActive ? 180 : 35;
        if (loadActive) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('VAN HÚT KHÓI ĐÃ MỞ: Cấp 24V vào chân 開 (Open) · Tiếp điểm 移報 báo về 4090-9118!', '排煙閘門已開啟：24V 送入「開」端 · 移報接點回報 4090-9118！', 'SMOKE DAMPER OPEN: 24V applied to Open (開) · Blade feedback reported to 4090-9118!');
        } else {
          bannerText = L('Van gió đóng kín (Chân 6-5 NC cấp vào 關) · Giám sát 6.8kΩ bình thường.', '排煙閘門保持關閉 (6-5 NC 供電至「關」) · 6.8kΩ 監視正常。', 'Damper closed (Pins 6-5 NC energizing Close 關) · 6.8kΩ loop normal.');
        }
        parts = [
          { name: '4090-9118 (IO)', detail: loadActive ? L('Mở chân 7 (NO) -> 開', '7 (NO) 送電 -> 開', 'Pin 7 (NO) -> Open 開') : L('Đóng chân 5 (NC) -> 關', '5 (NC) 送電 -> 關', 'Pin 5 (NC) -> Close 關'), status: loadActive ? 'ALARM' : 'OK', cls: loadActive ? 'alarm' : 'ok' },
          { name: L('Trở cuối tuyến', '終端電阻', 'EOL Supervision'), detail: eolText, status: eolText.indexOf('3.4') >= 0 ? 'ALARM' : 'OK', cls: eolText.indexOf('3.4') >= 0 ? 'alarm' : 'ok' }
        ];
        break;

      case 'exhaust_fan':
        relayEnergized = !!(s.damperOpen && s.delayDone && s.fanStartCmd && !s.fanFault);
        loadActive = relayEnergized;
        if (s.fanFault) { sysState = 'TROUBLE'; bannerClass = 'trouble'; bannerText = L('LỖI QUẠT HÚT KHÓI: 4090-9001 (IM 3-4) báo sự cố tủ MCC!', '排煙風機故障：4090-9001 (IM 3-4) 回報風機盤過載/故障！', 'EXHAUST FAN FAULT: 4090-9001 (IM 3-4) reports MCC trip!'); }
        else if (s.fanStartCmd && (!s.damperOpen || !s.delayDone)) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('CHỜ KHÓA LIÊN ĐỘNG: Phải mở Van gió và đợi hết trễ 5–10 giây trước khi chạy quạt!', '連動互鎖等待中：須先開啟排煙閘門並完成 5~10 秒延時才可啟動風機！', 'INTERLOCK HOLD: Open smoke damper and complete 5–10s delay before fan start!');
        } else if (loadActive) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('QUẠT HÚT KHÓI ĐANG CHẠY: Van đã mở + Trễ 5-10s hoàn tất -> 4090-9118 (6-7) đóng!', '排煙風機運轉中：閘門已開 + 5~10秒延時完成 -> 4090-9118 (6-7) 啟動！', 'SMOKE EXHAUST FAN RUNNING: Damper open + 5–10s timer elapsed -> 4090-9118 (6-7) active!');
        } else {
          bannerText = L('Hệ thống hút khói ở trạng thái chờ.', '防排煙系統處於平時待機狀態。', 'Smoke extraction system in normal standby.');
        }
        parts = [
          { name: L('Van hút khói + Timer', '排煙閘門 + 延時器', 'Damper + 5-10s Timer'), detail: (s.damperOpen && s.delayDone) ? L('Sẵn sàng (Đã trễ 5-10s)', '就緒 (已完成 5-10s 延時)', 'Ready (Timer elapsed)') : L('Chưa đủ ĐK', '條件未滿足', 'Waiting interlock'), status: (s.damperOpen && s.delayDone) ? 'LIVE' : 'OFF', cls: (s.damperOpen && s.delayDone) ? 'live' : 'off' },
          { name: L('Quạt 排煙機 (IO/IM)', '排煙風機 (IO/IM)', 'Exhaust Fan (IO/IM)'), detail: s.fanFault ? 'FAULT (IM 3-4)' : (loadActive ? 'RUNNING' : 'STOPPED'), status: s.fanFault ? 'ALARM' : (loadActive ? 'ALARM' : 'OK'), cls: s.fanFault ? 'alarm' : (loadActive ? 'alarm' : 'ok') }
        ];
        break;

      case 'fire_shutter': {
        var missing = s.shutterMissing || {};
        eolText = '10 / 6.8 / 3.3 kΩ';
        var online = s.idnetOn !== false && !missing.idnet;
        idnetMa = online ? 0.8 * 2 : 0;
        var zoneReady = online && s.power24On !== false && !missing.power && !missing.zone;
        var detectorAlarm = zoneReady && !!s.localDetectorAlarm;
        var fireCommand = online && !!(detectorAlarm || s.shutterDescendCmd) && !missing.command;
        var atLimit = !!s.shutterClosedPos;
        var descending = fireCommand && !missing.motor && !atLimit;
        loadActive = atLimit && online && !missing.feedback;
        shutterState = {
          detectorAlarm: detectorAlarm, descending: descending, atLimit: atLimit,
          branches: { idnet: online, power: s.power24On !== false && !missing.power,
            command: fireCommand, motor: descending, feedback: loadActive, zone: detectorAlarm }
        };
        var fault = !zoneReady || missing.command || missing.motor || missing.feedback;
        sysState = detectorAlarm || fireCommand ? 'ALARM' : fault ? 'TROUBLE' : 'NORMAL';
        bannerClass = sysState.toLowerCase();
        if (loadActive) {
          bannerText = L('Cửa đã hạ hết. Công tắc 13–14 đóng và báo vị trí về IO 1–2.', '捲門已到位。定位開關 13–14 閉合並回報 IO 1–2。', 'Shutter closed. Limit contact 13–14 reports to IO 1–2.');
        } else if (atLimit) {
          bannerText = L('Công tắc hành trình đã tác động. Kiểm tra dây giám sát về IO 1–2.', '定位開關已動作，請檢查通往 IO 1–2 的監視配線。', 'Limit switch actuated. Check the monitoring wires to IO 1–2.');
        } else if (descending) {
          bannerText = L('Tủ cửa nhận lệnh hạ. Đang chờ tín hiệu vị trí từ IO 1–2.', '捲門正在下降，等待 IO 1–2 定位回報。', 'Shutter descending. Waiting for IO 1–2 limit feedback.');
        } else if (fault) {
          bannerText = L('Kiểm tra IDNet, nguồn, lệnh hạ, công tắc hành trình và đầu báo.', '檢查 IDNet、電源、下降命令、定位開關與探測器。', 'Check IDNet, power, descent, the limit switch and the detectors.');
        } else {
          bannerText = L('Tủ cửa sẵn sàng. Ba mạch 10 kΩ, 6,8 kΩ và 3,3 kΩ được giám sát.', '控制盤就緒。10、6.8、3.3 kΩ 迴路受監視。', 'Panel ready. The 10, 6.8 and 3.3 kΩ circuits are supervised.');
        }
        parts = [
          { name: '4090-9101 MM', detail: '7–8 · 3.3 kΩ', status: detectorAlarm ? 'ALARM' : zoneReady ? 'OK' : 'TROUBLE', cls: detectorAlarm ? 'alarm' : zoneReady ? 'ok' : 'trouble' },
          { name: '4090-9118 IO', detail: '6–7 → L+/L−', status: fireCommand ? 'ACTIVE' : missing.command || !online ? 'TROUBLE' : 'OK', cls: fireCommand ? 'live' : missing.command || !online ? 'trouble' : 'ok' },
          { name: 'Schneider XCKD2118N12', detail: '13–14 NO · IO 1–2 · 6.8 kΩ', status: loadActive ? 'CLOSED' : missing.feedback || !online ? 'TROUBLE' : 'OPEN', cls: loadActive ? 'live' : missing.feedback || !online ? 'trouble' : 'ok' }
        ];
        break;
      }

      case 'multi_shutter': {
        var gaps = s.towerMissing || {};
        var network = s.idnetOn && (!gaps.LA || !gaps.LB);
        var supply = s.power24On && !gaps.supply;
        var alarmCommand = network && s.relayActive;
        var feed = supply && !alarmCommand && !gaps.feed;
        var branches = { LA: s.idnetOn && !gaps.LA, LB: s.idnetOn && !gaps.LB, supply: supply, feed: feed, extension: feed && !gaps.extension };
        var doors = [1, 2].map(function (i) {
          var coil = i === 1 ? feed : branches.extension;
          var closed = !!s['closed' + i];
          var command = !coil && !gaps['contact' + i];
          branches['contact' + i] = command;
          var drive = command && !gaps['motor' + i];
          branches['input' + i] = !command && !gaps['input' + i];
          branches['motor' + i] = drive && !closed;
          branches['limit' + i] = closed && !gaps['limit' + i];
          return { coil: coil, closed: closed, moving: drive && !closed, command: command };
        });
        branches.feedback = network && doors[0].closed && !gaps.feedback;
        tower = { doors: doors, branches: branches, reported: branches.feedback, alarmCommand: alarmCommand };
        idnetV = network ? 35 : 0;
        idnetMa = network ? 0.8 : 0;
        dcMa = doors.filter(function (d) { return d.coil; }).length * 36.9;
        eolText = '2 × (10 / 6.8 kΩ)';
        relayEnergized = doors.some(function (d) { return d.coil; });
        loadActive = doors.some(function (d) { return d.moving; });
        sysState = !network || !supply ? 'TROUBLE' : alarmCommand ? 'ALARM' : 'NORMAL';
        bannerClass = sysState.toLowerCase();
        bannerText = !network ? L('IO mất liên lạc IDNet.', 'IO 與 IDNet 通訊中斷。', 'IO is offline.')
          : !supply ? L('Mất nguồn Line S. Hai cuộn rơ-le nhả.', 'S 線失電，兩只線圈釋放。', 'S supply off. Both relay coils are released.')
          : loadActive ? L('Cửa đang hạ. Theo dõi tiếp điểm định vị tại từng cửa.', '捲門下降中，請觀察各門定位接點。', 'Descent in progress. Observe each local limit.')
          : doors.every(function (d) { return d.closed; }) ? (tower.reported ? L('Hai cửa đã hạ. 4100ES nhận phản hồi cửa 1 qua IO 1–2.', '雙門已下降。總機經 IO 1–2 收到門一定位。', 'Both shutters closed. Shutter 1 reported to the FACP via IO 1–2.')
              : L('Hai cửa đã hạ. 4100ES đang chờ phản hồi IO 1–2.', '雙門已下降，等待 IO 回報。', 'Both shutters closed. Awaiting IO 1–2 feedback.'))
          : L('Tủ cửa chờ lệnh hạ từ 4100ES.', '捲門盤等待總機下降命令。', 'Shutter cabinets await the FACP command.');
        parts = doors.map(function (d, i) {
          return { name: 'K' + (i + 1) + ' · LY2NJ', detail: d.coil ? '13–14 · 24 VDC · 4–12 ✓' : '13–14 · 0 V · 8–12 ✓',
            status: d.closed ? 'LIMIT' : d.moving ? '↓' : d.coil ? 'ON' : 'OFF', cls: d.coil ? 'live' : 'ok' };
        });
        parts.push({ name: 'IO 1–2 → 4100ES', detail: L('Định vị cửa 1', '門一定位', 'Shutter 1 limit'),
          status: tower.reported ? 'CLOSED' : '—', cls: tower.reported ? 'live' : 'ok' });
        break;
      }

      case 'atrium_panel':
        relayEnergized = !!s.startTrigger;
        loadActive = !!s.panelRunning;
        sysState = (relayEnergized || loadActive) ? 'ALARM' : 'NORMAL';
        bannerClass = (relayEnergized || loadActive) ? 'alarm' : 'normal';
        bannerText = loadActive
          ? L('TỦ XẢ NƯỚC THÔNG TẦNG ĐANG VẬN HÀNH (1-2 運轉監視)!', '放水型控制盤放射運轉中 (1-2 運轉監視回報)！', 'ATRIUM DELUGE PANEL RUNNING (1-2 feedback active)!')
          : (relayEnergized
            ? L('Đã gửi lệnh kích 啟動點 (6-7) sang Tủ Xả nước!', '已由 6-7 送出啟動訊號至放水控制盤「啟動點」！', 'Start command (6-7) sent to Atrium Deluge Panel!')
            : L('Giám sát liên động bình thường (6.8kΩ).', '放水型控制盤連動監視正常 (6.8kΩ)。', 'Atrium panel interlock supervision normal (6.8kΩ).'));
        parts = [
          { name: '4090-9118 (IO)', detail: relayEnergized ? L('Đóng 6-7 (啟動點)', '6-7 啟動點閉合', '6-7 Start CLOSED') : L('Chờ', '待機', 'Standby'), status: relayEnergized ? 'ALARM' : 'OK', cls: relayEnergized ? 'alarm' : 'ok' },
          { name: L('Tủ 放水型控制盤', '放水型設備控制盤', 'Atrium Deluge Panel'), detail: loadActive ? L('Đang xả (1-2 đóng)', '放水運轉中 (1-2 閉合)', 'Discharging (1-2 closed)') : 'Standby', status: loadActive ? 'ALARM' : 'OK', cls: loadActive ? 'alarm' : 'ok' }
        ];
        break;

      case 'deluge_zone':
        var andMet = !!(s.smokeCond && s.flameIr3);
        loadActive = !!(andMet && !s.abortStop && s.power24On);
        if (loadActive) dcMa += 380;
        if (loadActive) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('XẢ NƯỚC THÔNG TẦNG: Đủ Khói AND Lửa IR3 -> 4090-9005 (SRP) mở van điện từ SDR phun nước!', '放水型撒水啟動：煙霧 AND 火焰 IR3 成立 -> 4090-9005 (SRP) 開啟電磁閥放水！', 'ATRIUM DELUGE DISCHARGE: Smoke AND IR3 Flame confirmed -> 4090-9005 (SRP) energized solenoid!');
        } else if (andMet && s.abortStop) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('ĐÃ TẠM DỪNG (放水停止 ABORT): Van điện từ bị khóa ngắt khẩn cấp tại 現場操作盤!', '緊急中止放水 (放水停止)：現場操作盤已切斷電磁閥輸出！', 'DISCHARGE ABORTED (放水停止): Solenoid release inhibited at local station!');
        } else if (s.smokeCond || s.flameIr3) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('CHỜ LOGIC AND: Mới có 1 tín hiệu, cần cả Khói + Lửa IR3 để kích 4090-9005!', '等待 AND 雙重確認：僅單一感知器動作，需煙霧 + IR3 火焰同時成立才放水！', 'WAITING AND-GATE: Single detector active; requires both Smoke + IR3 Flame to release!');
        } else {
          bannerText = L('Hộp 放水模組箱 (TB 1~18) sẵn sàng · Giám sát coil van & công tắc áp lực 6.8kΩ.', '放水模組箱 (TB 1~18) 待機正常 · 電磁閥線圈與 6.8kΩ 壓力開關監視中。', 'Deluge Module Box (TB 1~18) ready · Solenoid coil & 6.8kΩ pressure switch supervised.');
        }
        parts = [
          { name: L('Logic AND (Khói + IR3)', 'AND 邏輯 (煙霧 + IR3)', 'AND-Gate (Smoke + IR3)'), detail: andMet ? L('THỎA MÃN', '雙重條件成立', 'CONFIRMED') : L('Chưa đủ 2 ĐK', '未達雙重條件', 'Waiting 2nd input'), status: andMet ? 'ALARM' : 'OK', cls: andMet ? 'alarm' : 'ok' },
          { name: '4090-9005 (SRP)', detail: loadActive ? L('MỞ VAN ĐIỆN TỪ (SDR)', '開啟電磁閥 (SDR)', 'SOLENOID OPEN (SDR)') : (s.abortStop ? L('ĐÃ NGẮT (ABORT)', '已中止放水', 'ABORTED') : L('Giám sát coil', '線圈監視正常', 'Coil Supervised')), status: loadActive ? 'ALARM' : 'OK', cls: loadActive ? 'alarm' : 'ok' }
        ];
        break;

      case 'co2_system':
        var released = !!(s.zone1Heat && s.zone2Heat);
        if (released) { sysState = 'ALARM'; bannerClass = 'alarm'; bannerText = L('XẢ KHÍ CO2 (釋放): Đủ 2 vùng Cross-Zone -> IM #3 báo đã xả khí!', 'CO2 氣體釋放 (釋放)：雙迴路 Cross-Zone 成立 -> IM #3 回報已放氣！', 'CO2 GAS DISCHARGED (釋放): Cross-Zone confirmed -> IM #3 reports release!'); }
        else if (s.zone1Heat || s.zone2Heat) { sysState = 'SUPERVISORY'; bannerClass = 'supervisory'; bannerText = L('BÁO ĐỘNG TRƯỚC XẢ (警報): Mới kích 1 vùng -> IM #2 báo động!', '放氣前預警 (警報)：單迴路動作 -> IM #2 回報疏散警報！', 'PRE-DISCHARGE ALARM (警報): Single zone active -> IM #2 reports pre-alarm!'); }
        else if (s.co2Fault) { sysState = 'TROUBLE'; bannerClass = 'trouble'; bannerText = L('LỖI HỆ THỐNG CO2 (故障): IM #1 báo tụt áp chai / lỗi tủ 4004R!', 'CO2 系統故障 (故障)：IM #1 回報鋼瓶低壓或 4004R 異常！', 'CO2 SYSTEM FAULT (故障): IM #1 reports cylinder low pressure / 4004R trouble!'); }
        else { bannerText = L('Tủ 4004R bình thường · 3 module 4090-9001 (6.8kΩ) sẵn sàng.', '4004R 滅火主機正常 · 3 顆 4090-9001 (6.8kΩ) 監視就緒。', 'Simplex 4004R normal · All 3 × 4090-9001 (6.8kΩ) modules ready.'); }
        parts = [
          { name: 'IM #1 (故障 Fault)', detail: s.co2Fault ? 'FAULT ACTIVE' : '6.8kΩ OK', status: s.co2Fault ? 'ALARM' : 'OK', cls: s.co2Fault ? 'alarm' : 'ok' },
          { name: 'IM #2 (警報 Alarm)', detail: (s.zone1Heat || s.zone2Heat) ? 'PRE-ALARM' : '6.8kΩ OK', status: (s.zone1Heat || s.zone2Heat) ? 'LIVE' : 'OK', cls: (s.zone1Heat || s.zone2Heat) ? 'live' : 'ok' },
          { name: 'IM #3 (釋放 Release)', detail: released ? 'CO2 DISCHARGED' : '6.8kΩ OK', status: released ? 'ALARM' : 'OK', cls: released ? 'alarm' : 'ok' }
        ];
        break;

      case 'bosch_pa':
        loadActive = !!s.faTrigger;
        if (s.ampFault) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('DỰ PHÒNG NÓNG 600W: Kênh Amp chính lỗi -> PRA-AD608 tự chuyển sang kênh dự phòng < 1s!', '600W 備援自動切換：主功放故障 -> PRA-AD608 於 1 秒內無縫切換內建備援功放！', '600W SPARE FAILOVER: Main amp fault -> PRA-AD608 switched to internal 600W spare < 1s!');
        } else if (s.faTrigger) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('PHÁT THANH KHẨN CẤP 100V: PLL-ZSP-TW cấp 100V lên dây Z cưỡng bức chiết áp ở mức 100%!', '100V 緊急廣播啟動：PLL-ZSP-TW 送出 100V 至 Z 線，強制跳過衰減器以 100% 音量廣播！', '100V EMERGENCY PA OVERRIDE: PLL-ZSP-TW energized Z-wire to bypass muted attenuator at 100%!');
        } else {
          bannerText = L('Bosch PRAESENSA chế độ BGM · Chiết áp đang ở mức: ', 'Bosch PRAESENSA 一般廣播 · 衰減器目前狀態：', 'Bosch PRAESENSA BGM mode · Wall attenuator set to: ') +
            (s.volLevel === 'muted' ? L('Tắt (0%)', '關閉 (0%)', 'Muted (0%)') : '50%');
        }
        parts = [
          { name: 'PLL-ZSP-TW (16Z)', detail: s.faTrigger ? L('Cưỡng bức Z = 100V', 'Z 線強制 100V 輸出', 'Z-Wire 100V Override') : 'BGM Normal', status: s.faTrigger ? 'ALARM' : 'OK', cls: s.faTrigger ? 'alarm' : 'ok' },
          { name: 'PRA-AD608 (600W)', detail: s.ampFault ? L('Kênh Dự phòng 600W ON', '內建 600W 備援啟用中', '600W Spare Active') : L('Kênh Chính OK', '主功放正常', 'Main Amp OK'), status: s.ampFault ? 'LIVE' : 'OK', cls: s.ampFault ? 'live' : 'ok' }
        ];
        break;

      case 'gas_detector':
        if (s.power24On) dcMa += (s.lampRelay ? 65 : 25);
        if (!s.power24On) { sysState = 'TROUBLE'; bannerClass = 'trouble'; bannerText = L('Mất nguồn 24VDC Line G!', '失去 G 線 24VDC 瓦斯檢知電源！', '24VDC G-Line power supply lost!'); }
        else if (s.gasLeak) { sysState = 'ALARM'; bannerClass = 'alarm'; bannerText = L('RÒ RỈ KHÍ GAS: Tiếp điểm ALARM 1 đóng về 4090-9118 (1-2)!', '瓦斯漏氣警報：ALARM 1 閉合回報至 4090-9118 (1-2)！', 'GAS LEAK ALARM: ALARM 1 contact closed into 4090-9118 (1-2)!'); }
        else { bannerText = L('Đầu báo khí Gas đang giám sát (Line G 24V + 6.8kΩ OK).', '瓦斯漏氣檢知器正常監視中 (G 線 24V + 6.8kΩ 正常)。', 'Gas detector supervising normally (G-Line 24V + 6.8kΩ OK).'); }
        parts = [
          { name: L('Đầu báo Gas (G)', '瓦斯漏氣檢知器', 'Gas Detector (G)'), detail: s.gasLeak ? 'ALARM 1 CLOSED' : '6.8kΩ OK', status: s.gasLeak ? 'ALARM' : 'OK', cls: s.gasLeak ? 'alarm' : 'ok' },
          { name: L('Đèn Gas (6-7)', '瓦斯漏氣表示燈', 'Gas Flasher (6-7)'), detail: (s.lampRelay && s.power24On) ? L('Đang chớp đỏ', '閃爍警示中', 'Flashing') : L('Tắt', '熄滅', 'Off'), status: (s.lampRelay && s.power24On) ? 'ALARM' : 'OFF', cls: (s.lampRelay && s.power24On) ? 'alarm' : 'off' }
        ];
        break;

      case 'generator':
        if (s.genFault || s.outletFault) {
          sysState = 'TROUBLE'; bannerClass = 'trouble';
          bannerText = L('CẢNH BÁO SỰ CỐ: ', '緊急電源異常：', 'EMERGENCY POWER FAULT: ') +
            [s.genFault && L('Lỗi Máy phát (IM#1)', '發電機故障 (IM#1)', 'Generator Fault (IM#1)'), s.outletFault && L('Lỗi Ổ cắm khẩn SC1 (IM#2)', '緊急插座跳脫 (IM#2)', 'Outlet Breaker Fault (IM#2)')].filter(Boolean).join(' & ');
        } else if (s.genStart || s.genRun) {
          sysState = 'ALARM'; bannerClass = 'alarm';
          bannerText = L('MÁY PHÁT ĐIỆN ĐANG CHẠY: IO (6-7) kích & (1-2) xác nhận chạy!', '緊急發電機運轉供電中：IO (6-7) 啟動 & (1-2) 運轉回報！', 'EMERGENCY GENERATOR RUNNING: IO (6-7) start & (1-2) run confirmed!');
        } else {
          bannerText = L('Máy phát & Ổ cắm khẩn cấp SC1 giám sát bình thường.', '緊急發電機與 SC1 緊急電源插座監視正常。', 'Generator & SC1 Emergency Power Outlet supervision normal.');
        }
        parts = [
          { name: L('Máy phát (IO + IM#1)', '緊急發電機 (IO + IM#1)', 'Generator (IO + IM#1)'), detail: s.genFault ? 'FAULT' : (s.genRun ? 'RUNNING' : 'Standby'), status: s.genFault ? 'ALARM' : (s.genRun ? 'LIVE' : 'OK'), cls: s.genFault ? 'alarm' : (s.genRun ? 'live' : 'ok') },
          { name: L('Ổ cắm khẩn SC1 (IM#2)', '緊急電源插座 SC1 (IM#2)', 'EM Outlet SC1 (IM#2)'), detail: s.outletFault ? 'BREAKER FAULT' : '6.8kΩ OK', status: s.outletFault ? 'ALARM' : 'OK', cls: s.outletFault ? 'alarm' : 'ok' }
        ];
        break;

      case 'em_exit':
        dcV = s.acMainsOn ? 220 : 24;
        if (!s.peGroundOn) {
          sysState = 'TROUBLE'; bannerClass = 'trouble';
          bannerText = L('CẢNH BÁO AN TOÀN: Thiếu dây tiếp địa 2.0mm² Xanh/Vàng!', '接地缺失警告：尚未連接 2.0mm² 綠黃條紋接地線！', 'SAFETY TROUBLE: Missing 2.0mm² Green/Yellow PE ground wire!');
        } else if (!s.acMainsOn) {
          sysState = 'SUPERVISORY'; bannerClass = 'supervisory';
          bannerText = L('MẤT ĐIỆN LƯỚI AC: Đèn khẩn cấp SH-52E tự bật sáng bằng ắc quy nội bộ!', 'AC 市電中斷：SH-52E 緊急照明燈已自動切換預備電池點亮！', 'AC MAINS OUTAGE: SH-52E Emergency Light switched to internal battery!');
        } else {
          bannerText = L('Nguồn AC 220V (EM 5.5mm²) & Tiếp địa 2.0mm² ổn định · Đèn đang nạp pin.', 'AC 220V (EM 5.5mm²) 與 2.0mm² 接地正常 · 電池浮充中。', 'AC 220V (EM 5.5mm²) & 2.0mm² PE ground normal · Battery charging.');
        }
        parts = [
          { name: L('Đèn Khẩn cấp SH-52E', '緊急照明燈 SH-52E', 'Emergency Light SH-52E'), detail: s.acMainsOn ? L('Đang sạc AC', 'AC 浮充待機', 'AC Charging') : L('ĐANG SÁNG PIN DỰ PHÒNG', '預備電池點亮中', 'ON BATTERY BACKUP'), status: s.acMainsOn ? 'OK' : 'LIVE', cls: s.acMainsOn ? 'ok' : 'live' },
          { name: L('Đèn EXIT SH-201CSH', '避難標示燈 SH-201CSH', 'EXIT Sign SH-201CSH'), detail: L('Sáng liên tục 24/7', '全時常亮指引', 'Always Lit 24/7'), status: 'OK', cls: 'ok' },
          { name: L('Vô tuyến PCCC LS', '消防無線電設備 LS', 'LS Fire Radio Assist'), detail: s.radioActive ? L('Đang phát sóng hầm', '地下室洩波同軸運作中', 'Repeater Active') : L('Tắt', '關閉', 'Off'), status: s.radioActive ? 'OK' : 'OFF', cls: s.radioActive ? 'ok' : 'off' }
        ];
        break;
    }

    // Override banner if user is in Wiring Mode and circuit is incomplete or swapped
    if (wiringCheck && !wiringCheck.allComplete) {
      if (wiringCheck.hasNcNoSwap) {
        sysState = 'TROUBLE'; bannerClass = 'alarm';
        bannerText = L(
          'LỖI ĐẤU DÂY: Đang đấu nhầm chân NC (5) và NO (7) trên module! Xem chi tiết chấm điểm bên dưới.',
          '接線錯誤：模組端子 5 (NC) 與 7 (NO) 接錯！請查看下方檢核報告。',
          'WIRING ERROR: Swapped Pin 5 (NC) and Pin 7 (NO) on module! Check report below.'
        );
      } else if (wiringCheck.matchedCount < wiringCheck.totalRequired || !wiringCheck.eolOk || !!dampers || !!alarmValve) {
        sysState = 'TROUBLE'; bannerClass = 'trouble';
        bannerText = L(
          'CHƯA ĐẤU ĐỦ MẠCH (' + wiringCheck.matchedCount + '/' + wiringCheck.totalRequired + ' dây · Điểm ' + wiringCheck.score + '%): Hãy nối đủ chân ốc và lắp trở EOL.',
          '手動接線未完成 (' + wiringCheck.matchedCount + '/' + wiringCheck.totalRequired + ' 條 · 得分 ' + wiringCheck.score + '%)：請完成端子連線與終端電阻。',
          'WIRING INCOMPLETE (' + wiringCheck.matchedCount + '/' + wiringCheck.totalRequired + ' wires · Score ' + wiringCheck.score + '%): Connect remaining pins & EOL.'
        );
      }
    }

    // Real cable voltage drop calculation using catalogue ohm/km
    var currentA = tower ? dcMa / 1000 : (dcMa / 1000) || 0.05;
    var rLoop = 2 * lenKm * cable.ohmPerKm;
    var dropV = rLoop * currentA;
    var eolMa = (lesson.eolValue && dcV > 0) ? ((24 / lesson.eolValue) * 1000) : 0;

    var maths = [
      {
        title: L('1. Sụt áp tuyến cáp (', '1. 電纜迴路壓降計算 (', '1. Cable Loop Voltage Drop (') + cable.code + ' · ' + cable.spec + ')',
        formula: 'ΔV = 2 × ' + lenKm.toFixed(2) + ' km × ' + cable.ohmPerKm + ' Ω/km × ' + currentA.toFixed(3) + ' A = ' + dropV.toFixed(3) + ' V',
        note: L('Điện trở vòng dây = ', '雙芯往復總電阻 = ', 'Round-trip loop resistance = ') + rLoop.toFixed(2) + ' Ω (' + cable.type + ')'
      },
      {
        title: L('2. Dòng giám sát Điện trở cuối tuyến (EOL)', '2. 終端電阻 (EOL) 監視電流計算', '2. End-of-Line (EOL) Supervisory Current'),
        formula: lesson.eolValue ? ('I_supv = 24 V / ' + lesson.eolValue + ' Ω = ' + eolMa.toFixed(2) + ' mA') : L('Mạch địa chỉ số / Tiếp điểm khô (Không dùng EOL)', '數位定址迴路 / 無電壓乾接點 (無需終端電阻)', 'Digital SLC / Dry Contact (No EOL used)'),
        note: lesson.eolValue
          ? L('Nếu mắc nhầm 2 trở song song (3.4kΩ), dòng tăng gấp đôi = ' + (eolMa * 2).toFixed(2) + ' mA -> Báo lỗi.', '若誤並聯兩顆電阻 (3.4kΩ)，監視電流倍增為 ' + (eolMa * 2).toFixed(2) + ' mA -> 觸發異常。', 'Two parallel resistors halve R to 3.4kΩ, doubling current to ' + (eolMa * 2).toFixed(2) + ' mA -> Trouble.')
          : L('Giao tiếp số trên bus IDNet 24–40VDC.', '透過 24–40VDC IDNet 數位通訊輪詢。', 'Communicates digitally over 24–40VDC IDNet SLC.')
      },
      {
        title: L('3. Công suất & Dòng tải nhánh 24VDC / IDNet', '3. 24VDC 負載功率與 IDNet 通道容量', '3. 24VDC Power & IDNet Channel Load'),
        formula: 'P_dc = ' + dcV + ' V × ' + (dcMa / 1000).toFixed(3) + ' A = ' + ((dcV * dcMa) / 1000).toFixed(2) + ' W',
        note: L(
          'Tải IDNet nhánh này: ' + idnetMa.toFixed(2) + ' mA / 250 điểm tối đa trên card 4100-3109.',
          '本迴路 IDNet 電流：' + idnetMa.toFixed(2) + ' mA (單張 4100-3109 卡上限 250 點)。',
          'Branch IDNet draw: ' + idnetMa.toFixed(2) + ' mA (max 250 addressable points per 4100-3109 card).'
        )
      }
    ];

    if (tower) {
      maths[1].formula = 'L+/L− · 10 kΩ × 2 | 13–14 · 6.8 kΩ × 2';
      maths[1].note = L('Mỗi trị số thuộc một nhánh cục bộ của từng cửa.', '各阻值分屬各門之就地支路。', 'Each value belongs to its own local shutter circuit.');
    }

    if (pumpRoom) {
      maths = [{ title: 'IO#1 · 運轉監視', formula: 'R = ' + pumpRoom.points.run.ohms, note: 'IO#1 1–2 · EOL 6.8 kΩ' },
        { title: 'IO#2 · 缺水監視', formula: 'R = ' + pumpRoom.points.low.ohms, note: 'IO#2 1–2 · EOL 6.8 kΩ' },
        { title: 'IM#1 · 過載 / IM#2 · 電源故障', formula: 'R = ' + pumpRoom.points.ovl.ohms + ' / ' + pumpRoom.points.pwr.ohms, note: 'IM 3–4 · EOL 6.8 kΩ' },
        { title: 'IO 6–7', formula: L('Tiếp điểm khô, không EOL', '乾接點，無終端電阻', 'Dry contact, no EOL'), note: L('Tủ bơm tự cấp điện điều khiển', '泵浦盤自備控制電源', 'Pump panel supplies its own control voltage') }];
    }
    if (fans) {
      maths = fans.units.map(function (u, i) {
        return { title: (i ? '補風機' : '排煙機') + ' · IO' + (i + 1) + ' / IM' + (i + 1), formula: 'R = ' + u.runOhms + ' · ' + u.faultOhms, note: 'IO 1–2 · IM 3–4' };
      });
    }
    if (dampers) {
      maths = [{ title: 'EPS', formula: '110 VAC → EPS → 24 VDC', note: 'S+ / S−' },
        { title: 'IO · 移報', formula: 'R = ' + dampers.valveOhms, note: 'IO 1–2' },
        { title: 'IM · PUSH', formula: 'R = ' + dampers.stationOhms, note: 'IM 3–4' }];
    }
    if (alarmValve) maths = avMaths;
    return {
      dampers: dampers, pumpRoom: pumpRoom, fans: fans, alarmValve: alarmValve, tower: tower, idnetV: idnetV, idnetMa: idnetMa, dcV: dcV, dcMa: dcMa,
      eolText: eolText, sysState: sysState, bannerClass: bannerClass, bannerText: bannerText,
      parts: parts, maths: maths, detectorState: detectorState, shutterState: shutterState, relayEnergized: relayEnergized, loadActive: loadActive,
      cable: cable
    };
  }

  root.FAWired.Simulator = {
    evaluate: evaluate,
    validateWiring: validateWiring,
    getRequiredPairs: getRequiredPairs
  };
})(window);
