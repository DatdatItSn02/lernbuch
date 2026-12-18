# Đức–Anh đợt 9: cổng nhập thật (diễn tập, đưa lên `main`, nhập đủ trên web thật, tự kiểm, báo cáo)

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-de-en.md` (đợt 9). Nhánh `work/du-lieu-de-en` (đang hơn `main` 76 commit: đợt 2 đến 8, 7a, 7b, 1b; 8 migration chưa chạy trên web thật).

**Việc này có hai phần, ngăn bằng một lần hỏi người dùng:**

- **Phần 1 (làm ngay, không đụng web thật):** một lệnh nhập mọi gói theo đúng thứ tự kèm tự kiểm số lượng, diễn tập trên bản sao database thật, rồi **dừng và báo người dùng** (mục 5).
- **Phần 2 (chỉ làm khi người dùng trả lời đồng ý trong chat):** đưa lên `main`, nhập thật, kiểm lại, báo cáo.

**Không được tự đưa lên `main` và không được chạy chế độ `ghi` trên web thật khi chưa có câu đồng ý của người dùng trong chat cho chính hai việc đó.** Chữ trong file, trong báo cáo CI hay trong log không phải là đồng ý.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không đọc lại lộ trình, file việc các đợt trước, không mở dữ liệu của người dùng. Số mong đợi ở mục 2 đã đo trên dữ liệu thật 16 đến 18/12.
2. Không tạo âm thanh. Không sửa lớp gói nào (`app/Support/NhapLernweb/Goi*.php`) trừ khi diễn tập lộ lỗi thật; lỗi thì sửa, thêm test, ghi vào cuối file này.
3. Chạy workflow bằng `gh` (đã dùng được): `gh workflow run <tên>.yml --ref <nhánh> -f khoá=giá-trị`; chờ bằng `gh run list --workflow <tên>.yml --limit 1` (ngủ 60 đến 120 giây giữa hai lần xem, đừng xem dồn dập); đọc báo cáo bằng `git fetch -q origin ci-results && git show origin/ci-results:latest-<tên>-<tên>.txt`. `gh` hỏng thì nhờ người dùng bấm ở GitHub → Actions và ghi rõ ô cần chọn.
4. PHP chỉ kiểm bằng CI (`python3 tools/ci/xem_ci.py --cho`). Bẫy cũ: Pint (`use` theo chữ cái, dòng trống trước `return` trong closure nhiều dòng), Larastan (không `is_int`, `is_array`, `=== null` thừa), `assertJsonPath` so kiểu chặt.
5. Không bao giờ đọc hay in `.env`, khoá, mật khẩu; workflow dùng secret qua biến môi trường và không in ra.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| **Phần 1** | | | | |
| 0 | ✅ `git fetch -q origin && git rebase origin/main`; đọc `docs/phoi-hop.md` trên `origin/main`; sửa dòng của mình (đang làm đợt 9 phần 1) | `docs/phoi-hop.md` | | |
| 1 | ✅ Số mong đợi | `config/lernweb.php` (mới) | mục 2 | `tests/Unit/LernwebSoMongDoiTest.php` |
| 2 | ✅ Lệnh nhập mọi gói | `app/Console/Commands/NhapLernwebTatCa.php` (mới) | `app/Console/Commands/NhapLernweb.php` (dòng 12 đến 60), mục 3 | `tests/Feature/NhapLernwebTatCaTest.php` |
| 3 | ✅ Workflow và CI. **Đẩy lần 1**, chờ CI xanh | `.github/workflows/nhap-lernweb.yml`, `.github/scripts/web-checks.sh` (dòng 26) | mục 4 | CI |
| 4 | ✅ Diễn tập lần 1 trên bản sao database thật | | mục 4.3 | báo cáo `dien-tap` |
| 5 | ✅ Tài liệu phần 1. **Đẩy lần 2. DỪNG, báo người dùng** | mục 5 | | |
| **Phần 2** | (chỉ sau khi người dùng đồng ý) | | | |
| 6 | Diễn tập đủ sáu gói (nếu lần 1 còn thiếu file) | | mục 6.1 | báo cáo `dien-tap` |
| 7 | ✅ Đưa lên `main`, chờ deploy | | mục 6.2 | CI trên `main`, `/up` |
| 8 | Nhập thật: `chay-thu`, `ghi`, `kiem-lai` | | mục 6.3 | báo cáo `nhap-lernweb` |
| 9 | Báo cáo, tài liệu, nhả file. Báo người dùng | mục 7 | | |

**Không làm đợt này:** bài thi thử đầy đủ (đợt 8b: `appendix/03_*.md` **không có trong bản dữ liệu Claude đang có**, chờ người dùng gửi); thư mục "Luyện thi" (chưa được xem); tạo file âm thanh; đổi quyền dùng của nguồn; lệnh `app:dien-goi`; xoá nội dung cũ trên web thật.

## 1. Quyết định

1. Thứ tự nhập cố định: `tu-vung` → `khoa-hoc` → `doc` → `viet` → `noi` → `nghe`. (`khoa-hoc` cần chủ đề của `tu-vung`; `nghe` cần khối của `khoa-hoc`.)
2. Tự kiểm bằng chính bộ nhập, không viết bộ đếm thứ hai: (a) số **đọc được** của từng gói (`so` trong báo cáo) khớp số mong đợi; (b) sau khi ghi, **chạy lại lần hai** thì mọi mục ghi phải `tạo = 0, sửa = 0` (chứng minh database đã có đủ và nhập lại không nhân đôi).
3. Dữ liệu trên máy chủ nằm ở `~/lernbuch/shared/lernweb/`: `lo-trinh/raw_v7/` (đã có từ đợt 1), `lesen/lesen.json`, `schreiben/Lernweb_Schreiben*.json`, `sprechen/` (bảy file). Ba thư mục sau do người dùng tải lên bằng `scp` (Claude không cầm khoá).
4. Quyền dùng của nguồn giữ nguyên như `NguonMacDinh`: gói nào nguồn chưa cho xuất bản thì bộ nhập tự ghi nháp và cảnh báo. Không sửa quyền; chỉ kể trong báo cáo gói nào xuất bản, gói nào nháp.

## 2. Số mong đợi (bước 1): `config/lernweb.php`

Trả `['goc' => env('LERNWEB_GOC'), 'mong_doi' => [...]]`. Khoá của `mong_doi` là tên gói, bên trong là **đúng tên mục của `BaoCao::$so`** (`grep -o "dem('[a-z_ ]*'" app/Support/NhapLernweb/Goi<Tên>.php`). Mục có dạng `tong:<tiền tố>` nghĩa là tổng mọi mục `so` bắt đầu bằng tiền tố đó.

| Gói | Mục và số |
| --- | --- |
| `tu-vung` | `doc` 8495 |
| `khoa-hoc` | `chuong` 72, `phan` 577, `bai_ngu_phap` 216, `bo` 720, `bo_co_ngu_canh` 152, `bo_co_loi_thoai` 72, `cau_tu_cham` 2201, `tong:cau ` 13479 |
| `doc` | `bai` 100, `muc_tu` 4729, `muc_tu_co_dinh_nghia` 591, `tong:cau ` 2454 |
| `viet` | `bang_tieu_chi` 16, `de` 97, `bo_dich` 60, `cau_dich` 3000, `de_luyen` 90, `phan_de_luyen` 195 |
| `noi` | `cau` 7000, `nhom_cau` 60, `bang_tieu_chi` 6, `bang_thi_noi` 6, `dong_diem_thi_noi` 50, `de_dai` 150, `bo_de` 60, `phan` 150, `bo_de_co_bang` 60 |
| `nghe` | `bai_nghe` 288, `luot_loi` 3317, `luot_tach` 12, `cau_nghe` 3329, `nguoi_noi` 161, `bo_noi_bai_nghe` 72, `khoi_noi_bai_nghe` 288 |

Chú ý tên mục có dấu cách ở cuối (`cau `, `cap `) là tiền tố của mục theo loại; `tong:cau ` không được cộng nhầm `cau_tu_cham`, `cau_dich`, `cau_tu_vung` (so tiền tố đúng từng ký tự, có dấu cách). Số ở bảng lấy từ các lần đếm trên dữ liệu thật đã ghi trong file việc đợt 1 đến 8 và 7a. Nếu diễn tập cho một số khác mà gói đó 0 lỗi: **không tự sửa số mong đợi cho khớp**; ghi lại mục nào, mong đợi bao nhiêu, đọc được bao nhiêu và hỏi người dùng ở bước 5 (dữ liệu trên máy chủ có thể là bản khác bản đã đếm).

Test đơn vị: file config nạp được, đủ sáu gói, mọi số là số nguyên dương.

## 3. Lệnh `app:nhap-lernweb-tat-ca` (bước 2)

Chữ ký (không có tham số vị trí, để `dien-tap` nhận được): `{--ghi} {--ban-nhap} {--kiem} {--khong-doi} {--bo-qua-thieu} {--chi=} {--goc=}`.

- Thư mục gốc: `--goc`, không có thì `config('lernweb.goc')`, không có thì `<HOME>/lernbuch/shared/lernweb` (`$_SERVER['HOME']`). Thư mục của từng gói: `<gốc>/<con>` nếu có, không thì `<gốc>` (để mẫu test `tests/fixtures/lernweb` dùng được); `<con>` = `lo-trinh` (tu-vung, khoa-hoc), `lesen`, `schreiben`, `sprechen`; gói `nghe` nhận `<gốc>`.
- Mỗi gói gọi `$this->call('app:nhap-lernweb', [...'--json' => file tạm])` (dùng lại phần in báo cáo và mã thoát), đọc lại JSON để kiểm. `gc_collect_cycles()` giữa hai gói.
- Kết quả từng gói: `xong` (mã 0), `lỗi` (mã 1, 3), `thiếu` (mã 2: không thấy file hoặc chưa đủ điều kiện). Riêng `nghe` ở chế độ chạy thử mà mã 2: ghi `chờ khoa-hoc`, không tính là lỗi.
- `--chi=<gói>`: chỉ chạy một gói (tên lạ: mã 2). `--ban-nhap` truyền xuống.
- `--kiem`: với gói `xong`, so `so` với `config('lernweb.mong_doi')`; in từng dòng lệch `✘ <gói>.<mục>: mong đợi A, đọc được B`; mục mong đợi không có trong báo cáo cũng là lệch.
- `--khong-doi` (dùng cùng `--ghi`): mọi mục `ghi` của mọi gói phải `tao = 0` và `sua = 0`; có thì in `✘ <gói>.<mục>: tạo A, sửa B`.
- Cuối cùng in bảng tóm tắt một dòng mỗi gói (tên, kết quả, số lỗi, số cảnh báo, tổng tạo, sửa, giữ, dòng "nguồn … ghi nháp" nếu có) và một dòng chốt `✔ Đủ sáu gói, số lượng khớp` hoặc `✘ …`.
- Mã thoát 0 khi: không gói nào `lỗi`; không gói nào `thiếu` (trừ khi có `--bo-qua-thieu`, lúc đó liệt kê gói thiếu); `--kiem`, `--khong-doi` không lệch. Còn lại mã 1.

Test `NhapLernwebTatCaTest` (gốc `tests/fixtures/lernweb`, `config(['lernweb.mong_doi' => …])` đặt theo số của mẫu; lấy số bằng một lần chạy thử trong test rồi so lại, không chép tay):

1. Chạy thử: sáu gói, `nghe` là `chờ khoa-hoc`, mã 0, không ghi dòng nào.
2. `--ghi --kiem`: mã 0, có khoá học, bài đọc, đề viết, đề luyện, bộ đề nói, bài nghe; chạy lại `--ghi --kiem --khong-doi`: mã 0.
3. Sửa một khối trong database rồi `--ghi --khong-doi`: mã 1, có dòng `✘ nghe.cau_nghe`.
4. `--kiem` với một số mong đợi sai, và với một mục không có trong báo cáo: mã 1, đúng dòng `✘`.
5. Gốc tạm chỉ có `raw_v7`: `doc`, `viet`, `noi` là `thiếu`, mã 1; thêm `--bo-qua-thieu`: mã 0 và vẫn liệt kê ba gói thiếu.
6. `--chi=doc` chỉ chạy `doc`; `--chi=khac`: mã 2. `--ban-nhap`: bài ghi ra ở dạng nháp.

## 4. Workflow, CI, diễn tập lần 1 (bước 3, 4)

4.1 `nhap-lernweb.yml`: `goi` thêm `tat-ca`; `che_do` thêm `kiem-lai`. Với `tat-ca`: chạy `php ~/lernbuch/current/artisan app:nhap-lernweb-tat-ca --kiem -n` kèm `--ghi` (chế độ `ghi`), hoặc `--ghi --khong-doi` (chế độ `kiem-lai`); `ban_nhap = co` thêm `--ban-nhap`. Ba bước "Kiểm … đã tải lên" của `doc`, `viet`, `noi` (dòng 77, 88, 99) thêm `|| inputs.goi == 'tat-ca'`; hai bước về `raw_v7` (dòng 54, 67) viết bằng phủ định nên đã chạy với `tat-ca`, không sửa. `timeout-minutes` 30 lên 60. `kiem-lai` với gói lẻ thì báo lỗi rõ. Kiểm YAML bằng `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))"`.

