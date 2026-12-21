# Lộ trình học đợt 5: bài tập trong trình học, "Học tiếp" ở Hôm nay, màn Xong bài mới

Viết 21/12/2026 (Opus), làm ngay theo yêu cầu của người dùng 21/12 06:49 ("đồng ý đưa lên `main` ngay khi CI xanh"). Nhánh `work/lo-trinh-hoc-5` từ `main` `ce22900`. Gốc: dòng đợt 5 của `docs/lo-trinh-hoc.md` và yêu cầu 21/12 của phiên Giao diện L trong `docs/phoi-hop.md` (đã nhả `ChayBai.tsx`, `HomNayL.tsx`, tạo `MungXong`, `OSoLieu`).

## 1. Bài tập làm ngay trong trình học

- Bước có bộ bài tập: nút "Làm bài (n câu)" và "Làm lại" mở `…/hoc?b=<bước>&lam=1` (link, không rời trình học). Có `lam=1` thì thay phần thân và chân trang bằng `BuocBaiTap` (mới, `screens/khoaHoc/hocBai/BuocBaiTap.tsx`): tải `GET /bai-tap/phien?bo=<slug>&n=<tối đa 60>&thu_tu=1`, đổi câu bằng `tuCau` (xuất từ `LamBai.tsx`), chạy `ChayBai` với `nhung={{ onXong }}`, gửi kết quả bằng `gui` (xuất từ `LamBai.tsx`, lượt `set`, chấm ngay).
- `onXong`: tải lại dữ liệu phần (meta.done, meta.sets), thay địa chỉ về bước đó (bỏ `lam=1`, `replace`), dòng trạng thái "Vừa làm: đúng x trên n câu". Esc trong `ChayBai` về bước (không làm).
- `ChayBai` chế độ nhúng: khung ngoài `flex flex-1 flex-col` thay `min-h-dvh` và nền (sửa nhỏ, file đã nhả).
- Tập hợp khối đã xong = `meta.done` hợp với kết quả PUT gần nhất (tải lại không làm mất bước vừa đánh dấu).
- Giữ nguyên: link "Câu 61–73", "Ôn câu sai" (mở trang làm bài riêng), bỏ qua (khoá mềm).

## 2. Hôm nay: "Học tiếp" của lộ trình làm thẻ chính

`HomNayL.tsx`: có `course.next` thì thẻ chính là "Lộ trình học" (chương, tên bài tiếng Đức, tiếng Anh, nút "Học tiếp" tới `/khoa-hoc/<chương>/<phần>/hoc`, link "Xem lộ trình"); thẻ ôn thẻ (số thẻ, Bắt đầu học, chế độ) nằm dưới, cỡ nhỏ hơn, nút phụ. Không có `next` (chưa chọn trình độ hay đã hết): như cũ, kèm link khoá học như cũ. Không đổi máy chủ.

## 3. Màn Xong bài dùng `MungXong` và `OSoLieu`

Màn Xong bài không có đầu trang của trình học (nút đóng của `MungXong` về trang chương): `MungXong` (`bia = biaChuong(chương) ?? bia('xong')`, tựa "Xong bài", phụ là tên bài tiếng Đức, kiểu `lon` khi xong mọi bước và bài tự kiểm (nếu có) đạt), rồi `OSoLieu` tối đa ba ô: bước đã xong (x/n), từ mới, câu đúng (x/n, không có thì bộ bài tập x/n). Các dòng còn lại giữ như đợt 3, 3b.

## 4. Test "Xong bài" hay hỏng trên CI

Vòng bấm "Tiếp" trong `HocBai.test.tsx` (đợt 3b) bấm vào nút còn khoá khi PUT chưa xong và chỉ có 10 lượt: chờ nút mở, chờ địa chỉ hay số trang đổi sau mỗi lần bấm (3 giây), tối đa 30 lượt. Thêm: PUT trả `done` rỗng không làm mất bước đã xong (hợp tập hợp, mục 1).

## 5. Test

- Vitest: bước bài tập nhúng (link `lam=1`, chạy hết câu, gửi kết quả đúng bộ, quay về bước, tải lại phần, dòng "Vừa làm"); Hôm nay có/không có `course.next`; màn Xong bài (ảnh, ba ô, kiểu lớn khi xong hết); test đợt 2, 3, 3b sửa theo màn mới.
- e2e `hoc-bai.spec.ts`: bước Aussprache và bài tự kiểm làm trong trình học; `khoa-hoc.spec.ts`: thẻ "Lộ trình học" ở Hôm nay.

## Ghi chú khi làm

- 21/12: CI nhánh xanh ở `07c1665` (php; web lần đầu hỏng đúng test chập chờn target-size ở trang Quyền riêng tư của `tuan8.spec.ts`, không liên quan, chạy lại thì xanh), lên `main` cùng ngày.
- Làm khác: nút đóng của `MungXong` ở màn Xong bài nhãn "Thoát bài, về trang chương" (cùng nhãn nút X của trình học) thay `xongL.dong`; chưa dùng bộ đã tải về máy khi mất mạng ở bước bài tập nhúng (mất mạng thì báo lỗi, có Thử lại).
- Còn lại: test target-size ở trang pháp lý (`tests/e2e/tuan8.spec.ts`) hỏng ngẫu nhiên ba lần 21/12, thuộc trang công khai (phiên Giao diện L).
