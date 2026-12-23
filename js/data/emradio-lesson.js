(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: DS-24008-4 (đèn khẩn cấp, đèn lối thoát), DS-24009-3 (thiết bị hỗ trợ vô tuyến). Hồ sơ không có dây nối về FACP.
  var wire = Kit.wireList({ em: 'em', em1: 'em', em2: 'em', em3: 'em', pe: 'pe', pe1: 'pe', pe2: 'pe', pe3: 'pe', feed: 'radio', out1: 'radio', out2: 'radio', end1: 'radio', end2: 'radio' });
  [['PB', 'EML1', ''], ['EML1', 'EML2', 1], ['EML2', 'EXIT', 2], ['EXIT', 'DIR', 3]].forEach(function (p) {
    wire(p[0] + ':L', p[1] + ':L', 'EM', 'em' + p[2], 0); wire(p[0] + ':N', p[1] + ':N', 'EM', 'em' + p[2], 1); wire(p[0] + ':PE', p[1] + ':PE', 'EM-PE', 'pe' + p[2], 0);
  });
  wire('TBOX:RF', 'DIV:IN', 'HFC', 'feed', 0);
  wire('DIV:OUT1', 'LCX1:A', 'HFC', 'out1', 0); wire('DIV:OUT2', 'LCX2:A', 'HFC', 'out2', 0);
  wire('LCX1:B', 'DL1:RF', 'LCX', 'end1', 0); wire('LCX2:B', 'DL2:RF', 'LCX', 'end2', 0);

  FA.emradioLesson = function (chapter) {
    return {
      id: 22, chapter: 6, chapterTitle: chapter, slug: 'em-exit-radio', sceneType: 'em_radio', kit: true, noFacp: true, cableCode: 'EM', eolValue: 0,
      title: tr('22. Đèn khẩn cấp, đèn lối thoát và hệ hỗ trợ vô tuyến PCCC', '22. 緊急照明、避難標示燈與無線電通信輔助設備', '22. Emergency Lights, Exit Signs & Fire Radio Support'),
      modules: ['SH-52E-AF', 'SH-52E-C', 'SH-201CSH-EX-L', 'SH-201CSH-L', 'LS RFCX-FR 22D'], devices: ['sh-52e', 'sh-201csh', 'radio-box', 'ls-radio'],
      sourceRef: 'DS-24008-4 · DS-24009-3',
      summary: tr('Hai hệ hỗ trợ thoát nạn và chữa cháy, không nối dây về tủ báo cháy. Đèn khẩn cấp và đèn lối thoát lấy điện AC từ tủ điện, tự chuyển sang pin khi mất điện. Hệ vô tuyến dùng cáp đồng trục rò sóng để máy bộ đàm của lính cứu hỏa liên lạc được dưới tầng hầm.',
        '兩套避難與消防支援設備，均未接線至火警總機。緊急照明與避難標示燈由配電盤 AC 供電，停電時自動切換電池。無線電輔助設備以洩波同軸電纜，使消防人員手持機於地下層可通話。',
        'Two escape and firefighting support systems, neither wired to the fire alarm panel. Emergency lights and exit signs run on AC from the panelboard and switch to batteries on power loss. The radio system uses leaky coaxial cable so firefighters\' handheld radios work in the basement.'),
      defaults: { mainsLost: false, minutes: 0, radioPlug: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', idnetOn: true, power24On: true },
      controls: [
        toggle('mainsLost', 'Có cháy, mất điện lưới', '火災停電', 'Fire with mains power lost'),
        toggle('radioPlug', 'Lính cứu hỏa cắm bộ đàm vào hộp đầu nối', '消防人員將手持機接上端子箱', 'Firefighter plugs a radio into the terminal box'),
        toggle('coversOpen', 'Mở mặt các hộp thiết bị xem cọc', '開啟各設備面蓋查看端子', 'Open the device covers to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['em', 'Nguồn AC (EM 5,5 mm²)', 'AC 電源 (EM 5.5 mm²)', 'AC supply (EM 5.5 mm²)'],
          ['pe', 'Tiếp địa 2,0 mm²', '接地 2.0 mm²', 'Earth 2.0 mm²'], ['radio', 'Cáp đồng trục vô tuyến', '無線電同軸電纜', 'Radio coaxial cable']]),
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['lcx', 'Đứt cáp rò sóng nhánh 1', '洩波同軸電纜第 1 支路斷線', 'Leaky cable branch 1 broken'],
          ['pe', 'Đứt dây tiếp địa', '接地線斷線', 'Broken earth wire'],
          ['battery', 'Pin đèn khẩn cấp #1 hỏng', '緊急照明 #1 電池故障', 'Emergency light #1 battery failed']])
      ],
      terminalPairs: wire.list,
      specs: [
        'Đèn khẩn cấp SH-52E-AF âm trần Ø175 × 30 và SH-52E-C gắn nổi Ø149 × 33: AC 110/220 V 60 Hz, LED 3,64 W, pin NiMH 3,6 V 1200 mAh, sạc 48 giờ, sáng ít nhất 90 phút. Bình thường tắt.',
        'Đèn lối ra SH-201CSH-EX-L và đèn chỉ hướng SH-201CSH-L: AC 110/220 V, cấp BH, 216 × 256 × 25 mm, pin NiCd 3,6 V 600 mAh, sạc 24 giờ, sáng ít nhất 60 phút. Sáng liên tục.',
        'Nguồn đèn: EM 5,5 mm² × 2C và dây tiếp địa 2,0 mm² xanh sọc vàng. Các đèn mắc song song, đi dây từ đèn này sang đèn kế tiếp.',
        'Hệ vô tuyến thụ động: hộp đầu nối, bộ chia DMSS PD-250-1556N (155 ± 6 MHz, 50 Ω), cáp rò sóng LS RFCX-FR 22D 7/8", cáp nối HFC-FR 12D, tải cuối 10W-DL 50 Ω. Không có bộ khuếch đại trong hồ sơ.'
      ], sequence: [
        'Bình thường: có điện AC. Đèn khẩn cấp tắt và sạc pin; đèn lối ra và đèn chỉ hướng sáng liên tục.',
        'Có cháy và mất điện lưới: đèn khẩn cấp tự sáng bằng pin, đèn lối ra chuyển sang pin và vẫn sáng để chỉ đường thoát.',
        'Đèn khẩn cấp sáng ít nhất 90 phút, đèn lối ra ít nhất 60 phút theo giấy chứng nhận.',
        'Lính cứu hỏa đến nơi: cắm máy bộ đàm vào hộp đầu nối vô tuyến. Sóng 150 MHz đi qua bộ chia, vào hai nhánh cáp rò sóng và phủ tầng hầm.',
        'Đội trong tầng hầm dùng bộ đàm cầm tay liên lạc với chỉ huy bên ngoài.',
        'Có điện lại: đèn khẩn cấp tắt và sạc pin, đèn lối ra về nguồn AC.'
      ], notes: [
        'Hai hệ này không có module báo cháy trong hồ sơ. FACP không biết khi đèn hỏng hoặc đứt cáp vô tuyến, phải kiểm tra định kỳ bằng cách ngắt điện thử và đo cáp.',
        'Ghi chú duyệt hồ sơ đòi 90 phút cho khu khách sạn, nhưng đèn lối ra SH-201CSH chỉ có chứng nhận 60 phút. Cần NCC xác nhận trước khi mua.'
      ],
      goals: [
        { id: 'b22-dark', text: tr('Ngắt điện lưới: hai đèn khẩn cấp tự sáng bằng pin', '切斷市電：兩只緊急照明以電池自動點亮', 'Cut the mains: both emergency lights come on from their batteries'),
          check: function (s, sim) { return !!(sim.kit && s.mainsLost && sim.kit.lights[0] && sim.kit.lights[1]); } },
        { id: 'b22-radio', text: tr('Cắm bộ đàm vào hộp đầu nối: cả hai nhánh tầng hầm có sóng', '手持機接上端子箱：地下層兩支路皆可通話', 'Plug in the radio: both basement branches have coverage'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.cover[0] && sim.kit.cover[1]); } },
        { id: 'b22-fault', text: tr('Thử một lỗi rồi trả về bình thường, có điện lưới lại', '模擬任一故障後恢復正常並恢復市電', 'Try one fault, then clear it and restore the mains'),
          check: function (s, sim) { return !!(s.faultSeen && sim.kit && sim.kit.healthy && !s.mainsLost); } }
      ]
    };
  };
})(window);
