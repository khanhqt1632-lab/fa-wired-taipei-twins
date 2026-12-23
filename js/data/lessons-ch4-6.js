(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  root.FAWired.LESSONS = root.FAWired.LESSONS || [];

  var CH4 = { vi: 'Chương 4: Hút khói, Van gió & Cửa cuốn chống cháy', zh: '第4章：排煙閘門、排煙機與防火鐵捲門', en: 'Ch 4: Smoke Dampers, Fans & Fire Shutters' };
  var CH5 = { vi: 'Chương 5: Xả nước Thông tầng & Khí CO2', zh: '第5章：放水型撒水系統與 CO2 滅火', en: 'Ch 5: Atrium Deluge & CO2 Suppression' };
  var CH6 = { vi: 'Chương 6: Bosch PA, Rò Gas, Máy phát & Đèn EXIT', zh: '第6章：Bosch 廣播、瓦斯檢知、發電機與避難燈', en: 'Ch 6: Bosch PA, Gas, Generator & EM/EXIT' };

  function towerWires() {
    var wires = [];
    function pair(id, from, to, code, branch, pole) {
      wires.push({ id: id, from: from, to: to, code: code, branch: branch, pole: pole, label: from + ' → ' + to });
    }
    ['LA', 'LB'].forEach(function (leg) {
      ['+', '-'].forEach(function (sign, pole) {
        var pin = leg + sign;
        pair('src' + pin, 'FACP:IDNet ' + pin, 'DOM:' + pin, 'L', leg, pole);
        pair('bus' + pin, 'DOM:' + pin, 'IO:' + (3 + pole), 'L', leg, pole);
      });
    });
    pair('eps+', 'EPS:S+', 'DOM:S+', 'S', 'supply', 0);
    pair('eps-', 'EPS:S-', 'DOM:S-', 'S', 'supply', 1);
    pair('common', 'DOM:S+', 'IO:6', 'S', 'feed', 0);
    pair('k1+', 'IO:7', 'K1:13', 'S', 'feed', 0);
    pair('k1-', 'DOM:S-', 'K1:14', 'S', 'feed', 1);
    pair('k2+', 'K1:13', 'K2:13', 'S', 'extension', 0);
    pair('k2-', 'K1:14', 'K2:14', 'S', 'extension', 1);
    [1, 2].forEach(function (i) {
      pair('dryA' + i, 'K' + i + ':8', 'PANEL' + i + ':L+', 'L1', 'contact' + i, 0);
      pair('dryB' + i, 'K' + i + ':12', 'PANEL' + i + ':L-', 'L1', 'contact' + i, 1);
      pair('r10a' + i, 'PANEL' + i + ':L+', 'R10_' + i + ':A', 'L1', 'input' + i, 0);
      pair('r10b' + i, 'PANEL' + i + ':L-', 'R10_' + i + ':B', 'L1', 'input' + i, 1);
      pair('down' + i, 'PANEL' + i + ':DOWN NO', 'LIMIT' + i + ':IN1', 'L1', 'motor' + i, 0);
      pair('com' + i, 'PANEL' + i + ':DOWN COM', 'LIMIT' + i + ':IN2', 'L1', 'motor' + i, 1);
      pair('posA' + i, 'LIMIT' + i + ':14', 'R68_' + i + ':A', 'L1', 'limit' + i, 0);
      pair('posB' + i, 'LIMIT' + i + ':13', 'R68_' + i + ':B', 'L1', 'limit' + i, 1);
    });
    pair('return1', 'LIMIT1:14', 'IO:1', 'L1', 'feedback', 0);
    pair('return2', 'LIMIT1:13', 'IO:2', 'L1', 'feedback', 1);
    return wires;
  }

  var L11_22 = [
    root.FAWired.damper11Lesson(CH4),
    root.FAWired.damperLesson(CH4),
    root.FAWired.fanLesson(CH4),
    root.FAWired.shutterLesson(CH4),
    {
      id: 15, slug: 'multi-shutter-relays', chapter: 4, chapterTitle: CH4,
      title: { vi: '15. Hai cửa sập tháp qua rơ-le 24 VDC', zh: '15. 塔樓雙防火捲門與 24 VDC 繼電器', en: '15. Twin tower shutters with 24 VDC relays' },
      modules: ['4100ES', 'GD40-25A-12P', '4090-9118 IO', '2 × LY2NJ', '2 × XCKD2118N12'],
      sourceRef: '2.1 SO DO DAU DAY CUA SAP THAP.dwg',
      cableCode: 'S', sceneType: 'multi_shutter',
      summary: {
        vi: 'Lần theo vòng IDNet từ 4100ES qua domino tới IO. Tiếp điểm IO chuyển nguồn EPS Line S tới hai cuộn rơ-le song song. Mỗi tủ cửa có một ngõ hạ và một cụm định vị riêng.',
        zh: '追蹤 4100ES 經端子台至 IO 的 IDNet 迴路。IO 接點切換 EPS 的 S 線，驅動兩只並聯線圈。每樘門各有下降輸出及定位接點。',
        en: 'Trace the 4100ES IDNet loop through the terminal block to the IO. The IO switches the EPS S supply to two parallel relay coils. Each shutter has its own descent output and position contact.'
      },
      defaults: { idnetOn: true, power24On: true, relayActive: false, shutterPanelOpen: false, relayOpen1: false, relayOpen2: false, closed1: false, closed2: false },
      controls: [
        { key: 'facpOpen', type: 'toggle', label: { vi: 'Mở tủ 4100ES', zh: '開啟 4100ES', en: 'Open 4100ES' } },
        { key: 'shutterPanelOpen', type: 'toggle', label: { vi: 'Mở hai tủ điều khiển cửa', zh: '開啟兩只捲門盤', en: 'Open both shutter cabinets' } },
        { key: 'relayOpen1', type: 'toggle', label: { vi: 'Mở hộp và tách rơ-le K1', zh: '打開 K1 盒並拆看繼電器', en: 'Open K1 and separate relay from socket' } },
        { key: 'relayOpen2', type: 'toggle', label: { vi: 'Mở hộp và tách rơ-le K2', zh: '打開 K2 盒並拆看繼電器', en: 'Open K2 and separate relay from socket' } },
        { key: 'power24On', type: 'toggle', label: { vi: 'Nguồn EPS 24 VDC · Line S', zh: 'EPS 24 VDC · S 線', en: 'EPS 24 VDC · S line' } },
        { key: 'relayActive', type: 'toggle', label: { vi: 'Thử báo cháy tại 4100ES', zh: '總機連動雙門下降', en: 'Test fire alarm at the 4100ES' }, isAlarm: true }
      ],
      terminalPairs: towerWires(),
      specs: [
        'Nguồn chờ đi từ S+ qua IO 6–7 tới chân 13 của K1 rồi K2. S− đi thẳng tới chân 14 của K1 rồi K2.',
        'Ở mỗi tủ cửa, K:8 nối L+, K:12 nối L−. Điện trở 10 kΩ nằm trong tủ, bắc qua L+/L−.',
        'DOWN NO/COM nối hai cọc chờ của hộp 定位. Mỗi hộp chứa công tắc hành trình và điện trở 6,8 kΩ. Bản vẽ 2.1 kéo cặp phản hồi từ hộp cửa 1 về IO 1–2.'
      ],
      sequence: [
        'Chờ: IO thông 6–7, hai cuộn 13–14 có điện. Cặp 4–12 đóng, 8–12 hở.',
        'Báo cháy: FACP ra lệnh, IO chuyển sang 5–7. K1/K2 mất điện, 8–12 đóng vào L+/L− và hai cửa hạ đồng thời.',
        'Cuối hành trình: từng cửa tác động công tắc tại ray. IO nhận phản hồi cửa 1 và truyền về FACP.'
      ],
      notes: [
        'Số chân và trạng thái đóng/hở trong bài thể hiện trình tự vận hành ở mục 5 của phiếu trả lời.',
        'Nhấn mở từng hộp K để xem thân, đế và các dây. Thao tác tách là chế độ quan sát. Nút Lên/Dừng/Xuống đặt bên mỗi cửa và để trống dây.'
      ],
      goals: [
        { id: 'tower-standby', text: { vi: 'Kiểm tra K1/K2 có điện ở chế độ chờ', zh: '確認待機時兩線圈帶電', en: 'Verify both coils energized in standby' }, check: function (s, sim) { return sim.tower.doors.every(function (d) { return d.coil; }); } },
        { id: 'tower-release', text: { vi: 'Báo cháy và hạ đồng thời hai cửa qua 8–12', zh: '火警釋放繼電器並連動雙門', en: 'Release both relays on alarm to lower both doors' }, check: function (s, sim) { return s.relayActive && sim.tower.doors.every(function (d) { return d.command && (d.moving || d.closed); }); } },
        { id: 'tower-return', text: { vi: 'Nhận phản hồi cửa 1 tại 4100ES qua IO 1–2', zh: '確認總機接收門一定位回報', en: 'Receive shutter 1 feedback at 4100ES via IO 1–2' }, check: function (s, sim) { return sim.tower.reported; } }
      ]
    },
    root.FAWired.atriumLesson(CH5),
    root.FAWired.co2Lesson(CH5),
    {
      id: 19, slug: 'bosch-pa-override', chapter: 6, chapterTitle: CH6,
      title: { vi: '19. Tủ Truyền thanh Bosch PRAESENSA & Cưỡng bức Loa 3 dây 100V', zh: '19. Bosch PRAESENSA 廣播與 100V 三線式音量衰減器強制切替', en: '19. Bosch PRAESENSA PA & 3-Wire 100V Override' },
      modules: ['PLL-FMCP-TW', 'PLL-ZSP-TW', 'PRA-AD608'],
      sourceRef: '2. Tủ loa / 1131226 · DS-26005-1',
      cableCode: 'PA', eolValue: 0, sceneType: 'bosch_pa',
      summary: {
        vi: 'Mô phỏng liên động từ Báo cháy sang Bosch PA: Tiếp điểm khô FA kích vào ngõ 24VDC (<2mA, >240ms) của PLL-ZSP-TW, tự động cắt nhạc nền BGM, cấp 100V lên dây Z cưỡng bức chiết áp LBC14x0 để phát âm lượng tối đa, và thử chuyển đổi dự phòng 600W trên PRA-AD608.',
        zh: '模擬火警移報觸發 Bosch PLL-ZSP-TW (24VDC <2mA)，切斷背景音樂並將 100V 緊急訊號送入三線式 Z 端強制最大音量廣播，並測試 PRA-AD608 內建 600W 備援功放切換。',
        en: 'FA trigger into Bosch PLL-ZSP-TW overrides BGM, drives 100V onto 3-wire attenuator terminal Z, and tests PRA-AD608 600W spare failover.'
      },
      defaults: { idnetOn: true, power24On: true, faTrigger: false, volLevel: 'muted', ampFault: false },
      controls: [
        { key: 'volLevel', type: 'select', label: { vi: 'Núm vặn Chiết áp tại phòng (LBC14x0)', zh: '現場音量衰減器旋鈕 (LBC14x0)', en: 'Wall Volume Attenuator' }, options: [
          { value: 'muted', label: 'Đang vặn nhỏ / Tắt (0% BGM)' },
          { value: 'half', label: 'Đang bật 50% BGM' }
        ]},
        { key: 'faTrigger', type: 'toggle', label: { vi: 'Tín hiệu Báo cháy kích PLL-ZSP-TW (火警移報)', zh: '火警移報觸發緊急廣播', en: 'FA Trigger to PLL-ZSP-TW' }, isAlarm: true },
        { key: 'ampFault', type: 'toggle', label: { vi: 'Giả lập lỗi kênh Amp chính (Chuyển 600W Dự phòng)', zh: '模擬主功放故障 (自動切換 600W 備援)', en: 'Simulate Main Amp Fault (600W Spare)' } }
      ],
      terminalPairs: [
        { id: 'w1', from: 'FA:RELAY', to: 'ZSP:FA_IN', code: 'L', label: 'Tiếp điểm FA -> PLL-ZSP-TW' },
        { id: 'w2', from: 'ZSP:S(100V)', to: 'ATT:S', code: 'PA', label: 'S (100V) -> Chiết áp S' },
        { id: 'w3', from: 'ZSP:0(COM)', to: 'ATT:0', code: 'PA', label: '0 (COM) -> Chiết áp 0' },
        { id: 'w4', from: 'ZSP:Z(OVR)', to: 'ATT:Z', code: 'PA', label: 'Z (Cưỡng bức) -> Chiết áp Z' }
      ],
      specs: [
        'Bosch PRA-AD608: 600W Class-D + sẵn 1 kênh 600W dự phòng nóng bên trong · Nguồn 48VDC từ PRA-MPS3',
        'Cáp loa: PA 1.6mm × 2C/3C HR (380°C) · Loa 100V LHM0606/00 (6W / 1.67 kΩ)'
      ],
      sequence: [
        'Bình thường: Dây Z không có điện 100V, người dùng chỉnh âm lượng nhạc nền qua chiết áp.',
        'Khi có cháy: PLL-ZSP-TW đóng 100V vào dây Z -> Rơ-le trong chiết áp nối tắt thẳng vào loa 6W bất chấp núm vặn đang tắt!'
      ],
      notes: [
        'Mỗi bộ khuếch đại PRA-AD604/608 đã tích hợp sẵn 1 kênh 600W dự phòng, tự chuyển đổi dưới 1 giây khi có lỗi.'
      ],
      goals: [
        { id: 'g1', text: { vi: 'Vặn chiết áp về Tắt (0%) rồi kích Báo cháy để thấy dây Z cưỡng bức loa kêu 100%', zh: '將衰減器關至無聲後觸發火警，觀察 Z 線強制滿音量輸出', en: 'Mute attenuator then trigger FA to verify Z-wire 100% override' }, check: function (s) { return s.volLevel === 'muted' && s.faTrigger; } },
        { id: 'g2', text: { vi: 'Thử lỗi kênh Amp chính để xem PRA-AD608 tự chuyển sang kênh 600W dự phòng', zh: '測試 PRA-AD608 主功放故障自動切換備援通道', en: 'Test PRA-AD608 automatic 600W spare failover' }, check: function (s) { return s.ampFault; } },
        { id: 'g3', text: { vi: 'Khôi phục lỗi Amp và tắt báo cháy', zh: '復歸廣播系統', en: 'Restore normal BGM state' }, check: function (s) { return !s.ampFault && !s.faTrigger; } }
      ]
    },
    root.FAWired.gasLesson(CH6),
    root.FAWired.generatorLesson(CH6),
    root.FAWired.emradioLesson(CH6)
  ];

  root.FAWired.LESSONS = root.FAWired.LESSONS.concat(L11_22);
})(window);
