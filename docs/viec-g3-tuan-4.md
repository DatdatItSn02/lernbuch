# G3 tuần 4: lịch ôn FSRS-6 thay 6 mức cố định (danh sách việc)

Viết 03/12/2026. Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 4: luật đã chốt, số đã tính sẵn, chỗ cần sửa đã ghi tên file và dòng, không cần dò lại và không cần tra web.

**Thứ tự hai việc (mục 0):** làm xong `docs/viec-dien-tap.md` trên nhánh `work/dien-tap` trước, rồi làm tuần 4 trên nhánh `work/g3-tuan4`.

**Xong tuần này thì có gì:** máy chủ và app tính được lịch ôn theo FSRS-6 (khoảng ôn dài dần theo độ nhớ của từng thẻ, không còn năm nấc 1, 3, 7, 14, 30 ngày). Có một công tắc toàn hệ thống: bản mới lên web thật vẫn chạy lịch 6 mức như cũ; lệnh `app:chuyen-fsrs` chuyển tiến độ đang có rồi bật FSRS, tắt lại được. Mức hiển thị (Mới … Thành thạo), hạn ôn, lịch sử ôn của thẻ đang có không đổi lúc chuyển. Lệnh chuyển đã chạy thử trên bản sao database thật (diễn tập).

**Không làm tuần này:** tối ưu tham số theo từng người; cho người học chỉnh mức giữ nhớ; xê dịch ngẫu nhiên khoảng ôn; giới hạn số lượt ôn mỗi ngày, sổ tay câu sai, tạm ngưng thẻ (tuần 5); đổi luật xu, chuỗi ngày, mục tiêu ngày; đổi tên hay số lượng mức hiển thị; migration (tuần này **không có**: hai cột `stability`, `difficulty` đã có từ G0); gói PHP hay npm mới (không dùng `ts-fsrs`, `py-fsrs`); sửa phần kiểm ngoặc kép của dịch máy; đọc, ghi hay cầm khoá; **chạy `chuyen-fsrs.yml`** (chạm web thật: Fable chạy sau khi người dùng đồng ý); tự đưa lên `main`.

## 0. Tình trạng lúc soạn và thứ tự làm

- `main` ở `b575299` (tuần 3, deploy 03/12). Dịch máy đang chạy dở trên web thật (2.590 / 4.503 chuỗi; Fable đã hẹn chạy tiếp 15:30 ngày 03/12). Các workflow chạm web thật cùng nhóm `deploy-production` nên tự xếp hàng.
- Người dùng báo 03/12 đã tạo database `lernbuch_staging` và secret `STAGING_DB_PASSWORD`. Chưa ai kiểm: lần chạy `dien-tap` đầu tiên sẽ cho biết.
- Nhánh `work/dien-tap` đã có sẵn, tách từ `main`, chứa file này, `tools/hoc/sinh_ca_fsrs.py` và `tests/chung/fsrs.json` (Fable viết và sinh). **Không sửa hai file đó**; cần ca mới thì ghi vào mục 5.

**Việc A, làm trước: diễn tập.** Làm T1 đến T8 của `docs/viec-dien-tap.md` trên `work/dien-tap`, CI xanh, báo người dùng và hỏi đưa lên `main` (bản này không có migration, người học không thấy gì đổi). Lý do phải lên `main` trước: GitHub chỉ nhận `gh workflow run dien-tap.yml` khi file workflow đã có ở nhánh mặc định, và bước sao lưu của diễn tập gọi `app:sao-luu --ra` của bản đang chạy trên web thật. Lên `main` rồi mới chạy T9: `gh workflow run dien-tap.yml --ref main`.

