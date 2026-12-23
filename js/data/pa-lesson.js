(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: DS-26005-1 (trang 38–47 FMCP/ZSP, 74–89 PRAESENSA, 135 LHM0606, 154–157 LBC 14x0), 2. Tủ loa / 1131226 và trang Bosch.
  // TT-2506068 không có sơ đồ phát thanh: chọn RM 4090-9002 làm tiếp điểm khô giống Bài 7, dây FACP qua domino trước.
  // Kiểu 3 dây: ZSP nối Z với 0 lúc thường và Z với S khi khẩn cấp; chiết áp LBC 14x0 giữ cầu E, tháo cầu S.
  var wire = Kit.wireList({ bus: 'bus', rm: 'bus', fa: 'fa', amp: 'amp', line: 'pa', com: 'pa', zed: 'z', out: 'spk', link: 'spk' });
  wire.loop();
  wire('DOM:LA+', 'RM:3', 'L', 'rm', 0); wire('DOM:LA-', 'RM:4', 'L', 'rm', 1);
  wire('DOM:LB+', 'RM:3', 'L', 'rm', 0); wire('DOM:LB-', 'RM:4', 'L', 'rm', 1);
  wire.free('RM:6', 'ZSP:FA1', 'L1', 'fa', 0); wire.free('RM:7', 'ZSP:COM', 'L1', 'fa', 1);
  wire.free('AMP:OUT+', 'ZSP:A', 'PA', 'amp', 0); wire.free('AMP:OUT-', 'ZSP:A0', 'PA', 'amp', 1);
  wire('ZSP:S', 'ATT:100V', 'PA', 'line', 0); wire('ZSP:Z', 'ATT:0V', 'PA', 'zed', 0); wire('ZSP:0', 'ATT:E', 'PA', 'com', 1);
  wire('ATT:OUT 100V', 'SPK1:+', 'PA', 'out', 0); wire('ATT:OUT 0V', 'SPK1:-', 'PA', 'out', 1);
  wire('SPK1:+', 'SPK2:+', 'PA', 'link', 0); wire('SPK1:-', 'SPK2:-', 'PA', 'link', 1);

  FA.paLesson = function (chapter) {
    return {
      id: 19, chapter: 6, chapterTitle: chapter, slug: 'bosch-pa-override', sceneType: 'bosch_pa', kit: true, cableCode: 'PA', eolValue: 0,
      title: tr('19. Phát thanh khẩn cấp Bosch: FACP kích PLL-ZSP-TW, loa 3 dây S/0/Z', '19. Bosch 緊急廣播：火警移報 PLL-ZSP-TW 與三線式 S/0/Z 喇叭迴路', '19. Bosch Emergency PA: FACP Trigger to PLL-ZSP-TW, 3-Wire S/0/Z Speaker Line'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9002 RM', 'PLL-FMCP-TW', 'PLL-ZSP-TW', 'PRA-AD608 × 2', 'PRA-MPS3', 'LBC 1400/10', 'LHM 0606/00 × 2'],
      devices: ['pa-fmcp', 'pa-ad608', 'pa-mps3', 'pa-lbc14x0', 'pa-lhm0606', 'pa-rack', 'pbl-domino'],
      sourceRef: 'DS-26005-1 · 2. Tủ loa / 1131226 · boschsecurity.com',
      summary: tr('Khi có cháy, RM 4090-9002 đóng tiếp điểm khô 6–7 vào ngõ FA của PLL-ZSP-TW. Tủ phát thanh cắt nhạc nền, phát câu thông báo cháy và chuyển dây Z từ 0 V sang 100 V, nên loa kêu hết mức dù chiết áp trong phòng đang tắt.',
        '火警時 RM 4090-9002 閉合乾接點 6–7 至 PLL-ZSP-TW 之 FA 輸入。廣播系統切斷背景音樂、播放火警語音，並將 Z 線由 0 V 切至 100 V，即使室內音量控制器關閉，喇叭仍以全音量播出。',
        'On a fire alarm the RM 4090-9002 closes its dry contact 6–7 into the FA input of the PLL-ZSP-TW. The PA cuts the background music, plays the fire message and switches the Z wire from 0 V to 100 V, so the speakers play at full level even with the room volume control turned off.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, panelLatched: false, volLevel: 'muted', coversOpen: false, kitTrace: 'all', kitFault: 'none', spareSeen: false },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        Kit.select('volLevel', tr('Núm chiết áp trong phòng (LBC 1400/10)', '室內音量控制器 (LBC 1400/10)', 'Room volume control (LBC 1400/10)'), [
          ['muted', 'Tắt (0)', '關閉 (0)', 'Off (0)'], ['half', 'Giảm 6 dB (khoảng 50 V)', '衰減 6 dB (約 50 V)', '−6 dB (about 50 V)'], ['full', 'Hết mức (100 V)', '全音量 (100 V)', 'Full (100 V)']]),
        toggle('coversOpen', 'Xoay ra mặt sau tủ rack, mở cửa xem cọc', '轉至機櫃背面並開門查看端子', 'Turn the rack to its rear and open the doors to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'Vòng IDNet qua domino', 'IDNet 經端子台', 'IDNet through the domino'],
          ['fa', 'RM 6–7 đến ngõ FA của ZSP', 'RM 6–7 至 ZSP 火警輸入', 'RM 6–7 to the ZSP FA input'], ['amp', 'Ampli 100 V vào A/0 của ZSP', '擴大機 100 V 至 ZSP A/0', 'Amplifier 100 V to ZSP A/0'],
          ['pa', 'S và 0 đến chiết áp', 'S、0 至音量控制器', 'S and 0 to the volume control'], ['z', 'Dây Z cưỡng bức', '強制 Z 線', 'Override wire Z'], ['spk', 'Chiết áp đến hai loa', '音量控制器至兩只喇叭', 'Volume control to both speakers']]),
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['amp', 'Hỏng một kênh ampli', '擴大機單一通道故障', 'One amplifier channel fails'],
          ['z', 'Đứt dây Z', 'Z 線斷線', 'Broken Z wire'],
          ['fa', 'Đứt dây RM đến ZSP', 'RM 至 ZSP 斷線', 'Broken wire from the RM to the ZSP']]),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl
      ],
      terminalPairs: wire.list,
      specs: [
        'Tủ rack RADISTAR RA1-41-750: 41U, 600 × 750 × 1995 mm, cửa trước acrylic, có bánh xe. Trong bài chỉ vẽ mỗi loại thiết bị một hoặc hai máy.',
        'PLL-FMCP-TW (4U): máy chủ phát thanh khẩn cấp, 2 đồng hồ kim, màn hình LCD 2 × 15 ký tự, nút khẩn cấp đỏ, micro cầm tay PTT, 4 loại câu phát sẵn (火警, 警告, 解除, 試報).',
        'PLL-ZSP-TW (2U): 16 vùng, mỗi vùng có đèn đỏ và xanh. Mặt sau mỗi vùng có cọc 2P (A/0) nhận 100 V từ ampli, cọc 3P (S/0/Z) ra loa, chịu 100 V 5 A, cầu chì 0,5–5 A; 16 ngõ FA 24 VDC, dưới 2 mA.',
        'PRA-AD608 (1U): 600 W, 8 kênh 100 V hoặc 70 V, có sẵn một kênh dự phòng, nguồn 48 VDC. PRA-MPS3 (2U): cấp 48 VDC cho 3 ampli và sạc ắc quy 12 V.',
        'LBC 1400/10: 12 W, 5 nấc 3 dB và tắt, 87 × 87 × 45,6 mm. Kiểu 3 dây: S vào cọc 100V, Z vào cọc 0V, 0 vào cọc E; giữ cầu E, tháo cầu S. Rơ-le 24 VDC (+/−) không dùng.',
        'LHM 0606/00: loa âm trần Ø199 mm, 6 W, có nấc 6 / 3 / 1,5 W, 1667 Ω ở 100 V. Dây loa Line PA 1,6 mm² HR theo 3.Cable.dwg.'
      ], sequence: [
        'Bình thường: ZSP nối Z với 0. Loa phát nhạc nền theo nấc chiết áp, vặn về 0 thì loa im.',
        'Có cháy: FACP chốt ALARM và ra lệnh cho RM đóng 6–7. Ngõ FA của ZSP nhận tín hiệu, đèn đỏ của vùng sáng.',
        'FMCP cắt nhạc nền và phát câu thông báo cháy. ZSP chuyển Z sang S: hai đầu biến áp của chiết áp cùng lên 100 V.',
        'Mọi nấc của chiết áp, kể cả nấc tắt, đều ra 100 V nên cả hai loa kêu hết mức.',
        'Người trực có thể nhấc micro PTT tại FMCP để hướng dẫn thoát nạn.',
        'Hỏng một kênh ampli: PRA-AD608 tự chuyển sang kênh dự phòng, loa vẫn kêu, tủ phát thanh báo lỗi.',
        'Hết cháy: Reset tại FACP, RM hở 6–7, Z trở về 0 V, nhạc nền phát lại theo nấc chiết áp.'
      ], notes: [
        'Đứt dây Z hoặc dây RM đến ZSP thì FACP không biết, vì hai đường này không có EOL. Phải thử định kỳ với chiết áp vặn về 0.',
        'Catalogue bị thiếu chữ ở đoạn giải thích Z/0 và Z/S. Cách chuyển Z trong bài suy ra từ sơ đồ mạch LBC 14x0 (DS-26005-1 trang 156), cần nhà cung cấp Bosch xác nhận.',
        'Hồ sơ không ghi module nào kích tủ phát thanh. Bài chọn RM 4090-9002 vì ngõ FA cần tiếp điểm khô.'
      ],
      goals: [
        { id: 'b19-override', text: tr('Vặn chiết áp về Tắt rồi báo cháy: cả hai loa vẫn kêu hết mức', '音量控制器關閉後觸發火警：兩只喇叭仍以全音量播出', 'Turn the volume control off, then raise a fire alarm: both speakers still play at full level'),
          check: function (s, sim) { return !!(sim.kit && s.volLevel === 'muted' && sim.kit.emergency && sim.kit.volt === 100); } },
        { id: 'b19-spare', text: tr('Thử hỏng một kênh ampli: kênh dự phòng thay thế', '模擬擴大機通道故障：備援通道接替', 'Fail one amplifier channel and see the spare channel take over'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.spare); } },
        { id: 'b19-reset', text: tr('Hết cháy và hết lỗi, Reset tại FACP để về nhạc nền', '火警與故障解除後於總機復歸，恢復背景音樂', 'With the fire and fault cleared, reset at the FACP to return to background music'),
          check: function (s, sim) { return !!(s.spareSeen && s.firedOnce && sim.kit && !sim.kit.latched && s.kitFault === 'none'); } }
      ]
    };
  };
})(window);