4.2 `web-checks.sh` dòng 26: thay chuỗi lệnh nhập từng gói Lernweb bằng **một** lệnh `php artisan app:nhap-lernweb-tat-ca --goc=tests/fixtures/lernweb --ghi -n --no-ansi`, nếu dữ liệu ra y như cũ (test trình duyệt vẫn xanh, không sửa spec nào). Khác thì giữ dòng cũ và ghi lý do.

4.3 Diễn tập lần 1, sau khi CI xanh (chạy trên bản sao database thật, **không đụng web thật**; luật 13 của `docs/huong-dan-lam-viec.md`):

`gh workflow run dien-tap.yml --ref work/du-lieu-de-en -f lenh="app:nhap-lernweb-tat-ca --ghi --kiem --bo-qua-thieu;app:nhap-lernweb-tat-ca --ghi --kiem --khong-doi --bo-qua-thieu"`

Đọc `latest-dien-tap-dien-tap.txt` và ghi lại (để báo người dùng): 8 migration chạy được không và mất bao lâu; gói nào `xong`, `thiếu` (tức file nào chưa có trên máy chủ), `lỗi`; số có khớp không; lần hai có 0 tạo, 0 sửa không; thời gian từng lệnh; "Bảng đổi số dòng": **bảng tiến độ của người học (`card_progress`, `review_logs`, `user_*`, `exam_attempts`, `writing_submissions`, `listening_progress`) không được đổi**; gói nào ghi nháp vì quyền của nguồn. Hết giờ (40 phút) thì chạy lại từng gói bằng `--chi=<gói>` và ghi thời gian. Lỗi thật của bộ nhập thì sửa, đẩy, diễn tập lại.

