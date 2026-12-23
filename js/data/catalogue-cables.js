(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  root.FAWired.CABLE_SERIES = [
    {
      code: 'WLC-P-5206C-7',
      brand: 'Walsin Lihwa (華新麗華)',
      name: { vi: 'Cáp tín hiệu chống cháy lan có giáp bạc & lưới đồng (HR 380°C Shielded)', zh: '600V 380℃ 鋁箔銅網遮蔽耐熱電纜', en: '600V 380°C HR Foil + Copper Braid Shielded Cable' },
      rating: {
        vi: '600V · 380°C / 15 phút (NFA) · XLPE + Nhôm-Mylar + Lưới đồng 65% + PVC/LSHF',
        zh: '600V · 380°C / 15 分鐘 (消防署認證) · XLPE + 鋁箔麥拉帶 + 65% 銅網遮蔽 + PVC/LSHF',
        en: '600V · 380°C / 15 min (NFA) · XLPE + Al-Mylar Foil + 65% Copper Braid + PVC/LSHF'
      },
      usage: {
        vi: 'Đường truyền tín hiệu địa chỉ IDNet SLC (Line L: 1.25mm² 2C/1P, OD 6.9mm, 16.8 Ω/km)',
        zh: '定址火警訊號線 IDNet SLC (L 線：1.25mm² 2C/1P, 外徑 6.9mm, 16.8 Ω/km)',
        en: 'Addressable IDNet SLC signal bus (Line L: 1.25mm² 2C/1P, OD 6.9mm, 16.8 Ω/km)'
      }
    },
    {
      code: 'WLC-P-5201C-8',
      brand: 'Walsin Lihwa (華新麗華) / Ta Ya HR-CV',
      name: { vi: 'Cáp tín hiệu chịu nhiệt 380°C (HR Heat-Resistant)', zh: '600V 380℃ 耐熱電纜 (HR)', en: '600V 380°C Heat-Resistant Signal/Control Cable' },
      rating: {
        vi: '600V · 380°C / 15 phút · XLPE + PVC/LSHF',
        zh: '600V · 380°C / 15 分鐘 · XLPE 絕緣 + PVC/LSHF 被覆',
        en: '600V · 380°C / 15 min · XLPE insulation + PVC/LSHF jacket'
      },
      usage: {
        vi: 'Vòng thường 1.2mm 2C (16.0 Ω/km), Loa PA/Chuông/Đèn/Gas 1.6mm 2C (9.01 Ω/km), Điện thoại 1.2mm 8C',
        zh: '傳統探測迴路 1.2mm 2C (16.0 Ω/km)、廣播喇叭/標示燈/瓦斯控制 1.6mm 2C (9.01 Ω/km)、電話線 1.2mm 8C',
        en: 'Conventional zone 1.2mm 2C (16.0 Ω/km), PA Speaker/Lamp/Gas 1.6mm 2C (9.01 Ω/km), Phone 1.2mm 8C'
      }
    },
    {
      code: 'WLC-P-5405C-8',
      brand: 'Walsin Lihwa (華新麗華) / Ta Ya FR-CV',
      name: { vi: 'Cáp nguồn chống cháy 950°C / 840°C bọc Mica (FR Fire-Resistant)', zh: '600V 950℃/840℃ 耐燃電纜 (FR 雲母帶)', en: '600V 950°C Mica-Tape Fire-Resistant Power Cable' },
      rating: {
        vi: '600V · 950°C / 90 phút (vượt chuẩn 840°C / 30p) · Băng Mica + XLPE + LSHF',
        zh: '600V · 950°C / 90 分鐘 (優於法規 840°C / 30m) · 耐燃雲母帶 + XLPE + LSHF',
        en: '600V · 950°C / 90 min (exceeds 840°C / 30m code) · Mica Tape + XLPE + LSHF'
      },
      usage: {
        vi: 'Nguồn 24VDC P, R, G, B, S, SS (2.0mm² 2C, 9.42 Ω/km) & Nguồn ổ cắm khẩn SC/SC1 (5.5mm² / 22mm²)',
        zh: '24VDC 模組/門扣/排煙電源線 P, R, G, B, S, SS (2.0mm² 2C, 9.42 Ω/km) 與緊急插座 SC/SC1 (5.5 / 22mm²)',
        en: '24VDC Power Lines P, R, G, B, S, SS (2.0mm² 2C, 9.42 Ω/km) & Emergency Outlet SC/SC1 (5.5 / 22mm²)'
      }
    },
    {
      code: 'WLC-P-5101C-8',
      brand: 'Walsin Lihwa (華新麗華) / Ta Ya IV',
      name: { vi: 'Dây điện bọc PVC 600V (IV)', zh: '600V PVC 絕緣電線 (IV)', en: '600V PVC Insulated Wire (IV)' },
      rating: '600V · 60°C · CNS 679',
      usage: {
        vi: 'Cấp nguồn đèn khẩn cấp & EXIT (EM 5.5mm² 2C + Tiếp địa 2.0mm² Xanh/Vàng)',
        zh: '緊急照明與避難標示燈電源 (EM 5.5mm² 2C + 2.0mm² 綠黃接地線)',
        en: 'Emergency lighting & EXIT sign feed (EM 5.5mm² 2C + 2.0mm² Green/Yellow PE)'
      }
    }
  ];

  var red = '#d62732', white = '#f4f4ee', black = '#171a20', green = '#138444';
  var redWhite = { vi: '+ Đỏ / − Trắng', zh: '+紅 / −白', en: '+Red / −White' };
  var blackWhite = { vi: '+ Đen / − Trắng', zh: '+黑 / −白', en: '+Black / −White' };
  var supplier = { vi: 'Theo nhà cung cấp', zh: '依供應商', en: 'Per supplier' };
  var unspecified = { vi: 'Hồ sơ không ghi màu', zh: '圖說未指定顏色', en: 'Color unspecified' };
  var pe = { vi: 'Xanh lá sọc vàng', zh: '綠／黃條紋', en: 'Green with yellow stripe' };
  var hr = 'HR 380°C';
  var fr = 'FR 840°C';
  var list = [];
  function entry(sys, code, vi, en, spec, type, resistance, cores, color, note, zh) {
    list.push({ sys: sys, code: code, name: { vi: vi, en: en, zh: zh || en }, spec: spec, type: type, ohmPerKm: resistance,
      cores: cores, color: color, note: note || '' });
  }
  function pair(sys, code, vi, en, spec, type, resistance, positive, note, zh) {
    entry(sys, code, vi, en, spec, type, resistance, [positive, white], positive === red ? redWhite : blackWhite, note, zh);
  }
  function fa(code, vi, en, size, fire, positive, note, zh) {
    pair('FA', code, vi, en, size + ' mm² × 2C', fire ? fr : hr,
      size === '1.2' ? 16 : size === '1.6' ? 9.01 : 9.42, positive, note, zh);
  }

  entry('FA', 'L', 'Tín hiệu IDNet', 'IDNet signal line', '1.25 mm² × 2C (1P)', hr + ' · Shielded', 16.8, null, supplier, '', '信號線');
  fa('L1', 'Vòng đầu báo thường', 'Conventional detector loop', '1.2', false, red, '', '傳統迴路');
  fa('PL', 'Đèn bơm', 'Pump indicator lamp', '1.6', false, black, '', '泵浦燈');
  fa('F', 'Đèn chỉ thị', 'Position indicator lamp', '1.6', false, red, '', '標示燈');
  fa('F-TEL', 'Điện thoại trên tuyến F', 'Telephone on Line F', '1.2', false, black, 'DWG: F', '電話線');
  fa('P', 'Nguồn module', 'Module power', '2.0', true, red, '', '模組電源');
  fa('R', 'Nguồn hít cửa từ (cửa chống cháy)', 'Fire door holder supply', '2.0', true, red, '', '磁力門扣電源');
  fa('R1', 'Điều khiển khóa từ', 'Magnetic lock control', '1.6', false, black);
  fa('G', 'Nguồn đầu dò gas', 'Gas detector supply', '2.0', true, red);
  fa('G1', 'Điều khiển gas', 'Gas leak control', '1.6', false, black);
  fa('B', 'Nguồn đầu báo kèm CO', 'CO detector supply', '2.0', true, red);
  fa('S', 'Nguồn cửa chặn khói / cửa cuốn', 'Smoke damper / shutter supply', '2.0', true, red);
  fa('SS', 'Nguồn quạt hút khói / còi đèn', 'Exhaust fan / audible-visual supply', '2.0', true, red, 'PDF: smoke vent motor; DWG: visual-audible supply');
  fa('SS1', 'Điều khiển cửa cuốn', 'Rolling shutter control', '1.6', false, black);
  fa('MS', 'Còi sprinkler', 'Sprinkler buzzer', '1.6', false, black, 'DWG 1.6 mm²; PDF 1.2 mm²');
  fa('MS1', 'Cấp nguồn còi đèn khu khách sạn', 'Hotel audible-visual supply', '1.6', false, red, 'DWG; PDF hotel row: 2.0 mm², black/white');
  fa('Z', 'Nguồn đầu báo có còi (ký hiệu Z trên DWG đầu báo)', 'Detector sounder supply (Z in detector drawings)', '1.6', false, red,
    '3.Cable.dwg: red/white; PDF hotel sounder row: 2.0 mm², black/white', '探測器蜂鳴器電源');
  fa('AB', 'Điều khiển còi đèn', 'Audible-visual control', '1.6', false, black);
  fa('FA-LAMP', 'Đèn chỉ thị khách sạn', 'Hotel position indicator', '1.6', false, black, 'PDF: FA');
  fa('FA-BELL', 'Chuông báo cháy khách sạn', 'Hotel fire bell', '1.6', false, black, 'PDF: FA');
  fa('FA-TEL', 'Điện thoại khách sạn', 'Hotel telephone', '1.2', false, black, 'PDF: FA');
  fa('FA-SOUNDER', 'Nguồn đầu báo có còi khu khách sạn', 'Hotel detector sounder supply', '2.0', false, black, 'PDF §18; no code');
  fa('FA-AV-PWR', 'Nguồn còi đèn khu khách sạn', 'Hotel audible-visual supply', '2.0', false, black, 'PDF §19; no code');
  fa('FA-AV-CTRL', 'Điều khiển còi đèn khu khách sạn', 'Hotel audible-visual control', '2.0', false, black, 'PDF §20; no code');
  entry('FA', 'MM-FIBER', 'Mạng quang đa mode', 'Multimode FACP fiber', '—', 'Multimode', null, null, supplier, 'DWG: E-MM');
  entry('FA', 'T', 'Trục điện thoại chữa cháy', 'Fire telephone riser', '1.2 mm² × 8C', hr, 16, null, unspecified, 'PDF FA §21');
  var four = [red, black, green, white];
  var eight = four.concat(['#2563eb', '#7c8491', '#eac331', '#f68122']);
  entry('FA', 'T1', 'Điện thoại qua bộ trung gian', 'Telephone repeater station', '1.2 mm² × 4C', hr, 16, four, 'Đỏ / đen / lục / trắng');
  entry('FA', 'E-T2', 'Điện thoại 8 lõi', '8-core telephone', '1.6 mm² × 8C', hr, 9.01, eight, 'Đỏ / đen / lục / trắng / lam / xám / vàng / cam');
  entry('FA', 'E-BP', 'Điều khiển bơm ngoài nhà', 'Outdoor pump control', '1.6 mm² × 8C', hr, 9.01, eight, 'Đỏ / đen / lục / trắng / lam / xám / vàng / cam');
  entry('FA', 'E-PS', 'Tuyến điều khiển 16 lõi', '16-core control cable', '1.6 mm² × 16C', hr, 9.01, null, 'Bảng DWG ghi mã màu đa lõi');
  pair('PA', 'PA', 'Mạch loa khẩn cấp', 'Emergency speaker circuit', '1.6 mm² × 2C', hr, 9.01, black);
  pair('PA', 'PA-T', 'Điện thoại hệ PA', 'PA-system telephone', '1.6 mm² × 2C', hr, 9.01, black, 'DWG/PDF PA: T');
  entry('PA', 'E-FO', 'Cáp quang hệ PA', 'PA fiber link', '12 lõi / 12 cores', 'Single-mode', null, null, unspecified);
  pair('EM', 'EM', 'Nguồn chiếu sáng khẩn cấp', 'Emergency lighting supply', '5.5 mm² × 2C', 'PVC', 3.33, red);
  entry('EM', 'EM-PE', 'Tiếp địa chiếu sáng', 'Lighting protective earth', '2.0 mm² × 1C', 'PVC', 9.42, [green], pe, 'PDF: EM (1C)');
  pair('SC', 'SC', 'Ổ cắm khẩn cấp', 'Emergency outlet', '5.5 mm² × 2C', fr, 3.33, red);
  entry('SC', 'SC-PE', 'Tiếp địa ổ cắm SC', 'SC protective earth', '2.0 mm² × 1C', fr, 9.42, [green], pe);
  pair('SC', 'SC1', 'Nguồn trục ổ cắm khẩn cấp', 'Emergency outlet feeder', '22 mm² × 2C', fr, 0.849, red);
  entry('SC', 'SC1-PE', 'Tiếp địa ổ cắm SC1', 'SC1 protective earth', '8.0 mm² × 1C', fr, 2.31, [green], pe);
  pair('SC', 'E-SC', 'Ổ cắm khẩn cấp, tuyến E-SC', 'Emergency outlet E-SC', '5.5 mm² × 2C + 2.0 mm² PE', fr, 3.33, black);
  pair('SC', 'E-SC1', 'Ổ cắm khẩn cấp, tuyến E-SC1', 'Emergency outlet E-SC1', '22 mm² × 2C + 8.0 mm² PE', fr, 0.849, black);
  entry('LT', 'LT1', 'Nguồn chiếu sáng mặt dựng', 'Facade lighting supply', '5.5 mm² × 2 + 2.0 mm²', 'DWG', 3.33, [red], 'Đỏ / Red');
  entry('LT', 'LT2', 'Nguồn chiếu sáng mặt dựng', 'Facade lighting power', '3.5 mm × 2', 'DWG', null, ['#7153a5'], 'Tím / Purple');
  entry('LT', 'LT-BLUE', 'Tín hiệu mặt dựng', 'Facade signal', '0.25 mm² × 4C', 'DWG', null, ['#2563eb'], 'Lam / Blue', 'LT · 藍');
  entry('LT', 'LT-WHITE', 'Tín hiệu mặt dựng', 'Facade signal', '0.25 mm² × 4C', 'DWG', null, [white], 'Trắng / White', 'LT · 白');
  entry('LT', 'LT3', 'Tín hiệu mạng mặt dựng', 'Facade network signal', 'Cat 6', 'DWG', null, [white], 'Trắng / White');
  ['SA', 'SB'].forEach(function (code) {
    entry('DELUGE', code, 'Tín hiệu địa chỉ xả nước', 'Deluge addressable signal', '1.25 mm² × 2C', hr + ' · Shielded', 16.8, null, supplier, 'DWG: 750 m');
  });
  pair('DELUGE', 'SCM', 'Nguồn module xả nước', 'Deluge module supply', '2.0 mm² × 2C', fr, 9.42, red, 'DWG: 100 m');
  pair('DELUGE', 'SCN', 'Nguồn van điện từ xả nước', 'Deluge solenoid supply', '2.0 mm² × 2C', fr, 9.42, red, 'DWG: 100 m');
  entry('DELUGE', 'SAT', 'Điện thoại hệ xả nước', 'Deluge telephone', '1.2 mm² × 8C', hr, 16, eight, 'Đỏ / đen / lục / trắng / lam / xám / vàng / cam', 'DWG: 1 km');
  pair('DELUGE', 'SDR', 'Điều khiển van điện từ', 'Solenoid valve control', '2.0 mm² × 2C', hr, 9.42, black, 'DWG: 50 m');
  pair('DELUGE', 'SDD', 'Đường đầu báo hệ xả nước', 'Deluge detector wiring', '1.6 mm² × 2C', hr, 9.01, red);
  pair('DELUGE', 'SDH', 'Điều khiển còi hệ xả nước', 'Deluge buzzer control', '1.6 mm² × 2C', hr, 9.01, black);
  pair('DELUGE', 'SDP', 'Công tắc áp lực', 'Pressure switch wiring', '1.6 mm² × 2C', hr, 9.01, black);
  entry('DELUGE', 'E-PUMP', 'Điều khiển bơm xả nước', 'Deluge pump control', '1.6 mm² × 8C', hr, 9.01, eight, 'Đỏ / đen / lục / lam / xám / vàng / cam / trắng');
  // Bài 22 · cáp đồng trục của hệ vô tuyến PCCC (DS-24009-3).
  entry('RADIO', 'HFC', 'Cáp đồng trục nối thiết bị vô tuyến', 'Radio coaxial feeder', 'HFC-FR 12D / LHF-FR 22D · 50 Ω', 'FR coax', null, [black], { vi: 'Vỏ đen', zh: '黑色外被', en: 'Black jacket' }, 'DS-24009-3', '無線電同軸電纜');
  entry('RADIO', 'LCX', 'Cáp đồng trục rò sóng', 'Leaky coaxial cable', 'LS RFCX-FR 22D 7/8" · 50 Ω', 'FR coax', null, [black], { vi: 'Vỏ đen', zh: '黑色外被', en: 'Black jacket' }, 'DS-24009-3', '洩波同軸電纜');
  var aliases = { 'E-T': 'PA-T', 'E-MM': 'MM-FIBER', LT: 'LT-WHITE', 'E-LT': 'LT-WHITE', 'SB/SA': 'SB', 'SDR/SDD': 'SDR' };
  ['L','L1','PL','F','P','R','R1','G','G1','B','S','SS','SS1','MS','MS1','T1','Z','AB','PA','LT1','LT2','LT3','SA','SB','SCM','SCN','SAT','SDR','SDD','SDH','SDP'].forEach(function (code) {
    aliases['E-' + code] = code;
  });
  list.forEach(function (item) {
    item.aliases = Object.keys(aliases).filter(function (code) { return code.indexOf('E-') === 0 && aliases[code] === item.code; });
  });
  root.FAWired.CIRCUIT_CABLES = list;
  root.FAWired.getCableByCode = function (code) {
    return list.find(function (item) { return item.code === (aliases[code] || code); }) || list[0];
  };

  function terminalPolarity(key) {
    var parts = key.split(':');
    var pin = parts[1] || '';
    if (/^(?:PE|EARTH|GND-PE)$/i.test(pin)) return 'pe';
    if (/[−-](?=$|[ )])|^0V$|^COM-$|^N$|^C[12]$/.test(pin) || parts[0] === 'EOL' && pin === 'B' || /^MM\d*$/.test(parts[0]) && /^(2|4|6|8)$/.test(pin)) return 1;
    if (/\+|^L[12]?$|^HOT$/.test(pin) || parts[0] === 'EOL' && pin === 'A' || /^MM\d*$/.test(parts[0]) && /^(1|3|5|7)$/.test(pin)) return 0;
    return null;
  }
  root.FAWired.getCableInsulation = function (wire, position) {
    var first = terminalPolarity(wire.from);
    var second = terminalPolarity(wire.to);
    if (first === 'pe' || second === 'pe') return { color: green, stripe: '#eac931' };
    var code = wire.id === 'fb' && wire.code === 'F' ? 'F-TEL' : wire.code;
    var item = root.FAWired.getCableByCode(code);
    var pole = position == null ? (first == null ? second : first) : position;
    var colors = item.cores;
    return { color: colors ? colors[pole === 1 ? 1 : 0] || colors[0] : pole === 1 ? '#a6adb5' : '#626c77' };
  };
})(window);
