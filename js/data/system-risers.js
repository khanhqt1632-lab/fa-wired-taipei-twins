(function (root) {
  'use strict';
  root.FAWired = root.FAWired || {};

  // TYPE 1: 11 x 4100ES Interleaved Ring Network (0m - 300m, 30m intervals)
  root.FAWired.TYPE1_RING = {
    title: 'TYPE 1 — 實體配管配置圖 | SIMPLEX 4100ES | 11 台主機 | 交錯式環形網路',
    panels: [
      { id: 'FACP 01', elev: '0 m', floor: 'B4F / Base' },
      { id: 'FACP 02', elev: '30 m', floor: '2F' },
      { id: 'FACP 03', elev: '60 m', floor: '10F' },
      { id: 'FACP 04', elev: '90 m', floor: '16F' },
      { id: 'FACP 05', elev: '120 m', floor: '23F' },
      { id: 'FACP 06', elev: '150 m', floor: '30F' },
      { id: 'FACP 07', elev: '180 m', floor: '37F' },
      { id: 'FACP 08', elev: '210 m', floor: '44F' },
      { id: 'FACP 09', elev: '240 m', floor: '51F' },
      { id: 'FACP 10', elev: '270 m', floor: '58F' },
      { id: 'FACP 11', elev: '300 m', floor: '65F / Top' }
    ],
    links: [
      { id: 'A1', from: 'FACP 01', to: 'FACP 03', path: 'A', shaft: '管道間 A', color: '#3b82f6' },
      { id: 'A2', from: 'FACP 03', to: 'FACP 05', path: 'A', shaft: '管道間 A', color: '#3b82f6' },
      { id: 'A3', from: 'FACP 05', to: 'FACP 07', path: 'A', shaft: '管道間 A', color: '#3b82f6' },
      { id: 'A4', from: 'FACP 07', to: 'FACP 09', path: 'A', shaft: '管道間 A', color: '#3b82f6' },
      { id: 'A5', from: 'FACP 09', to: 'FACP 11', path: 'A', shaft: '管道間 A', color: '#3b82f6' },
      { id: 'B1', from: 'FACP 02', to: 'FACP 04', path: 'B', shaft: '管道間 B', color: '#22c55e' },
      { id: 'B2', from: 'FACP 04', to: 'FACP 06', path: 'B', shaft: '管道間 B', color: '#22c55e' },
      { id: 'B3', from: 'FACP 06', to: 'FACP 08', path: 'B', shaft: '管道間 B', color: '#22c55e' },
      { id: 'B4', from: 'FACP 08', to: 'FACP 10', path: 'B', shaft: '管道間 B', color: '#22c55e' },
      { id: 'J1', from: 'FACP 01', to: 'FACP 02', path: 'Jumper', shaft: '管道間 B', color: '#94a3b8' },
      { id: 'J2', from: 'FACP 10', to: 'FACP 11', path: 'Jumper', shaft: '管道間 B', color: '#94a3b8' }
    ]
  };

  // Bosch PRAESENSA 20-Rack Schedule (1131226 + 1131225 + DS-26005-1)
  root.FAWired.PA_RACKS = [
    { bldg: 'C1', floor: '43F', zones: '43F–R2F (16回)', fmcp: 1, zsp: 1, amps600w: 3, mps3: 1, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'C1', floor: '33F', zones: '33F–42F (16回)', fmcp: 1, zsp: 1, amps600w: 3, mps3: 1, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'C1', floor: '23F', zones: '23F–32F (16回)', fmcp: 1, zsp: 1, amps600w: 3, mps3: 1, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'C1', floor: '13F', zones: '13F–22F + Stairs (16回)', fmcp: 1, zsp: 1, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'C1', floor: '6F', zones: '6F–13F (16回)', fmcp: 1, zsp: 1, amps600w: 5, mps3: 2, batt: '2×12V 100Ah', special: 'PRA-CSLD + Fiber Box' },
    { bldg: 'C1', floor: '2F', zones: '1F–5F + Stairs (48Z)', fmcp: 1, zsp: 3, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'C1', floor: 'B1F (3 Racks)', zones: 'B1F–B4F + 115 Tel Circuits', fmcp: 1, zsp: 11, amps600w: 2, mps3: 1, batt: '2×12V 100Ah', special: 'PRA-SCL, PRA-APAS, NUC PC, TEL-031A + 11×TEL-011A' },

    { bldg: 'D1', floor: '65F', zones: '65F–R2F (16回)', fmcp: 1, zsp: 1, amps600w: 2, mps3: 1, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'D1', floor: '53F', zones: '53F–64F (16回)', fmcp: 1, zsp: 1, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'D1', floor: '43F', zones: '43F–52F (16回)', fmcp: 1, zsp: 1, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'D1', floor: '33F', zones: '33F–42F (16回)', fmcp: 1, zsp: 1, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: 'PRA-CSLD + Fiber Box' },
    { bldg: 'D1', floor: '23F', zones: '23F–32F (16回)', fmcp: 1, zsp: 1, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: 'PRA-CSLD + Fiber Box' },
    { bldg: 'D1', floor: '16F', zones: '16F–22F + Stairs (48Z)', fmcp: 1, zsp: 3, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'D1', floor: '6F', zones: '6F–15F (32回)', fmcp: 1, zsp: 2, amps600w: 8, mps3: 3, batt: 'External 3×100Ah Box', special: 'Rack full 41U · External Battery Box' },
    { bldg: 'D1', floor: '2F', zones: '1F–5F + Stairs (48回)', fmcp: 1, zsp: 3, amps600w: 6, mps3: 2, batt: '2×12V 100Ah', special: '12-Core Fiber Box (2U)' },
    { bldg: 'D1', floor: 'B1MF (3 Racks)', zones: 'B1MF–B4F + 225 Tel Circuits', fmcp: 1, zsp: 16, amps600w: 4, mps3: 2, batt: '2×12V 100Ah', special: 'Master Control Room: PRA-SCL, PRA-APAS, NUC PC, TEL-031A + 22×TEL-011A' }
  ];
})(window);