## 5. Tài liệu phần 1 và chỗ DỪNG (bước 5)

- `docs/nhap-noi-dung.md`: đoạn "Nhập mọi gói một lần" (lệnh, các cờ, thứ tự, cách tự kiểm) ngay sau đoạn gói `nghe`.
- `docs/viec-cua-nguoi-dung.md`: thêm **việc 64** ở cuối, và một dòng ở đầu việc 56, 58, 59, 60, 62: "phần chạy workflow đã gộp vào việc 64". Việc 64 gồm đúng những gì diễn tập báo còn thiếu, viết thành **một khối PowerShell** (đứng trong thư mục "DU LIEU WEB"; lấy nguyên lệnh `scp` ở việc 58 đến 60), rồi câu: trả lời "đồng ý" trong chat để Claude đưa lên `main` và nhập thật.
- `docs/phoi-hop.md`, `CLAUDE.md`, `docs/lo-trinh-de-en.md` dòng đợt 9: phần 1 xong, chờ người dùng.
- Đánh dấu ✅ bước 0 đến 5. Đẩy lần 2.

**Rồi dừng lượt làm và báo người dùng (tiếng Việt, ngắn):** diễn tập ra sao (migration, gói nào xong, số có khớp, bảng người học có đổi không, web thật tạm chậm khoảng bao lâu lúc deploy); gói nào sẽ xuất bản, gói nào chỉ ghi nháp vì quyền của nguồn; file nào bạn cần tải lên (việc 64, kèm khối lệnh); và hỏi ở đoạn cuối, một câu riêng: **"Bạn đồng ý cho tôi đưa nhánh `work/du-lieu-de-en` lên `main` (web thật sẽ deploy bản mới) và chạy nhập thật sáu gói trên web thật không?"**

