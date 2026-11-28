# Nhập nội dung bằng file JSON

File nhập theo định dạng `lernbuch-import v1` (`import/lernbuch-import.schema.json`, ví dụ `import/vi-du-a1-essen.lernbuch.json`). Cách nhờ Claude soạn file: `import/huong-dan-claude.md`. Mọi bước làm trong trang quản trị, mục **Nội dung → Nhập nội dung** (`/admin/nhap-noi-dung`).

## Sáu bước

1. **Kiểm tra.** Bấm "Tải file lên", chọn file `.json` (tối đa 2 MB), bấm "Kiểm tra và chạy thử". File sai định dạng thì lượt ở trạng thái "Có lỗi" và trang liệt kê từng lỗi kèm vị trí trong file; sửa file rồi tải lại.
2. **Chạy thử.** Không ghi gì vào nội dung. Trang xem cho biết từng mục sẽ **tạo mới**, **sửa** (kèm từng trường cũ → mới) hay **giữ nguyên**, và số mục theo loại.
3. **Duyệt.** Người duyệt có thể bấm "Chọn mục" để bỏ những thẻ, bài ngữ pháp, câu bài tập, động từ không nhận (chủ đề, chương, bộ bài tập tự đi theo mục dùng chúng), rồi bấm "Duyệt".
4. **Nhập nháp.** Bấm "Nhập": mục mới vào kho ở trạng thái nháp, người học chưa thấy; mục sửa chưa được áp dụng. Chạy trong nền, xong thì lượt thành "Đã nhập (nháp)". Có thể mở từng thẻ nháp để xem lại.
5. **Audio.** Dòng "Audio của từ mới" cho biết bao nhiêu từ đã có file và từ nào còn thiếu. Chạy workflow `audio` trên GitHub (Actions → audio → Run workflow) để tạo file cho các từ còn thiếu. Xuất bản khi còn thiếu vẫn được: các từ đó đọc bằng giọng của trình duyệt cho tới khi có file.
6. **Xuất bản.** Bấm "Xuất bản": nháp thành đã xuất bản, mục sửa được áp dụng (bản trước được giữ để hoàn tác), số thẻ của chủ đề được đếm lại.

Bước nào hỏng giữa chừng (ví dụ mất kết nối database) thì cả bước không ghi gì, lượt ở trạng thái "Hỏng": bấm lại đúng bước đó, hoặc Hoàn tác.

## Ai bấm được nút nào

| Nút | Quyền | Vai trò có sẵn |
| --- | --- | --- |
| Xem danh sách, tải file, xem lượt | `content.edit` | Biên tập viên, Người duyệt nội dung |
| Chọn mục, Duyệt, Nhập, Hoàn tác | `content.review` | Người duyệt nội dung |
| Xuất bản | `content.publish` | Người duyệt nội dung |

Mỗi lần bấm được ghi vào Nhật ký thao tác (`nhap.tai_len`, `nhap.duyet`, `nhap.nhap`, `nhap.xuat_ban`, `nhap.hoan_tac`). Trong lúc một lượt đang nhập, xuất bản hay hoàn tác, lượt khác phải chờ; còn một lượt dở dang của cùng nguồn thì chưa tải được lượt mới.

## Hoàn tác cả lượt

- **Trước khi xuất bản:** xoá hẳn mọi dòng nháp của lượt (kèm nghĩa, câu ví dụ, dạng từ) và nguồn do lượt tạo ra. Kho trở về đúng như trước lượt.
- **Sau khi xuất bản:** mục mới chuyển sang lưu trữ (người học không còn thấy, tiến độ học cũ vẫn giữ); mục sửa trở về đúng bản trước (từng cột, nghĩa, câu ví dụ, dạng từ).
- Dòng nào đã bị sửa tay sau khi nhập (đổi trạng thái) thì được giữ nguyên và đếm riêng ở kết quả hoàn tác.

## Từ hay được tra bằng AI

Trang **Nội dung → Từ hay được tra bằng AI** (`/admin/tu-hay-tra`) gộp các lượt Tra từ AI của người học theo từ gốc, xếp theo số lần tra, và ghi rõ từ nào đã có thẻ. Bấm "Tạo thẻ nháp" để tạo một thẻ nháp từ kết quả của AI (mạo từ, số nhiều, nghĩa, câu ví dụ, nguồn "AI soạn, người duyệt"), rồi sửa lại, chọn **chủ đề nhỏ** và xuất bản. Thẻ đã xuất bản bắt buộc có chủ đề nhỏ. AI không tự đưa gì vào kho thẻ.
