# Đề thi thử, đợt 21: màn làm đề (tự chấm, đi liền các phần, danh sách theo nhóm)

Fable viết 22/12 (23:20). Người làm: Opus. Nhánh `work/giao-dien-l`. Lộ trình: `docs/lo-trinh-de-thi.md`. Bản mẫu: `design/mau/lam-de.html`.

## 1. Vì sao

1. AI trên web thật chỉ mở cho danh sách thử; gói Free mỗi ngày 1 lượt AI chấm viết, 1 lượt chấm nói. Phần Viết tự do và Nói của đề vì thế được 0 điểm với hầu hết người học: A1 mất 25/60 điểm thô, A2 mất 40/80, không ai đạt được. Mô-đun Schreiben, Sprechen của B1 (đợt 22) sẽ vô dụng nếu chưa sửa.
2. Người dùng 22/12 (22:04): mở đề "chỉ hiện các phần thay vì bài tập để làm". Nút Bắt đầu đã đưa lên đầu (bản `074c91a`), nhưng làm xong mỗi phần vẫn phải bấm "Quay lại đề" rồi tìm phần kế; đề A2 có 13 phần. Trong màn của từng phần không có đồng hồ.
3. Danh sách đề đang lẫn 10 đề thi thử với 90 đề luyện viết; thêm 20 đề mô-đun B1 nữa thì không tìm nổi.

Ba bước a, b, c độc lập, làm theo thứ tự, mỗi bước một lượt CI. **Xong cả ba, CI xanh thì báo và hỏi người dùng trước khi lên `main`** (đổi cách tính điểm và màn hình), trừ khi lời giao việc đã cho phép.

## 2. Đọc gì trước

Chỉ đọc: file này; bảng "Ai đang giữ gì" của `docs/phoi-hop.md` trên `origin/main` (file phiên khác giữ thì xử lý như mục 9 của `docs/viec-giao-dien-l-dot-18.md`); `design/mau/lam-de.html`; rồi các file nêu ở từng bước. Không đọc lại các file việc khác.

## 3. Bước a: tự chấm phần Viết tự do và Nói

Người học làm bài, xem bài mẫu, tự đánh dấu, điểm ghi vào đề. Không gọi AI, không tốn lượt, **không lưu bài viết hay ghi âm lên máy chủ**.

**Máy chủ** (không migration):

- Route mới cạnh dòng 137 của `routes/api.php`: `POST de-luyen/luot/{luot}/phan/{phan}/tu-cham`, `whereNumber`, `throttle:30,1,de-luyen`. `DeLuyenController::tuCham` gọi `LamDe::tuCham(User $user, int $luot, int $phan, array $done, int $language): array{recorded: bool, score: int|null, points: int}`.
- Thân: `done` là mảng `true`/`false`, `language` là 0, 1 hoặc 2.
- Luật trong `LamDe::tuCham`: khách xem thử 403 (`BaiNghe::chanKhach`); lượt không phải của người này 404 (`layLuot`); phần không thuộc đề của lượt, hay nội dung không còn xem được (`DeLuyen::cacPhan`), 404; phần không phải `write` hay `speak`, hoặc đề viết có `kind` khác `free`, 422 mã `khong_tu_cham`; `n = max(1, số ý của đề)` (cột `points` của `writing_tasks`, `speaking_tasks`), `done` phải có đúng `n` phần tử, không thì 422.
- Điểm: `k` = số ý đánh dấu. `k = 0` thì 0 điểm. Còn lại `tỉ lệ = 0,6 × k/n + 0,4 × language/2`, `score = round(points × tỉ lệ)`.
- Lượt đã chốt hay quá hạn: không ghi, trả `recorded: false, score: null` (như các route nộp khác). Phần đã có kết quả (AI hay tự chấm): giữ kết quả đầu, `recorded: false`.
- Ghi `exam_part_results` như `LamDe::ghi` (tách phần chung ra dùng lại), `detail = {"self": 1, "done": k, "total": n, "language": l}`. `KHOA_CHI_TIET` của `write`, `speak` thêm bốn khoá đó. `LamDe::luot` không đổi gì khác: `parts[].detail.self = 1` là dấu để app ghi "tự chấm".

