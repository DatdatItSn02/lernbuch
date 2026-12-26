# Xem thử giao diện tại máy (không cần PHP, không cần CI)

Dựng app React với API giả rồi chụp bằng Chromium có sẵn. Dùng để nhìn giao diện trước khi đẩy lên CI (mỗi lượt CI 25 phút).

```bash
cd /home/claude/lernbuch
(npx vite --config tools/xem-thu/vite.config.mjs > /tmp/xem-thu.log 2>&1 & echo $! > /tmp/xem-thu.pid); sleep 6
node tools/xem-thu/chup.mjs          # ảnh ra /tmp/xem-thu/*.png, ghép thành /tmp/xem-thu/tat.png
kill $(cat /tmp/xem-thu.pid)
```

- `du-lieu.ts`: API giả, khoá là đường dẫn (`/api/v1/...`, không kể truy vấn), giá trị là JSON trả về hoặc hàm `(url, body) => JSON`. Đường không khai trả 404. Thêm dữ liệu của màn đang làm vào đây (lấy mẫu từ `resources/js/test/*Gia.ts`).
- `chup.mjs`: sửa mảng `CANH` (đường dẫn trong app, cỡ máy, các bước bấm gõ). Cỡ: `dien-thoai` (Pixel 7, màn chạm), `may-tinh-bang` 820 × 1180, `may-tinh` 1280 × 800. Thêm `?toi=1` vào `d` để xem bản tối. Trang xem thử nhận `&ls=1` để dùng lịch sử thật của trình duyệt (thử nút lùi, chỗ đang cuộn).
- `quet-anh.mjs`: quét ảnh mỗi ngày bằng trình duyệt thật. Mở Hôm nay (hay màn Ảnh hôm nay) với từng ảnh của `database/data/anh-ngay.json` (`?anh=<mã>`) ở từng bề ngang rồi đọc nhãn trong DOM: từ nào không có nhãn, nhãn xa vật của nó, nhãn che nhân vật của ảnh (từ có `label`), hai nhãn chồng nhau, nhãn sát mép khung đều bị báo. `node tools/xem-thu/quet-anh.mjs [rộng,rộng] [tiếng] [mã,mã] [hom-nay|anh]`; cần ảnh sạch của workflow `soat-anh` ở `/tmp/soat/anh` (lệnh lấy ghi ở đầu file). Cả bộ 91 ảnh ở chín bề ngang mất chừng sáu phút; test `tests/js/anhNgayDuTu.test.ts` kiểm cùng điều đó trong vài giây bằng bề rộng nhãn ước lượng.
- Thư mục này nằm ngoài `tsconfig` và ESLint; không commit ảnh.
