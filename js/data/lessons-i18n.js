(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  root.FAWired.LESSON_I18N = {
    'light-a-lamp': {
      specs: {
        zh: [
          '模組：Simplex 4090-9001 (IM) · 1 個 IDNet 位址 · 0.8 mA 待機電流',
          '端子腳位：1 (+IDNET)、2 (-IDNET)、3 (IN-)、4 (IN+) · 終端電阻 6.8 kΩ 1/2W',
          '綜合盤 P-O-L：標示燈 CM-FL1 (1.6mm×2C HR)、消防電話 T/TC (1.2mm×2C HR)'
        ],
        en: [
          'Module: Simplex 4090-9001 (IM) · 1 IDNet address · 0.8 mA standby',
          'Terminals: 1 (+IDNET), 2 (-IDNET), 3 (IN-), 4 (IN+) · 6.8 kΩ 1/2W EOL',
          'P-O-L Box: CM-FL1 Position Lamp (1.6mm×2C HR), Fire Phone T/TC (1.2mm×2C HR)'
        ]
      },
      sequence: {
        zh: [
          '接通 24VDC 電源 (F線) 使 CM-FL1 位置標示燈常亮紅光，便於辨識消防箱位置。',
          '平時正常狀態下，4090-9001 透過 6.8kΩ 終端電阻偵測監視電流 (約 3.5 mA @ 24V)。',
          '按下手動發信機 P (NO 接點閉合) 時迴路導通，電流急升，4100ES 主機立即發出火警警報 (FIRE ALARM)。'
        ],
        en: [
          'Applying 24VDC (Line F) keeps the CM-FL1 position lamp lit continuously to mark the fire box.',
          'In normal standby, 4090-9001 monitors ~3.5 mA supervisory current through the 6.8kΩ EOL resistor.',
          'Pressing Manual Call Point P closes its NO contact, shorting the supervised loop so 4100ES triggers FIRE ALARM.'
        ]
      },
      notes: {
        zh: [
          '6.8kΩ 終端電阻必須安裝於現場 P-O-L 綜合盤末端接點，嚴禁直接裝在火警總機或模組箱內。',
          '標示燈 L 與電話線 O 均由獨立耐熱線直接拉回 4100ES 總機。'
        ],
        en: [
          'Install the 6.8kΩ EOL resistor physically inside the P-O-L box at the end of the line, never at the panel.',
          'Position lamp L and firefighter phone jack O run on dedicated HR pairs directly back to 4100ES.'
        ]
      },
      options: {
        eolFault: {
          normal: { zh: '正常 (6.8 kΩ)', en: 'Normal (6.8 kΩ)' },
          open: { zh: '斷線 (開路故障)', en: 'Open Circuit (Broken Wire)' },
          short: { zh: '短路 (線路誤觸)', en: 'Short Circuit' }
        }
      }
    },

    'smoke-co-sensor': {
      specs: {
        zh: [
          '4098-9714：IDNet 24–40VDC (400µA) · 無需終端電阻 · 位址撥碼設於 4098-9792 底座',
          '偵煙+CO 複合探測器：2 芯 IDNet (1.25mm² HR) + 2 芯 24V 電源 (Line B 2.0mm² FR 840°C)'
        ],
        en: [
          '4098-9714: IDNet 24–40VDC (400µA) · No EOL required · DIP address on 4098-9792 base',
          'Smoke+CO Multi-Sensor: 2-wire IDNet (1.25mm² HR) + 2-wire 24V Supply (Line B 2.0mm² FR 840°C)'
        ]
      },
      sequence: {
        zh: [
          '4098-9714 光電偵煙探測器僅靠 2 條 IDNet 通訊供電，總機輪詢時紅色 LED 閃爍。',
          '偵煙附一氧化碳複合探測器需額外接入 24VDC (Line B) 以驅動電化學 CO 感測元件。',
          '若將探測頭自底座旋下，4100ES 立即顯示「MISSING / NO ANSWER」離線故障。'
        ],
        en: [
          'The 4098-9714 smoke sensor communicates and powers purely over 2-wire IDNet, pulsing its LED on poll.',
          'The Smoke+CO sensor requires auxiliary 24VDC (Line B) to power its electrochemical CO cell.',
          'Twisting the head off its 4098-9792 base immediately triggers a MISSING / NO ANSWER trouble on 4100ES.'
        ]
      },
      notes: {
        zh: [
          '依台北雙星線徑表，CO 複合探測器電源線 (Line B) 須採用 2.0mm² × 2C 耐燃電纜 (FR 840°C)。',
          'IDNet 數位定址迴路不需加裝終端電阻。'
        ],
        en: [
          'Per the Taipei Twins cable schedule, CO sensor power (Line B) uses 2.0mm² × 2C FR (840°C) cable.',
          'Digital addressable IDNet SLC loops do not use end-of-line resistors.'
        ]
      }
    },

    'zam-conventional': {
      specs: {
        zh: [
          '模組：4090-9101 (MM) · 8 端子 · 需外接 24VDC 電源 (待機 16mA / 警報 72mA)',
          '傳統迴路輸出：端子 7 (IDC+)、8 (IDC-) · 線材 1.2mm×2C HR (L1) · 最多 20 顆探測器',
          '終端電阻：4081-9002 (3.3 kΩ 1W) 並聯於最末端探測器 L1 與 C2 端子'
        ],
        en: [
          'Module: 4090-9101 (MM) · 8 screws · Requires 24VDC P-Line (16mA supv / 72mA alarm)',
          'Zone Output: Pin 7 (IDC+), Pin 8 (IDC-) · 1.2mm×2C HR (L1) · Up to 20 conventional detectors',
          'EOL: 4081-9002 (3.3 kΩ 1W) wired across L1 and C2 of the last detector'
        ]
      },
      sequence: {
        zh: [
          '4090-9101 經端子 7 與 8 輸出直流電壓至傳統迴路，透過 3.3kΩ 電阻監視電流 (約 7.2 mA)。',
          '當差動探測器受熱動作時，內部接點導通 L1-C1，模組向 4100ES 回報區域火警 (ALARM)。',
          '若失去 24V (P線) 電源或 L1 線路斷開，4090-9101 立即回報 TROUBLE 故障。'
        ],
        en: [
          '4090-9101 powers the conventional IDC across Pins 7 & 8, supervising ~7.2 mA through the 3.3kΩ EOL.',
          'When a conventional heat detector trips, it shorts L1-C1 and 4090-9101 reports Zone ALARM to 4100ES.',
          'Losing 24V P-Line power or breaking the L1 loop causes 4090-9101 to report TROUBLE.'
        ]
      },
      notes: {
        zh: [
          '與 IM (4090-9001 使用 6.8kΩ) 不同，傳統區域模組 MM (4090-9101) 必須使用 3.3kΩ 電阻並外接 P 線 24VDC。'
        ],
        en: [
          'Unlike IM (4090-9001, 6.8kΩ), the ZAM MM (4090-9101) strictly requires a 3.3kΩ EOL and external 24VDC P-Line.'
        ]
      },
      options: {
        eolFault: {
          normal: { zh: '正常 (3.3 kΩ)', en: 'Normal (3.3 kΩ)' },
          open: { zh: '斷線 (開路故障)', en: 'Open Circuit' },
          short: { zh: '短路 (觸發警報)', en: 'Short Circuit' }
        }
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
          '4090-9002 (RM)：端子 6 (COM) 接 +EPS，端子 5 (NC) 並聯輸出至磁力門扣 ER_D (+)，端子 7 (NO) 留空',
          '電源電纜：R 線 2.0mm² × 2C FR (840°C 耐燃電纜)'
        ],
        en: [
          '4090-9002 (RM): Pin 6 (COM) to +EPS, Pin 5 (NC) to parallel ER_D (+), Pin 7 (NO) unused',
          'Power Cable: R-Line 2.0mm² × 2C FR (840°C fire-resistant)'
        ]
      },
      sequence: {
        zh: [
          '平時正常：繼電器未激磁 -> 端子 6 與 5 (NC) 導通 -> ER_D 線圈持續獲電 24VDC 吸住門扇。',
          '火警或 EPS 斷電：6-5 迴路斷開 -> 磁力門扣失電釋放，確保逃生門可自由推開。'
        ],
        en: [
          'Normal standby: Relay de-energized -> 6 connects to 5 (NC) -> 24VDC energizes ER_D locks to hold doors.',
          'Fire alarm or EPS loss: 6-5 opens -> ER_D de-energizes immediately, unlocking escape doors (Fail-Safe).'
        ]
      },
      notes: {
        zh: [
          '嚴禁誤接至端子 7 (NO)，否則平時門鎖不吸合、火災時反而鎖死逃生門！'
        ],
        en: [
          'Never wire magnetic locks to Pin 7 (NO), which would lock escape doors during a fire!'
        ]
      },
      options: {
        doorMode: {
          dual: { zh: '雙門並聯磁力門扣 (TT #15)', en: 'Dual Parallel Locks (TT #15)' },
          single: { zh: '單門磁力門扣 (TT #16)', en: 'Single Door Lock (TT #16)' }
        }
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
      specs: {
        zh: [
          '現場配線：MS 線 (1.2mm × 2C HR 380°C) · PS10-1A 壓力開關與制水閥均並聯 6.8kΩ',
          '現場蜂鳴器 MS_SR：由 EPS 24VDC 經 4090-9118 端子 6(COM)-7(NO) 供電驅動'
        ],
        en: [
          'Field Cable: MS (1.2mm × 2C HR 380°C) · Both PS10-1A pressure switch and OS&Y tamper use 6.8kΩ EOL',
          'Local Buzzer MS_SR: 24VDC from EPS switched via 4090-9118 Pins 6(COM)-7(NO)'
        ]
      },
      sequence: {
        zh: [
          '撒水頭爆裂放水時，水流推動警報逆止閥使 PS10-1A 閉合 -> 4090-9118 (1-2) 回報流水火警。',
          '4100ES 同步指令同一顆 4090-9118 閉合 6-7，鳴響該樓層流水檢知蜂鳴器 MS_SR。',
          '若制水閥被誤關閉，閥桿開關觸發 4090-9001 (3-4) 回報 SUPERVISORY 閥門異常。'
        ],
        en: [
          'When a sprinkler opens, waterflow trips PS10-1A -> 4090-9118 (1-2) reports WATERFLOW ALARM.',
          '4100ES commands the same 4090-9118 to close 6-7, sounding the local floor buzzer MS_SR.',
          'Closing the OS&Y isolation valve trips 4090-9001 (3-4) for a SUPERVISORY TAMPER alert.'
        ]
      },
      notes: {
        zh: [
          '善用雙功能模組 4090-9118 同時處理壓力開關監視與現場蜂鳴器啟動，可節省一顆獨立控制模組。'
        ],
        en: [
          'Using dual-function 4090-9118 monitors PS10-1A and drives the local buzzer with a single address.'
        ]
      }
    },

    'fire-pump': {
      specs: {
        zh: [
          '佔用 4 個連續 IDNet 位址：2× 4090-9118 (IO) + 2× 4090-9001 (IM)',
          '4 組監視輸入接點均於消防泵浦控制盤端子台並聯 6.8kΩ 終端電阻'
        ],
        en: [
          'Uses 4 consecutive IDNet addresses: 2× 4090-9118 (IO) + 2× 4090-9001 (IM)',
          'All 4 monitored dry contacts have parallel 6.8kΩ EOL resistors at the pump controller'
        ]
      },
      sequence: {
        zh: [
          '火災或管網失壓時，IO #1 閉合 6-7 啟動消防泵浦，並由 1-2 接收運轉確認訊號。',
          '缺水 (IO #2)、過載 (IM #1) 與電源故障 (IM #2) 皆以獨立點位即時通報防災中心。'
        ],
        en: [
          'On fire demand, IO #1 closes 6-7 to start the pump and confirms running status on Pins 1-2.',
          'Low water (IO #2), motor overload (IM #1), and power failure (IM #2) report individually to 4100ES.'
        ]
      },
      notes: {
        zh: [
          '4 顆模組並聯於同一條 IDNet 迴路，但 DIP 撥碼必須設定為 4 個不同位址。'
        ],
        en: [
          'All 4 modules tap the same IDNet SLC pair, each set to a distinct DIP switch address.'
        ]
      }
    },

    'indoor-smoke-damper': {
      specs: {
        zh: [
          '閘門控制盤：5 端子 (共 Common-、關 Close、開 Open、移報 ×2) · S 線 2.0mm² FR',
          '現場手動開關：1(+)、2(-)、3(COM 跨接 1+)、4(NO 與 IO 端子 7 並聯至「開」)'
        ],
        en: [
          'Damper Panel: 5 terminals (Common-, Close 關, Open 開, Feedback 移報 ×2) · S-Line 2.0mm² FR',
          'Manual Switch: 1(+), 2(-), 3(COM bridged to 1+), 4(NO wired in parallel with IO Pin 7 to Open 開)'
        ]
      },
      sequence: {
        zh: [
          '平時待機：端子 6 接通 5 (NC)，持續送 +24V 至「關」端使排煙閘門保持氣密關閉。',
          '火警連動或按下手動開關：端子 7 (NO) 或手動開關第 4 腳送 +24V 至「開」端轉開葉片。',
          '閘門全開到位後，微動開關「移報」閉合回報至 4090-9118 (1-2)。'
        ],
        en: [
          'Standby: Pin 6 connects to 5 (NC), applying +24V to Close (關) to keep damper blades sealed.',
          'Fire command or manual button: Pin 7 (NO) or Manual Pin 4 feeds +24V to Open (開) to rotate blades.',
          'Once fully open, the damper limit contact (移報) closes into 4090-9118 (1-2).'
        ]
      },
      notes: {
        zh: [
          '手動開關與自動連動採並聯驅動「開」，即使火警迴路異常仍可現場手動開啟排煙。'
        ],
        en: [
          'Parallel manual wiring to Open (開) guarantees local smoke release even if the SLC communication fails.'
        ]
      }
    },

    'dual-smoke-dampers': {
      specs: {
        zh: [
          'TT-2506068 p.19 圖塊誤繪兩顆 6.8kΩ；NCC FA p.13 審查紅線已明確刪除前段重複電阻。',
          '並聯電阻公式：R_total = (6.8k × 6.8k) / (6.8k + 6.8k) = 3.4 kΩ (超出 IM/IO 正常監視範圍！)。'
        ],
        en: [
          'TT-2506068 p.19 CAD block showed two 6.8kΩ symbols; NCC FA p.13 redlined the duplicate resistor out.',
          'Parallel formula: R_total = (6.8k × 6.8k) / (6.8k + 6.8k) = 3.4 kΩ (outside valid IM/IO supervision window!).'
        ]
      },
      sequence: {
        zh: [
          '僅於最末端閘門並聯 1 顆 6.8kΩ 時：總阻抗為 6.8kΩ -> 系統顯示 NORMAL。',
          '若兩台閘門各裝 1 顆 6.8kΩ 並聯：總阻抗降為 3.4kΩ -> 模組判定線路異常而報錯。'
        ],
        en: [
          'With a single 6.8kΩ at the last damper: loop resistance = 6.8kΩ -> NORMAL.',
          'With two 6.8kΩ resistors in parallel: total resistance drops to 3.4kΩ -> module flags a supervision TROUBLE.'
        ]
      },
      notes: {
        zh: [
          '接上模組端子 1-2 前，務必以三用電表實測迴路阻值確認約為 6.8 kΩ。'
        ],
        en: [
          'Always measure resistance across wires landing on Pins 1-2 with a multimeter (~6.8 kΩ) before termination.'
        ]
      },
      options: {
        eolCount: {
          one: { zh: '末端僅裝 1 顆 6.8kΩ (正確 - 6.8 kΩ)', en: 'Single 6.8kΩ at end damper (CORRECT - 6.8 kΩ)' },
          two: { zh: '兩台閘門各裝 1 顆並聯 (錯誤 - 3.4 kΩ)', en: 'Two parallel 6.8kΩ on both (WRONG - 3.4 kΩ)' }
        }
      }
    },

    'smoke-exhaust-fan': {
      specs: {
        zh: [
          '4090-9118 (IO)：6-7 排煙風機啟動乾接點 | 1-2 運轉監視 (6.8kΩ)',
          '4090-9001 (IM)：3-4 風機控制盤過載/欠相故障監視 (6.8kΩ)'
        ],
        en: [
          '4090-9118 (IO): 6-7 Fan start dry contact | 1-2 Running supervision (6.8kΩ)',
          '4090-9001 (IM): 3-4 MCC overload / fault supervision (6.8kΩ)'
        ]
      },
      sequence: {
        zh: [
          '1. 防煙區劃探測器或手動開關動作 -> 先連動開啟排煙閘門與進風風門。',
          '2. 經總機或控盤延時計時 5–10 秒，確保風門葉片完全開啟 (避免負壓吸扁風管)。',
          '3. 閉合 4090-9118 (6-7) 啟動排煙機，並由 (1-2) 確認運轉回報。'
        ],
        en: [
          '1. Smoke zone detector or manual switch activates -> Smoke & make-up air dampers open first.',
          '2. 5–10s delay timer elapses so damper blades reach full open position (preventing duct implosion).',
          '3. 4090-9118 closes 6-7 to start the exhaust fan and confirms airflow/run status on 1-2.'
        ]
      },
      notes: {
        zh: [
          '切勿在排煙閘門尚未開啟前直接啟動大風量排煙機。'
        ],
        en: [
          'Never start high-static smoke exhaust fans before dampers have opened.'
        ]
      }
    },

    'parking-fire-shutter': {
      specs: {
        zh: [
          '鐵捲門控制盤 (AC 220V 附預備電池) 以 10kΩ 電阻自監視 L+/L- 觸發線 (裝於 4090-9118 端子 6-7)。',
          '4090-9118 端子 1-2 串聯監視鐵捲門「移報」與馬達箱「定位」接點 (末端 6.8kΩ)。',
          '4090-9101 (MM) 接 P 線 24VDC 監視停車場局部傳統探測器 (末端 3.3kΩ)。'
        ],
        en: [
          'Fire Shutter Controller (AC 220V + battery) supervises its L+/L- trigger input via a 10kΩ EOL across IO Pins 6-7.',
          '4090-9118 Pins 1-2 monitor shutter activation (移報) + motor limit switch (定位) with a 6.8kΩ EOL.',
          '4090-9101 (MM) powered by 24V P-Line monitors local parking conventional detectors with a 3.3kΩ EOL.'
        ]
      },
      sequence: {
        zh: [
          '1. 停車場探測器或總機確認火警 -> 4090-9118 閉合 6-7 觸發鐵捲門 L+/L- 下降。',
          '2. 鐵捲門捲簾降至地面壓合「定位」開關，閉合迴路回報至 4090-9118 (1-2)。'
        ],
        en: [
          '1. Parking detector or FACP fire alarm -> 4090-9118 closes 6-7 into L+/L- to lower the shutter.',
          '2. Curtain reaches floor limit switch (定位), closing the 6.8kΩ loop into 4090-9118 (1-2).'
        ]
      },
      notes: {
        zh: [
          '請勿遺漏 4090-9118 端子 6-7 上的 10kΩ 電阻，否則鐵捲門控制盤本身會亮斷線故障燈！'
        ],
        en: [
          'Do not omit the 10kΩ resistor across 4090-9118 Pins 6-7, or the local shutter controller will report open-wire fault!'
        ]
      }
    },

    'multi-shutter-relays': {
      specs: {
        zh: [
          '4 顆 DC24V 中繼繼電器安裝於模組收納箱內，各自提供獨立無電壓 A 接點 (常開) 至 4 台鐵捲門盤。'
        ],
        en: [
          '4 × DC24V interposing relays mounted inside the module enclosure provide 4 isolated Form-A NO dry contacts.'
        ]
      },
      sequence: {
        zh: [
          '4090-9118 閉合端子 6-7，將 SS 線 DC24V 同時送入 4 顆中繼繼電器線圈。',
          '4 組獨立 A 接點同步閉合，安全觸發 4 樘鐵捲門下降而不會造成各門盤電源互串。'
        ],
        en: [
          '4090-9118 closes 6-7, energizing all 4 parallel DC24V relay coils from the SS-Line.',
          'All 4 isolated Form-A contacts close simultaneously to drop 4 shutters without cross-feeding panel voltages.'
        ]
      },
      notes: {
        zh: [
          '當單一模組需連動多台獨立供電之鐵捲門或風機盤時，必須加裝中繼繼電器隔離電位。'
        ],
        en: [
          'Always use interposing relays when one addressable module triggers multiple independently powered controllers.'
        ]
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