**App:**

- `lib/deLuyen.ts`: `apiDe.tuCham(luot, phan, done, language)` (qua `sauKhiGhi`).
- Component mới `components/de/TuChamPhan.tsx`, props `{ de: ThamSoDe; cacY: string[]; mau: string | null; onXong: (recorded: boolean) => void }`. Theo bản mẫu: tiêu đề "Tự chấm"; bài mẫu (`lang="de"`, giữ xuống dòng); nhóm ô đánh dấu "Bài của bạn có đủ các ý này không?" (mỗi ý một ô; đề không có ý thì một ô "Tôi đã làm bài này"); nhóm chọn một "So với bài mẫu, tiếng Đức của bạn thế nào?" với ba mức "Dễ hiểu, ít lỗi" (2), "Hiểu được, còn nhiều lỗi" (1), "Khó hiểu, hoặc làm được rất ít" (0); nút "Ghi điểm vào đề" chỉ bật khi đã chọn mức. Gửi xong hiện "Đã ghi x/m điểm (tự chấm)." (`role="status"`) rồi gọi `onXong`; lỗi mạng thì `role="alert"`, bấm lại được. Dòng nhỏ: "Bài viết và bản ghi âm không gửi lên máy chủ."
- Chỉ hiện khi đang làm đề (`useThamSoDe() !== null`) và phần chưa ghi (`ghi === null`):
  - `screens/viet/BaiViet.tsx` (đề `free`, quanh dòng 223): không có AI thì thay câu `baiViet.khongAi` bằng nút "Viết xong, xem bài mẫu và tự chấm" (bật khi bài có ít nhất 10 từ); bấm thì khoá ô viết (`readOnly`) và hiện `TuChamPhan` với `cacY = de.points`, `mau = de.sample`. Có AI thì giữ nút nộp AI, thêm nút phụ "Tự chấm (không dùng lượt AI)". Bài mẫu trong `details` vẫn ẩn tới khi vào bước tự chấm hoặc đã nộp.
  - `screens/noi/BaiNoi.tsx` (nhánh `tuGhi`) và `screens/noi/NoiDai.tsx` (quanh dòng 235): khi không chấm được bằng AI (không AI, chế độ `off`, trình duyệt không chép lời): `GhiNgheLai` với `mau={null}` (đang thi chưa cho xem bài mẫu), dưới đó nút "Nói xong, xem bài mẫu và tự chấm" → `TuChamPhan`. Chấm được bằng AI thì thêm nút phụ như bài viết.
  - `onXong(recorded)` đặt `setGhi(recorded)` để dải đề đổi câu như các lần nộp khác.
- `screens/de/DeLuyen.tsx`: câu `deLuyen.canAi` đổi thành "Tài khoản của bạn chưa bật AI: phần viết tự do và phần Nói bạn tự chấm theo bài mẫu."; bảng "Điểm từng phần" thêm chữ "tự chấm" cạnh điểm của phần có `detail.self`; có phần tự chấm thì thêm một dòng "n phần do bạn tự chấm." dưới tổng điểm.
- Chữ mới thêm ở cuối khối `deLuyen` của `vi.ts`, `en.ts`.

**Test:**

