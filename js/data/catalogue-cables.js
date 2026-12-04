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

  var RED_WHITE = { vi: '+ Đỏ / - Trắng', zh: '+紅 / -白', en: '+Red / -White' };
  var BLK_WHITE = { vi: '+ Đen / - Trắng', zh: '+黑 / -白', en: '+Black / -White' };
  var RW_GY = { vi: '+ Đỏ / - Trắng / G-Y', zh: '+紅 / -白 / 綠黃接地', en: '+Red / -White / G-Y PE' };

  root.FAWired.CIRCUIT_CABLES = [
    { sys: 'FA', code: 'L', name: { vi: 'IDNet SLC (Tín hiệu địa chỉ)', zh: '信號線 (IDNet 定址迴路)', en: 'IDNet SLC Signal Line' }, spec: '1.25mm² × 2C (1P)', type: 'HR Shielded 380°C', ohmPerKm: 16.8, color: { vi: 'Theo NSX (Cam/Tím)', zh: '依供應商標準 (橘/紫)', en: 'Per vendor (Orange/Violet)' } },
    { sys: 'FA', code: 'L1', name: { vi: 'Vòng đầu báo thường (Zone MM)', zh: '傳統探測器迴路線 (MM)', en: 'Conventional Detector Loop (MM)' }, spec: '1.2mm × 2C', type: 'HR 380°C', ohmPerKm: 16.0, color: RED_WHITE },
    { sys: 'FA', code: 'P', name: { vi: 'Nguồn 24VDC Module (ZAM/IO)', zh: '模組電源線 (24VDC)', en: '24VDC Module Power Line' }, spec: '2.0mm² × 2C', type: 'FR 840°C/950°C', ohmPerKm: 9.42, color: RED_WHITE },
    { sys: 'FA', code: 'R', name: { vi: 'Nguồn 24VDC Khóa từ (磁力門扣)', zh: '磁力門扣電源線', en: 'Magnetic Door Lock Power Line' }, spec: '2.0mm² × 2C', type: 'FR 840°C/950°C', ohmPerKm: 9.42, color: RED_WHITE },
    { sys: 'FA', code: 'G', name: { vi: 'Nguồn 24VDC Đầu báo Gas', zh: '瓦斯漏氣檢知電源線', en: 'Gas Detector Power Line' }, spec: '2.0mm² × 2C', type: 'FR 840°C/950°C', ohmPerKm: 9.42, color: RED_WHITE },
    { sys: 'FA', code: 'B', name: { vi: 'Nguồn 24VDC Đầu báo Khói+CO', zh: '偵煙(附CO)探測器電源線', en: 'Smoke+CO Detector Power Line' }, spec: '2.0mm² × 2C', type: 'FR 840°C/950°C', ohmPerKm: 9.42, color: RED_WHITE },
    { sys: 'FA', code: 'S', name: { vi: 'Nguồn Van hút khói & Chuông đèn', zh: '排煙閘門 / 聲光電源線', en: 'Smoke Damper & Strobe Power' }, spec: '2.0mm² × 2C', type: 'FR 840°C/950°C', ohmPerKm: 9.42, color: RED_WHITE },
    { sys: 'FA', code: 'SS', name: { vi: 'Nguồn Quạt hút khói / Bơm / Cửa cuốn', zh: '排煙風機 / 泵浦 / 鐵捲門控制線', en: 'Exhaust Fan / Pump / Shutter Power' }, spec: '2.0mm² × 2C', type: 'FR 840°C/950°C', ohmPerKm: 9.42, color: RED_WHITE },
    { sys: 'FA', code: 'F', name: { vi: 'Đèn chỉ thị vị trí (L) / Điện thoại (T)', zh: '標示燈線 (L) / 電話線 (T)', en: 'Position Lamp (L) / Phone (T)' }, spec: '1.6mm / 1.2mm × 2C', type: 'HR 380°C', ohmPerKm: 9.01, color: RED_WHITE },
    { sys: 'FA', code: 'MS', name: { vi: 'Công tắc áp lực / Còi cục bộ Sprinkler', zh: '撒水流水檢知 / 蜂鳴器線', en: 'Sprinkler Flow / Local Buzzer' }, spec: '1.2mm × 2C', type: 'HR 380°C', ohmPerKm: 16.0, color: BLK_WHITE },
    { sys: 'FA', code: 'T', name: { vi: 'Trục điện thoại chữa cháy', zh: '緊急電話幹線', en: 'Fire Telephone Riser' }, spec: '1.2mm × 8C', type: 'HR 380°C', ohmPerKm: 16.0, color: { vi: 'Đa lõi đánh số', zh: '多芯編號線', en: 'Numbered 8-core' } },
    { sys: 'PA', code: 'PA', name: { vi: 'Tuyến loa khẩn cấp 100V', zh: '緊急廣播喇叭迴路線 (100V)', en: '100V Emergency Speaker Line' }, spec: '1.6mm × 2C (3C)', type: 'HR 380°C', ohmPerKm: 9.01, color: BLK_WHITE },
    { sys: 'EM', code: 'EM', name: { vi: 'Nguồn Đèn khẩn cấp & EXIT', zh: '緊急照明與避難燈電源線', en: 'Emergency & EXIT Power Line' }, spec: '5.5mm² × 2C + 2.0mm² PE', type: 'PVC 600V', ohmPerKm: 3.33, color: RW_GY },
    { sys: 'SC', code: 'SC1', name: { vi: 'Ổ cắm nguồn khẩn cấp (Trục chính)', zh: '緊急電源插座幹線', en: 'Emergency Power Outlet Feeder' }, spec: '22.0mm² × 2C + 8.0mm² PE', type: 'FR 840°C/950°C', ohmPerKm: 0.849, color: RW_GY },
    { sys: 'DELUGE', code: 'SB/SA', name: { vi: 'Xả nước Thông tầng: IDNet / RUI Class A', zh: '放水型：IDNet / RUI Class A 信號線', en: 'Atrium Deluge: Class A IDNet / RUI' }, spec: '1.25mm² × 2C (4C)', type: 'HR Shielded 380°C', ohmPerKm: 16.8, color: { vi: 'Tím / Đỏ (Max 750m)', zh: '紫 / 紅 (上限 750m)', en: 'Violet / Red (Max 750m)' } },
    { sys: 'DELUGE', code: 'SCN', name: { vi: 'Xả nước Thông tầng: Nguồn van điện từ', zh: '放水型：電磁閥專用電源線', en: 'Atrium Deluge: Solenoid 24V Power' }, spec: '2.0mm × 2C', type: 'FR 840°C/950°C', ohmPerKm: 5.77, color: { vi: 'Đỏ / Xanh (Max 100m)', zh: '紅 / 藍 (各區獨立, 限 100m)', en: 'Red / Blue (Max 100m)' } },
    { sys: 'DELUGE', code: 'SDR/SDD', name: { vi: 'Xả nước Thông tầng: Van điện từ / Lửa IR3', zh: '放水型：電磁閥控制 / 火焰探測線', en: 'Atrium Deluge: Solenoid / IR3 Flame' }, spec: '1.6mm × 2C', type: 'HR 380°C', ohmPerKm: 9.01, color: { vi: 'Xanh dương / Lục (Max 50m)', zh: '藍 / 綠 (限 50m)', en: 'Blue / Green (Max 50m)' } }
  ];

  root.FAWired.getCableByCode = function (code) {
    var list = root.FAWired.CIRCUIT_CABLES;
    for (var i = 0; i < list.length; i++) {
      if (list[i].code === code) return list[i];
    }
    return list[0];
  };
})(window);
