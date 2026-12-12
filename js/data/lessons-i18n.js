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
          '4090-9116：4 顆有效端子 (3:+A, 4:-A, 7:+B, 8:-B) · 兩隔離器間線路阻抗上限 10Ω',
          '4090-9117：雙向 24VDC 電源隔離器，最大負載 2A @ 32VDC (24VA± / 24VB± / IDNet±)'
        ],
        en: [
          '4090-9116: 4 populated screws (3:+A, 4:-A, 7:+B, 8:-B) · Max 10Ω line resistance between isolators',
          '4090-9117: Bi-directional 24VDC Power Isolator rated 2A @ 32VDC (24VA± / 24VB± / IDNet±)'
        ]
      },
      sequence: {
        zh: [
          '系統上電時 4090-9116 預設為隔離狀態，經 4100ES 命令確認無異常後閉合導通 Port A 與 Port B。',
          '當 B 分支發生短路時，4090-9116 於數毫秒內切斷 Port B 並亮起隔離指示燈。',
          '上游 Port A 探測器完全不受影響，維持正常火警監視。'
        ],
        en: [
          '4090-9116 powers up isolated and closes Port A to Port B once commanded by the 4100ES panel.',
          'If Branch B shorts, 4090-9116 opens Port B within milliseconds and illuminates its isolation LED.',
          'Upstream Branch A sensors continue normal fire detection without loop collapse.'
        ]
      },
      notes: {
        zh: [
          '相鄰兩顆 4090-9116 之間的線路電阻不得超過 10Ω (18 AWG 約 238 公尺)。'
        ],
        en: [
          'Do not exceed 10Ω line resistance (~238m on 18 AWG) between two consecutive 4090-9116 isolators.'
        ]
      }
    },

    'horn-strobe': {
      specs: {
        zh: [
          '4090-9002 (RM)：Form-C 繼電器 2A @ 24VDC · 端子 5 (NC 空接)、6 (COM)、7 (NO)',
          '電源電纜：S / SS 線 2.0mm² × 2C FR (840°C 耐燃電纜)',
          '備註：若改用 4090-9007 (SIGIAM) 監視型 NAC 模組，末端須並聯 10kΩ 電阻'
        ],
        en: [
          '4090-9002 (RM): Form-C relay 2A @ 24VDC · Pin 5 (NC unused), 6 (COM), 7 (NO)',
          'Power Cable: Line S / SS 2.0mm² × 2C FR (840°C fire-resistant)',
          'Note: Using 4090-9007 (SIGIAM) for supervised NAC requires a 10kΩ EOL resistor'
        ]
      },
      sequence: {
        zh: [
          '平時待機：4090-9002 繼電器未動作，6-7 (NO) 開路，聲光警報器不發聲。',
          '火警發生：4100ES 下達連動指令使 6 與 7 閉合，將 EPS 24VDC 送入聲光警報器鳴響閃爍。'
        ],
        en: [
          'Normal standby: 4090-9002 relay is de-energized, keeping Pins 6-7 (NO) open and horn/strobes silent.',
          'Fire alarm: 4100ES commands 4090-9002 to close 6-7, feeding 24VDC from EPS to sound horns and flash strobes.'
        ]
      },
      notes: {
        zh: [
          '聲光警報器屬於「通電啟動」設備，端子 5 (NC) 留空不接。'
        ],
        en: [
          'Horn/strobes are energize-to-activate loads; leave Pin 5 (NC) unconnected.'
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
          '4090-9002 (RM)：純無電壓乾接點輸出 (嚴禁將 24VDC 接入 COM/NO)',
          '電梯控制盤移報接點無需並聯終端電阻'
        ],
        en: [
          '4090-9002 (RM): Pure voltage-free dry contact on 6 (COM) & 7 (NO) — never apply external 24VDC',
          'No EOL resistor is fitted on the elevator controller homing input'
        ]
      },
      sequence: {
        zh: [
          '平時待機：端子 6-7 開路，電梯維持正常樓層載客運行。',
          '梯廳探測器或總機連動：4090-9002 閉合 6-7 -> 電梯自動迫降至 1F 避難層並開門停用。'
        ],
        en: [
          'Normal service: Pins 6-7 remain open and elevators serve all floors normally.',
          'Lobby smoke / FACP recall: 4090-9002 closes 6-7 -> Elevator homes directly to 1F refuge floor and opens doors.'
        ]
      },
      notes: {
        zh: [
          '電梯控制盤內部自帶偵測電壓，切勿混入火警系統 24V 電源以免燒毀電梯基板。'
        ],
        en: [
          'Elevator controllers supply their own sensing voltage; never inject FA 24VDC onto Pins 6-7.'
        ]
      }
    },

    'water-tank-low': {
      specs: {
        zh: [
          '4090-9001 (IM)：由 IDNet 直接供電 · 6.8kΩ 終端電阻並聯於水池液位開關接線盒內'
        ],
        en: [
          '4090-9001 (IM): Pure IDNet loop-powered · 6.8kΩ EOL placed inside the float switch junction box'
        ]
      },
      sequence: {
        zh: [
          '水位正常：浮球開關呈開路，監視電流流經 6.8kΩ -> 總機顯示 NORMAL。',
          '水池減水：水位下降使浮球 NO 接點閉合 -> 4100ES 發出低水位監視警報 (SUPERVISORY)。'
        ],
        en: [
          'Tank full: Float switch is open; supervisory current flows through 6.8kΩ -> NORMAL.',
          'Low water: Float drops and closes NO contact -> 4100ES displays Low-Water SUPERVISORY alert.'
        ]
      },
      notes: {
        zh: [
          '6.8kΩ 終端電阻須裝設於水池端浮球接點處，才能有效偵測管路斷線。'
        ],
        en: [
          'Place the 6.8kΩ resistor right at the tank float terminals to supervise the entire conduit run.'
        ]
      },
      options: {
        eolFault: {
          normal: { zh: '正常 (6.8 kΩ)', en: 'Normal (6.8 kΩ)' },
          open: { zh: '浮球線路斷線 (開路)', en: 'Float Wire Broken (Open)' }
        }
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
          '放水型撒水控制盤：主電源 AC 220V · 預備蓄電池 24V 7.2Ah · 與 4090-9118 採純乾接點介面。'
        ],
        en: [
          'Atrium Water-Discharge Panel: AC 220V main · 24V 7.2Ah backup battery · Pure dry-contact interface to 4090-9118.'
        ]
      },
      sequence: {
        zh: [
          '挑高大廳 (>10m) 發生火警時，4100ES 經 4090-9118 (6-7) 送出啟動乾接點至放水型控制盤「啟動點」。',
          '放水盤啟動放射時，閉合「運轉監視」接點回報至 4090-9118 (1-2)。'
        ],
        en: [
          'When fire is detected in the high atrium (>10m), 4090-9118 closes 6-7 into the Deluge Panel Start input.',
          'Upon water discharge, the Deluge Panel closes its Running contact into 4090-9118 (1-2).'
        ]
      },
      notes: {
        zh: [
          '端子 6-7 為無電壓乾接點，切勿外加電源。'
        ],
        en: [
          'Pins 6-7 operate as a voltage-free dry contact.'
        ]
      }
    },

    'atrium-deluge-zone': {
      specs: {
        zh: [
          '專用線種：SB (IDNet Class A 1.25mm²)、SCM (模組電源)、SCN (電磁閥電源 2.0mm FR 限 100m)、SDR (電磁閥控制限 50m)',
          '4090-9005 (SRP)：全時監視電磁閥線圈斷線，並於 AND 條件成立時輸出 24V 開閥'
        ],
        en: [
          'Cables: SB (IDNet Class A 1.25mm²), SCM (Module 24V), SCN (Solenoid 24V 2.0mm FR max 100m), SDR (Solenoid max 50m)',
          '4090-9005 (SRP): Continuously supervises deluge solenoid coil and releases 24V upon AND-gate confirmation'
        ]
      },
      sequence: {
        zh: [
          '1. 煙霧探測器 AND 紅外線火焰感知器 IR3 (RFD-3000) 同時動作 -> 鳴響區域預警蜂鳴器 (SDH) 並倒數。',
          '2. 若現場人員未按下「放水停止」緊急中止鈕，4090-9005 (SRP) 將 SCN 24V 送至 SDR 開啟電磁閥。',
          '3. 一齊開放閥開啟由開放式放水頭 (PROC) 噴水，壓力開關 (SDP) 閉合回報放水確認。'
        ],
        en: [
          '1. Smoke detector AND IR3 Flame detector (RFD-3000) both trip -> Zone warning buzzer (SDH) sounds countdown.',
          '2. Unless Abort (放水停止) is pressed at the local station, 4090-9005 (SRP) energizes solenoid SDR from SCN 24V.',
          '3. Deluge valve (一齊開放閥) opens to spray water from open PROC nozzles, confirmed by pressure switch SDP.'
        ]
      },
      notes: {
        zh: [
          '放水型撒水頭為無玻璃球之開放式噴頭，必須靠雙重偵測 AND 邏輯與「放水停止」鈕防止誤放水損壞商場。'
        ],
        en: [
          'Atrium PROC nozzles are open heads with no glass bulbs; dual-detector AND logic + manual Abort prevent accidental flooding.'
        ]
      }
    },

    'co2-suppression': {
      specs: {
        zh: [
          '3 × 4090-9001 (IM) · 3 × 6.8 kΩ 終端電阻 · 由 IDNet 直接供電',
          '防爆定溫感知器 Thermotech 302-EPM-135 (57°C) & 194 (90°C) + Viking 876530 低壓監視開關'
        ],
        en: [
          '3 × 4090-9001 (IM) · 3 × 6.8 kΩ EOL · Pure IDNet powered',
          'Explosion-proof Thermotech 302-EPM-135 (57°C) & 194 (90°C) heat detectors + Viking 876530 low-pressure switch'
        ]
      },
      sequence: {
        zh: [
          '1. 第 1 迴路感知器動作 -> 4004R 鳴響疏散警報並閉合 IM #2 (警報) 通知防災中心。',
          '2. 第 2 迴路感知器亦動作 (Cross-Zone 雙迴路確認) -> 倒數後開啟 CO2 鋼瓶閥並閉合 IM #3 (釋放)。'
        ],
        en: [
          '1. Zone 1 heat trips -> 4004R sounds evacuation alarm and closes IM #2 (Pre-Alarm) to 4100ES.',
          '2. Zone 2 heat trips (Cross-Zone confirmed) -> 4004R actuates CO2 cylinder valve and closes IM #3 (Gas Released).'
        ]
      },
      notes: {
        zh: [
          '「故障 / 警報 / 釋放」三組訊號必須分成 3 顆獨立 4090-9001 回報，不可合併為單一點位。'
        ],
        en: [
          'Fault, Pre-Alarm, and Gas Released must use 3 separate 4090-9001 addresses so operators know exact discharge state.'
        ]
      }
    },

    'bosch-pa-override': {
      specs: {
        zh: [
          'Bosch PRA-AD608：600W D類功放 + 內建獨立 600W 自動備援通道 · 由 PRA-MPS3 提供 48VDC',
          '喇叭迴路：PA 1.6mm × 2C/3C HR (380°C) · 100V 吸頂喇叭 LHM0606/00 (6W / 1.67 kΩ)'
        ],
        en: [
          'Bosch PRA-AD608: 600W Class-D DSP amp + integrated 600W spare channel · Dual 48VDC from PRA-MPS3',
          'Speaker Line: PA 1.6mm × 2C/3C HR (380°C) · 100V LHM0606/00 ceiling speaker (6W / 1.67 kΩ)'
        ]
      },
      sequence: {
        zh: [
          '平時業務廣播：第 3 線 Z 無電，現場人員可透過牆面 LBC14x0 音量衰減器調小或關閉背景音樂。',
          '火警移報觸發：PLL-ZSP-TW 鎖定紅燈、切斷 BGM，並將 100V 送上 Z 線吸合衰減器內建繼電器，強制 100% 最大音量疏散廣播！'
        ],
        en: [
          'Normal BGM: Wire Z is unpowered; room occupants can turn down or mute BGM via the LBC14x0 wall attenuator.',
          'FA Trigger: PLL-ZSP-TW cuts BGM and switches 100V onto wire Z, bypassing the muted attenuator for 100% emergency volume!'
        ]
      },
      notes: {
        zh: [
          '每台 PRA-AD604/608 均內建 600W 備援功放，主通道故障時於 1 秒內無縫自動切換。'
        ],
        en: [
          'Every PRA-AD604/608 amplifier contains a built-in 600W spare channel for sub-second automatic fault changeover.'
        ]
      },
      options: {
        volLevel: {
          muted: { zh: '旋鈕關閉 / 無聲 (0% BGM)', en: 'Turned OFF / Muted (0% BGM)' },
          half: { zh: '旋鈕開啟 50% BGM', en: 'Set to 50% BGM' }
        }
      }
    },

    'gas-leak-detector': {
      specs: {
        zh: [
          '瓦斯檢知器端子：DC-、DC+、ALARM 1 (2腳)、ALARM 2、TROUBLE · 電源 G 線 2.0mm² FR，控制 1.6mm×2C HR'
        ],
        en: [
          'Gas Detector Strip: DC-, DC+, ALARM 1 (2 screws), ALARM 2, TROUBLE · Power G-Line 2.0mm² FR, Signal 1.6mm×2C HR'
        ]
      },
      sequence: {
        zh: [
          '當瓦斯濃度超標時，檢知器閉合 ALARM 1 接點回報至 4090-9118 (1-2)。',
          '4100ES 連動閉合 4090-9118 (6-7)，將 G 線 24VDC 送至走廊瓦斯漏氣表示燈閃爍警示。'
        ],
        en: [
          'When gas concentration exceeds threshold, ALARM 1 closes into 4090-9118 (1-2).',
          '4100ES closes 4090-9118 (6-7), switching G-Line 24VDC to flash the corridor Gas Warning Lamp.'
        ]
      },
      notes: {
        zh: [
          '6.8kΩ 終端電阻直接並聯鎖在瓦斯檢知器的兩顆 ALARM 1 螺絲上。'
        ],
        en: [
          'Land the 6.8kΩ EOL resistor directly across the two ALARM 1 screws on the gas detector.'
        ]
      }
    },

    'generator-em-outlet': {
      specs: {
        zh: [
          '緊急電源插座幹線 SC1：22.0mm² × 2C + 8.0mm² 接地線 FR 840°C 耐燃電纜 (0.849 Ω/km)'
        ],
        en: [
          'Emergency Outlet Feeder SC1: 22.0mm² × 2C + 8.0mm² PE Ground FR 840°C cable (0.849 Ω/km)'
        ]
      },
      sequence: {
        zh: [
          '火災且市電中斷時，4090-9118 閉合 6-7 觸發發電機啟動，並由 1-2 監視發電運轉狀態。',
          '兩顆 4090-9001 模組全天候監視發電機異常與緊急電源插座斷路器跳脫故障。'
        ],
        en: [
          'During fire/power loss, 4090-9118 closes 6-7 to start the generator and monitors running feedback on 1-2.',
          'Two 4090-9001 modules supervise generator fault (IM #1) and emergency outlet breaker fault (IM #2) 24/7.'
        ]
      },
      notes: {
        zh: [
          '3 組監視迴路皆須於發電機盤與緊急插座箱內末端並聯 6.8kΩ 電阻。'
        ],
        en: [
          'All 3 supervision loops terminate with parallel 6.8kΩ EOL resistors inside the field panels.'
        ]
      }
    },

    'em-exit-radio': {
      specs: {
        zh: [
          'EM 電源線 (線徑表)：5.5mm² × 2C PVC (+紅 / -白) + 2.0mm² × 1C 綠黃條紋接地線',
          '仙暉 SH-52E / SH-201CSH：出口標示燈全時常亮；緊急照明燈於 AC 斷電時自動切換電池點亮'
        ],
        en: [
          'EM Power Cable: 5.5mm² × 2C PVC (+Red / -White) + 2.0mm² × 1C Green/Yellow PE ground',
          'Xian-Hui SH-52E / SH-201CSH: EXIT sign stays lit 24/7; Emergency twin-LED lamp lights automatically on AC loss'
        ]
      },
      sequence: {
        zh: [
          'AC 市電正常：內部充電迴路對鎳鎘/鋰鐵電池浮充，BH 級避難方向燈常亮指引。',
          'AC 市電斷電：內部繼電器瞬間切換至預備電池，點亮高亮度緊急照明燈 (>60 分鐘)。'
        ],
        en: [
          'AC Mains normal: Internal charger trickle-charges the battery while BH-grade EXIT signs stay illuminated.',
          'AC Mains outage: Internal transfer relay switches to battery immediately, lighting SH-52E flood heads (>60 min).'
        ]
      },
      notes: {
        zh: [
          '依據 DS-24008-4 送審意見，燈具外殼必須確實引接 2.0mm² 綠黃接地線。'
        ],
        en: [
          'Per submittal review DS-24008-4, every fixture chassis must be bonded to the 2.0mm² green/yellow PE ground conductor.'
        ]
      }
    }
  };
})(window);
