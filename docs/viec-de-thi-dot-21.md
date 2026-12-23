# Đề thi thử, đợt 21: màn làm đề (tự chấm, đi liền các phần, danh sách theo nhóm)

**Kết quả (Opus, 23/12): xong cả ba bước, lên `main` và web thật 23/12 (bản `dcae9f4`); workflow `nhap-de-thi`: 5 đề A2 sửa, chạy lại 0 sửa.** Khác kế hoạch: (1) khi đang làm đề, nút quay lại trên cảnh đầu bài và link "Về danh sách" được bỏ hẳn, vì dải đầu màn đã có "Quay lại đề" ngay phía trên (hai link trùng tên); (2) khi tự chấm phần Nói, khối ghi âm vẫn còn để nghe lại mình cạnh bài mẫu; (3) từ cỡ máy tính bảng, dải dính dưới thanh menu thay vì đè lên; (4) tự chấm có throttle riêng `de-luyen-tu-cham`; (5) phần tự chấm không có link "Xem bài đã nộp" vì bài không lưu.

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
- Điểm: `k` = số ý đánh dấu, `l` = `language`. Chỉ các ý đã có mới được điểm, nhân với mức tiếng Đức (2: trọn điểm, 1: 70%, 0: 40%): `score = round(points × k × (4 + 3l) / (10n))`, không ý nào thì 0. Tính bằng số nguyên để app tính trước ra đúng số đó: `intdiv(2 * $points * $k * (4 + 3 * $l) + 10 * $n, 20 * $n)`.
- Lượt đã chốt hay quá hạn: không ghi, trả `recorded: false, score: null` (như các route nộp khác). Phần đã có kết quả (AI hay tự chấm): giữ kết quả đầu, `recorded: false`.
- Ghi bằng `self::ghi(...)` sẵn có: hàm đó đã kiểm lượt của người này còn `doing`, phần thuộc đề, kỹ năng và nội dung khớp, chỉ ghi một lần (`insertOrIgnore`) và tự tính `round(points × tiLe)`. `tuCham` kiểm 403, 404, 422 trước, rồi truyền `tiLe = score / points` cùng `detail = {"self": 1, "done": k, "total": n, "language": l}`; `score` trả về đọc lại từ dòng vừa ghi. `KHOA_CHI_TIET` của `write`, `speak` thêm bốn khoá đó. `LamDe::luot` không đổi gì khác: `parts[].detail.self = 1` là dấu để app ghi "tự chấm".

**App:**

- `lib/deLuyen.ts`: `apiDe.tuCham(luot, phan, done, language)` (qua `sauKhiGhi`); `diemTuCham(points, k, n, l)` cùng công thức số nguyên với máy chủ (`Math.floor((2 * points * k * (4 + 3 * l) + 10 * n) / (20 * n))`).
- Đã có `screens/noi/TuChamNoi.tsx` (`TuChamNhom`: tự chấm theo bảng điểm của **bộ đề nói**, lưu qua `PUT noi/bo-de/{ma}/tu-cham`, bảng khác). Không dùng lại API đó; xem nó để giữ cùng cách báo lỗi và cỡ chữ. Thư mục `components/de/` là thư mục mới.
- Component mới `components/de/TuChamPhan.tsx`, props `{ de: ThamSoDe; cacY: string[]; mau: string | null; onXong: (recorded: boolean) => void }`. Theo bản mẫu: tiêu đề "Tự chấm"; bài mẫu (`lang="de"`, giữ xuống dòng); nhóm ô đánh dấu "Bài của bạn có đủ các ý này không?" (mỗi ý một ô; đề không có ý thì một ô "Tôi đã làm bài này"); nhóm chọn một "So với bài mẫu, tiếng Đức của bạn thế nào?" với ba mức "Dễ hiểu, ít lỗi" (2, dòng phụ "trọn điểm của các ý đã có"), "Hiểu được, còn nhiều lỗi" (1, "70% điểm của các ý đã có"), "Khó hiểu, hoặc làm được rất ít" (0, "40% điểm của các ý đã có"); dòng "Điểm sẽ ghi vào đề x/m" (`aria-live="polite"`, tính bằng `diemTuCham`) hiện khi đã chọn mức; nút "Ghi điểm vào đề" (nút màu mơ duy nhất của màn) chỉ bật khi đã chọn mức. Nhóm chọn nhiều là `input type="checkbox"` có ô vuông; nhóm chọn một là `input type="radio"` ẩn trong `label`, **không vẽ ô tròn hay ô vuông**: dòng đang chọn nền `tim-tint`, viền `ink`, dấu tích bên phải. Số điểm của phần (`m`) lấy từ `useApi('/de-luyen/luot/' + de.luot)` (tìm phần theo `de.phan`); chưa tải được thì không hiện dòng xem trước, nút vẫn dùng được. Gửi xong hiện "Đã ghi x/m điểm (tự chấm)." (`role="status"`) rồi gọi `onXong`; lỗi mạng thì `role="alert"`, bấm lại được. Dòng nhỏ: "Bài viết không gửi lên máy chủ. Ghi rồi thì không sửa được." (màn Nói: "Bản ghi âm không gửi lên máy chủ. …").
- Chỉ hiện khi đang làm đề (`useThamSoDe() !== null`) và phần chưa ghi (`ghi === null`):
  - `screens/viet/BaiViet.tsx` (đề `free`, quanh dòng 223): không có AI thì thay câu `baiViet.khongAi` bằng nút "Viết xong, xem bài mẫu và tự chấm" (bật khi bài có ít nhất 10 từ); bấm thì khoá ô viết (`readOnly`) và hiện `TuChamPhan` với `cacY = de.points`, `mau = de.sample`. Có AI thì giữ nút nộp AI, thêm nút phụ "Tự chấm (không dùng lượt AI)". Hết lượt AI trong ngày (gói Free: 1 lượt viết, 1 lượt nói) thì nút phụ này vẫn dùng được, để làm hết đề trong một lần ngồi. Bài mẫu trong `details` vẫn ẩn tới khi vào bước tự chấm hoặc đã nộp.
  - `screens/noi/BaiNoi.tsx` (nhánh `tuGhi`) và `screens/noi/NoiDai.tsx` (quanh dòng 235): khi không chấm được bằng AI (không AI, chế độ `off`, trình duyệt không chép lời): `GhiNgheLai` với `mau={null}` (đang thi chưa cho xem bài mẫu), dưới đó nút "Nói xong, xem bài mẫu và tự chấm" → `TuChamPhan`. Chấm được bằng AI thì thêm nút phụ như bài viết.
  - `onXong(recorded)` đặt `setGhi(recorded)` để dải đề đổi câu như các lần nộp khác.