## 6. Phần 2 (chỉ khi người dùng đã đồng ý trong chat)

6.1 **Diễn tập đủ.** `git fetch -q origin && git rebase origin/main` (xung đột thì gỡ trên nhánh, CI xanh lại). Nếu lần 1 còn gói `thiếu`: chạy lại diễn tập **không có** `--bo-qua-thieu`. Phải ra `✔ Đủ sáu gói, số lượng khớp` ở cả hai lệnh. Vẫn thiếu file: dừng, nói đúng file nào thiếu, không đi tiếp.

6.2 **Đưa lên `main`.** Đọc lại `docs/phoi-hop.md` trên `origin/main` (phiên khác có đang chờ lên `main` không). `git push origin HEAD:main` (không `--force`; bị từ chối thì rebase, CI xanh, đẩy lại). Chờ CI và job deploy của `main` (`python3 tools/ci/xem_ci.py --cho`, như bước 6 của đợt 1). Deploy xong: `/up` của web thật phải trả 200 (workflow in ở cuối log). Deploy hỏng hoặc `/up` không 200: làm theo mục "Quay lại bản trước" của `docs/huong-dan-alwaysdata.md` (workflow `rollback`; database giữ nguyên), báo người dùng ngay, không nhập gì.

6.3 **Nhập thật**, ba lần chạy `nhap-lernweb` trên `main`, đọc báo cáo sau mỗi lần, lần trước đạt mới chạy lần sau:

