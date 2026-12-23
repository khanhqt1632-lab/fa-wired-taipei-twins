(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  root.FAWired.LESSON_I18N = {
    'light-a-lamp': {
      specs: {
        zh: ['Simplex 4100ES 三機架：上部 CPU/ES-PS、PDI 擴充及底部電池隔間。IDNet 2 每 SLC 可達 250 點。', '1.6 mm 鋼板埋入式箱體：550 × 250 × 120 mm，面板：580 × 280 mm。', '450 × 170 mm 底板及 GD40-25A-12P 透明蓋端子台：12 極、每極兩螺絲、25 A / 300 VAC、間距 12 mm。', 'Simplex 4099-9004 單動手動發信機、CM-FL1 24 VDC / 12 mA 標示燈及消防電話插孔。'],
        en: ['Three-bay Simplex 4100ES with upper CPU/ES-PS, PDI expansion and a bottom battery compartment. IDNet 2 supports up to 250 points/SLC.', 'Recessed 1.6 mm steel enclosure: 550 × 250 × 120 mm body and 580 × 280 mm faceplate.', '450 × 170 mm mounting plate and GD40-25A-12P clear-cover block: 12 poles, two screws per pole, 25 A / 300 VAC, 12 mm pitch.', 'Simplex 4099-9004 single-action pull station, CM-FL1 24 VDC / 12 mA lamp and firefighter phone jack.']
      },
      sequence: {
        zh: ['L 線示意方向：LB 由總機至 PBL，LA 由 PBL 返回總機；保持極性。', 'F+/F− 供電給 CM-FL1。拉下 4099-9004 後，火警經 IDNet 回報。', '斷開 IDNet 以觀察故障狀態。'],
        en: ['Illustrated Line L direction: LB from FACP to PBL, LA from PBL back to FACP. Preserve pair polarity.', 'F+/F− supplies the CM-FL1 lamp. Pull the 4099-9004 to report an alarm over IDNet.', 'Disconnect IDNet to observe trouble.']
      },
      notes: {
        zh: ['LA、LB 及兩對 F 各用兩個極。2D 可逐芯或成對顯示。', '四對線使用 8 個極。DWG 未編端子號碼，模型位置為示意。'],
        en: ['LA, LB and both F pairs each use two poles. View them by conductor or by pair in 2D.', 'Four pairs use eight poles. Positions illustrate the wiring order because the DWG leaves terminals unnumbered.']
      }
    },

    'idnet-isolator': {
      specs: {
        zh: [
          '4090-9116 IDNet 通訊隔離器：端子 3 +IDNET A、4 −IDNET A、7 +IDNET B、8 −IDNET B；1、2、5、6 留空。任一埠皆可作輸入或輸出。',
          '4090-9116 由 IDNet 供電並通訊，佔 1 個位址，外形 105 × 105 × 35 mm，具狀態 LED。',
          '總機至隔離器或兩隔離器之間線路電阻最大 10 Ω (18 AWG 為 238 m)。',
          '4090-9117 電源隔離器：端子 24VA+、24VA−、24VB+、24VB−、IDNet+、IDNet−。最大 2 A @ 32 VDC，自耗 10 mA，佔 1 個位址，電子開關同時切斷兩極。',
          '專案圖說尚無隔離器配線圖。本課分段方式依 S4090-0005：Class A 迴路每段位於兩隔離器之間。'
        ],
        en: [
          '4090-9116 IDNet Communications Isolator: terminals 3 +IDNET A, 4 −IDNET A, 7 +IDNET B, 8 −IDNET B; pins 1, 2, 5 and 6 unused. Either port can be the input or the output.',
          'The 4090-9116 is powered by and communicates over IDNet, uses one address, measures 105 × 105 × 35 mm and has a status LED.',
          'Maximum 10 Ω of wire between the panel and an isolator or between two isolators (238 m at 18 AWG).',
          '4090-9117 Power Isolator: terminals 24VA+, 24VA−, 24VB+, 24VB−, IDNet+, IDNet−. 2 A maximum at 32 VDC, draws 10 mA, uses one address, and its electronic switch opens both poles.',
          'The project file has no isolator wiring drawing. The sections here follow S4090-0005: on a Class A loop each section sits between two isolators.'
        ]
      },
      sequence: {
        zh: [
          '上電：隔離器以隔離狀態啟動，總機依序命令導通；輸出端短路者維持隔離。',
          '正常：總機經 LA 與 LB 輪詢，2 只探測器、3 只 4090-9116 與 4090-9117 全部上線。',
          '火警：探測器 #2 經 IDNet 將位址回報總機，總機鎖存 ALARM 並執行其他課程之連動。',
          '火災造成第 1 段短路：ISO1 與 ISO2 自動斷開該段兩端。探測器 #1 失聯，總機顯示 TROUBLE 並列出失聯位址；探測器 #2 仍由 LB 方向回報火警。',
          '後端 24 V 短路：4090-9117 切斷 24VB 兩極，前端電源仍供應其他設備。',
          '排除短路後於總機復歸：總機命令隔離器重新導通，迴路恢復正常。'
        ],
        en: [
          'Power-up: the isolators start isolated. The FACP connects them one after another; any output that is shorted stays isolated.',
          'Normal: the FACP polls through LA and LB. Both detectors, three 4090-9116 and the 4090-9117 are online.',
          'Fire: smoke detector #2 reports its address to the FACP over IDNet. The FACP latches ALARM and runs the programmed interlocks shown in the other lessons.',
          'Fire shorts the wiring in section 1: ISO1 and ISO2 open both ends of that section. Detector #1 is lost, the FACP shows TROUBLE and lists the lost address. Detector #2 still reports the fire through LB.',
          '24 V short downstream: the 4090-9117 opens both 24VB poles and the supply ahead of it keeps feeding other devices.',
          'Repair the short and reset at the FACP: the panel tells the isolators to reconnect and the loop returns to normal.'
        ]
      },
      notes: {
        zh: [
          '單點斷線不會使隔離器動作。Class A 迴路可由另一方向連線，總機顯示 TROUBLE。',
          '位於短路段內的設備無法回報火警，建議按樓層或分區設置隔離器以限制失聯數量。'
        ],
        en: [
          'A single open wire does not trip the isolators. On a Class A loop every device stays online from the other side and the FACP shows TROUBLE.',
          'Devices inside a shorted section cannot report a fire. Place isolators per floor or per zone to limit how many devices can be lost.'
        ]
      }
    },

    'horn-strobe': {
      specs: {
        zh: [
          '端子台 GD40-25A-12P：LA+ LA− LB+ LB− SS+ SS−。EPS 24 VDC 以 SS 線 (2.0 mm² FR) 供電；RM 至聲光警報之控制線為 AB 線 (1.6 mm² HR)，依 3.Cable.dwg。',
          'RM 4090-9002 繼電器 IAM：3 +IDNET、4 −IDNET、5 N.C.、6 COM、7 N.O.；1、2、8 留空。接點 2 A @ 24 VDC。',
          '三只 System Sensor L 系列聲光警報 (紅色，24 VDC) 並聯，每只兩端子 + 與 −。實際電流依設定之 candela 與音量查型錄。',
          '聲光迴路經 RM 接點，無終端電阻，總機無法偵測至聲光警報之斷線。'
        ],
        en: [
          'GD40-25A-12P block: LA+ LA− LB+ LB− SS+ SS−. The 24 VDC EPS feeds the horn strobes over Line SS (2.0 mm² FR); the control wire from the RM to the horn strobes is Line AB (1.6 mm² HR) per 3.Cable.dwg.',
          'RM 4090-9002 Relay IAM: 3 +IDNET, 4 −IDNET, 5 N.C., 6 COM, 7 N.O.; pins 1, 2 and 8 unused. Contact 2 A @ 24 VDC.',
          'Three System Sensor L-Series horn strobes (red, 24 VDC) in parallel, each with a + and a − terminal. The actual current depends on the candela and volume settings, see the catalogue.',
          'The horn strobe circuit runs through the RM contact, so it has no EOL resistor. The FACP cannot detect a broken wire to a horn strobe.'
        ]
      },
      sequence: {
        zh: [
          '待機：RM 未動作，6–7 (NO) 開路，三只聲光警報無電。總機經 IDNet 監視 RM 位址。',
          '火警：總機收到探測器或手動報警，鎖存 ALARM 並命令該區 RM。6–7 閉合，+24 V 由 EPS 經 6–7 至三只聲光警報，同時鳴響與閃光。',
          '於總機按靜音：RM 釋放，聲光停止，但總機仍為 ALARM；新火警發生時再次動作。',
          '火警解除後於總機復歸：RM 復歸，6–7 開路。',
          'EPS 失電：總機顯示電源 TROUBLE；此時若發生火警，RM 仍動作但聲光無法鳴響。'
        ],
        en: [
          'Standby: the RM is idle, contact 6–7 (NO) is open and the three horn strobes have no power. The FACP supervises the RM address over IDNet.',
          'Fire: the FACP receives the alarm (detector or manual station), latches ALARM and operates that zone\'s RM. Contact 6–7 closes, +24 V runs from the EPS through 6–7 to the three horn strobes, which sound and flash together.',
          'Silence at the FACP: the RM releases and the horn strobes stop, but the panel stays in ALARM. A new alarm sounds them again.',
          'When the fire is out, reset at the FACP: the RM returns to standby and 6–7 opens.',
          'EPS lost: the FACP shows a supply TROUBLE; if a fire starts now the RM still closes but the horn strobes stay silent.'
        ]
      },
      notes: {
        zh: [
          '必須由端子 7 (NO) 輸出。若誤接 5 (NC)，平時持續鳴響，火警時反而停止。',
          '− 線由端子台直接至三只聲光警報，不經 RM。逐台串接，不在中途分歧。'
        ],
        en: [
          'Take the output from pin 7 (NO). On pin 5 (NC) the horn strobes would sound all the time and stop during a fire.',
          'The − wire runs straight from the domino to the three horn strobes, not through the RM. Loop from device to device, without splicing branches midway.'
        ]
      }
    },

    'magnetic-door-lock': {
      specs: {
        zh: [
          '端子台 GD40-25A-12P：LA+ LA− LB+ LB− R+ R−。EPS 24 VDC 供應 R+/R−。R 為防火門磁力門扣電源 (S 為排煙閘門電源)。',
          'RM 4090-9002 繼電器 IAM：3 +IDNET、4 −IDNET、5 N.C.、6 COM、7 N.O.；1、2、8 留空。C 接點 2 A @ 24 VDC，黑色塑膠外殼，鍍鋅鋼板安裝板，裝於 4" 方型盒。',
          'IDNet Class A 迴路於 RM 往返：LA+ 與 LB+ 共接端子 3，LA− 與 LB− 共接端子 4。',
          '磁力門扣 ER/D × 2：圓形電磁鐵裝於牆面嵌入面板，圓形吸附座裝於門扇。24 VDC，待機每只 0.05 A，火警 0 A (型錄 3-45)。斷電即釋放 (fail-safe)。',
          '1 小時鋼製防火門，門框 1800 × 2100，雙扇各 900，朝避難方向開啟，每扇裝自動關門器，附順位器、撥桿把手及「非本公司人員 請勿進入」標示。',
          'ER 輸出迴路無終端電阻，總機無法偵測 ER 線路斷線。'
        ],
        en: [
          'GD40-25A-12P block: LA+ LA− LB+ LB− R+ R−. The 24 VDC EPS feeds R+/R−. Code R supplies the door holders (S supplies the dampers).',
          'RM 4090-9002 Relay IAM: 3 +IDNET, 4 −IDNET, 5 N.C., 6 COM, 7 N.O.; pins 1, 2 and 8 unused. Form C 2 A @ 24 VDC, black thermoplastic housing, galvanized mounting plate, 4" square box.',
          'IDNet Class A loop out and back at the RM: LA+ and LB+ share pin 3, LA− and LB− share pin 4.',
          'ER/D door holder × 2: round electromagnet on a flush wall plate, round armature on the leaf. 24 VDC, 0.05 A each in standby, 0 A in alarm (catalogue 3-45). Releases on power loss (fail-safe).',
          '1-hour steel fire door, 1800 × 2100 frame, two 900 leaves opening toward the escape route, a closer on each leaf, a sequence coordinator 順位器, lever handles and the sign "非本公司人員 請勿進入".',
          'The ER circuit has no EOL, so the FACP cannot detect a broken wire to an ER.'
        ]
      },
      sequence: {
        zh: [
          '待機：RM 未動作，5–6 (NC) 閉合。R+ 直接並聯供電給 ER#1 與 ER#2，R− 經 5–6 至兩只 ER。推門吸附於電磁鐵，門保持開啟供人員通行。',
          '火警：總機鎖存火警訊號並經 IDNet 命令 RM 動作。5–6 斷開，兩只 ER 失電，關門器將兩扇門關閉 (順位器使左側副扇先關、右側主扇後關)，以區劃防火區劃。',
          '解除火警輸入後於總機復歸：RM 復歸，5–6 再度閉合，ER 通電，但門仍保持關閉，直到人員再將門推回吸附。',
          'EPS 失電：兩只 ER 失電，防火門自動關閉 (斷電安全)，總機顯示電源異常。'
        ],
        en: [
          'Standby: the RM is idle and 5–6 (NC) is closed. R+ feeds ER#1 and ER#2 in parallel, R− runs through 5–6 to both ERs. Push the leaves onto the magnets and the door stays open for people to pass.',
          'Fire: the FACP latches the fire signal and operates the RM over IDNet. 5–6 opens, both ERs release and the closers shut both leaves (the sequence coordinator closes the left inactive leaf first, the right active leaf last) to separate the fire compartments.',
          'Clear the fire input, then Reset at the FACP: the RM returns, 5–6 closes again and the ERs are powered, but the door stays shut until someone pushes the leaves back onto the holders.',
          'EPS power lost: both ERs release, the door closes (fail-safe) and the FACP reports a power fault.'
        ]
      },
      notes: {
        zh: [
          '嚴禁誤接至端子 7 (NO)：待機時 ER 無電，門無法保持開啟；火警時 RM 閉合 6–7 反而使 ER 通電，違反 fail-safe 原則。',
          '配線依共通規則繪製 (docs/QUY_TAC_HIEN_THI_DAY_3D.md)，以第 12 課為標準。已移除門禁電磁鎖 (第 11 題)。'
        ],
        en: [
          'Never wire to pin 7 (NO): in standby the ERs have no power and cannot hold the door, and on alarm the RM closes 6–7 and powers them, which breaks the fail-safe rule.',
          'Wires follow the common rules (docs/QUY_TAC_HIEN_THI_DAY_3D.md) with lesson 12 as the standard. The access-control maglock was removed (question 11).'
        ]
      }
    },

    'elevator-recall': {
      specs: {
        zh: [
          'RM 4090-9002：IDNet 接 3、4；乾接點 6 (COM) 與 7 (NO) 以兩線接至電梯控制盤 (TT-2506068 電梯圖)。',
          '電梯側自備控制電壓。火警系統僅提供乾接點，不送 24 V。',
          '圖說未標示電梯盤端子號。本課 COM 與「火警」為功能名稱，施工時依電梯廠商端子號。',
          '6–7 迴路無終端電阻，總機無法偵測至電梯盤之斷線。'
        ],
        en: [
          'RM 4090-9002: IDNet on 3 and 4; dry contact 6 (COM) and 7 (NO) runs on two wires to the elevator controller (TT-2506068, 電梯 drawing).',
          'The elevator side supplies its own control voltage. The fire alarm system gives a dry contact only and sends no 24 V.',
          'The drawing gives no terminal numbers on the elevator controller. COM and 火警 here are function names; use the elevator maker\'s numbers on site.',
          'The 6–7 circuit has no EOL, so the FACP cannot detect a broken wire to the elevator controller.'
        ]
      },
      sequence: {
        zh: [
          '待機：6–7 開路，電梯正常服務。',
          '火警：總機鎖存 ALARM 並命令 RM，6–7 閉合，電梯盤收到「火警」訊號。',
          '電梯盤取消所有呼叫，電梯直駛避難層 (本課為 1F)，開門並保持開啟，不再接受呼叫。',
          '乘客由避難路徑離開。消防人員需使用時，以鑰匙切換電梯上的消防開關。',
          '火警解除後於總機復歸：6–7 開路，電梯依廠商程序恢復正常服務。'
        ],
        en: [
          'Standby: contact 6–7 is open and the elevator runs in normal service.',
          'Fire: the FACP latches ALARM and operates the RM. Contact 6–7 closes and the elevator controller receives the 火警 signal.',
          'The controller cancels every call, sends the car straight to the refuge floor (避難層, 1F here), opens the doors, holds them open and ignores further calls.',
          'Passengers leave by the escape route. Firefighters who need the car use the key switch on the elevator\'s own operating panel.',
          'When the fire is out, reset at the FACP: 6–7 opens and the elevator returns to normal service by the maker\'s procedure.'
        ]
      },
      notes: {
        zh: [
          '依圖使用 NO 6–7。若誤接 5 (NC)，平時電梯即被召回 1F，火警時反而解除。',
          '電梯直駛避難層並保持開門之動作，參考國土管理署施工規範第 14210 章 2.15.5，因專案資料無電梯文件。'
        ],
        en: [
          'Use NO contact 6–7 as drawn. On pin 5 (NC) the car is recalled to 1F in normal conditions and released during a fire.',
          'The recall to the refuge floor with doors held open follows Taiwan\'s national specification chapter 14210, item 2.15.5, because the project file has no elevator document.'
        ]
      }
    },

    'water-tank-low': {
      specs: {
        zh: [
          'IM 4090-9001：1 +IDNET、2 −IDNET、3 IN−、4 IN+。4 與 3 接「水池減水警報」接點 (TT-2506068 圖 1)。',
          '終端電阻 6.8 kΩ ½ W 並聯於接點，裝於浮球側。IM 至接點線長最大 152 m (S4090-0001)。',
          '浮球開關為乾接點型，選用低水位閉合。專案資料未載明型號。',
          '本課低水位與復歸水位 (25 % 與 40 %) 為示意值，實際依水池計算。'
        ],
        en: [
          'IM 4090-9001: 1 +IDNET, 2 −IDNET, 3 IN−, 4 IN+. Pins 4 and 3 go to the low-level contact 水池減水警報 (TT-2506068, drawing 1).',
          'A 6.8 kΩ ½ W end-of-line resistor sits across the contact at the float switch. The wire from the IM to the contact is 152 m maximum (S4090-0001).',
          'The float switch is a dry-contact type set to close at low level. The project file gives no model.',
          'The low-level and return points used here (25 % and 40 %) are illustrative; the real ones come from the tank calculation.'
        ]
      },
      sequence: {
        zh: [
          '待機：水池滿水，浮球接點開路，IM 量測 6.8 kΩ，總機正常。',
          '火警：消防泵浦 (第 10 課) 抽水供應撒水頭與消防栓，水位逐漸下降。',
          '水位降至警報點：浮球接點閉合，IM 量測約 0 Ω 並回報總機。總機顯示 SUPERVISORY「水池減水警報」並鳴響，通知值班人員補水。',
          '泵浦持續運轉：減水訊號不會停止消防泵浦，也不會觸發火警。',
          '補水超過復歸水位後浮球接點開路，於總機復歸清除 SUPERVISORY。',
          '斷線或 6.8 kΩ 遺失：IM 量測為開路，總機顯示 TROUBLE，且無法得知減水訊號。'
        ],
        en: [
          'Standby: the tank is full, the float contact is open and the IM reads 6.8 kΩ. The FACP is normal.',
          'Fire: the fire pump (Lesson 10) draws water for the sprinklers and hydrants and the tank level drops.',
          'At the low point the float closes its contact, the IM reads about 0 Ω and reports to the FACP. The panel shows SUPERVISORY 水池減水警報 and sounds, so the staff on duty can refill the tank.',
          'The pump keeps running: the low-water signal neither stops the fire pump nor raises a fire alarm.',
          'Refill past the return level and the float opens again. Reset at the FACP to clear SUPERVISORY.',
          'Broken wire or missing 6.8 kΩ: the IM reads open, the FACP shows TROUBLE and can no longer see the low-water signal.'
        ]
      },
      notes: {
        zh: [
          '6.8 kΩ 應裝於浮球端，不可裝在 IM 端子，否則線路斷線時總機仍顯示正常。',
          '本課回報 SUPERVISORY (消防設備監視)，並非 ALARM。'
        ],
        en: [
          'Fit the 6.8 kΩ at the float switch, not at the IM. At the IM, a broken wire to the float would still read normal.',
          'This lesson reports SUPERVISORY (fire protection equipment supervision), not ALARM.'
        ]
      }
    },

    'sprinkler-waterflow': {
      // Bài 9 dựng lại theo 4.1 SO DO DAU DAY ALARM VALVE.dwg
      specs: {
        zh: ['GD40 端子台：L+ L− L+ L− S+ S−。EPS 24 VDC 供應 S+/S−，由端子台改接 MS 線 (1.6 mm² × 2C) 供電警鈴。',
          'IO 4090-9118：3/4 IDNet，6 COM 接 S+，7 NO 接警鈴 (+)，1/2 監視壓力開關。',
          '警鈴（蜂鳴器）中美 CM-FB4：24 VDC 40 mA，Ø102 mm，90 dB 以上。端子 + / −。',
          '壓力開關 TYCO TPS10X2（雙 SPDT，4–8 psi）。端子依圖面 + / −，6.8 kΩ 終端電阻位於開關盒內。',
          '制水閥 OS&Y DUYAR T-1425 + 監視開關 DOSY-2。IM 4 → COM，IM 3 → NO，6.8 kΩ 位於 DOSY-2 盒內。',
          '流水檢知裝置 PROTECTOR Model H (H100-FF)：100 NB，法蘭，垂直安裝，附延遲室 RC-9 之變壓配件。'],
        en: ['GD40 terminal block: L+ L− L+ L− S+ S−. The EPS feeds 24 VDC to S+/S−; from the block an MS cable (1.6 mm² × 2C) supplies the bell.',
          'IO 4090-9118: 3/4 IDNet, 6 COM takes S+, 7 NO feeds the bell (+), 1/2 supervises the pressure switch.',
          'Bell (蜂鳴器 / alarm bell) Chung Mei CM-FB4: 24 VDC 40 mA, Ø102 mm, ≥ 90 dB. Terminals + / −.',
          'Pressure switch TYCO TPS10X2 (two SPDT sets, 4–8 psi). Terminals + / − per the drawing; the 6.8 kΩ EOL sits inside the switch.',
          'OS&Y gate valve DUYAR T-1425 with DOSY-2 supervisory switch. IM 4 → COM, IM 3 → NO, 6.8 kΩ inside DOSY-2.',
          'Alarm valve PROTECTOR Model H (H100-FF): 100 NB, flanged, vertical, variable-pressure trim with RC-9 retard chamber.']
      },
      sequence: {
        zh: ['火警：總機收到火警，IO 6–7 由常開變閉合，警鈴 CM-FB4 鳴響。總機火警信號解除後 IO 6–7 復開，警鈴停止。',
          '火災使撒水頭破裂：水流經流水檢知裝置，壓力開關由 NO 變閉合，IO 1–2 回報流水（系統放水滅火中）。',
          '平時若制水閥 OS&Y 被關閉：DOSY-2 的 COM–NO 閉合，IM 3–4 回報總機異常。',
          '制水閥關閉時撒水頭破裂：壓力下降而無水補充，壓力開關動作，IO 1–2 回報總機異常。'],
        en: ['Fire: the FACP receives a fire signal, IO 6–7 changes from open to closed and the CM-FB4 bell rings. When the fire signal at the FACP is switched off, IO 6–7 opens again and the bell stops.',
          'Fire bursts a sprinkler head: water flows through the alarm valve, the pressure switch changes NO → closed and IO 1–2 reports waterflow (system discharging).',
          'With no fire, if the OS&Y gate valve is shut: DOSY-2 closes COM–NO and IM 3–4 reports a fault to the FACP.',
          'A head bursts while the gate valve is shut: pressure drops with no make-up water, the pressure switch operates and IO 1–2 reports a fault.']
      },
      notes: {
        zh: ['IM 僅作監視，不能控制設備。', '配線依共用 3D 規則 (docs/QUY_TAC_HIEN_THI_DAY_3D.md)，以第 12 課為準。'],
        en: ['The IM only supervises; it cannot control equipment.', 'Wires follow the shared 3D rules (docs/QUY_TAC_HIEN_THI_DAY_3D.md), lesson 12 standard.']
      }
    },

    'fire-pump': {
      specs: {
        zh: ['GD40 端子台：LA+ LA− LB+ LB−。封閉 IDNet 迴路：LA 經 IO#1 → IO#2 → IM#1 → IM#2 回到 LB。圖面無 EPS。',
          '泵浦控制盤 12 個端子依圖面順序：RUN 運轉監視、START 泵浦啟動、LOW 缺水監視、STOP 泵浦停止、OVL 過載監視、PWR 電源故障。',
          'START／STOP：IO 6 COM – 7 NO 乾接點，無終端電阻，5 NC 預留。',
          'RUN、LOW (IO 1/2) 與 OVL、PWR (IM 4/3)：NO 接點，6.8 kΩ 終端電阻跨接於泵浦控制盤內。平時 6.8 kΩ，動作時 ≈ 0 Ω。',
          'EVERGUSH FF 系列泵浦組 (型號依設計)：主泵、穩壓泵、壓力罐及控制盤，盤面有 Run／Stop／Overload 指示燈與 Manual／Stop／Auto 切換開關。'],
        en: ['GD40 terminal block: LA+ LA− LB+ LB−. Closed IDNet loop: LA runs through IO#1 → IO#2 → IM#1 → IM#2 and returns on LB. The drawing has no EPS.',
          'Pump panel, 12 terminals in drawing order: RUN 運轉監視, START 泵浦啟動, LOW 缺水監視, STOP 泵浦停止, OVL 過載監視, PWR 電源故障.',
          'START / STOP: IO 6 COM – 7 NO dry contacts, no EOL; 5 NC is spare.',
          'RUN, LOW (IO 1/2) and OVL, PWR (IM 4/3): NO contacts with a 6.8 kΩ EOL across the pair inside the pump panel. Normal reads 6.8 kΩ, operated reads ≈ 0 Ω.',
          'EVERGUSH FF-series pump set (model per design): main pump, jockey pump, pressure tank and control panel with Run / Stop / Overload lamps and a Manual / Stop / Auto selector.']
      },
      sequence: {
        zh: ['火警：總機下令，IO#1 閉合 6–7 至泵浦啟動。切換開關在 Auto 時泵浦盤才接受指令。',
          '泵浦運轉：運轉監視接點閉合，IO#1 1–2 讀到 ≈ 0 Ω，總機顯示泵浦運轉。',
          '停止指令：總機閉合 IO#2 6–7 至泵浦停止，由泵浦盤邏輯停機。啟動指令於總機復歸。',
          '全程監視缺水 (IO#2)、過載 (IM#1)、電源故障 (IM#2)。斷線或缺終端電阻時模組讀到 OPEN 並報異常。'],
        en: ['Fire: the FACP commands IO#1 to close 6–7 into PUMP START. The pump panel accepts it only in Auto.',
          'Pump running: the run contact closes, IO#1 1–2 reads ≈ 0 Ω and the FACP shows the pump running.',
          'Stop: the FACP closes IO#2 6–7 into PUMP STOP and the panel stops by its own logic. Reset the start command at the FACP.',
          'Low water (IO#2), overload (IM#1) and power failure (IM#2) stay supervised. An open wire or missing EOL reads OPEN and reports a trouble.']
      },
      notes: {
        zh: ['泵浦盤端子名稱依圖面文字，已於 CAU_HOI_BAI_10_PHONG_BOM.md 確認。EVERGUSH 型錄無端子圖。',
          '圖面未標線種：IDNet 迴路以 L 表示，泵浦盤配線以 L1 示意，依端子評分。',
          '模組只傳送訊號給泵浦盤，不模擬消防泵浦的運轉流程。'],
        en: ['Pump panel terminal names follow the drawing text, confirmed in CAU_HOI_BAI_10_PHONG_BOM.md. The EVERGUSH catalogue has no terminal diagram.',
          'The drawing gives no cable codes: the IDNet loop is shown as L and the pump-panel conductors as L1, graded by endpoint.',
          'The modules only signal the pump panel; the fire pump process itself is not simulated.']
      }
    },

    'indoor-smoke-damper': {
      specs: { zh: ['GD40 端子台：L+ L− L+ L− S+ S− S+ S−。EPS 24 VDC 供應 S+/S−。', '閘門控制盤：關、共、開及兩個移報端子。6.8 kΩ 終端電阻位於盤內，跨接移報。', '手動開關：COM、NO、NC。IM 3/4 接 COM–NO，6.8 kΩ 位於盒內，NC 預留。', '外形依現場照片：吊頂式白色框與水平百葉，控制盤位於框底。'],
        en: ['GD40 terminal block: L+ L− L+ L− S+ S− S+ S−. The EPS supplies 24 VDC to S+/S−.', 'Damper control panel: Close, COM, Open and two feedback (移報) terminals. Its 6.8 kΩ EOL sits inside, across the feedback pair.', 'Manual switch: COM, NO, NC. IM 3/4 lands on COM–NO with an internal 6.8 kΩ EOL; NC is spare.', 'Form follows the site photo: a white ceiling damper with horizontal louvres and the control box along the bottom edge.'] },
      sequence: { zh: ['待機：S+ 經 IO 6–5 供電至「關」，S− 接「共」。', '火警：總機命令 IO 切至 6–7 供電至「開」。全開後移報閉合，IO 1/2 回報總機。', '按下手動開關：COM–NO 閉合，IM 回報 4100ES，總機經 IO 開啟。放開仍保持，於總機復歸。'],
        en: ['Standby: S+ through IO 6–5 energizes CLOSE; S− returns on COM.', 'Fire: the FACP switches the IO to 6–7 and energizes OPEN. At full travel the feedback contact closes into IO 1/2.', 'Manual switch: COM–NO closes, the IM reports to the 4100ES and the panel opens the damper through the IO. The command latches until reset at the FACP.'] },
      notes: { zh: ['端子名稱取自 6. DAMPER 圖面文字，配線依第 12 課已確認的接法。', '配線依共用 3D 規則 (docs/QUY_TAC_HIEN_THI_DAY_3D.md)。'],
        en: ['Terminal names are taken from the 6. DAMPER drawing; wiring follows the arrangement confirmed in lesson 12.', 'Wires follow the shared 3D rules (docs/QUY_TAC_HIEN_THI_DAY_3D.md).'] }
    },

    'dual-smoke-dampers': {
      specs: { zh: ['大樓 110 VAC 供應 EPS，備用電池與輸出 24 VDC。', 'IO 1/2 監視兩個並聯定位接點。IM 3/4 監視按鈕。各自的 6.8 kΩ 位於外殼內。', '外形參考上宜 SY-M-01UL 與 SY-P-001，接線依專案。', '外形依現場照片：嵌牆式閘門，米色鋼框與水平平行百葉。控制箱橫跨整個框寬：進風防火閘門在上方，排煙閘門在下方。箱蓋有名牌、紅色指示燈，進風閘門另有「按」鈕。開蓋可見馬達、黃色端子台、繼電器與模組。'],
        en: ['Building 110 VAC supplies the battery-backed EPS. Field equipment receives 24 VDC.', 'IO 1/2 monitors parallel end switches. IM 3/4 monitors the push station. Each circuit has its own internal 6.8 kΩ EOL.', 'Form references: Shang Yi SY-M-01UL and SY-P-001. Terminals follow the project drawing.', 'Form follows the site photos: wall-recessed dampers with a cream steel frame and parallel horizontal louvres. A full-width control box sits on top of the make-up air damper and at the bottom of the exhaust damper. The cover carries a nameplate, a red indicator and, on the make-up air damper, a push plate. Open it to see the motor, yellow terminal strip, socketed relay and module.'] },
      sequence: { zh: ['平時供電到關，火警時切換到開。', '按鈕 3–4 → IM → 總機 → IO。放開仍保持，於總機復歸。', '任一閘門全開即回報。'],
        en: ['Standby energizes CLOSE. A panel command selects OPEN and powers station pins 1/2.', 'Manual 3–4 → IM → FACP → IO. Release the input, then reset at the panel.', 'Either fully open damper operates the shared return.'] },
      notes: { zh: ['關線在按鈕盒內預留。按鈕 5 NC 不接入 IM。圖中未標線種的回報線以 L1 示意，依端子評分。'], en: ['The CLOSE conductor is parked separately in the station. Station terminal 5 NC is unused. Unmarked feedback conductors are illustrated as L1 and graded by endpoint.'] }
    },
    'smoke-exhaust-fan': {
      specs: {
        zh: ['端子台 GD40：LA+ LA− LB+ LB−。IDNet 迴路：總機 LA → IO1 → IM1 → IO2 → IM2 → 總機 LB。本課不使用 EPS。',
          '排煙風機控制盤：START1/START2 啟動點、RUN1/RUN2 運轉監視（接觸器 NO 接點）、FLT1/FLT2 故障監視（積熱電驛 NO 接點）。兩只 6.8 kΩ 終端電阻裝於盤內端子台。',
          'IO 6 COM / 7 NO 以乾接點閉合啟動點，控制電源由風機盤自備。IO 1/2 停止時 6.8 kΩ、運轉時 ≈ 0 Ω。IM 4/3 平時 6.8 kΩ、故障時 ≈ 0 Ω。',
          'System Fan SAD-T8：圓筒軸流式、直結傳動，3–4 kW、4 極、380 V、29 000–42 000 m³/h、Ø800。耐熱馬達 250–300 °C 2 小時。三相動力線僅示意，不計分。'],
        en: ['GD40 terminal block: LA+ LA− LB+ LB−. IDNet loop: FACP LA → IO1 → IM1 → IO2 → IM2 → FACP LB. This lesson uses no EPS.',
          'Fan control panel 排煙風機控制盤: START1/START2 fan start (啟動點), RUN1/RUN2 run monitoring (contactor NO), FLT1/FLT2 fault monitoring (overload relay NO). Both 6.8 kΩ EOLs sit on the panel terminal strip.',
          'IO 6 COM / 7 NO closes a dry contact into the fan start input; the panel supplies its own control power. IO 1/2 reads 6.8 kΩ stopped and ≈ 0 Ω running. IM 4/3 reads 6.8 kΩ normal and ≈ 0 Ω on a fault.',
          'System Fan SAD-T8: round-case axial fan, direct drive, 3–4 kW, 4-pole, 380 V, 29,000–42,000 m³/h, Ø800, fire-rated motor 250–300 °C for 2 h. The 3-phase power cable is illustrative and not graded.'] },
      sequence: {
        zh: ['待機：IO 6–7 開路，兩台風機停止。各盤 IO 1/2 與 IM 3/4 均為 6.8 kΩ。',
          '火警：4100ES 同時閉合 IO1 與 IO2 的 6–7。盤面在自動時啟動風機，接觸器閉合 RUN1–RUN2，IO 回報運轉。',
          '火警訊號解除時 IO 打開 6–7，風機停止。積熱電驛跳脫時風機停止，FLT1–FLT2 閉合，IM 回報故障。有命令但 IO 收不到運轉回報（盤面停止、接觸器未吸合）時總機顯示故障。'],
        en: ['Standby: IO 6–7 open, both fans stopped. Each panel reads 6.8 kΩ on IO 1/2 and IM 3/4.',
          'Fire: the 4100ES closes 6–7 on IO1 and IO2 together. A panel in Auto starts its fan, the contactor closes RUN1–RUN2 and the IO reports the run.',
          'When the fire input clears, the IO opens 6–7 and the fans stop. An overload trip stops the fan, closes FLT1–FLT2 and the IM reports a fault. A command without run feedback (panel Off, contactor not pulled in) shows as a trouble.'] },
      notes: {
        zh: ['風機盤端子名稱依 7. FAN 圖面：啟動點、運轉監視、故障監視。圖面未標線種：IDNet 迴路以 L 線表示，往風機盤三組線路以 L1 示意。', '配線依通用規則（docs/QUY_TAC_HIEN_THI_DAY_3D.md，以第 12 課為準）。'],
        en: ['Panel terminal names follow the 7. FAN drawing: 啟動點, 運轉監視, 故障監視. The drawing gives no cable codes: the IDNet loop is drawn as Line L and the three panel circuits as Line L1.', 'Wiring follows the common rules (docs/QUY_TAC_HIEN_THI_DAY_3D.md, lesson 12 standard).'] }
    },

    'parking-fire-shutter': {
      specs: {
        zh: [
          '4100ES 的 IDNet LA± 經端子台接至 IO 3/4，串接至 MM 3/4，再經端子台 LB± 回到 4100ES。P 線 24 VDC 由 4100ES 經端子台 P± 接至 MM 1/2。',
          'IO 6（COM）和 7（NO）接至控制盤 L+ 和 L−，10 kΩ 電阻跨接於控制盤內的 L+ 和 L−。下降 NO/COM 接至捲門組件。',
          'IO 1–2 直接監視定位開關常開接點 13–14，6.8 kΩ 電阻跨接在開關兩端。',
          'Schneider XCKD2118N12：30 × 30 × 73 mm 金屬本體、塑膠滾輪搖臂、13–14 常開和 21–22 常閉接點。',
          'MM 7–8 監視兩只 CM-WS25L；3.3 kΩ 電阻跨接在第二只探測器 L2–C2。'
        ],
        en: [
          '4100ES IDNet LA± runs through the terminal block to IO 3/4, continues to MM 3/4, then returns through terminal block LB± to the 4100ES. The 24 VDC P line runs 4100ES → terminal block P± → MM 1/2.',
          'IO 6 (COM) and 7 (NO) go to panel L+ and L−. The 10 kΩ resistor bridges L+ and L− inside the shutter panel. Descent NO/COM goes to the shutter assembly.',
          'IO 1–2 monitors the normally open limit contact 13–14 directly. The 6.8 kΩ resistor bridges 13–14 at the switch.',
          'Schneider XCKD2118N12 uses a 30 × 30 × 73 mm metal body, a plastic roller lever, 13–14 NO and 21–22 NC contacts.',
          'MM 7–8 monitors two CM-WS25L detectors. The 3.3 kΩ resistor bridges L2–C2 at the second detector.'
        ]
      },
      sequence: {
        zh: [
          '1. 停車場探測器或總機確認火警，IO 6–7 閉合並觸發捲門下降。',
          '2. 捲門到達下限後停止，定位開關 13–14 閉合並回報 IO 1–2。'
        ],
        en: [
          '1. An alarm or command from the FACP closes IO 6–7 to lower the shutter.',
          '2. At the lower limit the curtain stops. Contact 13–14 closes and reports to IO 1–2.'
        ]
      },
      notes: {
        zh: ['門旁的上升／停止／下降按鈕及控制盤 FB NO/COM 端子留空。', 'DWG 標示定位功能。3D 外觀與接點編號採用型錄中的 XCKD2118N12 作為示例。', '3.3 kΩ 終端電阻位於第二只探測器上方。', '端子台 GD40-25A-12P 位於 IO 與 MM 旁，與圖面端子台位置相同。每條 IDNet 與 P 線導線各佔一個端子。'],
        en: ['The local Up/Stop/Down station and the panel FB NO/COM terminals are unwired.', 'The DWG identifies the position function. The 3D model and contact numbering use XCKD2118N12 from the catalogue as a reference.', 'The 3.3 kΩ end-of-line resistor sits above the second detector.', 'The GD40-25A-12P terminal block sits beside the IO and MM, as in the drawing. Every IDNet and P-line conductor lands on its own terminal.']
      }
    },

    'multi-shutter-relays': {
      specs: {
        en: ['Standby supply runs from S+ through IO 6–7 to K1 and K2 pin 13. S− goes to pin 14 on both sockets.', 'Each relay connects pin 8 to L+ and 12 to L−. A 10 kΩ resistor bridges the cabinet input.', 'DOWN NO/COM terminate at the spare input pair in each limit enclosure. Each has a 6.8 kΩ resistor. Drawing 2.1 returns the first enclosure to IO 1–2.'],
        zh: ['待機時 S+ 經 IO 6–7 送到 K1、K2 的 13，S− 接兩只底座的 14。', '各繼電器 8 接 L+、12 接 L−，盤內跨接 10 kΩ。', '下降 NO/COM 接定位盒內兩個預留端子。各盒內有 6.8 kΩ，圖 2.1 由門一回接 IO 1–2。']
      },
      sequence: {
        en: ['Standby: IO 6–7 closed, both coils energized, 4–12 closed and 8–12 open.', 'On fire alarm the IO switches to 5–7. Both coils release and 8–12 closes, commanding both shutters to descend.', 'Each shutter operates its local limit. The IO reports shutter 1 to the FACP.'],
        zh: ['待機時 IO 6–7 導通、雙線圈帶電、4–12 閉合、8–12 斷開。', '火警時 IO 切至 5–7，雙線圈失電、8–12 閉合，雙門同時下降。', '各門觸動定位開關，IO 將門一到位訊號送至總機。']
      },
      notes: {
        en: ['Terminal states follow the operating sequence in section 5 of the project response.', 'Open either relay box to inspect the separated body, wired socket and terminals. The local button stations are unwired.'],
        zh: ['端子狀態依專案回覆第 5 項的動作順序顯示。', '開啟各繼電器盒可分開檢視本體、底座及接線。就地按鈕未接線。']
      }
    },

    'atrium-panel-link': {
      specs: {
        zh: [
          '防災中心並列兩座 4100ES：左為火警受信總機，右為放水型中央控制盤 (23 組分區按鍵與燈)。本課範例區為 C1、4F-1、現場操作盤 1L。',
          '火警總機 ↔ 中央控制盤：IO1 6–7 →「啟動點」；IO1 1–2 ←「故障」附 6.8 kΩ；MM1 4090-9101 7–8 ←「運轉監視」附 3.3 kΩ，MM1 電源 1/2 取自 P 線 24 VDC。',
          '中央控制盤 ↔ 現場操作盤 4009-9201 (360 × 660 × 180 mm)：SB/SA 1.25 mm² × 2C 隔離線，Class A 迴路，最長 750 m。SCN、SCM 電源 2.0 mm² × 2C FR，最長 100 m。',
          '模組箱：TB1–2 SB 進、TB3–4 SB 回、TB5–6 SCN、TB7–8 SCM、TB9–10 聲光警報 SDH、TB11–12 火焰探測器 SDD、TB13–14 四線式探測器電源 (空置)、TB15–16 電磁閥 SDR、TB17–18 壓力開關 SDP。',
          '箱內：4090-9101 (火焰)、4090-9118 (警報與壓力)、4090-9005 SRP (啟動閥)、4090-9002 (NC 5–6，按放水停止時切斷電磁閥)。',
          '1L 區設備：NITTAN PR2B-P-009 火焰探測器 2 只、Parker 7321B 電磁閥 24 VDC 16 W、Potter PS10 壓力開關、Protector H3 一齊開放閥、PROW090 × 4 與 PROJ100 × 1 放水頭。'
        ],
        en: [
          'Two 4100ES cabinets stand side by side in 防災中心: 火警受信總機 on the left and 放水型中央控制盤 with 23 zone keys and lamps on the right. The sample zone is C1, 4F-1, local panel 1L.',
          'FACP ↔ central panel: IO1 6–7 → 啟動點; IO1 1–2 ← 故障 with 6.8 kΩ; MM1 4090-9101 7–8 ← 運轉監視 with 3.3 kΩ, MM1 powered on 1/2 from Line P 24 VDC.',
          'Central panel ↔ local panel 4009-9201 (360 × 660 × 180 mm): shielded SB/SA cable 1.25 mm² × 2C, Class A loop, 750 m at most. SCN and SCM supplies 2.0 mm² × 2C FR, 100 m at most.',
          'Module box: TB1–2 SB in, TB3–4 SB return, TB5–6 SCN, TB7–8 SCM, TB9–10 horn strobe SDH, TB11–12 flame detectors SDD, TB13–14 supply for 4-wire detectors (left empty), TB15–16 solenoid SDR, TB17–18 pressure switch SDP.',
          'Inside the box: 4090-9101 (flame), 4090-9118 (horn and pressure), 4090-9005 SRP (fires the valve), 4090-9002 (NC contact 5–6 cuts the valve when 放水停止 is pressed).',
          'Zone 1L devices: 2 NITTAN PR2B-P-009 flame detectors, Parker 7321B solenoid 24 VDC 16 W, Potter PS10 pressure switch, Protector H3 deluge valve, 4 PROW090 and 1 PROJ100 nozzles.'
        ]
      },
      sequence: {
        zh: [
          '挑空區有煙：4098-9714 向火警總機報 ALARM，IO1 閉合 6–7 將「啟動點」送至中央控制盤。此為條件 1，尚未放水。',
          'NITTAN 火焰探測器動作：模組箱 4090-9101 經 SB 迴路回報中央控制盤。此為條件 2，1L 區聲光警報動作。',
          '兩條件成立且為自動：倒數 30 秒供人員疏散。按放水停止可取消。',
          '倒數結束：SRP 4090-9005 經 RM 5–6 供 24 VDC 至 TB15–16，Parker 電磁閥與 Protector H3 開啟，開放式放水頭放水。',
          '水壓使 PS10 閉合並由 TB17–18 回報。中央控制盤啟動泵浦並閉合「運轉監視」，MM1 回報總機已放水。',
          '手動放水：選擇操作權「中央」或「現場」，於持有操作權之盤按 1L 鍵；無操作權之盤按鍵無效。停電時仍可於現場手動開閥。',
          '滅火後：按放水停止、手動關閥、排除管內積水，先復歸中央控制盤再復歸火警總機。',
          '故障：火焰探測器、電磁閥、壓力開關或 SB 迴路斷線時，中央控制盤閉合「故障」，IO1 回報 TROUBLE。'
        ],
        en: [
          'Smoke in the atrium: the 4098-9714 reports ALARM to the FACP. IO1 closes 6–7 to signal 啟動點 to the central panel. This is condition 1, no water yet.',
          'The NITTAN detectors see flames: the 4090-9101 in the module box reports to the central panel over the SB loop. This is condition 2, the zone 1L horn strobe sounds.',
          'With both conditions met and the switch on Auto, the panel counts down 30 seconds so people can leave the atrium. Pressing 放水停止 cancels.',
          'When the countdown ends the SRP 4090-9005 feeds 24 VDC through RM 5–6 to TB15–16, the Parker solenoid and the Protector H3 valve open and water leaves the open nozzles.',
          'Water pressure closes the PS10 and the signal returns on TB17–18. The central panel starts the pump and closes 運轉監視, and MM1 tells the FACP that water is flowing.',
          'Manual discharge: give the control right to 中央 or 現場, then press the zone 1L key at the panel that holds it. The other panel\'s key is locked. The valve can still be opened by hand if power is lost.',
          'Once the fire is out: press 放水停止, close the valve by hand, drain the pipe, then reset the central panel first and the FACP second.',
          'Fault: with a broken flame detector, solenoid, pressure switch or SB wire the central panel closes 故障 and IO1 reports TROUBLE to the FACP.'
        ]
      },
      notes: {
        zh: [
          '放水頭為開放式，無玻璃球；閥一開啟，該區所有放水頭同時放水。',
          '1010906 之 SDR 為 1.6 mm²，C1-F9-36 為 2.0 mm²；本課依 3.Cable.dwg 採 2.0 mm²。',
          '升位圖有 SAT 1.2 mm² × 8C 電話線，因無端子資料，本課未繪。'
        ],
        en: [
          'The nozzles are open, without glass bulbs. Once the valve opens, water leaves every nozzle in the zone.',
          'Drawing 1010906 shows SDR as 1.6 mm² while C1-F9-36 shows 2.0 mm². This lesson uses 2.0 mm² per the 3.Cable.dwg table.',
          'The riser shows an SAT 1.2 mm² × 8C telephone cable between the two panels. It is not drawn here because the file gives no terminals.'
        ]
      }
    },


    'co2-suppression': {
      specs: {
        zh: [
          '三只 IM 4090-9001：1/2 IDNet 依序串接；IM #1 接「故障」、IM #2 接「警報」、IM #3 接「釋放」。各 6.8 kΩ 裝於 4004R 盤內接點。',
          '4004R：4 組 IDC Class B (3.3 kΩ)、2 組 NAC (2 A，10 kΩ)、2 組釋放迴路 RAC (2 A)、2 組 SPM (3.3 kΩ)、輔助繼電器 2 A @ 30 VDC。自備 AC 電源與電池。',
          'Thermotech 302-EPM 防爆感熱探測器：迴路 1 為 135 °F (57 °C)，迴路 2 為 194 °F (90 °C)。兩迴路皆動作才自動釋放。',
          'Viking 電磁閥 VZ 887363：24 VDC、1.04 A，經 2081-9046 線圈監視模組。QRV-TD 鋼瓶 45 kg / 67.5 L；C1 油室需 159.1 kg。',
          '4004R 型錄無端子號。本課 IDC、NAC、RAC、SPM 為功能名稱，實際接線須核對盤內標示。'
        ],
        en: [
          'Three IM 4090-9001: 1/2 IDNet daisy-chained; IM #1 takes 故障, IM #2 takes 警報, IM #3 takes 釋放 from the 4004R. Each has a 6.8 kΩ at the contact inside the 4004R.',
          '4004R: 4 Class B detector circuits IDC (3.3 kΩ), 2 notification circuits NAC (2 A, 10 kΩ), 2 releasing circuits RAC (2 A), 2 monitor circuits SPM (3.3 kΩ), auxiliary relays 2 A at 30 VDC. It has its own AC supply and batteries.',
          'Thermotech 302-EPM explosion-proof heat detectors: zone 1 at 135 °F (57 °C), zone 2 at 194 °F (90 °C). Automatic release needs both zones.',
          'Viking solenoid VZ 887363: 24 VDC, 1.04 A, wired through the 2081-9046 coil supervisory module. QRV-TD cylinders hold 45 kg / 67.5 L; the C1 oil room needs 159.1 kg.',
          'The 4004R catalogue gives no terminal numbers. IDC, NAC, RAC and SPM here are circuit function names; check the labels inside the panel when wiring for real.'
        ]
      },
      sequence: {
        zh: [
          '單一迴路動作 (如 57 °C)：4004R 第一階段警報，警鈴鳴響，「警報」接點閉合，IM #2 回報 ALARM，尚未釋放。',
          '同時 4004R 送出移報，停止空調並關閉油室閘門，以保持 CO₂ 濃度。',
          '第二迴路亦動作 (90 °C)：門口放射表示燈亮，廣播疏散語音，開始倒數 30 秒，人員須離開。',
          '倒數中按住緊急停止則計時停止；拉下手動啟動則 20 秒後釋放，手動優先於停止。',
          '倒數結束：4004R 供 24 VDC 至電磁閥，鋼瓶開啟釋放 CO₂，設計量須於 60 秒內放出。',
          '管內氣壓使壓力開關閉合，4004R「釋放」接點閉合，IM #3 回報總機確認已釋放。',
          '釋放後：排出 CO₂、量測氧氣、更換鋼瓶，先復歸 4004R 再復歸總機。',
          '故障：電磁閥、探測器、警鈴等斷線時，4004R「故障」接點閉合，IM #1 回報 TROUBLE。'
        ],
        en: [
          'One heat zone trips (say 57 °C): the 4004R goes to stage 1, the bell rings and the 警報 contact closes. IM #2 reports ALARM to the FACP. No gas yet.',
          'At the same time the 4004R signals the fans to stop and the oil room dampers to close, to hold the CO₂ inside.',
          'The second zone trips too (90 °C): the 放射表示燈 lamp at the door lights, the speaker gives the evacuation message and a 30-second countdown starts. Everyone must leave.',
          'During the countdown, holding 緊急停止 stops the timer. Pulling 手動啟動 releases after 20 seconds, and the manual release overrides the abort.',
          'When the countdown ends the 4004R feeds 24 VDC to the solenoid, the cylinders open and CO₂ enters the room. The design quantity must discharge within 60 seconds.',
          'Gas pressure in the pipe closes the pressure switch, the 4004R closes its 釋放 contact and IM #3 tells the FACP the gas has really been released.',
          'After a discharge: vent the CO₂, measure the oxygen, replace the cylinders, then reset the 4004R first and the FACP second.',
          'Fault: with a broken solenoid, detector or bell wire the 4004R closes its 故障 contact and IM #1 reports TROUBLE to the FACP.'
        ]
      },
      notes: {
        zh: [
          '防爆喇叭 SDEB05-01BB11 (15 W、8 Ω) 接至廣播主機，不接 4004R NAC 迴路，本課未繪。',
          '滅火濃度之 CO₂ 足以致命。進入維護前須操作維護開關隔離釋放迴路。',
          '火警總機僅接收訊號，不下達釋放命令；IDNet 中斷時 4004R 仍可獨立滅火。',
          '各鋼瓶之 876530 失壓監視器接至 4004R 監視迴路；圖說未繪接法，故本課未畫此線。'
        ],
        en: [
          'The SDEB05-01BB11 explosion-proof speaker (15 W, 8 Ω) connects to the public address panel, not to a 4004R NAC circuit. Its wire is not drawn here.',
          'CO₂ at extinguishing concentration is deadly. Turn on the maintenance switch to isolate the release circuit before any maintenance work.',
          'The FACP only receives signals and never commands a release. With the IDNet loop lost the 4004R still protects the room by itself.',
          'Each cylinder\'s 876530 loss monitor reports to a 4004R monitor circuit. The file does not show how, so this lesson does not draw that wire.'
        ]
      }
    },

    'bosch-pa-override': {
      specs: {
        zh: [
          'RADISTAR 機櫃 RA1-41-750：41U，600 × 750 × 1995 mm，壓克力前門，附輪。本課每種設備僅繪一至二台。',
          'PLL-FMCP-TW (4U)：緊急廣播主控機，2 只指針電錶、2 × 15 字 LCD、紅色緊急鍵、PTT 手握麥克風，內建火警、警告、解除、試報四類語音。',
          'PLL-ZSP-TW (2U)：16 迴路，各具紅、綠 LED。背面每迴路有 2P (A/0) 端子接擴大機 100 V，3P (S/0/Z) 接喇叭，耐 100 V 5 A，保險絲 0.5–5 A；另有 16 點 24 VDC 火警輸入，低於 2 mA。',
          'PRA-AD608 (1U)：600 W、8 通道 100 V 或 70 V，內建備援通道，48 VDC 供電。PRA-MPS3 (2U)：供應 3 台擴大機 48 VDC 並為 12 V 電池充電。',
          'LBC 1400/10：12 W，5 段各 3 dB 加關閉，87 × 87 × 45.6 mm。三線式：S 接 100V、Z 接 0V、0 接 E；保留 E 跳線，拆除 S 跳線。24 VDC 繼電器 (+/−) 不使用。',
          'LHM 0606/00：Ø199 mm 吸頂喇叭，6 W，分接 6 / 3 / 1.5 W，100 V 時 1667 Ω。喇叭線 PA 1.6 mm² HR，依 3.Cable.dwg。'
        ],
        en: [
          'RADISTAR rack RA1-41-750: 41U, 600 × 750 × 1995 mm, acrylic front door, casters. This lesson draws only one or two units of each type.',
          'PLL-FMCP-TW (4U): emergency PA master with two needle meters, a 2 × 15 character LCD, a red emergency button, a PTT hand microphone and four stored message types (火警, 警告, 解除, 試報).',
          'PLL-ZSP-TW (2U): 16 zones, each with a red and a green LED. At the rear each zone has a 2P (A/0) connector for the 100 V amplifier feed and a 3P (S/0/Z) connector for the speakers, rated 100 V 5 A with a 0.5–5 A fuse, plus 16 FA inputs at 24 VDC, under 2 mA.',
          'PRA-AD608 (1U): 600 W, 8 channels at 100 V or 70 V, a built-in spare channel, 48 VDC supply. PRA-MPS3 (2U): feeds 48 VDC to three amplifiers and charges the 12 V battery.',
          'LBC 1400/10: 12 W, five 3 dB steps plus off, 87 × 87 × 45.6 mm. In 3-wire mode S goes to 100V, Z to 0V and 0 to E; keep link E and remove link S. The 24 VDC relay (+/−) is not used.',
          'LHM 0606/00: Ø199 mm ceiling speaker, 6 W with 6 / 3 / 1.5 W taps, 1667 Ω at 100 V. The speaker cable is Line PA 1.6 mm² HR per 3.Cable.dwg.'
        ]
      },
      sequence: {
        zh: [
          '平時：ZSP 將 Z 接至 0。喇叭依音量控制器段位播放背景音樂，轉至 0 則無聲。',
          '火警：總機鎖存 ALARM 並命令 RM 閉合 6–7。ZSP 火警輸入動作，該迴路紅燈亮。',
          'FMCP 切斷背景音樂並播放火警語音。ZSP 將 Z 切至 S：音量控制器變壓器兩端同為 100 V。',
          '音量控制器任何段位 (含關閉) 皆輸出 100 V，兩只喇叭以全音量播出。',
          '值班人員可取用 FMCP 之 PTT 麥克風指示疏散。',
          '擴大機單一通道故障：PRA-AD608 自動切至備援通道，喇叭仍可播出，廣播系統顯示故障。',
          '火警解除：於總機復歸，RM 6–7 開路，Z 回到 0 V，恢復背景音樂。'
        ],
        en: [
          'Normal: the ZSP ties Z to 0. The speakers play background music at the volume control step, and position 0 is silent.',
          'Fire: the FACP latches ALARM and has the RM close 6–7. The ZSP FA input sees it and the zone\'s red LED lights.',
          'The FMCP cuts the music and plays the fire message. The ZSP moves Z to S, so both ends of the volume control\'s transformer sit at 100 V.',
          'Every step of the volume control, including off, now gives 100 V and both speakers play at full level.',
          'Staff can pick up the PTT microphone on the FMCP to guide the evacuation.',
          'If one amplifier channel fails the PRA-AD608 switches to its spare channel, the speakers keep playing and the PA shows a fault.',
          'When the fire is out, reset at the FACP: RM 6–7 opens, Z returns to 0 V and the music resumes at the volume control step.'
        ]
      },
      notes: {
        zh: [
          'Z 線或 RM 至 ZSP 線路斷線時總機無法得知，因兩者皆無終端電阻。須定期於音量控制器關閉狀態下測試。',
          '型錄中 Z/0 與 Z/S 說明文字缺字。本課之 Z 切換方式依 LBC 14x0 電路圖 (DS-26005-1 第 156 頁) 推得，須由 Bosch 供應商確認。',
          '專案文件未註明由何種模組觸發廣播。因 FA 輸入需乾接點，本課採用 RM 4090-9002。'
        ],
        en: [
          'The FACP cannot detect a broken Z wire or a broken wire from the RM to the ZSP, because neither circuit has an EOL. Test regularly with the volume control turned to 0.',
          'The catalogue text that explains Z/0 and Z/S has missing characters. The Z switching here is worked out from the LBC 14x0 circuit diagram (DS-26005-1 page 156) and needs confirmation from the Bosch supplier.',
          'The project file does not name the module that triggers the PA. The lesson uses the RM 4090-9002 because the FA input needs a dry contact.'
        ]
      }
    },

    'gas-leak-detector': {
      specs: {
        zh: [
          '檢知器 Wizmart NB701-GR2-U (接觸燃燒式)：12–24 VDC，24 V 時待機 53 mA、警報 90 mA，低於 25 %LEL 警報，音量 ≥ 85 dB，Ø102 × 40.5 mm，壽命 5 年。',
          '檢知器 8 端子依圖序：−DC、+DC、ALARM1 ×2、ALARM2 ×2、TROUBLE ×2。本課依序編為 1–8，ALARM2 未使用。',
          '端子台：LA+ LA− LB+ LB− G+ G−。檢知器電源為 G 線 (2.0 mm² FR)，控制與訊號為 G1 線 (1.6 mm² HR)，依 3.Cable.dwg。',
          'IO 4090-9118：3/4 IDNet；1–2 接收訊號，6.8 kΩ 裝於 ALARM1 兩端子；6 (COM) 取自 +DC，7 (NO) 接瓦斯漏氣表示燈。'
        ],
        en: [
          'Wizmart NB701-GR2-U detector (catalytic): 12–24 VDC, 53 mA standby and 90 mA in alarm at 24 V, alarms below 25 %LEL, sounder ≥ 85 dB, Ø102 × 40.5 mm, 5-year life.',
          'The 8 detector terminals in drawing order: −DC, +DC, ALARM1 ×2, ALARM2 ×2, TROUBLE ×2. This lesson numbers them 1–8 in that order. ALARM2 is unused.',
          'Domino: LA+ LA− LB+ LB− G+ G−. The detector supply is Line G (2.0 mm² FR); control and signal wires are Line G1 (1.6 mm² HR) per 3.Cable.dwg.',
          'IO 4090-9118: 3/4 IDNet; 1–2 takes the signal with the 6.8 kΩ fitted across the two ALARM1 terminals; 6 (COM) takes + from +DC and 7 (NO) feeds the 瓦斯漏氣表示燈 lamp.'
        ]
      },
      sequence: {
        zh: [
          '待機：檢知器供電，ALARM1 開路、TROUBLE 閉合，IO 量測 6.8 kΩ，表示燈熄滅。',
          '瓦斯漏氣：濃度達警報值，檢知器就地鳴響並閉合 ALARM1，IO 量測約 0 Ω 並回報總機。',
          '總機鎖存瓦斯警報並命令 IO 閉合 6–7：瓦斯漏氣表示燈亮，警示人員勿進入。',
          '值班人員關閉瓦斯閥並通風，漏氣區內嚴禁開關電器。',
          '瓦斯散去：ALARM1 開路；於總機復歸，6–7 開路，表示燈熄滅。',
          '檢知器故障或失電：TROUBLE 開路，IO 量測開路，總機顯示 TROUBLE。'
        ],
        en: [
          'Standby: the detector is powered, ALARM1 is open and TROUBLE is closed. The IO reads 6.8 kΩ and the gas lamp is off.',
          'Gas leak: when the concentration reaches the set point the detector sounds locally and closes ALARM1. The IO reads about 0 Ω and reports to the FACP.',
          'The FACP latches the gas alarm and has the IO close 6–7: the 瓦斯漏氣表示燈 lamp lights to keep people out of the area.',
          'Staff shut the gas valve and ventilate, and never switch electrical equipment inside the leak area.',
          'When the gas clears ALARM1 opens. Reset at the FACP: 6–7 opens and the lamp goes out.',
          'Detector fault or lost supply: the TROUBLE contact opens, the IO reads open and the FACP shows TROUBLE.'
        ]
      },
      notes: {
        zh: [
          'TT-2506068 (圖 3) 之 IO 1–2 直接接 ALARM1，未經 TROUBLE。本課採較新之 9.HE THONG BAO CHAY GAS.dwg，總機可得知檢知器故障。',
          '比空氣輕之瓦斯 (天然氣) 檢知器裝於近天花板；較重者 (液化石油氣) 裝於近地面。'
        ],
        en: [
          'TT-2506068 (drawing 3) wires IO 1–2 straight to ALARM1 without TROUBLE. This lesson follows the newer 9.HE THONG BAO CHAY GAS.dwg, so the panel also learns of a detector fault.',
          'For gas lighter than air (natural gas) mount the detector near the ceiling; for heavier gas (LPG) mount it near the floor.'
        ]
      }
    },

    'generator-em-outlet': {
      specs: {
        zh: [
          'IO 4090-9118：3/4 IDNet；6–7 乾接點至發電機盤「啟動點」；1–2 接收「運轉監視」並附 6.8 kΩ。',
          'IM#1 4090-9001：1/2 IDNet，4–3 接收發電機「故障監視」，6.8 kΩ 裝於發電機盤。',
          'IM#2 4090-9001：1/2 IDNet，4–3 接收「電源插座故障」。IM#2 與 6.8 kΩ 裝於綜合消防箱內之模組底板。',
          '埋入式消防箱 E-TYPE：箱體 800 × 1300 × 220 mm，2.0 mm 鋼板，C1 共 91 只。左上室設火警燈、火警發信機、緊急電話及 570 × 220 mm 模組底板與端子排；右上室為緊急電源插座，內有 NFB 1P × 2 與插座 2 只；下室為消防凡而、水帶與瞄子。',
          '緊急電源插座：AC 110 V、15 A、接地型，門面設 2 只紅色指示燈。幹線 SC1 22 mm² × 2C，接地 8 mm²。',
          '專案無發電機盤文件，故無端子號。本課 ST、RN、FT 為圖面功能名稱。'
        ],
        en: [
          'IO 4090-9118: 3/4 IDNet; 6–7 closes a dry contact to 啟動點 on the generator panel; 1–2 takes 運轉監視 with a 6.8 kΩ resistor.',
          'IM#1 4090-9001: 1/2 IDNet, 4–3 takes the generator\'s 故障監視, with the 6.8 kΩ at the generator panel.',
          'IM#2 4090-9001: 1/2 IDNet, 4–3 takes 電源插座故障 from the emergency outlet. IM#2 and its 6.8 kΩ sit on the module plate inside the integrated hydrant cabinet.',
          'E-TYPE hydrant cabinet 埋入式消防箱: body 800 × 1300 × 220 mm, 2.0 mm steel, 91 sets for C1. Top left holds the 火警燈 lamp, the 火警發信機 manual station, the emergency phone and a 570 × 220 mm module plate with a terminal strip; top right is the 緊急電源插座 with NFB 1P × 2 and two outlets; the lower part holds valves, hoses and nozzles.',
          'Emergency outlet: AC 110 V, 15 A, grounded, with two red indicator lamps on its door. Feeder SC1 22 mm² × 2C with an 8 mm² earth.',
          'The project file has no generator panel document, so there are no terminal numbers. ST, RN and FT here are the functions named on the drawing.'
        ]
      },
      sequence: {
        zh: [
          '待機：市電供應，發電機自動待命，三組監視均為 6.8 kΩ。',
          '火警：總機鎖存 ALARM 並命令 IO 閉合 6–7，發電機盤收到「啟動點」後啟動。',
          '發電機運轉且電壓穩定：「運轉監視」閉合，IO 1–2 回報總機。',
          '市電中斷：切換盤將發電機電源送至緊急電源插座 (及泵浦、排煙機、緊急昇降機)，消防人員開啟消防箱右上室使用插座。',
          '發電機啟動失敗或插座斷路器跳脫：IM#1 或 IM#2 回報故障，立即派員處理。',
          '火警解除且市電恢復：於總機復歸，6–7 開路，發電機空載冷卻後停止。'
        ],
        en: [
          'Standby: mains on, the generator waits in automatic, all three supervised circuits read 6.8 kΩ.',
          'Fire: the FACP latches ALARM and has the IO close 6–7; the generator panel gets the 啟動點 command and cranks.',
          'The engine runs and the voltage settles: the 運轉監視 contact closes and IO 1–2 tells the FACP the generator is running.',
          'Mains lost: the transfer switch sends generator power to the emergency outlets (and the pumps, smoke fans and firefighters\' elevator). Firefighters open the top right compartment of the hydrant cabinet and plug in their tools.',
          'If the generator fails to start or the outlet breaker trips, IM#1 or IM#2 reports the fault to the FACP so someone can act at once.',
          'When the fire is out and mains is back, reset at the FACP: 6–7 opens and the generator cools down off load, then stops.'
        ]
      },
      notes: {
        zh: [
          '發電機於市電中斷時亦自動啟動，無須等待火警命令；總機命令使其於停電前先行運轉。',
          'IO 6–7 為乾接點，不可由總機送電至發電機盤；控制電源由發電機盤自備。',
          '第 34 頁圖面未註明端子排編號，本課 L、N、PE、FT1、FT2 為功能名稱。上室繪製比例較實物高，以便看清端子。'
        ],
        en: [
          'The generator also starts by itself on mains loss, without waiting for the fire alarm. The FACP command gets it running before the power fails.',
          'Never send voltage from the FACP to the generator panel through IO 6–7: it is a dry contact and the generator panel supplies its own control voltage.',
          'Page 34 gives no numbers for the 端子排. L, N, PE, FT1 and FT2 here are function names. The top section is drawn taller than scale so the terminals are easy to see.'
        ]
      }
    },

    'em-exit-radio': {
      specs: {
        zh: [
          '緊急照明 SH-52E-AF 嵌入式 Ø175 × 30 與 SH-52E-C 明裝 Ø149 × 33：AC 110/220 V 60 Hz，LED 3.64 W，NiMH 3.6 V 1200 mAh，充電 48 小時，點亮至少 90 分鐘。平時不亮。',
          '出口標示燈 SH-201CSH-EX-L 與避難方向指示燈 SH-201CSH-L：AC 110/220 V，BH 級，216 × 256 × 25 mm，NiCd 3.6 V 600 mAh，充電 24 小時，至少 60 分鐘。平時常亮。',
          '燈具電源：EM 5.5 mm² × 2C，接地線 2.0 mm² 綠黃條紋。燈具並聯，逐燈串接配線。',
          '被動式無線電系統：端子箱、分配器 DMSS PD-250-1556N (155 ± 6 MHz、50 Ω)、洩波同軸電纜 LS RFCX-FR 22D 7/8"、連接線 HFC-FR 12D、終端 10W-DL 50 Ω。型錄中無增輻器。'
        ],
        en: [
          'Emergency lights SH-52E-AF recessed Ø175 × 30 and SH-52E-C surface Ø149 × 33: AC 110/220 V 60 Hz, 3.64 W LED, NiMH 3.6 V 1200 mAh, 48 h charge, at least 90 min of light. Normally off.',
          'Exit sign SH-201CSH-EX-L and direction sign SH-201CSH-L: AC 110/220 V, BH grade, 216 × 256 × 25 mm, NiCd 3.6 V 600 mAh, 24 h charge, at least 60 min. Always lit.',
          'Light supply: EM 5.5 mm² × 2C with a 2.0 mm² green/yellow earth. The lights are in parallel, wired from one to the next.',
          'Passive radio system: terminal box, DMSS PD-250-1556N divider (155 ± 6 MHz, 50 Ω), LS RFCX-FR 22D 7/8" leaky coax, HFC-FR 12D jumper cable, 10W-DL 50 Ω terminations. The file lists no amplifier.'
        ]
      },
      sequence: {
        zh: [
          '平時：AC 供電。緊急照明熄滅並充電；出口與避難方向燈常亮。',
          '火災停電：緊急照明自動以電池點亮，出口標示燈切換電池持續指引避難。',
          '緊急照明至少 90 分鐘，出口標示燈依認可書至少 60 分鐘。',
          '消防人員到場：將手持機接上無線電端子箱，150 MHz 訊號經分配器進入兩條洩波電纜，涵蓋地下層。',
          '地下層人員以手持機與外部指揮聯絡。',
          '復電：緊急照明熄滅並充電，出口標示燈恢復 AC 供電。'
        ],
        en: [
          'Normal: AC is on. The emergency lights are off and charging; the exit and direction signs stay lit.',
          'Fire with mains lost: the emergency lights come on from their batteries, and the exit signs switch to battery and keep showing the way out.',
          'The emergency lights last at least 90 minutes and the exit signs at least 60 minutes as certified.',
          'Firefighters arrive and plug a handheld radio into the terminal box. The 150 MHz signal passes the divider into two leaky cables and covers the basement.',
          'The crew in the basement talks to the commander outside on their handheld radios.',
          'When power returns the emergency lights go off and recharge, and the exit signs go back to AC.'
        ]
      },
      notes: {
        zh: [
          '兩系統於圖說中無火警模組，總機無法得知燈具故障或電纜斷線，須定期斷電測試與量測電纜。',
          '審查意見要求飯店區 90 分鐘，但 SH-201CSH 僅認可 60 分鐘，採購前須由供應商確認。'
        ],
        en: [
          'Neither system has a fire alarm module in the project file. The FACP cannot tell if a light fails or a radio cable breaks, so test them regularly by cutting power and measuring the cable.',
          'The review note asks for 90 minutes in the hotel area, but the SH-201CSH exit signs are certified for 60 minutes only. The supplier must confirm this before purchase.'
        ]
      }
    }
  };
})(window);