- `screens/de/DeLuyen.tsx`: câu `deLuyen.canAi` đổi thành "Tài khoản của bạn chưa bật AI: phần viết tự do và phần Nói bạn tự chấm theo bài mẫu."; bảng "Điểm từng phần" thêm chữ "tự chấm" cạnh điểm của phần có `detail.self`; có phần tự chấm thì thêm một dòng "n phần do bạn tự chấm." dưới tổng điểm.
- Chữ mới thêm ở cuối khối `deLuyen` của `vi.ts`, `en.ts`.

**Test:**

- Pest `tests/Feature/LamDeTuChamTest.php` (dựng bằng `taoDeLuyen`, `taoDeViet`, `taoDeNoi` trong `tests/Pest.php`): phần 10 điểm, 3 ý: `done [1,1,0]` mức 2 ra 7, mức 1 ra 5; `[1,1,1]` mức 2, 1, 0 ra 10, 7, 4; không ý nào ra 0 dù mức 2; phần 10 điểm, 4 ý, 1 ý có, mức 2 ra 3 (2,5 làm tròn lên); phần 40 điểm, 3 ý, 2 ý có, mức 1 ra 19; đề không có ý thì `done` dài 1 (phần 6 điểm, mức 1 ra 4); gọi lần hai `recorded false`, điểm giữ nguyên; phần đã có điểm AI thì không ghi đè; `done` sai độ dài, `language 3`, phần đọc, đề viết `form`: 422; lượt của người khác, phần của đề khác: 404; khách 403; lượt đã nộp: `recorded false`; nộp đề xong `GET de-luyen/luot/{id}` có `detail.self`; không có dòng mới ở `writing_submissions`, `speaking_attempts`, không lượt AI nào (`aiGia`).
- Vitest: `deLuyen.test.ts` (`diemTuCham` với đúng bảng số của test Pest ở trên); `TuChamPhan.test.tsx` (số ô theo ý, nút khoá tới khi chọn mức, dòng xem trước đổi theo lựa chọn, thân gửi đi, lỗi rồi gửi lại, đề không có ý); `BaiViet.test.tsx`, `BaiNoi.test.tsx`, `NoiDai.test.tsx`: trong đề và không có AI thì có nút tự chấm, bài mẫu chỉ hiện ở bước tự chấm, ghi xong dải đề đổi câu; ngoài đề thì như cũ; `DeLuyen.test.tsx`: nhãn "tự chấm" và dòng đếm.
- Trình duyệt: `tests/e2e/de-thi-tu-cham.spec.ts`, tài khoản thử mới, số kế tiếp sau `NguoiHocThuSeeder::SO_TAI_KHOAN_HOC` trên `origin/main` lúc làm (22/12 là 48; phiên khác có thể đã lấy số này) (không AI, Premium; `NguoiHocThuSeeder` xoá `exam_attempts`, `exam_part_results` của tài khoản mỗi lần chạy; `NguoiHocThuSeederTest` đổi số đếm). Dòng dựng database của `.github/scripts/web-checks.sh` thêm `&& php artisan app:nhap-de-thi goethe-a1-01 --ghi --xuat-ban -n --no-ansi` (kiểm test trình duyệt khác không đếm số đề ở `/app/de-luyen`). Ca: bắt đầu đề A1 số 1 → biểu mẫu đúng 5 ô → e-mail tự chấm đủ ý, mức tốt → nộp đề → điểm phần e-mail 10/10 có chữ "tự chấm"; axe WCAG 2.2 AA hai nền, không tràn ngang ở 320px.