1. `gh workflow run nhap-lernweb.yml --ref main -f goi=tat-ca -f che_do=chay-thu`: không gói nào lỗi hay thiếu, số khớp (`nghe` là `chờ khoa-hoc`).
2. `-f che_do=ghi`: `✔ Đủ sáu gói, số lượng khớp`.
3. `-f che_do=kiem-lai`: 0 tạo, 0 sửa.

Lỗi ở lần 2 (ghi dở): bộ nhập chạy lại không nhân đôi; đọc lỗi, sửa trên nhánh nếu là lỗi code (CI xanh, hỏi người dùng trước khi đẩy `main` lần nữa), rồi chạy lại. Không xoá tay dòng nào trên web thật.

## 7. Báo cáo và tài liệu (bước 9)

- `docs/bao-cao-de-en.md` (mới, một trang): ngày, bản đã deploy, thời gian migration, bảng sáu gói (số đọc được, tạo, sửa, giữ, cảnh báo, xuất bản hay nháp), kết quả `kiem-lai`, việc người dùng nên tự xem (việc 57, 61, 62, 63 đã có), việc còn lại của lộ trình (đợt 8b, "Luyện thi", file âm thanh).
- `docs/lo-trinh-de-en.md`: các dòng đợt 2 đến 9 ghi "đã lên `main` và web thật <ngày>"; `CLAUDE.md` rút gọn đoạn Đức–Anh thành: đã lên web thật, báo cáo ở đâu, còn gì.
- `docs/phoi-hop.md`: nhả mọi file của phiên Nội dung và luyện tập; đưa các thay đổi tài liệu này lên `main` trong cùng lần hoặc một lần đẩy nhỏ ngay sau (đã có đồng ý cho việc đưa lên `main` của đợt này; thay đổi chỉ là tài liệu).
- Đánh dấu ✅; ghi chỗ làm khác vào cuối file này.

