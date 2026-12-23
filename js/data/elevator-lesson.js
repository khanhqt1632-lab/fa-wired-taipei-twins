(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};
  var FA = root.FAWired, Kit = FA.FieldKit, tr = Kit.tr, toggle = Kit.toggle;

  // Nguồn: TT-2506068, sơ đồ 電梯: RM 6 (COM) và 7 (NO) là tiếp điểm khô sang tủ thang, không EOL, không nguồn.
  var wire = Kit.wireList({ bus: 'bus', rm: 'bus', com: 'dry', no: 'dry' });
  wire.loop();
  wire('DOM:LA+', 'RM:3', 'L', 'rm', 0); wire('DOM:LA-', 'RM:4', 'L', 'rm', 1);
  wire('DOM:LB+', 'RM:3', 'L', 'rm', 0); wire('DOM:LB-', 'RM:4', 'L', 'rm', 1);
  wire.free('RM:6', 'ELEV:COM', 'L1', 'com', 0);
  wire.free('RM:7', 'ELEV:火警', 'L1', 'no', 1);

  FA.elevatorLesson = function (chapter) {
    return {
      id: 7, chapter: 2, chapterTitle: chapter, slug: 'elevator-recall', sceneType: 'elevator_fire', kit: true, cableCode: 'L', eolValue: 0,
      title: tr('7. Gọi thang máy về tầng lánh nạn 電梯 (RM 4090-9002, tiếp điểm khô 6–7)', '7. 電梯火警召回避難層 (RM 4090-9002 乾接點 6–7)', '7. Elevator Fire Recall 電梯 (RM 4090-9002, dry contact 6–7)'),
      modules: ['4100ES', 'GD40-25A-12P', '4090-9002 RM', '電梯控制盤'], devices: ['elevator-controller', 'pbl-domino'],
      sourceRef: 'TT-2506068 · 電梯',
      summary: tr('Khi có cháy, RM 4090-9002 đóng tiếp điểm khô 6–7 để báo cho tủ điều khiển thang máy. Tủ thang hủy mọi lệnh gọi, đưa thang chạy thẳng về tầng lánh nạn rồi mở và giữ cửa mở cho người thoát ra.',
        '火警時 RM 4090-9002 閉合乾接點 6–7 通知電梯控制盤。電梯盤取消所有呼叫，使電梯直駛避難層並保持開門，供人員離開。',
        'On a fire alarm the RM 4090-9002 closes dry contact 6–7 to signal the elevator controller. The controller cancels all calls, sends the car straight to the refuge floor and holds the doors open so people can leave.'),
      defaults: { idnetOn: true, power24On: true, fireInput: false, panelLatched: false, liftCall: true, carFloor: 5, coversOpen: false, kitTrace: 'all', kitFault: 'none', recalled: false },
      controls: [
        toggle('fireInput', 'Tín hiệu cháy tại FACP', '總機火警輸入', 'FACP fire input'),
        toggle('liftCall', 'Có người gọi thang lên tầng 5', '5F 呼叫電梯', 'Someone calls the car to 5F'),
        toggle('coversOpen', 'Mở cửa tủ thang máy xem cọc', '開啟電梯控制盤門查看端子', 'Open the elevator controller door to see the terminals'),
        Kit.select('kitTrace', tr('Truy dây trên 3D', '追蹤 3D 配線', 'Trace 3D wiring'), [
          ['all', 'Tất cả dây', '全部線路', 'All wires'], ['bus', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'],
          ['dry', 'Tiếp điểm khô 6–7 sang tủ thang', '乾接點 6–7 至電梯盤', 'Dry contact 6–7 to the controller']]),
        toggle('idnetOn', 'Vòng IDNet', 'IDNet 迴路', 'IDNet loop'),
        Kit.resetControl,
        Kit.select('kitFault', tr('Thử lỗi', '故障模擬', 'Fault test'), [
          ['none', 'Không lỗi', '無故障', 'No fault'],
          ['cut', 'Đứt dây sang tủ thang', '至電梯盤斷線', 'Broken wire to the controller'],
          ['nc', 'Đấu nhầm sang 5 (NC)', '誤接至 5 (NC)', 'Miswired to 5 (NC)']])
      ],
      terminalPairs: wire.list,
      specs: [
        'RM 4090-9002: IDNet vào cọc 3 và 4; tiếp điểm khô 6 (COM) và 7 (NO) nối hai dây sang tủ điều khiển thang máy (TT-2506068, sơ đồ 電梯).',
        'Phía thang máy tự cấp điện áp điều khiển. Hệ báo cháy chỉ đưa tiếp điểm khô, không đưa nguồn 24 V sang.',
        'Bản vẽ không ghi số cọc của tủ thang. Tên COM và 火警 trong bài là tên chức năng; khi thi công lấy số cọc theo hãng thang.',
        'Mạch 6–7 không có EOL, nên FACP không phát hiện được đứt dây sang tủ thang.'
      ], sequence: [
        'Chờ: tiếp điểm 6–7 hở, thang chạy phục vụ bình thường.',
        'Có cháy: FACP chốt ALARM và ra lệnh RM. Tiếp điểm 6–7 đóng, tủ thang nhận tín hiệu 火警.',
        'Tủ thang hủy mọi lệnh gọi, đưa thang chạy thẳng về tầng lánh nạn (避難層, trong bài là 1F), mở cửa và giữ mở, không nhận lệnh gọi nữa.',
        'Người trong thang ra ngoài theo lối thoát nạn. Lính cứu hỏa muốn dùng thang thì bật công tắc 消防 trên bảng điều khiển của thang.',
        'Hết cháy, Reset tại FACP: 6–7 hở lại. Thang trở về phục vụ bình thường theo thao tác của hãng thang.'
      ], notes: [
        'Dùng tiếp điểm NO 6–7 theo bản vẽ. Đấu nhầm sang 5 (NC) thì thang bị gọi về 1F ngay lúc bình thường và được thả ra khi có cháy.',
        'Cách thang chạy về tầng lánh nạn và giữ cửa mở tham khảo quy phạm thi công thang máy của Cục Quản lý đất đai Đài Loan (chương 14210, mục 2.15.5), vì hồ sơ dự án không có tài liệu thang.'
      ],
      goals: [
        { id: 'b7-recall', text: tr('Báo cháy: thang chạy về 1F, mở cửa và giữ mở', '火警：電梯直駛 1F 並保持開門', 'Fire alarm: the car runs to 1F, opens and holds its doors'),
          check: function (s, sim) { return !!(sim.kit && sim.kit.arrived && sim.kit.latched); } },
        { id: 'b7-cut', text: tr('Thử đứt dây sang tủ thang khi có cháy: thang không về, tủ báo cháy không biết', '火警時模擬至電梯盤斷線：電梯未召回，總機無法得知', 'Break the wire to the controller during a fire: no recall, and the panel cannot tell'),
          check: function (s, sim) { return !!(sim.kit && s.kitFault === 'cut' && sim.kit.latched && !sim.kit.recall); } },
        { id: 'b7-reset', text: tr('Tắt tín hiệu cháy, Reset tại FACP để thang chạy bình thường', '解除火警並於總機復歸，電梯恢復服務', 'Clear the fire input and reset at the FACP to restore elevator service'),
          check: function (s, sim) { return !!(s.recalled && sim.kit && !sim.kit.latched && !sim.kit.recall && s.kitFault === 'none'); } }
      ]
    };
  };
})(window);