## 4. Bước b: đi liền các phần, đồng hồ ở mọi màn

- `components/DaiDeLuyen.tsx` (mọi màn phần đang dùng, giữ nguyên props `d`, `ghi`): tự tải lượt bằng `useApi('/de-luyen/luot/' + d.luot)`. Dải dính đầu màn (`sticky top-0 z-30`), nền tối `bg-box text-on-box` (dấu "đang thi", cùng họ với ô Prüfung ở màn Kỹ năng), theo bản mẫu: link "Quay lại đề" (giữ nguyên chữ), "Phần i/n", đồng hồ đếm ngược, dưới là vạch chia theo số phần (`aria-hidden`; đã nộp màu `nhan`, đang làm màu ngà, chưa làm viền mờ). Khi `ghi !== null`: tải lại lượt (`taiLai`), hiện câu kết quả như cũ và nút chính một dòng "Phần tiếp: <tên phần>" (`duongPhan`; phần chưa nộp đầu tiên đứng sau phần này, không có thì phần chưa nộp đầu tiên của đề); hết phần thì nút "Xem lại và nộp đề" về `/de-luyen/{de}`. Hết giờ: "Hết giờ. Phần chưa nộp tính 0 điểm." và link "Xem kết quả". Không tải được lượt thì hiện dải như hiện nay (không đồng hồ, không nút tiếp).
- Tách đồng hồ của `DeLuyen.tsx` (`DongHo`) ra `components/de/DongHoDe.tsx` dùng chung; vẫn `role="timer"`, câu "Còn 5 phút." một lần.
- `screens/de/DeLuyen.tsx`: bấm Bắt đầu xong thì vào thẳng phần đầu tiên (`navigate(duongPhan(...))`). Màn đang làm (`DangLam`): trên cùng là khối đồng hồ nền tối ("23:41 còn lại", bên phải "7/11 phần đã nộp") và nút chính "Làm tiếp: <tên phần>" (kiểu `NUT_BAT_DAU`); mọi phần đã nộp thì nút chính là "Nộp đề". Danh sách phần bên dưới giữ nguyên, phần sẽ làm tiếp in đậm; nút "Nộp đề" khi còn phần chưa làm là nút viền, dưới có câu "Còn k phần chưa làm. Nộp bây giờ thì các phần đó tính 0 điểm."
- Khi đang làm đề, nút quay lại trên cảnh đầu bài (`CanhBai … dau=`) của `BaiDoc.tsx`, `NgheHieu.tsx`, `BaiViet.tsx`, `BieuMau.tsx`, `VietLai.tsx`, `BaiNoi.tsx`, `NoiDai.tsx` dẫn về `/de-luyen/{de}` thay cho thư viện.
- Test: `DaiDeLuyen.test.tsx` (số phần, đồng hồ, nút tiếp sau khi ghi, phần cuối, hết giờ, không tải được lượt); `DeLuyen.test.tsx` (bắt đầu thì chuyển trang, nút Làm tiếp, đủ phần thì Nộp đề); sửa `tests/e2e/g5-tuan8.spec.ts` (tài khoản 32) và `de-luyen-chung-chi.spec.ts` (43) theo luồng mới: đi bằng nút "Phần tiếp" ít nhất một lần, một lần bằng "Quay lại đề".

## 5. Bước c: danh sách đề theo nhóm, ngưỡng theo nhóm kỹ năng

