(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: 4. SO DO DAU DAY/9.HE THONG BAO CHAY GAS.dwg. Thứ tự cọc đầu dò trên bản vẽ:
  // −DC, +DC, ALARM1, ALARM1, ALARM2, ALARM2, TROUBLE, TROUBLE (đánh số 1–8 từ trên xuống trong bài).
  var wire = Kit.wireList({ bus: 'bus', io: 'bus', supply: 'power', feed: 'power', com: 'power', lampOut: 'lamp', lampRet: 'lamp', sigOut: 'sig', jumper: 'sig', sigBack: 'sig', eol: 'sig' });
  wire.loop();
  wire('DOM:LA+', 'IO:3', 'L', 'io', 0); wire('DOM:LA-', 'IO:4', 'L', 'io', 1);
  wire('DOM:LB+', 'IO:3', 'L', 'io', 0); wire('DOM:LB-', 'IO:4', 'L', 'io', 1);
  wire.pair('EPS:G', 'DOM:G', 'G', 'supply');
  wire('DOM:G+', 'GAS:DC+', 'G', 'feed', 0); wire('DOM:G-', 'GAS:DC-', 'G', 'feed', 1);
  wire('GAS:DC+', 'IO:6', 'G1', 'com', 0);
  wire('IO:7', 'GASLAMP:+', 'G1', 'lampOut', 0); wire('GAS:DC-', 'GASLAMP:-', 'G1', 'lampRet', 1);
  wire('IO:2', 'GAS:3', 'G1', 'sigOut', 1); wire.free('GAS:4', 'GAS:7', 'G1', 'jumper', 0); wire('GAS:8', 'IO:1', 'G1', 'sigBack', 0);
  wire.free('GAS:3', 'EOL68:A', 'L1', 'eol', 1); wire.free('GAS:4', 'EOL68:B', 'L1', 'eol', 0);

  FA.gasLesson = function (chapter) {
    return {
      id: 20, chapter: 6, chapterTitle: chapter, slug: 'gas-leak-detector', sceneType: 'gas_alarm', kit: true, cableCode: 'G', eolValue: 0,
      title: tr('20. Báo rò khí gas 瓦斯漏氣 (NB701-GR2-U, IO 4090-9118)', '20. 瓦斯漏氣警報 (NB701-GR2-U、IO 4090-9118)', '20. Gas Leak Alarm 瓦斯漏氣 (NB701-GR2-U, IO 4090-9118)'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', 'NB701-GR2-U', '瓦斯漏氣表示燈'], devices: ['gas-lamp', '4081-eols', 'pbl-domino'],
      sourceRef: '9.HE THONG BAO CHAY GAS.dwg · DS-25001-2 (NB701-GR2-U)',
      summary: tr('Đầu dò gas NB701-GR2-U lấy nguồn 24 VDC từ EPS và đưa hai tiếp điểm ALARM 1, TROUBLE nối tiếp về IO 4090-9118. Khi rò gas, FACP nhận báo động và ra lệnh cho IO đóng 6–7 để bật đèn báo rò gas.',
        '瓦斯檢知器 NB701-GR2-U 由 EPS 24 VDC 供電，ALARM 1 與 TROUBLE 接點串接回 IO 4090-9118。漏氣時總機收到警報並命令 IO 閉合 6–7，點亮瓦斯漏氣表示燈。',
        'The NB701-GR2-U gas detector takes 24 VDC from the EPS and returns its ALARM 1 and TROUBLE contacts in series to the IO 4090-9118. On a leak the FACP gets the alarm and has the IO close 6–7 to light the gas warning lamp.'),
      defaults: { idnetOn: true, power24On: true, gasLeak: false, gasLevel: 0, panelLatched: false, coversOpen: false, kitTrace: 'all', kitFault: 'none', leakSeen: false },
      controls: [
        toggle('gasLeak', 'Rò khí gas trong bếp', '廚房瓦斯漏氣', 'Gas leak in the kitchen'),
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['det', 'Đầu dò tự báo hỏng (TROUBLE)', '檢知器自檢故障 (TROUBLE)', 'Detector self-test fault (TROUBLE)'],
          ['cut', 'Đứt dây tín hiệu về IO', '至 IO 訊號線斷線', 'Broken signal wire to the IO'],
          ['eps', 'Mất nguồn 24 VDC', '24 VDC 失電', '24 VDC lost']]),
        toggle('coversOpen', 'Mở mặt đầu dò, hộp đèn và tủ EPS xem cọc', '開啟檢知器、表示燈與 EPS 箱門查看端子', 'Open the detector, lamp and EPS fronts to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'],
          ['power', 'Nguồn G đến đầu dò và IO 6', 'G 電源至檢知器與 IO 6', 'G supply to the detector and IO 6'],
          ['lamp', 'IO 7 đến đèn báo gas', 'IO 7 至瓦斯表示燈', 'IO 7 to the gas lamp'],
          ['sig', 'ALARM 1 + TROUBLE về IO 1–2', 'ALARM 1 + TROUBLE 至 IO 1–2', 'ALARM 1 + TROUBLE to IO 1–2']]),
        toggle('power24On', 'Nguồn EPS 24 VDC (G)', 'EPS 24 VDC 電源 (G)', 'EPS 24 VDC output (G)'),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl
      ],
      terminalPairs: wire.list,
      specs: [
        'Đầu dò Wizmart NB701-GR2-U (loại đốt xúc tác): 12–24 VDC, ở 24 V tiêu thụ 53 mA lúc chờ và 90 mA khi báo, báo dưới 25 %LEL, còi ≥ 85 dB, Ø102 × 40,5 mm, tuổi thọ 5 năm.',
        '8 cọc đầu dò theo thứ tự trên bản vẽ: −DC, +DC, ALARM1 ×2, ALARM2 ×2, TROUBLE ×2. Số 1–8 trong bài đánh theo thứ tự đó. ALARM2 không dùng.',
        'Domino: LA+ LA− LB+ LB− G+ G−. Nguồn đầu dò là Line G (2,0 mm² FR), dây điều khiển và tín hiệu là Line G1 (1,6 mm² HR) theo 3.Cable.dwg.',
        'IO 4090-9118: 3/4 IDNet; 1–2 nhận tín hiệu với trở 6,8 kΩ đặt ở hai cọc ALARM1; 6 (COM) lấy + từ cọc +DC, 7 (NO) ra đèn 瓦斯漏氣表示燈.'
      ], sequence: [
        'Chờ: đầu dò có nguồn, ALARM1 hở, TROUBLE đóng. IO đo 6,8 kΩ, đèn báo gas tắt.',
        'Rò gas: nồng độ tăng đến ngưỡng, đầu dò tự kêu còi tại chỗ và đóng ALARM1. IO đo gần 0 Ω và gửi địa chỉ về FACP.',
        'FACP chốt báo động gas và ra lệnh cho IO đóng 6–7: đèn 瓦斯漏氣表示燈 sáng để người ở ngoài biết không vào khu đó.',
        'Người trực khóa van gas, mở thông gió, tuyệt đối không bật tắt điện trong khu rò gas.',
        'Hết khí: ALARM1 hở. Reset tại FACP, 6–7 hở và đèn tắt.',
        'Đầu dò hỏng hoặc mất nguồn: tiếp điểm TROUBLE hở, IO đo hở mạch, FACP báo TROUBLE.'
      ], notes: [
        'TT-2506068 (sơ đồ 3) vẽ IO 1–2 nối thẳng vào ALARM1, không qua TROUBLE. Bài này theo bản mới hơn 9.HE THONG BAO CHAY GAS.dwg vì tủ biết được khi đầu dò hỏng.',
        'Gas nhẹ hơn không khí (gas tự nhiên) thì gắn đầu dò sát trần; gas nặng hơn (LPG) thì gắn sát sàn.'
      ],
      goals: [
        { id: 'b20-alarm', text: tr('Cho rò gas: ALARM 1 đóng, FACP báo động và đèn báo gas sáng', '瓦斯漏氣：ALARM 1 閉合，總機警報且表示燈亮', 'Leak gas: ALARM 1 closes, the FACP alarms and the gas lamp lights'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.latched && sim.kit.lamp); } },
        { id: 'b20-fault', text: tr('Thử đầu dò tự báo hỏng: tiếp điểm TROUBLE hở, FACP báo TROUBLE', '模擬檢知器故障：TROUBLE 接點開路，總機顯示 TROUBLE', 'Simulate a detector fault: the TROUBLE contact opens and the FACP shows TROUBLE'),
          check: function (s, sim) { return !!(sim.kit && s.kitFault === 'det' && sim.kit.point.state === 'open'); } },
        { id: 'b20-reset', text: tr('Hết rò gas, Reset tại FACP để đèn tắt', '漏氣排除後於總機復歸，表示燈熄滅', 'Stop the leak and reset at the FACP to clear the lamp'),
          check: function (s, sim) { return !!(s.leakSeen && sim.kit && !sim.kit.latched && !sim.kit.lamp && sim.kit.point.state === 'normal'); } }
      ]
    };
  };
})(window);
