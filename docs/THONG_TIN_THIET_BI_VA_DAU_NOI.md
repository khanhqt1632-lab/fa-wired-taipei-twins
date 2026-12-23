# Tài Liệu Tổng Hợp Thiết Bị, Cáp & Sơ Đồ Đấu Nối Hệ Thống Báo Cháy / PCCC (Taipei Twins C1/D1)

## 1. Tủ Trung Tâm & Nguồn Phụ
- **Simplex 4100ES (`S4100-1031.pdf`)**: Nguồn AC 120–240V, ES-PS 24VDC (9.5–12.7A), card IDNet 2 / 2+2 (`4100-3109/3110`) quản lý 250 điểm/card (0.8 mA/thiết bị), card NAC/IDNAC 29VDC, card Zone 8 điểm (`4100-5013` dùng EOL `3.3 kΩ`).
- **Tủ nguồn phụ EPS (`SIMPLEX電源供應器 Host Panel.pdf`)**: Kích thước `610×400×200 mm`, ắc quy `24V 4.5Ah`, tích hợp 2 tay nghe điện thoại PCCC, cấp nguồn các tuyến `P, S, SS, R, G`.
- **Mạng vòng 11 tủ 4100ES (`TYPE1_conduit.png`)**: Kết nối xen kẽ Trục A (tủ lẻ) và Trục B (tủ chẵn) từ `0 m` đến `300 m`.

## 2. Bảng Chân Đấu Nối Module Địa Chỉ Simplex 4090
| Mã Module | Ký hiệu | Nguồn | Chân IDNet | Chân Giám sát / Rơ-le | Trở EOL |
|---|---|---|---|---|---|
| `4090-9001` | `IM` | IDNet | `1 (+), 2 (-)` | `3 (IN-), 4 (IN+)` | `6.8 kΩ` |
| `4090-9002` | `RM` | IDNet | `3 (+), 4 (-)` | `5 (NC), 6 (COM), 7 (NO)`; `1, 2, 8` ô trống | Không |
| `4090-9101` | `MM` | IDNet + 24V (`1,2`) | `3 (+), 4 (-)` | `7 (IDC+), 8 (IDC-)` | `3.3 kΩ` |
| `4090-9118` | `IO` | IDNet | `3 (+), 4 (-)` | `1-2 (MON)`, `5(NC), 6(COM), 7(NO)` | `6.8 kΩ` (hoặc `10 kΩ` cửa cuốn) |
| `4090-9116` | `ISO` | IDNet | `3-4 (Port A)` | `7-8 (Port B)` | Không (Max 10Ω) |
| `4090-9005` | `SRP` | IDNet `SB` + `SCN` 24V vào `NAC IN ±` | `IDNet ±` | `NAC OUT ±` → `RM 5-6` → `TB15–16` (`SDR`) | `2081-9046` tại van |

## 3. Quy Chuẩn Cáp (`Bảng size cáp FA, PA, EM, LT.pdf` & `Walsin / Ta Ya`)
- **Tuyến `L` (IDNet SLC)**: `1.25mm² × 2C (1P)` HR 380°C bọc giáp (`WLC-P-5206C-7`, `16.8 Ω/km`).
- **Tuyến `L1` (Đầu báo thường MM) & `MS` (Sprinkler)**: `1.2mm × 2C` HR 380°C (`WLC-P-5201C-8`, `16.0 Ω/km`).
- **Tuyến `P, R, G, B, S, SS` (Nguồn 24VDC)**: `2.0mm² × 2C` FR 840°C/950°C bọc Mica (`WLC-P-5405C-8`, `9.42 Ω/km`).
- **Tuyến `PA` (Loa 100V) & `F` (Đèn vị trí)**: `1.6mm × 2C` HR 380°C (`9.01 Ω/km`).
- **Tuyến `EM` (Đèn khẩn cấp & EXIT)**: `5.5mm² × 2C` PVC + `2.0mm²` tiếp địa Xanh/Vàng (`WLC-P-5101C-8`, `3.33 Ω/km`).
- **Tuyến `SC1` (Ổ cắm khẩn cấp)**: `22.0mm² × 2C` + `8.0mm²` tiếp địa FR (`0.849 Ω/km`).

