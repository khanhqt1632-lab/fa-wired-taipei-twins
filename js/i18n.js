(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  var STRINGS = {
    vi: {
      brandSub: 'Taipei Twins C1/D1 · PCCC & Báo cháy',
      navWorkbench: 'Mô phỏng 3D (22 Bài)',
      navCatalogue: 'Catalogue Thiết bị & Cáp',
      navRiser: 'Sơ đồ Trục & Tủ Rack',
      lessonsBtn: 'Bài học',
      sidebarTitle: '22 Bài Mô Phỏng 3D Thực Tế',
      sidebarSub: 'Chuẩn Simplex 4100ES · Bosch PA · C1/D1',
      searchPlaceholder: 'Tìm bài học, mã module (4090, 4098)...',
      tbLabels: 'Nhãn',
      tbWireMode: 'Tự đấu dây',
      tbReset: 'Đặt lại',
      tabCircuit: 'Mạch điện',
      tabParts: 'Thiết bị',
      tabMaths: 'Tính toán',
      tabOverview: 'Tổng quan',
      controlsTitle: 'Điều khiển & Mô phỏng sự cố',
      schematicTitle: 'Sơ đồ nguyên lý 2D (Đồng bộ trực tiếp)',
      schematicExpand: 'Phóng to',
      schematicCollapse: 'Thu nhỏ',
      schematicHover: 'Rê chuột lên một dây để làm nổi cả mạch của nó',
      schematicMouse: 'Cuộn để thu phóng · Giữ chuột giữa để kéo · Nhấp đúp chuột giữa để đặt lại',
      legIdnet: 'IDNet L (SLC)',
      leg24v: '+24VDC (P/S/R/G)',
      legCom: '0V / COM',
      legMon: 'Giám sát / Khô',
      legEol: 'EOL / 100V PA',
      goalsTitle: 'Mục tiêu thực hành',
      livePartsTitle: 'Trạng thái thiết bị trực tiếp',
      catSpecsTitle: 'Thông số Catalogue 1.FA',
      cableSliderTitle: 'Tính sụt áp theo chiều dài tuyến cáp',
      tryIn3d: 'Thử ngay trên mô hình 3D',
      sequenceTitle: 'Trình tự nguyên lý hoạt động',
      fieldNotesTitle: 'Lưu ý thi công thực tế (Taipei Twins)',
      prev: 'Trước',
      next: 'Tiếp',
      lessonOf: 'Bài {n} / {total}',
      lessonLocked: 'Tạm khóa – đang bổ sung thông tin',
      wiringBanner: 'Chế độ Tự đấu dây: Chọn loại cáp & trở EOL bên dưới, sau đó click lần lượt 2 chân ốc trên 3D để nối dây.',
      cableTypeLabel: 'Loại cáp:',
      eolSelectLabel: 'Trở EOL:',
      eolNone: 'Chưa lắp EOL',
      autoWire: 'Tự động đấu mẫu',
      clearWires: 'Xóa dây tự đấu',
      checkWiring: 'Kiểm tra mạch',
      wiringCheckTitle: 'Chấm điểm & Kiểm tra đấu dây (TT-2506068)',
      wiringHint: 'Cần đấu:',
      stripSource: 'NGUỒN / TỦ',
      stripField: 'THIẾT BỊ',
      selectedPinMsg: 'Đã chọn chân {pin} — Click chân ốc thứ 2 để nối dây.',
      connectedWireMsg: 'Đã nối {code}: {info}',
      deletedWireMsg: 'Đã gỡ dây: {info}',
      modalName: 'Tên thiết bị:',
      modalSpecs: 'Thông số kỹ thuật:',
      modalPinout: 'Sơ đồ chân đấu (Pinout):',
      modalEol: 'Điện trở cuối tuyến (EOL):',
      modalSource: 'Tài liệu gốc (1.FA):',
      modalGoLesson: 'Mở bài mô phỏng liên quan'
    },
    zh: {
      brandSub: '台北雙星 C1/D1 · 火警與消防連動',
      navWorkbench: '3D 接線模擬 (22課)',
      navCatalogue: '設備與電纜型錄',
      navRiser: '系統昇位圖與機櫃',
      lessonsBtn: '課程',
      sidebarTitle: '22 課實務 3D 接線模擬',
      sidebarSub: 'Simplex 4100ES · Bosch PA · C1/D1',
      searchPlaceholder: '搜尋課程、模組型號 (4090, 4098)...',
      tbLabels: '標籤',
      tbWireMode: '手動接線',
      tbReset: '重置電路',
      tabCircuit: '電路圖',
      tabParts: '設備狀態',
      tabMaths: '電氣計算',
      tabOverview: '總覽',
      controlsTitle: '控制與故障模擬',
      schematicTitle: '2D 同步原理接線圖',
      schematicExpand: '放大',
      schematicCollapse: '縮小',
      schematicHover: '滑鼠移到導線上可突顯整條迴路',
      schematicMouse: '滾輪縮放 · 按住中鍵拖移 · 雙擊中鍵重設',
      legIdnet: 'IDNet L (訊號線)',
      leg24v: '+24VDC (P/S/R/G)',
      legCom: '0V / COM 共點',
      legMon: '監視 / 乾接點',
      legEol: '終端電阻 / 100V廣播',
      goalsTitle: '實作目標',
      livePartsTitle: '即時設備狀態',
      catSpecsTitle: '1.FA 型錄規格參數',
      cableSliderTitle: '依電纜長度計算壓降',
      tryIn3d: '在 3D 舞台上操作',
      sequenceTitle: '系統動作順序',
      fieldNotesTitle: '現場施工注意事項 (台北雙星)',
      prev: '上一課',
      next: '下一課',
      lessonOf: '第 {n} / {total} 課',
      lessonLocked: '暫時鎖定 – 資料補充中',
      wiringBanner: '手動接線模式：請選擇下方線種與終端電阻，再依序點擊 2 顆 3D 端子螺絲完成接線。',
      cableTypeLabel: '線種：',
      eolSelectLabel: '終端電阻：',
      eolNone: '未裝終端電阻',
      autoWire: '自動示範接線',
      clearWires: '清除自訂接線',
      checkWiring: '檢查迴路',
      wiringCheckTitle: '接線檢核與評分 (依據 TT-2506068)',
      wiringHint: '標準接點：',
      stripSource: '總機 / 電源端',
      stripField: '現場設備端',
      selectedPinMsg: '已選端子 {pin} — 請點擊第 2 顆端子完成連線。',
      connectedWireMsg: '已連接 {code}：{info}',
      deletedWireMsg: '已移除線路：{info}',
      modalName: '設備名稱：',
      modalSpecs: '技術規格：',
      modalPinout: '端子腳位 (Pinout)：',
      modalEol: '終端電阻 (EOL)：',
      modalSource: '原始送審文件 (1.FA)：',
      modalGoLesson: '開啟對應 3D 模擬課程'
    },
    en: {
      brandSub: 'Taipei Twins C1/D1 · Fire & Life Safety',
      navWorkbench: '3D Simulator (22 Lessons)',
      navCatalogue: 'Equipment & Cable Catalogue',
      navRiser: 'System Risers & PA Racks',
      lessonsBtn: 'Lessons',
      sidebarTitle: '22 Interactive 3D FA Lessons',
      sidebarSub: 'Simplex 4100ES · Bosch PA · C1/D1',
      searchPlaceholder: 'Search lessons, module code (4090, 4098)...',
      tbLabels: 'Labels',
      tbWireMode: 'Terminal Wire',
      tbReset: 'Reset circuit',
      tabCircuit: 'Circuit',
      tabParts: 'Parts',
      tabMaths: 'Maths',
      tabOverview: 'Overview',
      controlsTitle: 'Controls & Fault Simulation',
      schematicTitle: 'Live 2D CAD Schematic',
      schematicExpand: 'Expand',
      schematicCollapse: 'Collapse',
      schematicHover: 'Hover a wire to highlight its whole circuit',
      schematicMouse: 'Scroll to zoom · Middle-drag to pan · Double-click the middle button to reset',
      legIdnet: 'IDNet L (SLC)',
      leg24v: '+24VDC (P/S/R/G)',
      legCom: '0V / COM',
      legMon: 'Monitor / Dry',
      legEol: 'EOL / 100V PA',
      goalsTitle: 'Guided Goals',
      livePartsTitle: 'Live Component Status',
      catSpecsTitle: '1.FA Catalogue Specifications',
      cableSliderTitle: 'Voltage Drop by Cable Run Length',
      tryIn3d: 'Try This in 3D',
      sequenceTitle: 'Operating Sequence',
      fieldNotesTitle: 'Field Engineering Notes (Taipei Twins)',
      prev: 'Prev',
      next: 'Next',
      lessonOf: 'Lesson {n} of {total}',
      lessonLocked: 'Temporarily locked – information being completed',
      wiringBanner: 'Terminal Wiring Mode: Pick cable code & EOL below, then click two 3D screw terminals to connect.',
      cableTypeLabel: 'Cable:',
      eolSelectLabel: 'EOL Resistor:',
      eolNone: 'No EOL fitted',
      autoWire: 'Auto-Wire Sample',
      clearWires: 'Clear Custom Wires',
      checkWiring: 'Verify Circuit',
      wiringCheckTitle: 'Wiring Verification & Score (TT-2506068)',
      wiringHint: 'Required pairs:',
      stripSource: 'PANEL / SOURCE',
      stripField: 'FIELD DEVICE',
      selectedPinMsg: 'Selected pin {pin} — Click a 2nd screw terminal to connect.',
      connectedWireMsg: 'Connected {code}: {info}',
      deletedWireMsg: 'Removed wire: {info}',
      modalName: 'Device Name:',
      modalSpecs: 'Specifications:',
      modalPinout: 'Terminal Pinout:',
      modalEol: 'End-of-Line (EOL):',
      modalSource: 'Source Document (1.FA):',
      modalGoLesson: 'Open Interactive Lesson'
    }
  };

  root.FAWired.I18n = {
    lang: 'vi',
    setLang: function (l) {
      if (STRINGS[l]) this.lang = l;
    },
    t: function (key) {
      var dict = STRINGS[this.lang] || STRINGS.vi;
      return dict[key] || STRINGS.vi[key] || key;
    },
    pick: function (obj) {
      if (obj == null) return '';
      if (typeof obj === 'string') return obj;
      return obj[this.lang] || obj.vi || obj.en || obj.zh || '';
    },
    lessonArr: function (lesson, field) {
      if (!lesson) return [];
      var map = root.FAWired.LESSON_I18N && root.FAWired.LESSON_I18N[lesson.slug];
      if (this.lang !== 'vi' && map && map[field] && map[field][this.lang]) {
        return map[field][this.lang];
      }
      return lesson[field] || [];
    },
    optionLabel: function (lesson, ctrlKey, opt) {
      if (!opt) return '';
      if (typeof opt.label === 'object') return this.pick(opt.label);
      var map = root.FAWired.LESSON_I18N && lesson && root.FAWired.LESSON_I18N[lesson.slug];
      if (this.lang !== 'vi' && map && map.options && map.options[ctrlKey] && map.options[ctrlKey][opt.value]) {
        var tr = map.options[ctrlKey][opt.value][this.lang];
        if (tr) return tr;
      }
      return opt.label;
    }
  };
})(window);
