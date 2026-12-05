# Ghi chú cho Claude

- Trả lời người dùng bằng tiếng Việt, ngắn gọn.
- Database: không khoá ngoại; thời gian là INT Unix timestamp (`$dateFormat = 'U'`), trừ bảng của Laravel; cột audit `created_by`, `updated_by`, `deleted_by`. Nguồn gốc cấu trúc là `database/sql/schema.sql`; migration ban đầu sinh bằng `tools/schema/gen_migrations.py`, thay đổi sau này viết migration mới.
- Viết xong chức năng nào thì tự viết test, có cả trường hợp lỗi, và chạy trước khi giao.
- Hỏi trước khi bỏ một chức năng hay một cột dữ liệu.
- Môi trường của Claude không tải được gói từ Packagist: kiểm PHP bằng CI (đẩy nhánh `work/**`, đọc nhánh `ci-results`).
- Máy Windows của người dùng chạy bằng `setup\*.bat` giống LoWo: công cụ dùng chung ở `F:\dev` (PHP 8.5, Node 26, MySQL 9.7 cổng 3307), web ở http://127.0.0.1:8001. Sửa script trong `setup\` thì chạy workflow `windows` (Windows PowerShell 5.1); file `.ps1` phải có BOM, `.bat` chỉ chữ không dấu. Kết quả trên máy người dùng nằm ở `setup\ket-qua-*.txt`.
- Đồ thị code: graphify chỉ chạy phần AST (không tốn token, loại trừ `*.md`, `*.txt`, `*.png` trong `graphify-out/.graphify_build.json`), kết quả ở `graphify-out/` (không commit, tạo lại khi cần); có sẵn thì hỏi bằng `graphify query` trước khi đọc nhiều file.
- Việc đang làm: đọc `docs/huong-dan-lam-viec.md` (luật làm việc, lệnh, bản đồ code, bẫy đã gặp) rồi lộ trình `docs/lo-trinh-g5.md` (tuần 1 đến 7 đã lên `main`; tuần 8 (Đề luyện) đã xong trên nhánh `work/g5-tuan8`, chờ người dùng cho đưa lên `main`; việc kế tiếp sau đó là tuần 9 (Lộ trình), chưa soạn file việc; số đo chép lời thoại ở `docs/do-loi-thoai.md`; cổng beta còn đợt 3 ở `docs/viec-cong-beta.md`, G4 ở `docs/lo-trinh-g4.md`) trước khi làm. Không dò lại những gì các file đó đã ghi; xem CI bằng `python3 tools/ci/xem_ci.py --cho`.