## 4. Tóm Tắt 21 Sơ Đồ Liên Động `TT-2506068` & Hệ Thống Đặc Biệt
1. **Hộp P-O-L (`#2`)**: Đèn 24V (L), Điện thoại T/TC (O), Nút khẩn P (`4090-9001` + `6.8kΩ`).
2. **Đầu báo Khói & Khói+CO (`#12`)**: Khói 2 dây IDNet; Khói+CO 4 dây (IDNet + 24V Line B).
3. **Đầu báo thường (`#10`)**: `4090-9101` (`1-2` 24V P, `7-8` `L1/C1` + `3.3kΩ`).
4. **Còi đèn 聲光警報 (`#20`, Bài 5)**: `4090-9002` chân `6(COM)-7(NO)` đóng nguồn EPS cho 3 còi đèn System Sensor L-Series mắc song song. Không EOL nên FACP không biết khi đứt dây.
4b. **Cách ly (Bài 4)**: 3 × `4090-9116` (`3/4` cổng A, `7/8` cổng B) chia vòng IDNet Class A thành 2 đoạn; `4090-9117` cách ly nguồn 24 VDC (`24VA ±`, `24VB ±`).
5. **Hít cửa từ `ER/D` trên cửa chống cháy 2 cánh (Bài 6, bản vẽ `8.CUA TU.dwg`)**: Domino `LA+ LA− LB+ LB− R+ R−`; vòng IDNet Class A về chung `RM 3 / 4`; `R+` cấp song song `ER#1 +`, `ER#2 +`; `R−` → `RM 5 (NC)`, `RM 6 (COM)` → `ER#1 −`, `ER#2 −`. Chờ: 5–6 đóng, ER hít giữ cửa mở (0,05 A/cái). Cháy: RM tác động, 5–6 hở, ER nhả, bộ tự đóng đóng cửa (fail-safe). Không EOL, FACP không phát hiện đứt dây ra ER. Mã `R` là nguồn cửa từ, `S` là nguồn damper. `RM 4090-9002` theo `8.1 MODULE RM.pdf` (S4090-0002-6): chân 1, 2, 8 là ô trống.
6. **Thang máy (`#14`, Bài 7)**: `4090-9002` chân `6-7` tiếp điểm khô sang tủ thang; thang về tầng lánh nạn, mở cửa và giữ mở. Không có tín hiệu phản hồi trong bản vẽ.
7. **Bể nước (`#1`, Bài 8)**: `4090-9001` `4 (IN+) / 3 (IN−)` + `6.8kΩ` tại phao; phao đóng khi cạn, FACP báo SUPERVISORY.
8. **Sprinkler (`#9`, bản vẽ 4.1 ALARM VALVE)**: van báo động PROTECTOR H100 + trim RC-9; công tắc áp lực TYCO `TPS10X2` (`IO 1-2`, EOL `6.8kΩ` trong hộp); van chặn DUYAR T-1425 + `DOSY-2` (`IM 3-4`, EOL `6.8kΩ` trong hộp); chuông `CM-FB4` 24VDC (`MS_SR`, `IO 6-7` đóng nguồn S từ domino).
9. **Bơm PCCC (`#8`)**: Ma trận `2×IO + 2×IM` (Khởi động, Dừng, Chạy, Cạn nước, Quá tải, Mất nguồn).
10. **Van hút khói & Cấp gió (`#6, #17`)**: `IO` đóng/mở `5(NC)=關, 7(NO)=開`, song song hộp mở tay. Lưu ý chỉ dùng **1 trở `6.8kΩ`** duy nhất ở van cuối (`NCC FA p.13`).
11. **Quạt hút khói (`#7, #18`)**: Mở van -> Trễ `5–10s` -> Chạy quạt (`IO 6-7`).
12. **Cửa cuốn chống cháy (`#4, #21`)**: `IO 6-7` có trở `10kΩ` vào `L+/L-`; `IO 1-2` giám sát `定位 6.8kΩ`; nhóm 4 cửa dùng 4 Rơ-le `DC24V`.
    - **Bài 14 (2.SO DO DAU DAY CUA SAP.dwg)**: 4100ES `IDNet LA±` → domino GD40-25A-12P `DOM:LA±` → `IO 3/4` → `MM 3/4` → `DOM:LB±` → 4100ES `IDNet LB±`; Line P: 4100ES `P±` → `DOM:P±` → `MM 1/2`.