- `LamDe::danhSach` (thêm `code` vào cột lấy). Đề có mã khớp `^dt-(.+-(\d{2}))(?:-([lhsp]))?$` thêm: `mock: true`; `series` (nhóm 1, ví dụ `goethe-b1-01`); `no` (nhóm 2 thành số); `module` (`l` read, `h` listen, `s` write, `p` speak; không có đuôi thì `null`); `family` (phần của `title` đứng trước ` · ` đầu tiên, ví dụ "Goethe-Format B1"). Kiểu ở `lib/deLuyen.ts`.
- `screens/de/DanhSachDe.tsx` theo bản mẫu (màn 4, 5), vẫn có hàng tab cấp:
  1. Đề thi thử (`mock`), chia theo `family`; mỗi họ một tiêu đề `h2` (`lang="de"`) và một dòng phụ ("105 phút · 13 phần · đạt từ 60/100" khi mọi đề của họ cùng số phút và số phần; họ theo mô-đun: "Bốn mô-đun làm riêng · mỗi mô-đun đạt từ 60/100").
     - Đề đủ kỹ năng (`module` null): mỗi đề một dòng thẻ: số `no` cỡ lớn, tên "Übungstest {no}" (hằng tiếng Đức có tên trong code), dòng phụ "Đã làm n lần" khi có; bên phải là "72% Đạt" (màu `ok`), "48% Chưa đạt" (màu `pen`), nhãn "Đang làm" (nền `nhan`) hoặc chữ nhạt "Chưa làm". Không mũi tên.
     - Đề theo mô-đun: gom theo `series` thành một khối "Übungstest {no}" (bên phải "x/4 mô-đun đạt" hoặc "Chưa làm"), trong khối là lưới 2 cột bốn nút Lesen, Hören, Schreiben, Sprechen (thiếu mô-đun nào thì không vẽ nút đó); mỗi nút dẫn tới đề của mô-đun, dòng phụ là "73% · Đạt", "Đang làm" hoặc số phút.
  2. "Luyện viết theo chứng chỉ · n đề" (không `mock`, có `certificate`): `details`, đóng sẵn khi mục 1 có đề; bên trong là các dòng `DongThuVien` như hiện nay.
  3. "Đề khác · n đề": phần còn lại, cũng là `details`.
- Ngưỡng theo nhóm kỹ năng (A2: Đọc + Nghe + Viết phải từ 60%, Nói từ 60%): file đề thêm `thang.nhom = [{"ky_nang": ["read","listen","write"], "dat": 60}, {"ky_nang": ["speak"], "dat": 60}]`; `DeThi::kiem` kiểm (kỹ năng hợp lệ, `dat` 1 đến 100), ghi vào `exam_sets.scoring.groups`. `LamDe::chot`: đạt khi đủ ngưỡng quy đổi **và** mọi nhóm đủ phần trăm. `LamDe::luot` của lượt đã xong thêm `groups: [{skills, percent, min, passed}]`; `KetQua` hiện mỗi nhóm một dòng. Sửa năm file `goethe-a2-*.json`; A1 không có ngưỡng nhóm. Nhập lại sẽ báo 5 đề luyện "sửa".
- Test: `DeLuyenApiTest` (năm khoá mới ở danh sách: đề đủ kỹ năng, đề mô-đun, đề không phải `dt-`), `DeLuyenChungChiTest` (tổng đủ mà một nhóm thiếu thì chưa đạt; đề không có nhóm như cũ), `NhapDeThiTest` (`thang.nhom` sai thì báo lỗi; A2 có `groups`), `DanhSachDe.test.tsx` (chia theo họ đề, hai họ cùng cấp thành hai mục, khối mô-đun gom đúng bốn nút và thiếu một mô-đun vẫn vẽ được, trạng thái từng dòng, tab cấp vẫn lọc, không có đề thi thử thì khối viết mở sẵn), `DeLuyen.test.tsx` (dòng nhóm).

## 6. Không làm đợt này

Xem lại đáp án sau khi nộp cả đề; giới hạn số lần nghe; lưu bài viết tự chấm; mở AI cho mọi tài khoản (việc 18 của người dùng); đề B1 (đợt 22).

## 7. Kiểm chung, tài liệu, giao

- `php -l`, `tsc`, `eslint`, Vitest trên file đã sửa; xem bằng `tools/xem-thu` ở bốn cỡ và nền tối trước khi đẩy; CI php và web xanh.
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ đợt 21 đề thi thử". `docs/lo-trinh-de-thi.md` dòng 21. `docs/phoi-hop.md`: ghi file giữ lúc bắt đầu, nhả lúc xong. `docs/viec-cua-nguoi-dung.md`: một việc mới "làm thử một đề không có AI trên điện thoại".
- Báo người dùng ngắn, tiếng Việt: ba thay đổi người học thấy; chỗ làm khác file này; hỏi đưa lên `main`. Lên `main` xong chạy workflow `nhap-de-thi` (`xuat-ban`) để cập nhật ngưỡng nhóm của A2.