- Pest `tests/Feature/LamDeTuChamTest.php` (dựng bằng `taoDeLuyen`, `taoDeViet`, `taoDeNoi` trong `tests/Pest.php`): 3 ý, `done [1,1,0]`, `language 2` với phần 10 điểm ra 8; `[1,1,1]`, 2 ra 10; không ý nào ra 0 dù `language 2`; đề không có ý thì `done` dài 1; gọi lần hai `recorded false`, điểm giữ nguyên; phần đã có điểm AI thì không ghi đè; `done` sai độ dài, `language 3`, phần đọc, đề viết `form`: 422; lượt của người khác, phần của đề khác: 404; khách 403; lượt đã nộp: `recorded false`; nộp đề xong `GET de-luyen/luot/{id}` có `detail.self`; không có dòng mới ở `writing_submissions`, `speaking_attempts`, không lượt AI nào (`aiGia`).
- Vitest: `TuChamPhan.test.tsx` (số ô theo ý, nút khoá tới khi chọn mức, thân gửi đi, lỗi rồi gửi lại, đề không có ý); `BaiViet.test.tsx`, `BaiNoi.test.tsx`, `NoiDai.test.tsx`: trong đề và không có AI thì có nút tự chấm, bài mẫu chỉ hiện ở bước tự chấm, ghi xong dải đề đổi câu; ngoài đề thì như cũ; `DeLuyen.test.tsx`: nhãn "tự chấm" và dòng đếm.
- Trình duyệt: `tests/e2e/de-thi-tu-cham.spec.ts`, tài khoản thử mới số 48 (không AI, Premium; `NguoiHocThuSeeder` xoá `exam_attempts`, `exam_part_results` của tài khoản mỗi lần chạy; `NguoiHocThuSeederTest` đổi số đếm). Dòng dựng database của `.github/scripts/web-checks.sh` thêm `&& php artisan app:nhap-de-thi goethe-a1-01 --ghi --xuat-ban -n --no-ansi` (kiểm test trình duyệt khác không đếm số đề ở `/app/de-luyen`). Ca: bắt đầu đề A1 số 1 → biểu mẫu đúng 5 ô → e-mail tự chấm đủ ý, mức tốt → nộp đề → điểm phần e-mail 10/10 có chữ "tự chấm"; axe WCAG 2.2 AA hai nền, không tràn ngang ở 320px.

## 4. Bước b: đi liền các phần, đồng hồ ở mọi màn

- `components/DaiDeLuyen.tsx` (mọi màn phần đang dùng, giữ nguyên props `d`, `ghi`): tự tải lượt bằng `useApi('/de-luyen/luot/' + d.luot)`. Dải dính đầu màn (`sticky top-0 z-30`), theo bản mẫu: link "Quay lại đề" (giữ nguyên chữ), "Phần i/n", đồng hồ đếm ngược. Khi `ghi !== null`: tải lại lượt (`taiLai`), hiện câu kết quả như cũ và nút chính "Phần tiếp: <tên phần chưa làm đầu tiên>" (`duongPhan`); hết phần thì nút "Xem lại và nộp đề" về `/de-luyen/{de}`. Hết giờ: "Hết giờ. Phần chưa nộp tính 0 điểm." và link "Xem kết quả". Không tải được lượt thì hiện dải như hiện nay (không đồng hồ, không nút tiếp).
- Tách đồng hồ của `DeLuyen.tsx` (`DongHo`) ra `components/de/DongHoDe.tsx` dùng chung; vẫn `role="timer"`, câu "Còn 5 phút." một lần.
- `screens/de/DeLuyen.tsx`: bấm Bắt đầu xong thì vào thẳng phần đầu tiên (`navigate(duongPhan(...))`). Màn đang làm (`DangLam`): trên cùng là đồng hồ và nút chính "Làm tiếp: <tên phần>" (kiểu `NUT_BAT_DAU`); mọi phần đã nộp thì nút chính là "Nộp đề". Danh sách phần bên dưới giữ nguyên.
- Khi đang làm đề, nút quay lại trên cảnh đầu bài (`CanhBai … dau=`) của `BaiDoc.tsx`, `NgheHieu.tsx`, `BaiViet.tsx`, `BieuMau.tsx`, `VietLai.tsx`, `BaiNoi.tsx`, `NoiDai.tsx` dẫn về `/de-luyen/{de}` thay cho thư viện.
- Test: `DaiDeLuyen.test.tsx` (số phần, đồng hồ, nút tiếp sau khi ghi, phần cuối, hết giờ, không tải được lượt); `DeLuyen.test.tsx` (bắt đầu thì chuyển trang, nút Làm tiếp, đủ phần thì Nộp đề); sửa `tests/e2e/g5-tuan8.spec.ts` (tài khoản 32) và `de-luyen-chung-chi.spec.ts` (43) theo luồng mới: đi bằng nút "Phần tiếp" ít nhất một lần, một lần bằng "Quay lại đề".