13. **Xả nước thông tầng (`#5` và `1010906`, Bài 16–17)**: FACP → tủ trung tâm 放水型 → tủ hiện trường `4009-9201` → hộp module → thiết bị.
    - FACP ↔ tủ trung tâm: `IO1 6-7` → 啟動點; `IO1 1-2` ← 故障 + `6.8kΩ`; `MM1 7-8` ← 運轉監視 + `3.3kΩ`.
    - Hộp module: `TB1–2` SB vào, `TB3–4` SB về, `TB5–6` SCN, `TB7–8` SCM, `TB9–10` còi SDH, `TB11–12` đầu báo lửa SDD + `3.3kΩ`, `TB13–14` để trống, `TB15–16` van SDR, `TB17–18` công tắc áp lực SDP + `6.8kΩ`.
    - Tự xả khi có khói VÀ lửa, sau 30 s (cài mẫu). `放水停止` làm `RM 5-6` hở, cắt van điện từ.
14. **CO₂ (`#11`, Bài 18)**: `4004R` xuất `故障 / 警報 / 釋放` qua `3× 4090-9001` + `6.8kΩ` tại tiếp điểm. IDC và SPM `3.3kΩ`, NAC `10kΩ`, RAC qua `2081-9046` đến van `VZ 887363` (24 VDC, 1,04 A). Hai vùng nhiệt 57 °C và 90 °C cùng báo mới xả, trễ 30 s (cài mẫu). Loa phòng nổ `SDEB05` nối tủ phát thanh, không nối NAC.
15. **Bosch PA (`1131226` & `DS-26005-1`, Bài 19)**: 20 tủ Rack 41U (`C1: 9`, `D1: 11`). `RM 6-7` → `PLL-ZSP-TW` `FA1/COM`; `PRA-AD608` → `A/0`; `S / Z / 0` → chiết áp `LBC 1400/10` cọc `100V / 0V / E` (giữ cầu E, tháo cầu S) → 2 loa `LHM 0606/00`. Bình thường `Z = 0`, khi cháy `Z = S` (100 V). Cách chuyển Z suy ra từ sơ đồ mạch LBC 14x0 trang 156, cần Bosch xác nhận.
16. **Gas (`9.HE THONG BAO CHAY GAS.dwg`, Bài 20)**: `NB701-GR2-U` nguồn `G`; `ALARM1` (NO) nối tiếp `TROUBLE` (NC) về `IO 1-2` + `6.8kΩ`; `IO 6-7` bật 瓦斯漏氣表示燈.
17. **Máy phát (`#13`) và ổ cắm khẩn cấp (`#19`), Bài 21**: `IO 6-7` → 啟動點, `IO 1-2` ← 運轉監視, `IM#1` ← 故障監視, `IM#2` ← 電源插座故障, mỗi đường `6.8kΩ`. Ổ cắm AC 110 V 15 A, cáp `SC1`, nằm trong tủ chữa cháy tích hợp `E-TYPE` (`DS-24002-4` trang 34): ngăn trên trái có `IM#2` và 端子排, ngăn trên phải có `NFB 1P × 2` và 2 ổ cắm.
18. **Đèn khẩn cấp, đèn lối ra, vô tuyến (`DS-24008-4`, `DS-24009-3`, Bài 22)**: không nối về FACP. Đèn: cáp `EM` 5,5 mm² × 2C + PE 2,0 mm². Vô tuyến: hộp đầu nối → bộ chia → cáp rò sóng `RFCX-FR 22D` → tải 50 Ω.

Các bài 4, 5, 7, 8, 16–17, 18, 20, 21, 22 dùng chung `js/engine/field-kit.js`; mỗi bài có `js/data/<tên>-lesson.js` và `js/engine/<tên>-scene.js`.