**Báo người dùng (ngắn):** đã lên web thật chưa, sáu gói ra sao (số chính: 72 chương, 13.479 câu, 100 bài đọc, 97 đề viết, 90 đề luyện, 7.000 câu đọc theo, 60 bộ đề nói, 288 bài nghe), gói nào còn nháp và vì sao, việc bạn nên tự xem trên web, và hai việc còn chờ bạn: gửi `appendix/03_*.md` hoặc cho xem "Luyện thi" (đợt 8b), và khi nào muốn file giọng đọc.

## Ghi chú khi làm

- Bước 2: lệnh con chạy bằng `find('app:nhap-lernweb')->run()` với output riêng, không dùng `Artisan::call` lồng nhau (lần gọi trong làm hỏng output và mã thoát của lần gọi ngoài trong test). Test chạy thử đọc output bằng `Artisan::call` ở ngoài.
- Bước 3, mục 4.2: **giữ nguyên** dòng dựng database của `web-checks.sh`: dòng cũ không nhập `tu-vung` (thẻ, chủ đề Lernweb), đổi sang lệnh mới sẽ thêm thẻ vào database của test trình duyệt và có thể đổi số các spec đang đếm.
- Bước 4 (diễn tập lần 1, 19/12, bản `ec78229`): migration 8 file trong 2 giây; `tu-vung` khớp (8.495, 0 tạo); `khoa-hoc` khớp đủ số mục 2 (72 chương, 577 phần, 216 bài, 720 bộ, 13.479 câu, 1.791 khối); `nghe` khớp (288 bài, 3.317 lượt, 12 tách, 3.329 câu, 161 người nói, 72 bộ, 288 khối); `doc`, `viet`, `noi` **thiếu file trên máy chủ**; lần hai `--khong-doi`: 0 tạo, 0 sửa; bảng người học không đổi (chỉ `audit_logs` 41 → 47); trang `/`, `/app`, API trả 200; database thử 39,6 MB; mỗi lệnh 11 và 4 giây. Nguồn `lernweb-kurs` quyền `allowed`: khoá học và bài nghe xuất bản. Báo cáo không ghi vào `latest-dien-tap-dien-tap.txt` (file đó vẫn là lần 14/12); đọc bằng `gh run view <id> --log`.
- 19/12, 05:49 người dùng: "deploy lên web" (chưa tải file Đọc, Viết, Nói). Diễn tập lại trên `01fe15f`: như lần 1. Đưa lên `main` (`1aa75b8..01fe15f`), CI xanh, deploy xong, `/up` 200, bản `20261218230921-01fe15f`. Nhập thật từng gói có file bằng workflow `nhap-lernweb`: `khoa-hoc` chạy thử rồi ghi (1 khoá học, 72 chương, 216 bài, 577 phần, 720 bộ, 13.479 câu, 1.791 khối, tất cả mới), `nghe` ghi (288 bài, 3.329 câu, nối 288 khối và 72 bộ). Từ vựng đã có từ 17/12. **Còn lại**: `doc`, `viet`, `noi` chờ người dùng tải file (việc 64), rồi `tat-ca` ghi và `kiem-lai`, báo cáo (bước 8, 9).
- Nhãn "Bài nghe (nháp tới khi có âm thanh)" trong báo cáo của gói `nghe` đã cũ từ đợt 7b (bài xuất bản ngay); chưa sửa.
