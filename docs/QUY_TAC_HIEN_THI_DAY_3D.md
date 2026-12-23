# Quy tắc hiển thị dây dẫn trên hình 3D

Chuẩn chung lấy theo **Bài 12 – Van hút khói và van lấy gió khẩn cấp**. Mọi bài có bảng gá thiết bị (bài 2, 3, 12, 14, 15 và các bài dựng lại sau này) phải vẽ dây theo đúng các quy tắc dưới đây.

## 1. Mặt phẳng đi dây

- Mỗi bài dùng **một mặt phẳng đi dây** song song với bảng gá. Dây rời chân đấu, đi thẳng ra mặt phẳng này, chạy trên đó rồi quay vào chân đấu ở đầu kia.
- Không tách các dây ra nhiều lớp sâu khác nhau để tránh nhau. Chỗ giao nhau được xử lý bằng cầu vượt (mục 4).
- Giá trị hiện tại trong code: Bài 12 dùng `DamperWiring.plane` (0,045), Bài 2–3 dùng z = −0,195, Bài 14–15 dùng z = 0,17.

## 2. Đường đi trực giao

- Dây chỉ chạy **ngang hoặc dọc** trên mặt phẳng, không cắt chéo.
- Mỗi chỗ rẽ được **bo tròn** (bán kính tối đa 0,042) bằng `roundedRoute`.
- Các tuyến chung một chức năng đi theo cùng một làn. Dây âm/dương của cùng một cặp đi song song và cách đều nhau.

## 3. Nhiều dây chung một chân đấu

- Khi nhiều dây vào cùng một chân, mỗi dây có **lối vào riêng**, xòe ra cách nhau 0,059 ngay tại chân (`fanTerminals`).
- Các lối vào được sắp xếp theo hướng rẽ tiếp theo để dây không chéo nhau khi tách ra.
- Nếu chân đấu không nằm trên mặt phẳng đi dây thì dây đi thẳng ra mặt phẳng trước, rồi mới xòe.

## 4. Dây giao nhau nhưng không nối

- Hai dây giao nhau mà không nối điện: một dây **vượt lên theo trục Z** (cao 0,034–0,05) rồi hạ xuống. Dây vẫn liền, không bị cắt.
- Ưu tiên cho dây nằm ngang và đoạn xa chân đấu làm dây vượt.
- Thanh "Truy dây" có chú thích ký hiệu cầu vượt: "Dây giao nhau, cách điện".
- Chỉ những điểm có chấm hoặc chân đấu mới là điểm nối điện.

## 5. Kích thước và màu

- Bán kính ống dây là **0,012**. Riêng dây trong tủ (EOL 10 kΩ) là 0,004. Dây đang được chọn truy ở bài đầu báo là 0,021.
- Màu vỏ dây theo `getCableInsulation`, theo đúng mã tuyến của dự án (L, L1, S, P, Z…).
- Dây có điện hiển thị một hạt tín hiệu nhỏ chạy dọc dây (`smallSignal`).
- Dây không thuộc tuyến đang xem giảm độ đậm còn 10 %.

## 6. Truy dây

- Bài 12, 14 và 15 có thanh **Truy dây**: chọn một dây để làm mờ các dây khác và hiện nhãn "Từ / Đến" ở hai đầu.
- Bài 2 và 3 giữ bộ lọc tuyến riêng (L, P/L, Z, L1) và mục "Xem một dây".

## 7. Tủ, domino và module (anh KHANH yêu cầu ngày 23/12/2026)

- **Tủ và hộp**: cọc đấu nằm bên trong. Khi đóng, dây đi vào cạnh tủ và không thấy cọc. Khi bật nút mở tủ, **toàn bộ mặt cửa** xoay ra, không mở riêng chỗ có cọc. Dùng `Builder.body()` trong `field-kit.js`; chỉ đèn trần và biển thoát hiểm dùng nắp cọc riêng (`cover: true`).
- **Domino**: nguồn từ EPS và tín hiệu từ FACP vào **mặt trái**. Dây đi thiết bị ra từ **mặt phải**. Không có dây EPS hay FACP nào đi thẳng tới thiết bị.
- **Module 4090**: vẽ theo hình thật. `4090-9001` là khối đen nhỏ có tai bắt vít và nhãn trắng Simplex; `9002`, `9101`, `9116`, `9118` có đế gắn hộp với lỗ khóa; `4090-9117` là bo mạch hở; `4090-9005` là bo mạch trong hộp đỏ.

## 8. Khi thêm bài mới

1. Đặt các thiết bị trên bảng gá. Nếu được, căn chân đấu về mặt phẳng đi dây bằng `DamperWiring.align`.
2. Viết hàm route trả về danh sách điểm trực giao, có z bằng mặt phẳng của bài.
3. Bật `flatStyle` cho bài trong `stage3d-core.js`, để dây đi qua `DamperWiring.plan` (xòe dây, cầu vượt Z, bo góc).
4. Chạy thử: không có lỗi console, không dây nào cắt chéo, mọi chỗ giao nhau không nối đều có cầu vượt.

## Mã nguồn liên quan

- `js/engine/damper-wiring.js`: mặt phẳng, xòe dây, tìm điểm giao, cầu vượt Z.
- `js/engine/stage3d-core.js`: `flatStyle`, `damperRoute`, `detectorRoute`, `shutterRoute`, `roundedRoute`, thanh Truy dây.
- `SHUTTER_LANES` trong `stage3d-core.js`: làn riêng cho từng dây của Bài 14–15 (mỗi dây một làn, không dây nào chạy qua chân đấu không thuộc nó). Khi mở tủ cửa hoặc tháo đầu báo, chân đấu đổi vị trí nên một số dây có hai lộ trình.
