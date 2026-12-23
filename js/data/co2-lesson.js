(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: TT-2506068 sơ đồ 11 (4004R ↔ 3 IM 4090-9001) và DS-25002-4 (4004R, đầu báo, chuông, hộp tay, van điện từ, công tắc áp lực).
  // Catalogue không cho số cọc của 4004R nên tên cọc P4004 là tên chức năng của mạch.
  var wire = Kit.wireList({ bus: 'bus', link: 'bus', fault: 'im', alarm: 'im', release: 'im', eol1: 'im', eol2: 'im', eol3: 'im', idc1: 'idc', idc2: 'idc', eolI1: 'idc', eolI2: 'idc',
    nac1: 'nac', nac2: 'nac', eolN1: 'nac', eolN2: 'nac', rac: 'rac', sol: 'rac', spm1: 'spm', spm2: 'spm', eolS1: 'spm', eolS2: 'spm' });
  wire.loop();
  function im(n, plus, minus) { wire(plus, 'IM' + n + ':1', 'L', 'link', 0); wire(minus, 'IM' + n + ':2', 'L', 'link', 1); }
  im(1, 'DOM:LA+', 'DOM:LA-'); im(2, 'IM1:1', 'IM1:2'); im(3, 'IM2:1', 'IM2:2');
  wire('IM3:1', 'DOM:LB+', 'L', 'link', 0); wire('IM3:2', 'DOM:LB-', 'L', 'link', 1);
  [['FLT', 'fault'], ['ALM', 'alarm'], ['REL', 'release']].forEach(function (p, i) {
    var n = i + 1;
    wire('IM' + n + ':4', 'P4004:' + p[0] + '1', 'L1', p[1], 0); wire('IM' + n + ':3', 'P4004:' + p[0] + '2', 'L1', p[1], 1);
    wire.free('P4004:' + p[0] + '1', 'EOL' + n + ':A', 'L1', 'eol' + n, 0); wire.free('P4004:' + p[0] + '2', 'EOL' + n + ':B', 'L1', 'eol' + n, 1);
  });
  // Mạch hiện trường của 4004R: hồ sơ không ghi mã cáp nên không chấm loại cáp.
  function field(panel, dev, branch, eol, eolBranch) {
    wire.free('P4004:' + panel + '+', dev + ':+', 'L1', branch, 0); wire.free('P4004:' + panel + '-', dev + ':-', 'L1', branch, 1);
    if (eol) { wire.free(dev + ':+', eol + ':A', 'L1', eolBranch, 0); wire.free(dev + ':-', eol + ':B', 'L1', eolBranch, 1); }
  }
  field('IDC1 ', 'HD1', 'idc1', 'EOLD1', 'eolI1'); field('IDC2 ', 'HD2', 'idc2', 'EOLD2', 'eolI2');
  field('NAC1 ', 'BELL', 'nac1', 'EOLB', 'eolN1'); field('NAC2 ', 'DLAMP', 'nac2', 'EOLH', 'eolN2');
  wire.free('P4004:RAC1 +', 'COIL:IN+', 'L1', 'rac', 0); wire.free('P4004:RAC1 -', 'COIL:IN-', 'L1', 'rac', 1);
  wire.free('COIL:OUT+', 'SOL:+', 'L1', 'sol', 0); wire.free('COIL:OUT-', 'SOL:-', 'L1', 'sol', 1);
  field('SPM1 ', 'MBOX', 'spm1', 'EOLM', 'eolS1'); field('SPM2 ', 'PSW', 'spm2', 'EOLP', 'eolS2');

  FA.co2Lesson = function (chapter) {
    return {
      id: 18, chapter: 5, chapterTitle: chapter, slug: 'co2-suppression', sceneType: 'co2_release', kit: true, cableCode: 'L', eolValue: 0,
      title: tr('18. Chữa cháy khí CO₂ 二氧化碳: tủ xả 4004R và 3 IM 4090-9001', '18. 二氧化碳滅火設備：4004R 釋放盤與 3 只 4090-9001', '18. CO₂ Extinguishing 二氧化碳: 4004R Release Panel & Three 4090-9001 IMs'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9001 IM × 3', '4004-9302', '302-EPM', 'Viking CO₂'], devices: ['4004r', '302-epm', 'sdef-bell', 'co2-solenoid', 'co2-viking', '4081-eols', 'pbl-domino'],
      sourceRef: 'TT-2506068 #11 · DS-25002-4 (p.3-85, 4004R)',
      summary: tr('Tủ 4004R tự phát hiện cháy bằng hai vùng đầu báo nhiệt chéo, báo sơ tán, đếm ngược rồi xả CO₂ vào phòng dầu. Ba module IM 4090-9001 gửi riêng ba trạng thái Lỗi 故障, Báo động 警報 và Đã xả 釋放 về FACP.',
        '4004R 以兩組交叉迴路感熱探測器偵測火警，發出疏散警報、倒數後向油室釋放 CO₂。三只 IM 4090-9001 將「故障、警報、釋放」分別回報火警總機。',
        'The 4004R detects fire with two crossed heat detector zones, sounds the evacuation alarm, counts down and discharges CO₂ into the oil room. Three IM 4090-9001 modules report Fault 故障, Alarm 警報 and Released 釋放 separately to the FACP.'),
      defaults: { idnetOn: true, power24On: true, heat1: false, heat2: false, manualPull: false, abortHeld: false, maint: false, coStage: 0, coManual: false, coCount: 30, coGas: 100, coReleased: false,
        panelLatched: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', abortSeen: false, faultSeen: false },
      resetState: { coStage: 0, coManual: false, coCount: 30, coGas: 100, coReleased: false },
      controls: [
        toggle('heat1', 'Phòng dầu nóng quá 57 °C (đầu báo 135 °F)', '油室超過 57 °C (135 °F 探測器)', 'Oil room above 57 °C (135 °F detector)'),
        toggle('heat2', 'Phòng dầu nóng quá 90 °C (đầu báo 194 °F)', '油室超過 90 °C (194 °F 探測器)', 'Oil room above 90 °C (194 °F detector)'),
        toggle('coversOpen', 'Mở cửa toàn bộ tủ và hộp thiết bị xem cọc', '開啟所有盤體與設備箱門查看端子', 'Open all cabinet and device doors to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'Vòng IDNet qua 3 IM', 'IDNet 迴路經 3 只 IM', 'IDNet loop through 3 IMs'],
          ['im', 'Lỗi, báo động, đã xả về 3 IM', '故障、警報、釋放至 3 只 IM', 'Fault, alarm, released to 3 IMs'],
          ['idc', 'Hai vùng đầu báo nhiệt', '兩組感熱迴路', 'Two heat detector zones'], ['nac', 'Chuông và đèn báo xả', '警鈴與放射表示燈', 'Bell and discharge lamp'],
          ['rac', 'Mạch xả đến van điện từ', '釋放迴路至電磁閥', 'Release circuit to the solenoid'], ['spm', 'Hộp tay và công tắc áp lực', '手動箱與壓力開關', 'Manual box and pressure switch']]),
        toggle('manualPull', 'Kéo cần xả tay 手動啟動', '拉下手動啟動', 'Pull the manual release 手動啟動'),
        toggle('abortHeld', 'Giữ nút dừng 緊急停止', '按住緊急停止', 'Hold the abort button 緊急停止'),
        toggle('maint', 'Khóa bảo trì (cắt mạch xả)', '維護開關 (隔離釋放迴路)', 'Maintenance switch (release isolated)'),
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['sol', 'Đứt dây đến van điện từ', '電磁閥線路斷線', 'Broken wire to the solenoid'],
          ['idc', 'Mất trở 3,3 kΩ vùng đầu báo 1', '第 1 感熱迴路 3.3 kΩ 遺失', 'Missing 3.3 kΩ on detector zone 1'],
          ['im', 'Đứt dây 釋放 về IM #3', '「釋放」至 IM #3 斷線', 'Broken 釋放 wire to IM #3']]),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl
      ],
      terminalPairs: wire.list,
      specs: [
        'Ba IM 4090-9001: 1/2 IDNet nối tiếp nhau; IM #1 nhận 故障, IM #2 nhận 警報, IM #3 nhận 釋放 của 4004R. Mỗi IM một trở 6,8 kΩ đặt tại tiếp điểm trong tủ 4004R.',
        '4004R: 4 mạch đầu báo IDC Class B (trở 3,3 kΩ), 2 mạch chuông đèn NAC (2 A, trở 10 kΩ), 2 mạch xả RAC (2 A), 2 mạch giám sát SPM (trở 3,3 kΩ), rơ-le phụ 2 A ở 30 VDC. Có nguồn AC và ắc quy riêng.',
        'Đầu báo nhiệt chống nổ Thermotech 302-EPM: vùng 1 loại 135 °F (57 °C), vùng 2 loại 194 °F (90 °C). Phải cả hai vùng cùng báo mới tự động xả.',
        'Van điện từ Viking VZ 887363: 24 VDC, 1,04 A, nối qua bộ giám sát cuộn dây 2081-9046. Bình QRV-TD 45 kg / 67,5 lít; phòng dầu C1 cần 159,1 kg.',
        'Catalogue 4004R không có số cọc. IDC, NAC, RAC, SPM trong bài là tên chức năng của mạch, phải đối chiếu nhãn trong tủ khi đấu thật.'
      ], sequence: [
        'Một vùng nhiệt báo (ví dụ 57 °C): 4004R báo động cấp 1, chuông kêu, đóng tiếp điểm 警報. IM #2 báo ALARM về FACP. Khí chưa xả.',
        'Cùng lúc 4004R phát lệnh dừng quạt và đóng van gió của phòng dầu để giữ khí CO₂ trong phòng.',
        'Vùng thứ hai cũng báo (90 °C): đèn 放射表示燈 trước cửa sáng, loa phát lời sơ tán, bắt đầu đếm ngược 30 giây. Mọi người phải rời phòng.',
        'Trong lúc đếm ngược, giữ nút 緊急停止 thì đồng hồ dừng. Kéo cần 手動啟動 thì xả sau 20 giây, và lệnh tay thắng nút dừng.',
        'Hết đếm ngược: 4004R cấp 24 VDC cho van điện từ, bình mở, CO₂ phun vào phòng. Lượng khí thiết kế phải xả trong 60 giây.',
        'Khí trong ống đẩy công tắc áp lực đóng, 4004R đóng tiếp điểm 釋放 và IM #3 báo về FACP là khí đã thật sự xả.',
        'Sau khi xả: thông gió hết CO₂, đo oxy, thay bình rồi Reset 4004R trước và FACP sau.',
        'Lỗi: đứt dây van điện từ, đầu báo, chuông… thì 4004R đóng tiếp điểm 故障 và IM #1 báo TROUBLE về FACP.'
      ], notes: [
        'Loa phòng nổ SDEB05-01BB11 (15 W, 8 Ω) nối với tủ phát thanh, không nối vào mạch NAC của 4004R. Bài không vẽ dây loa.',
        'CO₂ ở nồng độ chữa cháy gây chết người. Trước khi vào bảo trì phải bật khóa bảo trì để cắt mạch xả.',
        'FACP chỉ nhận tín hiệu, không ra lệnh xả. Mất vòng IDNet thì 4004R vẫn tự chữa cháy.',
        'Bộ giám sát mất khí 876530 của mỗi bình báo về mạch giám sát của 4004R. Hồ sơ không vẽ cách nối nên bài không vẽ dây này.'
      ],
      goals: [
        { id: 'b18-release', text: tr('Cho cả hai đầu báo nhiệt tác động, chờ đếm ngược xong: CO₂ xả và IM #3 báo 釋放', '兩組感熱迴路動作並倒數完畢：CO₂ 釋放，IM #3 回報「釋放」', 'Trip both heat zones and wait for the countdown: CO₂ discharges and IM #3 reports 釋放'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.released && sim.kit.point[2] === 'closed'); } },
        { id: 'b18-abort', text: tr('Giữ nút 緊急停止 khi đang đếm ngược: đồng hồ dừng, khí chưa xả', '倒數中按住緊急停止：計時停止，氣體未釋放', 'Hold 緊急停止 during the countdown: the timer stops and no gas is released'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.holding && !sim.kit.released); } },
        { id: 'b18-fault', text: tr('Thử một lỗi để FACP báo TROUBLE, rồi trả về bình thường và Reset', '模擬故障使總機顯示 TROUBLE，再恢復並復歸', 'Try a fault so the FACP shows TROUBLE, then clear it and Reset'),
          check: function (s, sim) { return !!(s.faultSeen && sim.sysState === 'NORMAL'); } }
      ]
    };
  };
})(window);
