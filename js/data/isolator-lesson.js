(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: 8.3 MODULE ISOLATOR 4090-9116.pdf (S4090-0005), 4090-0006.pdf và bảng dữ liệu 4090-9117.
  // Hồ sơ dự án không có bản vẽ đấu isolator: cách chia đoạn theo S4090-0005 (vòng Class A).
  var wire = Kit.wireList({ bus: 'bus', sec1a: 'sec1', sec1b: 'sec1', sec2a: 'sec2', sec2b: 'sec2', sec3: 'bus', ret: 'bus', supply: 'power', pin: 'power', pout: 'power' });
  wire.loop();
  function pair(a1, a2, b1, b2, code, branch) { wire(a1, b1, code, branch, 0); wire(a2, b2, code, branch, 1); }
  pair('DOM:LA+', 'DOM:LA-', 'ISO1:3', 'ISO1:4', 'L', 'bus');
  pair('ISO1:7', 'ISO1:8', 'DET1:IN+', 'DET1:IN-', 'L', 'sec1a');
  pair('DET1:OUT+', 'DET1:OUT-', 'ISO2:3', 'ISO2:4', 'L', 'sec1b');
  pair('ISO2:7', 'ISO2:8', 'DET2:IN+', 'DET2:IN-', 'L', 'sec2a');
  pair('DET2:OUT+', 'DET2:OUT-', 'ISO3:3', 'ISO3:4', 'L', 'sec2b');
  pair('ISO3:7', 'ISO3:8', 'PISO:IDNet+', 'PISO:IDNet-', 'L', 'sec3');
  pair('PISO:IDNet+', 'PISO:IDNet-', 'DOM:LB+', 'DOM:LB-', 'L', 'ret');
  pair('FACP:P+', 'FACP:P-', 'DOM:P+', 'DOM:P-', 'P', 'supply');
  pair('DOM:P+', 'DOM:P-', 'PISO:24VA+', 'PISO:24VA-', 'P', 'pin');
  pair('PISO:24VB+', 'PISO:24VB-', 'LOAD:+', 'LOAD:-', 'P', 'pout');

  FA.isolatorLesson = function (chapter) {
    return {
      id: 4, chapter: 1, chapterTitle: chapter, slug: 'idnet-isolator', sceneType: 'idnet_isolators', kit: true, cableCode: 'L', eolValue: 0,
      title: tr('4. Cách ly ngắn mạch IDNet 4090-9116 và cách ly nguồn 4090-9117', '4. IDNet 短路隔離模組 4090-9116 與電源隔離模組 4090-9117', '4. IDNet Isolator 4090-9116 & Power Isolator 4090-9117'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9116 × 3', '4090-9117', '4098-9714 × 2'],
      sourceRef: '8.3 MODULE ISOLATOR 4090-9116 (S4090-0005) · 4090-9117 (S4090-0006)',
      summary: tr('Ba module 4090-9116 chia vòng IDNet Class A thành từng đoạn. Khi một đoạn bị chập, hai isolator ở hai đầu đoạn đó tự mở, chỉ thiết bị trong đoạn chập mất liên lạc; các đoạn còn lại vẫn báo cháy qua hướng LA hoặc LB. Module 4090-9117 làm việc tương tự cho nguồn 24 VDC.',
        '三只 4090-9116 將 Class A IDNet 迴路分段。任一段短路時，該段兩端的隔離器自動斷開，僅短路段內設備失聯，其餘各段仍可由 LA 或 LB 方向回報火警。4090-9117 以相同方式保護 24 VDC 電源。',
        'Three 4090-9116 modules split the Class A IDNet loop into sections. If one section shorts, the isolators at both ends open, only the devices in that section are lost, and every other section still reports alarms through LA or LB. The 4090-9117 does the same for the 24 VDC supply.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, panelLatched: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', seenFault: false },
      controls: [
        toggle('fireInput', 'Khói tại đầu báo #2', '探測器 #2 偵測到煙', 'Smoke at detector #2'),
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['short1', 'Chập đoạn 1 (ISO1–ISO2)', '第 1 段短路 (ISO1–ISO2)', 'Short in section 1 (ISO1–ISO2)'],
          ['short2', 'Chập đoạn 2 (ISO2–ISO3)', '第 2 段短路 (ISO2–ISO3)', 'Short in section 2 (ISO2–ISO3)'],
          ['open1', 'Đứt dây đoạn 1', '第 1 段斷線', 'Open wire in section 1'],
          ['pshort', 'Chập nguồn 24 V sau 4090-9117', '4090-9117 後端 24 V 短路', '24 V short after the 4090-9117']]),
        toggle('coversOpen', 'Mở mặt các hộp thiết bị xem cọc', '開啟各設備面蓋查看端子', 'Open the device covers to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'],
          ['bus', 'IDNet từ tủ và về tủ', '總機往返 IDNet', 'IDNet to and from the panel'],
          ['sec1', 'Đoạn 1: ISO1 đến ISO2', '第 1 段：ISO1 至 ISO2', 'Section 1: ISO1 to ISO2'],
          ['sec2', 'Đoạn 2: ISO2 đến ISO3', '第 2 段：ISO2 至 ISO3', 'Section 2: ISO2 to ISO3'],
          ['power', 'Nguồn 24 V qua 4090-9117', '24 V 電源經 4090-9117', '24 V supply through the 4090-9117']]),
        toggle('power24On', 'Nguồn 24 VDC Line P', 'P 線 24 VDC 電源', '24 VDC Line P supply'),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl
      ],
      terminalPairs: wire.list,
      specs: [
        '4090-9116 IDNet Communications Isolator: cọc 3 +IDNET A, 4 −IDNET A, 7 +IDNET B, 8 −IDNET B; chân 1, 2, 5, 6 để trống. Cổng nào cũng có thể là đầu vào hoặc đầu ra.',
        '4090-9116 lấy điện và truyền tín hiệu ngay trên IDNet, chiếm 1 địa chỉ, vỏ 105 × 105 × 35 mm, có đèn LED trạng thái.',
        'Điện trở dây tối đa 10 Ω giữa tủ và isolator hoặc giữa hai isolator (238 m với dây 18 AWG).',
        '4090-9117 Power Isolator: cọc 24VA+, 24VA−, 24VB+, 24VB−, IDNet+, IDNet−. Tối đa 2 A @ 32 VDC, tự tiêu thụ 10 mA, chiếm 1 địa chỉ. Khóa điện tử cắt cả hai cực.',
        'Hồ sơ dự án chưa có bản vẽ đấu isolator. Cách chia đoạn trong bài theo S4090-0005: mỗi đoạn nằm giữa hai isolator trên vòng Class A.'
      ], sequence: [
        'Cấp điện: isolator khởi động ở trạng thái cách ly. FACP lần lượt ra lệnh nối; đầu ra nào đang chập thì giữ cách ly.',
        'Bình thường: FACP hỏi thiết bị qua LA và LB. Đủ 2 đầu báo, 3 isolator 4090-9116 và 4090-9117 trực tuyến.',
        'Có cháy: đầu báo khói #2 gửi địa chỉ báo cháy về FACP qua IDNet. FACP chốt ALARM và chạy các liên động đã lập trình ở các bài khác.',
        'Cháy làm chập dây ở đoạn 1: ISO1 và ISO2 tự mở hai đầu đoạn. Đầu báo #1 mất liên lạc, FACP báo TROUBLE và liệt kê địa chỉ mất. Đầu báo #2 vẫn báo cháy theo hướng LB.',
        'Nguồn 24 V phía sau bị chập: 4090-9117 cắt cả hai cực 24VB, phần nguồn phía trước vẫn cấp cho thiết bị khác.',
        'Sửa xong chỗ chập, Reset tại FACP: tủ ra lệnh cho isolator đóng lại, vòng trở về bình thường.'
      ], notes: [
        'Đứt dây (hở) một chỗ không làm isolator tách đoạn. Trên vòng Class A mọi thiết bị vẫn trực tuyến nhờ đi vòng hướng kia, FACP báo TROUBLE.',
        'Thiết bị nằm trong đoạn đang chập không báo cháy được. Nên đặt isolator theo từng tầng hoặc từng vùng để giới hạn số thiết bị bị mất.'
      ],
      goals: [
        { id: 'b4-standby', text: tr('Đưa vòng Class A về bình thường: đủ 2 đầu báo và 3 isolator trực tuyến', '使 Class A 迴路正常：2 只探測器與 3 只隔離器全部上線', 'Bring the Class A loop to normal with both detectors and all three isolators online'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.allNormal); } },
        { id: 'b4-short', text: tr('Chập đoạn 1 rồi cho khói ở đầu báo #2: tủ vẫn nhận được báo cháy', '第 1 段短路時於探測器 #2 施煙：總機仍收到火警', 'Short section 1, then put smoke at detector #2: the panel still gets the alarm'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.isolated[0] && sim.kit.alarm); } },
        { id: 'b4-restore', text: tr('Hết chập, Reset tại FACP để isolator nối lại', '排除短路並於總機復歸，隔離器重新導通', 'Clear the short and reset at the FACP so the isolators reconnect'),
          check: function (s, sim) { return !!(s.seenFault && sim.kit && sim.kit.allNormal); } }
      ]
    };
  };
})(window);