## 5. Bước c: danh sách đề theo nhóm, ngưỡng theo nhóm kỹ năng

- `LamDe::danhSach` (thêm `code` vào cột lấy): đề có mã bắt đầu `dt-` thêm `mock: true`; mã khớp `^dt-(.+)-([lhsp])$` thêm `series` (phần giữa, ví dụ `goethe-b1-01`) và `module` (`l` read, `h` listen, `s` write, `p` speak). Kiểu ở `lib/deLuyen.ts`.
- `screens/de/DanhSachDe.tsx` theo bản mẫu, vẫn có hàng tab cấp:
  1. **Thi thử** (`mock`): đề đủ kỹ năng mỗi đề một thẻ (số đề lớn, "80 phút · 11 phần", trạng thái Chưa làm / Đang làm / x% Đạt hay Chưa đạt). Đề theo mô-đun gom theo `series` thành một thẻ, trong thẻ bốn nút Lesen, Hören, Schreiben, Sprechen, mỗi nút dẫn tới đề của mô-đun và hiện kết quả cao nhất.
  2. **Luyện viết theo chứng chỉ** (không `mock`, có `certificate`): `details`, đóng sẵn khi mục 1 có đề.
  3. **Đề khác**: phần còn lại, kiểu dòng như hiện nay.
- Ngưỡng theo nhóm kỹ năng (A2: Đọc + Nghe + Viết phải từ 60%, Nói từ 60%): file đề thêm `thang.nhom = [{"ky_nang": ["read","listen","write"], "dat": 60}, {"ky_nang": ["speak"], "dat": 60}]`; `DeThi::kiem` kiểm (kỹ năng hợp lệ, `dat` 1 đến 100), ghi vào `exam_sets.scoring.groups`. `LamDe::chot`: đạt khi đủ ngưỡng quy đổi **và** mọi nhóm đủ phần trăm. `LamDe::luot` của lượt đã xong thêm `groups: [{skills, percent, min, passed}]`; `KetQua` hiện mỗi nhóm một dòng. Sửa năm file `goethe-a2-*.json`; A1 không có ngưỡng nhóm. Nhập lại sẽ báo 5 đề luyện "sửa".
- Test: `DeLuyenApiTest` (ba khoá mới ở danh sách), `DeLuyenChungChiTest` (tổng đủ mà một nhóm thiếu thì chưa đạt; đề không có nhóm như cũ), `NhapDeThiTest` (`thang.nhom` sai thì báo lỗi; A2 có `groups`), `DanhSachDe.test.tsx` (ba khối, thẻ mô-đun gom đúng bốn nút, tab cấp vẫn lọc, không có đề thi thử thì khối viết mở sẵn), `DeLuyen.test.tsx` (dòng nhóm).

## 6. Không làm đợt này

Xem lại đáp án sau khi nộp cả đề; giới hạn số lần nghe; lưu bài viết tự chấm; mở AI cho mọi tài khoản (việc 18 của người dùng); đề B1 (đợt 22).

## 7. Kiểm chung, tài liệu, giao

- `php -l`, `tsc`, `eslint`, Vitest trên file đã sửa; xem bằng `tools/xem-thu` ở bốn cỡ và nền tối trước khi đẩy; CI php và web xanh.
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ đợt 21 đề thi thử". `docs/lo-trinh-de-thi.md` dòng 21. `docs/phoi-hop.md`: ghi file giữ lúc bắt đầu, nhả lúc xong. `docs/viec-cua-nguoi-dung.md`: một việc mới "làm thử một đề không có AI trên điện thoại".
- Báo người dùng ngắn, tiếng Việt: ba thay đổi người học thấy; chỗ làm khác file này; hỏi đưa lên `main`. Lên `main` xong chạy workflow `nhap-de-thi` (`xuat-ban`) để cập nhật ngưỡng nhóm của A2.