**Việc B, tuần 4.** Không ngồi chờ người dùng: xong T8 thì tách `work/g3-tuan4` từ đầu `work/dien-tap` và làm tiếp (khi A lên `main` bằng fast-forward, `work/g3-tuan4` vẫn nối tiếp `main`). Chỉ T10 của tuần 4 cần `dien-tap.yml` đã ở `main`.

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `tools/hoc/sinh_ca_fsrs.py`, `tests/chung/fsrs.json` | **đã có**, không sửa (1.2) |
| `app/Support/Hoc/Fsrs.php`, `app/Support/Hoc/LichOn.php` | mới (1.3, 1.4) |
| `app/Support/Hoc/GhiLuotCham.php` dòng 50, 181 đến 185, 221, 227, 245, 267, 497 | sửa (1.5) |
| `app/Support/Hoc/PhienHoc.php::theChoPhien` dòng 346 đến 376 | sửa (1.6) |
| `resources/js/app/lib/fsrs.ts` | mới (1.7) |
| `resources/js/app/lib/srs.ts`, `offline.ts` dòng 146 đến 176, `hoc.ts` (`TheHoc`), `hangCho.ts` dòng 26, `screens/Hoc.tsx` dòng 143, 155, 370, `screens/hoc/chung.tsx` dòng 78, `screens/hoc/PhienLuyen.tsx` dòng 92 | sửa (1.7) |
| `app/Console/Commands/ChuyenFsrs.php` (lệnh `app:chuyen-fsrs`), `.github/workflows/chuyen-fsrs.yml` | mới (1.8) |
| `app/Filament/Pages/TrangCaiDatHoc.php` | sửa (1.9) |
| `.github/scripts/web-checks.sh` dòng 25, test ở mục 3 | sửa (1.10) |
| `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 4 của G3", bẫy mới), `docs/huong-dan-alwaysdata.md` (mục "Đổi lịch ôn") | sửa |

### 1.2 Luật FSRS của Lernbuch Online

**Bản định nghĩa là `tools/hoc/sinh_ca_fsrs.py`** (130 dòng đầu): chép từng hàm sang PHP và TypeScript, giữ nguyên thứ tự phép tính. Tên hàm ở ba nơi như nhau (Python `khoang_ngay` → `khoangNgay`). Công thức và 21 tham số lấy từ py-fsrs (đọc 03/12/2026), khác py-fsrs ở các chỗ sau, đều cố ý:

- **Không có bước học theo phút, không xê dịch ngẫu nhiên.** Chấm Quên vẫn "ôn lại sau 10 phút" như cũ (`han = luc + 600`).
- **Số ngày đã qua `t` tính theo ngày lịch của người học:** `round((dauNgay(luc) − dauNgay(last_seen_at)) / 86400)`, không âm. `t = 0` (cùng ngày) dùng công thức trong ngày; `t ≥ 1` dùng công thức nhớ hoặc quên.
- **Mức giữ nhớ mong muốn cố định 0,9**, nên khoảng ôn bằng đúng S: `khoangNgay(S) = min(365, max(1, floor(S + 0.5)))`. Trần 365 ngày.
- **S và D làm tròn 2 chữ số sau mỗi bước** bằng `floor(x * 100 + 0.5) / 100` (viết đúng phép này ở cả ba nơi, **không** dùng `round()` của PHP hay `toFixed`). S kẹp trong 0,01 đến 9.999,99; D trong 1 đến 10. Lý do: cột là `FLOAT` (6 chữ số có nghĩa); đọc ra, tính lại từ nhật ký hay tính trên app đều phải ra cùng một số.
- **Hạn ôn theo FSRS:** `dauNgay(dauNgay(luc) + n × 86400 + 43200)`, tức đúng ngày chấm cộng `n` ngày. Luật "chấm từ trưa trở đi thì sang thêm một ngày" chỉ còn ở lịch 6 mức.

**Mức hiển thị suy từ S**, không còn tự tăng giảm: `n = khoangNgay(S)`; `n ≤ 1` → 1, `n < 7` → 2, `n < 14` → 3, `n < 30` → 4, còn lại 5. Cột `box` vẫn được ghi mỗi lượt (bằng `muc(S)`), nên mọi chỗ đang đọc `box` (Hôm nay, chủ đề, thống kê, `cards_mastered`, `leveled_up`, `box_before`, `box_after`) không phải sửa.

**Thẻ đã học theo 6 mức, chưa có S và D** (`tuMuc(box, lapses)`): S = khoảng ôn của mức (1, 3, 7, 14, 30); D = `d0(Tốt)` rồi áp `dSau(D, Quên)` đúng `min(lapses, 8)` lần. Với cách này `muc(S)` bằng đúng `box` cũ, và hạn ôn không bị đụng tới.

`quen` (cộng `lapses`): chấm Quên khi `box ≥ 1`, như cũ. Thẻ mới (`box = 0`): `S = s0`, `D = d0`, bỏ qua S, D cũ nếu có.

Số để đối chiếu nhanh (đều có trong `fsrs.json`):

| Trường hợp | Quên | Khó | Tốt | Dễ |
| --- | --- | --- | --- | --- |
| Thẻ mới: khoảng ôn; mức sau | 10 phút; 1 | 1 ngày; 1 | 2 ngày; 2 | 8 ngày; 3 |
| Thẻ mới: S; D | 0,21; 6,41 | 1,29; 5,11 | 2,31; 2,12 | 8,3; 1 |
| Thẻ mức 2 cũ chấm đúng hạn: khoảng ôn; mức sau | 10 phút; 1 | 10 ngày; 3 | 15 ngày; 4 | 25 ngày; 4 |
| Thẻ mức 5 cũ chấm đúng hạn | 10 phút; 2 | 79 ngày; 5 | 111 ngày; 5 | 183 ngày; 5 |

Mức sau lượt đầu của thẻ mới trùng với lịch 6 mức (1, 1, 2, 3), nên test đang có về thẻ mới không đổi. Tính một ca bất kỳ (PHP không chạy được ở máy này): `python3 tools/hoc/sinh_ca_fsrs.py --thu <mức> <số lần quên> <S|-> <D|-> <t> <chấm>`.

### 1.3 `App\Support\Hoc\Fsrs` (chỉ tính, không đụng database)

`final class`, hằng `W` (21 số), `S_MIN`, `S_MAX`, `NGAY_TOI_DA = 365`, `QUEN_TOI_DA = 8`; khoảng ôn của mức lấy từ `LapLich::NGAY_THEO_MUC`, đầu ngày lấy từ `LapLich::dauNgay`.

- `tron(float): float`, `s0(int $g)`, `d0(int $g)`, `nho(int $t, float $s)`, `dSau`, `sTrongNgay`, `sNho`, `sQuen`, `khoangNgay(float $s): int`, `muc(float $s): int`, `tuMuc(int $box, int $lapses): array{0: float, 1: float}`, `buoc(?float $s, ?float $d, int $t, int $cham): array{0: float, 1: float}` (`$cham` 0 đến 3, `g = cham + 1`).
- `ngayDaQua(?int $truoc, int $luc, string $tz): int`.
- `cham(array $tt, int $cham, int $luc, string $tz): array` với `$tt` có `box, stability, difficulty, lapses, last_seen_at`; trả `muc, han, quen, so_ngay` (null khi Quên), `stability, difficulty`. Đúng như `cham_the` của bản Python.
- `doc(mixed $s, mixed $d): array{0: ?float, 1: ?float}`: giá trị đọc từ database; một trong hai null thì cả hai null, còn lại ép `float` rồi `tron` và kẹp. **Mọi chỗ đọc hai cột này đều qua `doc`.**
- Mức hay cách chấm ngoài khoảng: `InvalidArgumentException`, như `LapLich`.

### 1.4 `App\Support\Hoc\LichOn` (công tắc)

Một dòng `settings`, tên `hoc.lich_on`, giá trị `{"lich":"fsrs","tu":<Unix>}` hoặc `{"lich":"6muc"}`; chưa có dòng là `6muc`. Ghi theo mẫu `CaiDatHoc::luuNguong`.

- `fsrsTu(): ?int`: giây bật FSRS, hoặc null khi đang dùng 6 mức. Không nhớ đệm; mỗi request gọi một lần rồi truyền xuống.
- `bat(int $luc, ?int $nguoi): int`: đang là FSRS thì giữ `tu` cũ và trả nó; chưa thì ghi `tu = $luc`.
- `tat(?int $nguoi): void`.

**Luật theo lượt:** lượt có giờ chấm `giay ≥ tu` tính bằng FSRS; lượt trước `tu`, hoặc khi công tắc tắt, tính bằng `LapLich` như cũ và ghi `stability = difficulty = NULL`. Thẻ `box ≥ 1` mà S là NULL thì lượt FSRS đầu tiên tự đổi bằng `tuMuc`. Nhờ vậy ba đường (lệnh chuyển, chấm lượt đầu, tính lại từ nhật ký) cho cùng một kết quả.

### 1.5 `GhiLuotCham`

- Dòng 50 `trongGiaoDich`: lấy `$tu = LichOn::fsrsTu()` một lần, truyền cho `chamMot` và `tinhLaiThe`.
- `trong()` (221), `tuDong()` (227) và các chú thích kiểu: thêm `stability`, `difficulty` (`tuDong` đọc qua `Fsrs::doc`).
- `chamMot` (245): `$tu !== null && $l['giay'] >= $tu` thì dùng `Fsrs::cham`, ghi `box = muc`, `due_at = han`, `stability`, `difficulty`; ngược lại như cũ, hai cột NULL. Phần `reps`, `lapses`, `last_rating`, `first_seen_at`, `last_seen_at` giữ nguyên.
- `tinhLaiThe` (267): không đổi cách làm; vì đi qua `chamMot` nên lượt trước `tu` tự tính bằng 6 mức, từ `tu` trở đi bằng FSRS.
- Câu `upsert` (181 đến 185): thêm hai cột vào danh sách cập nhật.
- `ketQua` (497): khi `$tu !== null`, mỗi thẻ thêm `'fsrs' => ['s' => …, 'd' => …, 'last' => last_seen_at]`. Công tắc tắt thì **không có khoá `fsrs`** (kết quả giống hệt hôm nay).

### 1.6 API gửi cho app

`PhienHoc::theChoPhien` (dùng cho phiên và cho gói tải về): lấy thêm `stability, difficulty, lapses, last_seen_at`. Khi `LichOn::fsrsTu() !== null`, mỗi thẻ thêm `fsrs`: thẻ mới `{s: null, d: null, last: null}`; thẻ `box ≥ 1` chưa có S thì gửi giá trị `tuMuc` (app không cần biết luật đổi); còn lại gửi giá trị đã lưu. Công tắc tắt: không có khoá `fsrs`. `DienCau` không đổi (chỉ hiện mức).

### 1.7 App học

- `lib/fsrs.ts`: các hàm tính của 1.3 (không có ngày giờ, không nhập `srs.ts`).
- `lib/srs.ts`: kiểu `Fsrs = { s: number | null; d: number | null; last: number | null }`; `chamThe(the: { box: number; fsrs?: Fsrs }, soCham, luc, muiGio)` trả `{ muc, han, quen, soNgay, fsrs? }`. Thẻ **có** khoá `fsrs` (và không rơi vào ca `box ≥ 1` mà `s` null) thì tính FSRS, còn lại gọi `cham()` cũ. `xemTruoc(the, g, luc, muiGio): GradeResult` cho nút chấm. Giữ nguyên `cham`, `grade`, `mucMoi`, `soNgay` và test của chúng.
- Chỗ gọi: `Hoc.tsx` dòng 370 (chữ trên nút) và 155, `chung.tsx` dòng 78 (`ketQua`), `PhienLuyen.tsx` dòng 92 đổi sang `xemTruoc` với thẻ lấy từ phiên; `offline.ts` dòng 152 đổi sang `chamThe` và ghi lại `c.fsrs`; `capNhatTuMayChu` (dòng 161) nhận thêm `fsrs`. Múi giờ: `toi.timezone` (`state/taiKhoan.tsx`; `PhienHoc` không có múi giờ), chưa có thì múi giờ của máy; giờ: lúc vẽ nút.
- Mỗi thẻ chỉ được ghi một lượt trong một phiên (`daGhi` ở `chung.tsx` dòng 50; lượt ôn lại sau Quên không ghi), nên chữ trên nút luôn tính từ trạng thái đầu phiên: không cần giữ S, D trong state.
- Gói đã tải từ trước khi bật (không có `fsrs`): app tính theo 6 mức cho tới lần đồng bộ sau; máy chủ vẫn là bên quyết định.
- Không thêm chữ giao diện mới. Nút vẫn ghi "10 phút", "N ngày".

### 1.8 Lệnh `app:chuyen-fsrs {--ghi} {--tat}` và workflow

Mẫu lệnh: `app/Console/Commands/DichMay.php`. Mẫu workflow: `dich-may.yml` (ô `che_do`: `chay-thu`, `ghi`, `tat`; `concurrency: deploy-production`; `report.sh chuyen-fsrs`).

- Không cờ (chạy thử): in lịch đang dùng; số dòng `card_progress`; số thẻ đã học; số thẻ cần chuyển theo từng mức; số người có thẻ cần chuyển; dòng cuối "Chạy thử: không ghi gì.". Không ghi gì.
- `--ghi`, trong **một transaction**:
  1. Đếm trước: số dòng, `SUM(box)`, `SUM(due_at)`, `SUM(reps)`, `SUM(lapses)` của `card_progress`; số thẻ đến hạn (`box > 0 AND due_at <= now`); `COUNT(*)` và `MAX(id)` của `review_logs`.
  2. Chuyển bằng tối đa 45 câu `UPDATE` (5 mức × 9 nhóm `lapses` 0 đến 7 và `>= 8`): `SET stability = ?, difficulty = ? WHERE box = ? AND lapses … AND stability IS NULL`, giá trị từ `Fsrs::tuMuc`. Không đọc từng dòng về PHP.
  3. `LichOn::bat(now)`.
  4. Đếm sau: mọi số ở bước 1 phải bằng nhau; không còn dòng `box >= 1 AND stability IS NULL`; không có dòng nào `box` khác mức suy từ S (`CASE WHEN stability < 1.5 THEN 1 WHEN stability < 6.5 THEN 2 WHEN stability < 13.5 THEN 3 WHEN stability < 29.5 THEN 4 ELSE 5 END`). Sai một điều: ném lỗi, transaction lùi lại, in `✘ <điều sai>`, mã 1.
  5. Ghi một dòng nhật ký `hoc.chuyen_fsrs` (như `DichMay::chay` ghi `noi_dung.dich_may`); in bảng trước, sau và "Đã chuyển N thẻ của M người. Lịch ôn: FSRS-6 từ <giờ>.".
  Chạy lần hai: chuyển 0 thẻ, `tu` giữ nguyên, mã 0.
- `--tat`: `LichOn::tat`, nhật ký `hoc.tat_fsrs`, không xoá S, D. In "Lịch ôn: 6 mức.".
- `--ghi` cùng `--tat`: báo lỗi, mã 1.

### 1.9 Quản trị

`TrangCaiDatHoc`: thêm một khối chỉ đọc "Lịch ôn" phía trên khối ngưỡng: "Đang dùng: FSRS-6, từ dd/mm/yyyy hh:mm" hoặc "Đang dùng: 6 mức cố định"; "Thẻ đã có trạng thái FSRS: X / Y thẻ đã học"; một câu "Đổi lịch ôn bằng workflow chuyen-fsrs (docs/huong-dan-alwaysdata.md)". Không có nút đổi.

### 1.10 Dữ liệu thử và test trình duyệt

- `web-checks.sh` dòng 25: thêm `&& php artisan app:chuyen-fsrs --ghi -n --no-ansi` vào cuối chuỗi lệnh dựng database. Test trình duyệt vì vậy chạy ở lịch FSRS (trạng thái đích của web thật) và lệnh được chạy thật một lần trên CI.
- Pest không bật công tắc trừ khi test tự gọi `LichOn::bat`: mọi test đang có giữ nguyên, không sửa số mong đợi.
- Test trình duyệt nào chấm thẻ **đã học** rồi so mức sau khi chấm thì sửa số theo FSRS (tính bằng `--thu`); ca thẻ mới không đổi.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Việc A (nhánh `work/dien-tap`)

- [x] **A. `docs/viec-dien-tap.md` T1 đến T8**, CI xanh, báo người dùng và hỏi đưa lên `main`. T9 sau khi đã ở `main`.

### Đợt 1 (nhánh `work/g3-tuan4`): luật và máy chủ

- [x] **T1. `Fsrs.php`** (1.3) và `tests/Unit/FsrsTest.php` chạy hết `fsrs.json`.
- [x] **T2. `lib/fsrs.ts`, `chamThe`, `xemTruoc`** (1.7 phần tính) và `fsrs.test.ts` chạy hết `fsrs.json`. Chạy được ở máy này: làm T2 trước khi đẩy T1 để bắt lỗi chép công thức sớm.
- [x] **T3. `LichOn`, `GhiLuotCham`** (1.4, 1.5).
- [x] **T4. `theChoPhien`** (1.6).
- [x] **Đẩy đợt 1.**

### Đợt 2: app, lệnh, quản trị

- [x] **T5. Chỗ gọi trong app, gói tải về** (1.7).
- [x] **T6. Lệnh `app:chuyen-fsrs`, `chuyen-fsrs.yml`** (1.8). Không chạy workflow.
- [x] **T7. Khối "Lịch ôn" ở Cài đặt học** (1.9).
- [x] **T8. `web-checks.sh`, test trình duyệt** (1.10): `hoc.spec.ts` thêm khẳng định nút của một thẻ mới ghi "2 ngày" (Tốt) và "8 ngày" (Dễ); `quan-tri.spec.ts` thấy "FSRS-6" ở Cài đặt học.
- [x] **T9. Tài liệu.**
- [x] **Đẩy đợt 2**, thông điệp có `[anh]`. CI xanh rồi chạy bộ dò Impeccable và `nightly` như tuần 3.
- [x] **T10. Diễn tập** (cần việc A đã ở `main`): `gh workflow run dien-tap.yml --ref work/g3-tuan4 -f lenh="app:chuyen-fsrs --ghi;app:chuyen-fsrs --ghi"`. Đọc báo cáo ở nhánh `ci-results`: lần một chuyển đủ số thẻ và các số trước, sau bằng nhau; lần hai chuyển 0; các trang trả 200. Chép các số đó vào báo cáo cuối tuần.

## 3. Tự kiểm tuần 4 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | PHP tính đúng mọi dòng của `fsrs.json` (`hang`, `dau`, `nho` sai số dưới 1e-6, `muc`, `tu_muc`, `buoc`, `dong`); hằng `W` khớp; mức hay chấm ngoài khoảng thì báo lỗi | `tests/Unit/FsrsTest.php` (mới) |
| 2 | TypeScript tính đúng cùng bảng đó; `chamThe` với thẻ không có `fsrs` cho kết quả y như `cham()` | `fsrs.test.ts` (mới), `srs.test.ts` |
| 3 | Công tắc tắt: `HocApiTest`, `CheDoHocTest`, `HocOfflineTest`, `LuyenTapApiTest` không sửa một dòng vẫn đạt; API không có khoá `fsrs`; lượt chấm ghi S, D là NULL | test đang có, `LichFsrsTest` (mới) |
| 4 | Công tắc bật: thẻ mới ghi đúng S, D, `box`, hạn ôn; thẻ mức cũ chưa có S tự đổi ở lượt đầu, kết quả bằng `Fsrs::cham`; chấm Quên rồi ôn lại cùng ngày; `lapses` cộng đúng; `box` luôn bằng `Fsrs::muc(S)` | `LichFsrsTest` |
| 5 | Lượt tới trễ: có lượt trước `tu` và lượt sau `tu`, gửi theo thứ tự nào thì `card_progress` cuối cũng như nhau và bằng cách tính lần lượt; `box_before`, `box_after` trong nhật ký được sửa đúng | `LichFsrsTest` |
| 6 | Tắt rồi chấm: tính theo 6 mức, S, D về NULL; bật lại thì `--ghi` chuyển đúng các thẻ đó | `LichFsrsTest`, `ChuyenFsrsLenhTest` |
| 7 | Lệnh: chạy thử không đổi bảng nào; `--ghi` chuyển đúng số thẻ, `box`, `due_at`, `reps`, `lapses`, `review_logs` không đổi, bật công tắc, có nhật ký; chạy lại chuyển 0 và giữ `tu`; ép một điều kiểm sai thì lùi hết và mã 1; `--tat`; hai cờ cùng lúc mã 1; thẻ `lapses` 0, 3, 8, 20 ra đúng D | `ChuyenFsrsLenhTest` (mới) |
| 8 | API: phiên và gói tải về có `fsrs` đúng cho thẻ mới, thẻ đã chuyển, thẻ chưa chuyển; kết quả lô có `fsrs` | `LichFsrsTest` |
| 9 | App: nút ghi khoảng ôn theo FSRS khi thẻ có `fsrs`, theo 6 mức khi không; `chamTrenMay` cập nhật `box`, `due_at`, `fsrs` của gói; `capNhatTuMayChu` nhận `fsrs` | `offline.test.ts`, test của `Hoc` |
| 10 | Trình duyệt ở lịch FSRS: hai khẳng định ở T8 đạt, các spec đang có đạt, axe và Impeccable 0 lỗi; diễn tập đạt (T10) | `hoc.spec.ts`, `quan-tri.spec.ts`, báo cáo `dien-tap` |

## 4. Xong tuần 4 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi; diễn tập đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/dien-tap` và `work/g3-tuan4`, không chạy `chuyen-fsrs.yml`, `dich-may.yml`, `dien-goi.yml`.
4. Báo người dùng tối đa 8 dòng: mười mục tự kiểm kèm số test; số liệu diễn tập (bao nhiêu thẻ của bao nhiêu người, các số trước và sau); việc lệch ở mục 5; thứ tự đưa lên web thật: (a) hỏi đưa lên `main`, bản này không có migration và **chưa đổi gì** người học thấy; (b) Fable chạy `chuyen-fsrs` ở `chay-thu` trên web thật rồi báo số; (c) người dùng đồng ý thì chạy `ghi`; (d) muốn quay lại thì chạy `tat`. Cập nhật `docs/viec-cua-nguoi-dung.md`.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 03/12 (Fable): chọn FSRS-6 (21 tham số mặc định, chưa tối ưu theo người). Một bài báo năm 2026 có nhắc FSRS-7 với biến trạng thái thứ ba; bản đó cần cột mới và Fable chưa đọc được bản cài đặt chính thức, nên để sau. Tham số nằm trong một hằng, đổi phiên bản không đụng cấu trúc dữ liệu.
- 03/12 (Fable): tự viết bằng PHP và TypeScript theo một bản tham chiếu Python, không dùng thư viện, giống cách `LapLich` đang làm: máy này không tải được gói Packagist, và hai bên phải tính ra cùng một số. Bản tham chiếu viết theo công thức đã đăng của py-fsrs; **chưa** chạy đối chiếu với chính py-fsrs.
- 03/12 (Fable): không có migration. `box` giữ lại làm mức hiển thị suy từ S; ngưỡng 1, 7, 14, 30 ngày được chọn để thẻ đang có giữ nguyên mức lúc chuyển và lượt đầu của thẻ mới ra mức như lịch cũ.
- 03/12 (Fable): có công tắc và lệnh tắt, vì đổi lịch ôn là thay đổi duy nhất của G3 chạm vào tiến độ của người đang học. Deploy và bật FSRS là hai bước tách nhau, mỗi bước hỏi người dùng một lần.
- 03/12 (Fable): thẻ đang có đổi sang S, D từ mức và số lần quên, không tính lại từ toàn bộ nhật ký. Lý do: kết quả kiểm được bằng mắt (mức và hạn ôn không đổi) và trùng với cách `tinhLaiThe` tính lại khi có lượt tới trễ.
- 03/12 (Fable): biết trước và chấp nhận: thẻ chưa từng quên có D thấp (2,12), nên sau lượt đúng hạn đầu tiên khoảng ôn dài hơn lịch cũ nhiều (mức 2: 15 ngày thay vì 7; mức 5: 111 ngày thay vì 30). Thẻ lên "Thành thạo" sau khoảng 3 lượt Tốt đúng hạn thay vì 5. Đây là cách FSRS-6 mặc định xếp lịch để giữ mức nhớ 90%.
- 03/12 (Fable): biết trước và chấp nhận: tắt rồi bật lại nhiều lần thì chỉ `tu` mới nhất được nhớ; thẻ có lượt tới trễ nằm trong quãng bật trước đó sẽ được tính lại theo 6 mức cho quãng ấy.
- 03/12 (Opus): `ketQua` (`screens/hoc/chung.tsx`) nhận thêm múi giờ; hook `useMuiGio` lấy `toi.timezone`, chưa tải xong tài khoản thì múi giờ của máy (`muiGioMay` ở `srs.ts`).
- 03/12 (Opus): `chamThe` của app cũng tự đổi thẻ `box ≥ 1` mà `s` null bằng `tuMuc` (như bản Python), dù máy chủ luôn gửi giá trị đã đổi.
- 03/12 (Opus): `capNhatTuMayChu` bỏ khoá `fsrs` của thẻ trong gói khi máy chủ trả kết quả không có `fsrs` (lịch đã tắt), để app không tính theo FSRS sau khi tắt.
- 03/12 (Opus): lệnh `app:chuyen-fsrs` ghi nhật ký thẳng vào `audit_logs` với `actor_id` null như `app:dich-may`; thời gian in theo giờ Việt Nam.
- 03/12 (Opus): đợt 2 (`d7bdb64`): CI php và web đạt, `nightly` đạt trên 5 database, Impeccable 0 lỗi trên 167 trang. T10 chờ đưa lên `main` (GitHub chỉ chạy tay workflow đã có ở nhánh mặc định).
- 03/12 (Opus): diễn tập và tuần 4 lên `main` (`ebd12a3`, người dùng đồng ý). Diễn tập trên bản sao (4,2 MB nén, nạp 4,9 giây): chuyển 48 thẻ của 4 người, 8 số trước, sau bằng nhau, chạy lại chuyển 0; chỉ `audit_logs` (+2) và `settings` (+1) đổi; 6 trang 200; database thử 47,8 MB. Chạy thử trên web thật: 48 thẻ (mức 1: 12, mức 2: 36) của 4 người. FSRS chưa bật, chờ người dùng.
- 03/12 (Opus): người dùng đồng ý; `chuyen-fsrs` chế độ `ghi` trên web thật: chuyển 48 thẻ của 4 người, 8 số trước, sau bằng nhau. FSRS-6 bật từ 03/12/2026 06:30 (giờ Việt Nam).
