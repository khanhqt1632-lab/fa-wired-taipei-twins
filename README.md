# FA Wired — Mô Phỏng Đấu Nối Hệ Thống Báo Cháy & PCCC (Taipei Twins C1/D1)

Ứng dụng web tương tác 3D/2D lấy cảm hứng từ `https://howitswired.org/?lesson=light-a-lamp`, được xây dựng hoàn toàn dựa trên bộ catalogue thiết bị và sơ đồ đấu dây thực tế trong thư mục `1.FA`.

## Cách chạy nhanh
1. **Cách 1 (Khuyên dùng — 1 click)**: Nhấp đúp file `Chay_Web_Mo_Phong.bat` để khởi động máy chủ cục bộ (`http://localhost:8088/?lesson=light-a-lamp`).
2. **Cách 2 (Mở trực tiếp)**: Nhấp đúp file `index.html` (hoạt động 100% offline không cần Node.js hay Internet nhờ `vendor/three.min.js`).

## Cấu trúc thư mục
- `index.html` — Giao diện chính (3 chế độ: Mô phỏng 3D 21 bài, Catalogue thiết bị & cáp, Sơ đồ trục TYPE 1 & 20 Tủ Rack Bosch PA).
- `css/styles.css` — Giao diện Dark/Light + lưới kỹ thuật blueprint.
- `js/data/` — Dữ liệu thiết bị (`catalogue-devices.js`), cáp (`catalogue-cables.js`), sơ đồ trục (`system-risers.js`), và 21 bài mô phỏng (`lessons-ch1-3.js`, `lessons-ch4-6.js`, `*-lesson.js`; bài 16 và 17 gộp thành một).
- `js/engine/` — Bộ giải mạch & tính sụt áp (`simulator.js`), dựng hình 3D WebGL (`stage3d-models.js`, `stage3d-core.js`), sơ đồ SVG 2D đồng bộ (`schematic2d.js`).
- `docs/THONG_TIN_THIET_BI_VA_DAU_NOI.md` — Tài liệu tổng hợp toàn bộ thông số kỹ thuật, sơ đồ chân ốc, trở EOL và quy chuẩn cáp từ bộ hồ sơ `1.FA`.
