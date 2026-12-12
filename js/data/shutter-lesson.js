(function (root) {
  'use strict';
  var FA = root.FAWired = root.FAWired || {};
  function tr(vi, zh, en) { return { vi: vi, zh: zh, en: en }; }

  // Bài 14 · Nguồn: 2.SO DO DAU DAY CUA SAP.dwg (防火鐵捲門控制盤與監視控制配線圖).
  // FACP → domino GD40-25A-12P (LA± LB± P±) → IO 3/4 → MM 3/4 → domino LB± → FACP, P± → MM 1/2,
  // đúng cụm domino khoanh đỏ trên bản vẽ. Phần tủ cửa, công tắc hành trình và đầu báo giữ như bài chuẩn.
  var wires = [];
  function wire(id, from, to, code, branch, pole) {
    wires.push({ id: id, from: from, to: to, code: code, branch: branch, pole: pole, label: from + ' → ' + to });
  }
  [['la', 'IDNet LA', 'LA', 'L', 'idnet'], ['lb', 'IDNet LB', 'LB', 'L', 'idnet'], ['p', 'P', 'P', 'P', 'power']].forEach(function (leg) {
    ['+', '-'].forEach(function (sign, pole) {
      wire(leg[0] + (pole + 1), 'FACP:' + leg[1] + sign, 'DOM:' + leg[2] + sign, leg[3], leg[4], pole);
    });
  });
  ['+', '-'].forEach(function (sign, pole) {
    wire('d' + (pole + 1), 'DOM:LA' + sign, 'IO:' + (3 + pole), 'L', 'idnet', pole);
    wire('l' + (pole + 1), 'IO:' + (3 + pole), 'MM:' + (3 + pole), 'L', 'idnet', pole);
    wire('r' + (pole + 1), 'DOM:LB' + sign, 'MM:' + (3 + pole), 'L', 'idnet', pole);
    wire('q' + (pole + 1), 'DOM:P' + sign, 'MM:' + (1 + pole), 'P', 'power', pole);
  });
  [
    ['c1', 'IO:6', 'SHUTTER:L+', 'command', 0],
    ['c2', 'IO:7', 'SHUTTER:L-', 'command', 1],
    ['c3', 'SHUTTER:L+', 'EOL10:A', 'command', 0],
    ['c4', 'SHUTTER:L-', 'EOL10:B', 'command', 1],
    ['m1', 'SHUTTER:DOWN NO', 'MOTOR:DOWN', 'motor', 0],
    ['m2', 'SHUTTER:DOWN COM', 'MOTOR:COM', 'motor', 1],
    ['f1', 'LIMIT:14', 'IO:1', 'feedback', 0],
    ['f2', 'LIMIT:13', 'IO:2', 'feedback', 1],
    ['f3', 'LIMIT:14', 'EOL68:A', 'feedback', 0],
    ['f4', 'LIMIT:13', 'EOL68:B', 'feedback', 1],
    ['z1', 'MM:7', 'DET1:L1', 'zone'],
    ['z2', 'MM:8', 'DET1:C1', 'zone'],
    ['z3', 'DET1:L2', 'DET2:L1', 'zone'],
    ['z4', 'DET1:C2', 'DET2:C1', 'zone'],
    ['z5', 'DET2:L2', 'EOL33:A', 'zone'],
    ['z6', 'DET2:C2', 'EOL33:B', 'zone']
  ].forEach(function (row) { wire(row[0], row[1], row[2], 'L1', row[3], row[4]); });

  FA.shutterLesson = function (chapter) {
    return {
      id: 14, slug: 'parking-fire-shutter', chapter: 4, chapterTitle: chapter,
      title: tr('14. Cửa cuốn chống cháy tầng hầm', '14. 停車場防火鐵捲門', '14. Parking Fire Shutter'),
      modules: ['4100ES FACP', 'GD40-25A-12P', '4090-9118 IO', '4090-9101 MM', 'XCKD2118N12', '2 × CM-WS25L', 'C1-A6-03-01'],
      sourceRef: '2.SO DO DAU DAY CUA SAP.dwg · Schneider Limit Switches, 21-14 (bảng 21.17)',
      cableCode: 'L1', sceneType: 'fire_shutter',
      summary: tr(
        'Vòng IDNet và nguồn Line P đi từ 4100ES qua domino tới IO và MM. Hai đầu báo thường qua MM báo cháy về 4100ES. Tủ phát lệnh qua IO để hạ cửa cuốn, rồi nhận tín hiệu vị trí từ công tắc hành trình.',
        'IDNet 迴路與 P 線電源由 4100ES 經端子台接至 IO 與 MM。兩只傳統探測器經 MM 將火警送至 4100ES。IO 發出捲門下降命令，並接收定位開關回報。',
        'The IDNet loop and the P-line supply run from the 4100ES through the terminal block to the IO and MM. Two conventional detectors report through the MM. The IO sends the shutter descent command and reads the limit switch.'
      ),
      defaults: { idnetOn: true, power24On: true, localDetectorAlarm: false, shutterDescendCmd: false, shutterClosedPos: false, showDetectorTerminals: false, shutterPanelOpen: false },
      controls: [
        { key: 'facpOpen', type: 'toggle', label: tr('Mở tủ 4100ES', '開啟 4100ES', 'Open 4100ES') },
        { key: 'shutterPanelOpen', type: 'toggle', label: tr('Mở tủ điều khiển cửa', '開啟捲門控制盤', 'Open shutter control cabinet') },
        { key: 'showDetectorTerminals', type: 'toggle', label: tr('Tháo đầu báo để xem chân đế', '拆下探測器查看底座', 'Expose detector bases') },
        { key: 'localDetectorAlarm', type: 'toggle', label: tr('Thử báo cháy từ đầu báo tầng hầm', '停車場探測器火警測試', 'Trip parking detector'), isAlarm: true },
        { key: 'shutterDescendCmd', type: 'toggle', label: tr('Phát lệnh hạ cửa từ FACP', 'FACP 發出下降命令', 'Send descent command from FACP'), isAlarm: true },
        { key: 'shutterClosedPos', type: 'toggle', label: tr('Thử tác động công tắc hành trình', '測試定位開關', 'Test the limit switch') }
      ],
      terminalPairs: wires,
      specs: [
        'IDNet đi từ 4100ES LA± vào domino, tới IO 3/4, nối tiếp sang MM 3/4, rồi quay về domino LB± và 4100ES. Nguồn 24 VDC Line P đi 4100ES → domino P± → MM 1/2.',
        'IO 6 (COM) / 7 (NO) nối L+ / L− của tủ cửa. Điện trở 10 kΩ đấu song song trực tiếp vào L+ / L− bên trong tủ cửa. Ngõ Hạ NO/COM nối cụm cửa.',
        'IO 1–2 giám sát tiếp điểm thường mở 13–14 của công tắc hành trình. Điện trở 6,8 kΩ bắc qua 13–14 tại công tắc.',
        'Schneider XCKD2118N12 · thân kim loại 30 × 30 × 73 mm · cần gạt con lăn nhựa · một tiếp điểm NO 13–14 và một tiếp điểm NC 21–22.',
        'MM 7–8 giám sát hai đầu báo nhiệt CM-WS25L. Điện trở 3,3 kΩ bắc qua L2–C2 ở đầu báo thứ hai.'
      ],
      sequence: [
        '1. Tác động một đầu báo thường để MM báo cháy về 4100ES, hoặc phát lệnh trực tiếp tại 4100ES.',
        '2. IO đóng tiếp điểm 6–7. Tủ cửa nhận lệnh L+/L− và kích cặp tiếp điểm hạ NO–COM nối sang cụm cửa.',
        '3. Khi cửa hạ hết, công tắc hành trình tác động, kết thúc chuyển động mô phỏng và đóng 13–14 để phản hồi về IO 1–2.'
      ],
      notes: [
        'Cụm nút Lên / Dừng / Xuống đặt bên hông cửa và để trống dây. Cọc FB NO/COM trên tủ cửa cũng để trống theo DWG.',
        'DWG thể hiện chức năng vị trí. XCKD2118N12 là mẫu tham chiếu từ catalogue để dựng mô hình 3D và minh họa ký hiệu cọc.',
        'Mở tủ cửa để xem điện trở 10 kΩ. Điện trở 6,8 kΩ nằm cạnh công tắc hành trình. Điện trở 3,3 kΩ nằm phía trên đầu báo thứ hai.',
        'Domino GD40-25A-12P đặt cạnh IO và MM như ô domino trên bản vẽ. Mỗi dây IDNet và Line P đều đi qua một cực riêng của domino.'
      ],
      goals: [
        { id: 'g1', text: tr('Đầu báo tầng hầm báo về MM', '停車場探測器經 MM 回報', 'Report detector alarm through MM'), check: function (s, sim) { return sim.shutterState.detectorAlarm; } },
        { id: 'g2', text: tr('IO phát lệnh hạ cửa qua 6–7', 'IO 由 6–7 發出下降命令', 'Command descent through IO 6–7'), check: function (s, sim) { return sim.shutterState.branches.command; } },
        { id: 'g3', text: tr('IO nhận tín hiệu cửa đã hạ qua 1–2', 'IO 由 1–2 接收定位訊號', 'Read closed limit through IO 1–2'), check: function (s, sim) { return sim.loadActive; } }
      ]
    };
  };
})(window);
