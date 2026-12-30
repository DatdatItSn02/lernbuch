# Hướng dẫn làm việc cho Claude (Lernbuch Online)

Đọc file này một lần ở đầu phiên, rồi đọc file việc của tuần (`docs/viec-g2-tuan-N.md`). Hai file này thay cho việc dò lại code và đọc lại kế hoạch. Ở đây là luật chung, lệnh hay dùng, bản đồ code và các bẫy đã gặp. Việc cụ thể nằm ở file tuần.

## 1. Luật để nhanh và ít tốn token

1. **Không đọc lại** kế hoạch G2, `phan-tich-du-an.md`, cả file `schema.sql` (1.700 dòng), `seed.sql`, log CI đầy đủ. Cần một bảng: `grep -n "^CREATE TABLE ten_bang " -A 30 database/sql/schema.sql`.
2. **Hỏi đồ thị trước khi mở nhiều file.** `graphify explain "TenLop"` cho biết lớp nằm ở đâu, ai dùng. `graphify query "câu hỏi" --budget 600` cho câu hỏi rộng hơn. `graphify affected "TenLop"` cho biết sửa lớp này thì đụng tới đâu. Đồ thị cũ thì `graphify update .` (12 giây, không tốn token).
3. **Mỗi việc chỉ đọc "file mẫu" ghi ở việc đó**, rồi chép khung. Không đoán API của Filament 5, Pennant, Pest từ trí nhớ khi repo đã có file mẫu.
4. **Quyết định trong file tuần đã chốt.** Không bàn lại, không hỏi lại người dùng. Thiếu chi tiết thì chọn cách đơn giản nhất giống code đang có, rồi ghi một dòng vào mục "Ghi chú" cuối file tuần. Chỉ hỏi người dùng khi: bỏ chức năng hoặc cột dữ liệu, đụng tới bí mật hay deploy, đưa lên `main`.
5. **Không tra web** cho những gì file tuần đã ghi kèm ngày kiểm.
6. **PHP không chạy được ở máy này** (không có `vendor`). Viết xong thì `php -l` từng file, rồi để CI kiểm. Không cài composer, không tải Pint hay PHPStan.
7. **Đẩy theo đợt** như file tuần ghi, không đẩy từng sửa nhỏ. CI mất khoảng 3 phút cho php, 6 phút cho web. Trong lúc CI chạy thì làm việc kế tiếp; chỉ gọi lệnh chờ khi không còn gì làm được.
8. **Đọc CI bằng `tools/ci/xem_ci.py`** (mục 3): một lệnh, chỉ in phần lỗi.
9. **Giao diện:** lúc đang viết chỉ chạy test của file đang sửa; trước khi đẩy mới chạy đủ ba lệnh.
10. **Tích ô ngay khi xong một việc** trong file tuần, commit cùng code. Phiên mới, hoặc sau khi ngữ cảnh bị nén: đọc lại hai file này rồi làm tiếp từ ô chưa tích.
11. **Trả lời người dùng bằng tiếng Việt, ngắn.** Cuối mỗi đợt tối đa 5 dòng: xong gì, CI thế nào, còn gì. Không kể từng bước.
12. Không gọi subagent. Không chạy prettier. Không sửa code ngoài phạm vi việc đang làm.
13. (Từ 25/12/2026 `dien-tap` không dùng được: máy ảo không có database diễn tập. Bộ nhập Lernweb thử bằng workflow `lernweb-thu`.) **Tuần nào có migration đổi dữ liệu người học, hoặc lệnh dữ liệu lớn, thì chạy `dien-tap` trên nhánh và đọc báo cáo trước khi hỏi người dùng đưa lên `main`** (`gh workflow run dien-tap.yml --ref <nhánh> -f lenh="..."`; cách đọc ở `docs/huong-dan-alwaysdata.md`, mục "Diễn tập trước khi deploy").

## 2. Giới hạn bắt buộc

- Không đọc, không ghi file `.env` thật, kể cả trên máy người dùng. Khoá và mật khẩu do người dùng tự nhập vào GitHub Secrets; Claude không bao giờ cầm giá trị.
- Chỉ đẩy nhánh `work/**`. Đưa lên `main` là deploy thật: phải hỏi người dùng, lần nào cũng hỏi.
- Database: không khoá ngoại; thời gian là INT Unix (`$dateFormat = 'U'`), trừ bảng của Laravel; có cột audit. Đổi cấu trúc thì viết migration mới chỉ thêm, sửa `database/sql/schema.sql` cùng lúc.
- Viết chức năng nào thì viết test chức năng đó, có ca lỗi, và chạy trước khi giao.
- `composer.json` ghi PHP `^8.3`: không dùng hàm chỉ có từ 8.4 (`array_find`, `array_any`, `array_all`, `mb_trim`…).
- Chữ giao diện của app học nằm trong hai từ điển `resources/js/app/i18n/vi.ts` (gốc) và `en.ts` (cùng khoá, kiểu `TuDien`); thêm khoá thì thêm ở cả hai. `tests/js/chuVietThang.test.ts` bắt chữ Việt viết thẳng trong mã, `i18n.test.ts` bắt `en.ts` thiếu khoá, lệch tham số hay còn chữ có dấu. Chữ của máy chủ: `lang/vi`, `lang/en`, `lang/en.json`. Trang quản trị viết tiếng Việt thẳng trong PHP và luôn tiếng Việt.
- Commit: một dòng tiếng Việt nói việc đã làm, như các commit trước; hai dòng cuối theo system-reminder hiện hành. Không commit `graphify-out/`, `ket-qua/`, `test-results/`.
- Thiết kế (người dùng 23/12): mọi màn phải chỉnh chu từng chi tiết, không rối, dễ học, bắt mắt. Trước khi giao một màn, soát sáu câu ở `DESIGN.md`, mục "Luật thiết kế từ 23/12/2026"; màn làm lại thì có bản mẫu trong `design/mau/` cho người dùng duyệt trước.

## 3. Lệnh hay dùng

```bash
# Trước khi đẩy
for f in $(git diff --name-only origin/main -- '*.php'); do php -l "$f" | grep -v '^No syntax'; done
npx vitest run resources/js/app/components/ai      # chỉ test của thư mục đang sửa
npm run typecheck && npm run lint && npm test      # đủ ba lệnh, ngay trước khi đẩy

# Đẩy rồi xem CI
git push -q origin HEAD
python3 tools/ci/xem_ci.py --cho                   # chờ tới khi có kết quả của HEAD (tối đa 9 phút), in gọn
python3 tools/ci/xem_ci.py                         # xem ngay, không chờ
python3 tools/ci/xem_ci.py --buoc php Pint         # log của một bước: Pint, Larastan, Pest, Vitest, Playwright…

# Workflow khác, chạy trên nhánh đang làm (không đẩy nhánh nào ngoài work/**); kết quả ở nhánh ci-results
gh workflow run nightly.yml --ref "$(git branch --show-current)"   # php trên MariaDB 10.11, 11.4, 11.8 (0–2), MySQL 8.4 (3), 9.7 (4)
gh workflow run windows.yml --ref "$(git branch --show-current)"   # máy Windows, tính gấp đôi phút: chỉ khi cần
git fetch -q origin ci-results && git show origin/ci-results:latest-nightly-php-mysql-4.txt | head -30   # dòng commit: phải là commit vừa đẩy

# Bộ dò Impeccable trên một trang đã lưu (DOM của lần đẩy [anh], chay_impeccable.py chép vào ket-qua/dom): 3 giây một trang
/root/.claude/skills/impeccable/scripts/impeccable detect --json --viewport 1280x800 "file://$PWD/ket-qua/dom/<trang>.html"

# Tra cứu
graphify explain "HoiAi"
grep -n "^CREATE TABLE ai_requests " -A 26 database/sql/schema.sql
```

**Chạy test tại chỗ (từ 27/12, `tools/ci/tai-cho.sh`)**: trong môi trường của Claude chạy được đủ Pest, Pint, Larastan và Playwright, nhanh hơn chờ CI nhiều (Pest hết 5 phút, một file vài giây; ba bốn file Playwright một, hai phút).

```bash
bash tools/ci/tai-cho.sh dung                      # một lần cho mỗi máy mới, 10 đến 15 phút
bash tools/ci/tai-cho.sh pest tests/Feature/TrangChuLTest.php
bash tools/ci/tai-cho.sh php                       # Pint, Larastan
bash tools/ci/tai-cho.sh nap                       # database cho Playwright, dựng lại từ đầu
npx vite build && bash tools/ci/tai-cho.sh e2e trang-chu.spec.ts -g "trang chủ"
```

Database tắt khi môi trường ngủ rồi dậy; mỗi lệnh tự bật lại. CI vẫn phải xanh trước khi hỏi đưa lên `main`: CI chạy MariaDB 11.4 và thêm các bước so cấu trúc database.

Lệnh `--cho` thoát với mã 0 khi cả hai job đạt, 1 khi có job hỏng, 2 khi hết giờ chờ (chạy lại). Thông điệp commit có `[anh]` thì CI chụp ảnh mọi màn: chỉ dùng ở lần đẩy cuối của tuần. Thông điệp có `[skip ci]` thì CI không chạy: chỉ dùng cho commit chỉ sửa tài liệu.

## 4. Bản đồ code

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Lớp xử lý của một khu | `app/Support/<Khu>/` | Lớp `final`, hàm tĩnh, tên tiếng Việt không dấu. `app/Modules/*` chỉ có README, không đặt code ở đó |
| Controller API | `app/Http/Controllers/Api/V1/` | Mỏng: kiểm đầu vào rồi gọi lớp trong `app/Support`. `$this->nguoiDung($request)` trả `User` |
| Đường dẫn API | `routes/api.php` | Một nhóm `v1`, middleware `auth:sanctum`, `con-hoat-dong`, `da-xac-minh`, `ngon-ngu`. Thêm đường mới vào trong nhóm này |
| Lỗi API | `app/Support/LoiApi.php`, `lang/vi/api.php` | `LoiApi::json('ma_loi', 403)` trả `{code, message}`; chữ theo mã nằm ở file lang |
| Cấu hình sửa trong admin | bảng `settings`; mẫu `app/Support/Hoc/CaiDatHoc.php` | Đọc bằng `DB::table('settings')`, ghi bằng `upsert`, giá trị là JSON |
| Trang cài đặt trong admin | `app/Filament/Pages/TrangCaiDatHoc.php`, test `tests/Feature/CaiDatHocTest.php` | Mẫu cho mọi trang cài đặt: `canAccess()`, form, `save()`, ghi nhật ký |
| Trang xem người học | `app/Filament/Resources/NguoiHocs/Pages/ViewNguoiHoc.php` | Mẫu nút hành động có hỏi lại và ghi nhật ký (Khoá, Mở khoá) |
| Nhật ký thao tác nhân viên | `app/Support/NhatKy.php` | `NhatKy::ghi('viec', $model, $truoc, $sau)`; chỉ ghi khi người làm là nhân viên |
| Đầu ngày theo múi giờ người học | `app/Support/Hoc/LapLich.php` | `LapLich::dauNgay($luc, $muiGio)`, `dauNgayMai(...)` |
| Thẻ người học được xem | `app/Support/NoiDung.php` | `NoiDung::cacThe($user)->where('cards.id', $id)->first()`; `NoiDung::nghia([$id])`; `NoiDung::CAP` đổi 1–6 thành A1–C2 |
| Khoá học, trình độ tự chọn | `app/Support/KhoaHoc.php` | `KhoaHoc::choApi($user, KhoaHoc::hienTai($user))['level']` |
| Hồ sơ người đang đăng nhập | `ToiController::duLieu()` | Dữ liệu của `GET /api/v1/toi`; kiểu `Toi` ở `resources/js/app/state/taiKhoan.tsx` |
| Quyền và vai trò | `database/sql/seed.sql` dòng 52–110 | `super_admin` có mọi quyền; `admin` thiếu `settings.manage`, `roles.manage`; `content_editor` chỉ có `content.edit`, `reports.handle` |
| Test PHP | `tests/Feature/*.php` (Pest, không chia thư mục con) | `beforeEach(fn () => $this->seed())`; hàm dùng chung ở `tests/Pest.php`: `nhanVien('admin')`, `dongNhatKy('viec')`, `lucHoc('2026-03-01 08:00')`; nội dung mẫu `(new NoiDungThuSeeder)->tao()` |
| Dữ liệu thử dùng chung PHP và JS | `tests/chung/*.json` | |
| Gọi API từ app | `resources/js/app/lib/api.ts`, `lib/useApi.ts` | `api.lay/sua/gui/xoa`; lỗi là `LoiApi` có `trangThai`, `ma`, `message` |
| Chữ giao diện | `resources/js/app/i18n/vi.ts` và `en.ts` (tải lười, `taiNgonNgu()` trong `main.tsx`), hàm `t('nhom.khoa', {thamSo})` | Kiểu `Khoa` bắt lỗi khoá sai lúc `typecheck`; số nhiều `'một\|\|nhiều'` theo `n` |
| Màn hình, thành phần | `resources/js/app/screens/`, `components/` | Trang vở `Sheet` ở `components/Shell.tsx`; đang tải và lỗi tải ở `components/TaiNoiDung.tsx` |
| Test giao diện | `resources/js/test/fakeApi.ts` (`giaApi`, `toiMau`), `test/render.tsx` | Mẫu: `screens/TheTu.test.tsx` |
| Test trình duyệt | `tests/e2e/*.spec.ts`, `tests/e2e/phien.ts` | Máy chủ PHP thật, database có `NguoiHocThuSeeder` và `NoiDungThuSeeder`. Mẫu có axe, sáng và tối: `tests/e2e/noi-dung.spec.ts` |
| Thiết kế | `DESIGN.md`, `.impeccable/design-full.md` | Dùng lớp và token đang có; không thêm màu, cỡ chữ mới |

**AI đã có từ tuần 1 của G2** (dùng lại, đừng viết lại; chữ ký đầy đủ: `graphify explain "TenLop"`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Hỏi AI qua tám chặng | `app/Support/Ai/HoiAi.php` | `HoiAi::hoi($user, $loai, $thamSo, $trich, $kieuNguCanh, $maNguCanh)` trả `['data', 'meta']`; từ chối thì ném `TuChoiAi(ma, trangThai, them)`, `LoiApi` đổi thành JSON |
| Cổng (công tắc, danh sách thử, tuổi, đồng ý) | `TrangThaiAi::kiem($user, $cd)`, `choToi($user)` | Khối `ai` của `GET /toi`: `state` là `hidden`, `need_birth_date`, `underage`, `need_consent`, `ready` |
| Cài đặt AI | `CaiDatAi::tatCa()`, `luu()` | Dòng `ai.<khoá>` trong `settings`; `default_model`, các trần, `trial_daily_cap`, `price_usd_per_mtok` |
| Prompt | `AiPrompt::dangDung($loai)`, `SoanLoiNhac::soan()`, `THAM_SO`, `lamSach()` | Mẫu thay bằng `strtr`; thẻ `<input>` giả bị vô hiệu |
| Khuôn kết quả | `KhuonAi::KHUON`, `doc($loai, $chu)`, `jsonSchema($loai)` | Hỏng thì `null`: không hiện, không lưu cache, không trừ lượt |
| Bộ nối | `app/Support/Ai/BoNoi/`: `BoNoiGemini`, `BoNoiOpenAi`, `BoNoiGia`, `ChonBoNoi` | Test: `aiGia()->kich([...])`, `aiGia()->daNhan`; hết kịch bản thì trả `BoNoiGia::mau()` |
| Hạn mức, cache, trần | `HanMucAi`, `BoNhoAi` (`DUOC_LUU`, `khoa()`, `lay()`, `luu()`), `TranAi` (`chamTran()`, `giuCho()`) | Cache giữ hoa thường; trần ngày theo `America/Los_Angeles` |
| Danh sách thử, đồng ý | `DanhSachThu::co()`, `dat()`; `DongYAi::ghi()`, `dangDongY()` | Phiên bản lời đồng ý `2026-11` |
| Hàm test AI | `tests/Pest.php` | `batAi($doi)`, `nguoiHocAi($doi, $thu, $dongY)`, `aiGia()`, `theMau($front)`, `giaiThich($the)`, `dongAi($user, $soDong, $doi)` |
| Quản trị AI | `app/Filament/Pages/TrangCaiDatAi.php`, `app/Support/QuanTri/AiNguoiHoc.php` | Quyền `ai.manage`; test mẫu `tests/Feature/AiCaiDatTest.php` |
| AI ở app học | `lib/ai.ts`, `components/ai/CongAi.tsx` (`CongAi`, `chuLoi`), `components/ai/GiaiThichAi.tsx` | `coTabAi(toi.ai)`; `MA_DOI_TRANG_THAI` thì gọi `taiLaiToi()`; test mẫu `GiaiThichAi.test.tsx` |
| Test trình duyệt AI | `tests/e2e/ai.spec.ts`, `NguoiHocThuSeeder::TAI_KHOAN_AI` | Seeder bật `ai.enabled` và xoá trạng thái AI của các tài khoản thử mỗi lần chạy |

**AI có thêm từ tuần 2 của G2**

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Hỏi AI kèm mã lượt | `HoiAi::hoiKem(...)` | Như `hoi()`, trả thêm `request_id`, `hash` |
| Luật cho chữ người học gõ | `ChuNhap::luat($toiDa)`, `ChuNhap::sach()`, `CoChu` | Phải có ít nhất một chữ cái; middleware `TrimStrings` đổi chuỗi toàn dấu cách thành rỗng |
| Từ chối một lượt | `throw new TuChoiAi('ma_loi', 429, ['reset_at' => …])` | `LoiApi` đổi thành `{code, message, …phần thêm}`; chữ ở `lang/vi/api.php` |
| Mười đường gọi AI trong test | `DUONG_AI`, `duongAi($ten, $user)`, `cuocTroChuyen($user)` trong `tests/Pest.php` | Dùng cho test "ở cả mọi chức năng" |
| Ô nhập và khối kết quả ở app | `components/ai/OHoiAi.tsx`, `KetQuaAi.tsx` (`useHoiAi`, `TrangThaiHoi`, `ConLuotAi`, `KHONG_THU_LAI`) | Lỗi 422 không có nút Thử lại |
| Dữ liệu AI giả cho test giao diện | `resources/js/test/aiGia.ts` | |
| Trang quản trị chỉ đọc, có lọc | `app/Filament/Resources/NhatKyAis/` | Mẫu cho hàng chờ, nhật ký |
| Trang xem có nút hành động | `app/Filament/Resources/AiPrompts/Pages/ViewAiPrompt.php`, `JobLois/Pages/ViewJobLoi.php` | Test bằng `callAction`, `assertHasActionErrors` |
| Trang Blade tự vẽ trong admin | `app/Filament/Pages/TrangThongKeAi.php`, `resources/views/filament/pages/thong-ke-ai.blade.php` | Bảng HTML có `caption`, `th scope` |
| Lệnh thử với nhà cung cấp thật | `app/Console/Commands/AiThu.php`, `.github/workflows/ai-thu.yml` | Mẫu cho lệnh và workflow chỉ chạy khi có secret |
| Khoá trong deploy | `.env.production.example`, `.github/scripts/env-production.py`, `test_env_production.py`, job deploy của `ci.yml` | Mẫu: `GEMINI_API_KEY` |
| Tài khoản thử của test trình duyệt | `NguoiHocThuSeeder`: 12, 13 (cổng AI), 14, 15, 16 (AI sẵn sàng, gói Premium) | Mỗi lần chạy seeder xoá dữ liệu AI của các tài khoản này |
| Tài khoản khách xem thử | `App\Http\Middleware\KhachXemThu`, `KhachXemThu::la($user)` | Dùng chung cho mọi khách: không ghi dữ liệu riêng, không dùng AI |

**Có thêm từ tuần 3 của G2** (chấm phát âm và hỗ trợ)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Chấm phát âm | `app/Support/PhatAm/`: `ChamPhatAm` (`cham`, `duPhong`, `choToi`), `CheDoPhatAm::cua()`, `HanMucPhatAm`, `CaiDatPhatAm`, `Wav`, `BoChamAzure`, `BoChamGia` | Chế độ `azure`, `browser`, `off`; ghi âm không lưu; `settings` khoá `pron.*` |
| Hàm test phát âm | `tests/Pest.php`: `chamGia()->kich([...])`, `wavMau()`, `wav64()`, `viDuMau($front)` | Mẫu trả lời Azure: `tests/chung/azure-phat-am.json` |
| Báo lỗi, Liên hệ, Trợ giúp | `app/Support/HoTro/`: `BaoLoi`, `LienHe`, `TroGiup`, `FaqMau` | Trang quản trị `BaoLois/`, `HoTros/`, `TrangTroGiup` |
| Hàng chờ có nút xử lý | `app/Filament/Resources/BaoLois/` (`ViewBaoLoi`: nút có hộp thoại, nhãn nút gửi riêng) | Mẫu cho trang xem của lượt nhập |
| Lệnh thử dịch vụ thật không qua cổng | `app/Console/Commands/PhatAmThu.php`, `.github/workflows/phat-am-thu.yml` | |
| App: ghi âm, hỗ trợ | `lib/ghiAm.ts`, `lib/wav.ts`, `lib/phatAm.ts`, `components/ai/ChamPhatAm.tsx`, `components/NutBaoLoi.tsx`, `lib/hoTro.ts`, `screens/hoTro/` | Chữ ở nhóm `phatAm`, `hoTro` của `vi.ts` |
| Tài khoản thử | `NguoiHocThuSeeder`: 16 (phát âm), 17 (báo lỗi, liên hệ, đã đọc) | Micro giả của Chromium bật sẵn trong `playwright.config.ts` |

**Có thêm từ tuần 4 của G2** (nhập nội dung, Tổng quan, sao lưu)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Kiểm file nhập | `app/Support/NhapNoiDung/KiemTep.php` (`doc`, `kiem`), `KhuonTep.php` (tập con JSON Schema) | 24 ca dùng chung với `import/validate_import.py`: `tests/chung/nhap-kiem-tra.json` |
| Chạy thử, ánh xạ | `ChayThu::lap($data)` → `{items, errors, stats}`; `AnhXa` (`maChuDe`, `maChuDeNho`, `the`, `bai`, `cau`, `dongTu`, `CAP`, `NHOM_MOI`) | Tham chiếu giữa mục bằng khoá có `_` (`_chu_de`, `_cha`, `_chuong`, `_bo`, `_bai`) |
| Ghi, xuất bản, hoàn tác | `GhiNhap::nhap/xuatBan/hoanTac` trong job `ChayLuotNhap` (một transaction, khoá `nhap-noi-dung`) | Hỏng thì lượt `failed`, `meta.buoc_hong`, lỗi mã `job` |
| Các bước và quyền | `LuotNhap`: `taiLen`, `chonMuc`, `duyet`, `nhap`, `xuatBan`, `hoanTac`, `duocBam($luot, $buoc)`, `audio($luot)` | Ghi nhật ký `nhap.*` lúc bấm |
| Hàm test nhập | `tests/Pest.php`: `fileMauNhap(fn ($d) => …)`, `luotMau($sua, $nguoi)`, `nhapLuot($luot, $nguoi, $xuatBan)`, `demBangNoiDung()` | `nhapLuot` báo luôn lỗi của job khi bước hỏng |
| Từ hay được tra | `app/Support/QuanTri/TuHayTra.php` (`danhSach`, `taoThe`), `TrangTuHayTra` | Thẻ tạo ra là nháp, `card_key` `ai-<slug>` |
| Tổng quan | `app/Support/QuanTri/TongQuan.php` (`so`, `canhBao`), `app/Filament/Widgets/TongQuanWidget.php` | Lỗi cấu hình: cache `HoiAi::DAU_LOI_CAU_HINH`, `BoChamAzure::DAU_LOI_CAU_HINH` |
| Sao lưu | `app/Console/Commands/SaoLuu.php` (`thuMuc`, `tomTat`), bước trong `deploy/remote-deploy.sh` | Test bằng `Process::fake(fn (PendingProcess $p) => …)`; thư mục đổi bằng `config('sao_luu.thu_muc')` |

**Có thêm từ tuần 5 của G2** (rà soát, tự kiểm)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Đo hiệu năng | `doThoiGian($goi, $lan)` trong `tests/Pest.php`; bài đo ở `HieuNangHocTest`, `HieuNangAiTest` (nhóm `hieu-nang`) | In bảng `  <tên> p50 … ms   p95 … ms   max … ms` ra STDERR: công cụ tự kiểm đọc bảng này |
| Đo dung lượng bảng | `HieuNangAiTest` (test 2): kết nối riêng `do_dung_luong`, `ANALYZE TABLE`, `information_schema.tables` | Không đo trong transaction của test |
| Gói tải riêng | `tools/ci/kiem_goi.py` (đọc `public/build/manifest.json`), bước web "Mã Hỏi AI nằm trong gói tải riêng" | Màn AI mới tải sau thì thêm vào `MAN_AI` |
| Chấm 22 mục G2 | `tools/tu-kiem/tu_kiem_g2.py` (`KIEM_TEST`, `tat_ca_spec`), `docs/tu-kiem-g2-tay.json` | Đổi tên test dẫn ra thì sửa công cụ: `test_tu_kiem_g2.py` bắt tên không còn |
| Bộ dò Impeccable | `tools/tu-kiem/chay_impeccable.py`, bỏ qua có lý do ở `.impeccable/config.json`, kết quả `docs/impeccable-g2.json` | Thử nhanh một trang: lệnh ở mục 3 |
| Tiêu đề kết quả AI | `MucAiKq` (`KetQuaAi.tsx`), `cap` 2 hoặc 3 | Mặc định h2 ngay dưới h1 của màn |
| Test chỉ bàn phím | `tests/e2e/ban-phim-g2.spec.ts` (`tabToi`), tài khoản thử 18 | Không `.click()`, `.fill()` trong file này |

**Có thêm từ tuần 1 của G3** (nền dữ liệu gói 29/11, ngữ pháp và bài tập sắp lại, Kiểm tra chất lượng)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Điền gói 29/11 | `app/Support/NhapNoiDung/DienGoi.php` (`doc`, `chay`), lệnh `app:dien-goi`, workflow `dien-goi.yml` | Chỉ điền ô trống; bài chỉ điền khi `title_vi` NULL |
| Tên bài theo tiếng | `NguPhap::truongTen`, `tenTheoTieng`; màn: `tenBai`, `chuTimBai` ở `lib/nguPhap.ts` | `title_de` là dòng chính (`lang="de"`); thiếu thì tách `title` cũ |
| Nhóm con, Tra cứu | `NguPhap::cacChuong` (`subgroups`), `BaiTrongChuong` và phần `tra-cuu` ở `NguPhap.tsx` | Tra cứu = bài có cấp, không thuộc chương nào |
| Liên kết bài, chủ đề | bảng `grammar_lesson_links`; `NguPhap::chuDeCuaBai`, `baiCuaChuDe` | Chỉ chủ đề tầng 3 đang xuất bản |
| Bộ theo tiếng, phiên ngắn | `BaiTap::locBo` (`needs_base_lang`), `danhSach` (`session`, `empty_chapters`), `BaiTap::chuongChuaCoBo` | Màn: `DongBo`, `duongPhien` ở `BaiTap.tsx` |
| Dữ liệu thử G3 | `NoiDungThuSeeder::taoG3()` (gọi sau `taoLuyenTap`) | Test cũ không gọi, số đếm cũ giữ nguyên |
| Kiểm tra chất lượng | `app/Support/QuanTri/KiemTraChatLuong.php` (`tatCa`), `TrangKiemTraChatLuong`, view `kiem-tra-chat-luong.blade.php` | Thêm mã mới thì thêm vào `tatCa` và `KiemTraChatLuongTest` |

**Có thêm từ tuần 2 của G3** (giao diện tiếng Anh mặc định, giọng đọc từ, nút đăng nhập)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Chọn tiếng của request | `app/Support/NgonNgu.php` (`cuaRequest`, `cookie`), middleware `DatNgonNgu`, `POST /ngon-ngu` (`DoiNgonNguController`) | Thứ tự: quản trị → `vi`; người thật → `ui_locale`; cookie `ngon_ngu`; `config('app.ngon_ngu_mac_dinh')` (`en`, test `vi`) |
| Nút đổi tiếng ở trang máy chủ | `<x-doi-ngon-ngu />` (`welcome`, `layouts/tai-khoan`) | Cookie `ngon_ngu` không mã hoá (`bootstrap/app.php`) |
| Đổi tiếng trong app | `NgonNguGiaoDien` ở `CaiDat.tsx`; `maTrang`, `ghiCookieNgonNgu`, `trang.taiLai` ở `i18n/index.ts` | Có tài khoản riêng thì `PUT /toi/ho-so {ui_locale}`; xoá `KHO_API`, tải lại |
| Nghĩa theo tiếng | `nghiaChinh`, `cacNghiaHien`, `thuTuTieng` (`lib/luyen.ts`), `macDinhTheoTieng` (`state/store.tsx`) | Tiếng giao diện trước, ở cả chỗ bày nhiều tiếng (đừng viết cứng thứ tự vi, en, zh); máy chưa lưu mà `en` thì chỉ bật nghĩa `en` |
| Nội dung chỉ có tiếng Việt | `DongChiCoTiengViet`, `GiaiThichViet` (`components/ChiCoTiengViet.tsx`) | Giao diện `vi` thì không hiện gì |
| FAQ hai tiếng | `TroGiup` (`faq.vi`, `faq.en`, `cuaTieng`), `FaqMau::CAU_EN`, ô "Bản tiếng" ở trang quản trị Trợ giúp | |
| AI theo tiếng | `HoiAi::hoiKem` thêm `lang`, `SoanLoiNhac::CAU_TIENG`, `AiController::nghiaTheoTieng` | Tiếng Việt: prompt và khoá bộ nhớ y như cũ |
| Tên tiếng Anh của bài | khoá `lesson_titles_en` trong `goi-2911.json`, phần `bai_ten_anh` của `DienGoi` | Chỉ điền `title_en` còn trống |
| Đọc tiếng Đức | `nghe()` ở `lib/amThanh.ts`; nhiều câu, nhiều người nói: `mayGiongMay()` ở `lib/mayGiongMay.ts` | File giọng Lernbuch trước, giọng của máy dự phòng (`docs/viec-giong-lernbuch.md`); đừng gọi thẳng `speak()` |
| Bật, tắt đăng nhập | `app/Support/QuanTri/DangNhapWebsite.php`, trang `TrangDangNhapWebsite` (chỉ Quản trị cao nhất) | Dòng `settings.he_thong.dang_nhap`; chưa có thì theo `XEM_THU` |
| Tài khoản thử tiếng Anh | `NguoiHocThuSeeder` tài khoản 19 (`ui_locale = en`), `tests/e2e/tieng-anh.spec.ts` | |

**Có thêm từ tuần 3 của G3** (dịch máy nội dung chỉ có tiếng Việt)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Bảng bản dịch | `content_translations`, model `BanDich` (có `GhiNhatKy`) | Khoá `(lang, src_hash)`; không có `deleted_at`, xoá là xoá thật |
| Đọc bản dịch | `app/Support/DichMay/KhoBanDich.php` (`bat`, `laTiengViet`, `khoa`, `tra`, `dich`) | `tra` một truy vấn; không truyền `lang` thì theo tiếng của request (test là `vi`) |
| Gom chuỗi cần dịch | `NguonDich` (`LOAI`, `tatCa`, `canDich`, `doiKhoi`, `deTrongNgoac`) | Thứ tự `LOAI` là thứ tự dịch; `tao_tay` chỉ cho dòng tạo ở trang quản trị |
| Dịch theo lô | `DichMay` (`chay`, `chayThu`, `hopLe`, `chiaLo`, `docTraLoi`), lệnh `app:dich-may`, workflow `dich-may.yml` | Gọi `ChonBoNoi` thẳng, loại AI `mt`; dùng tối đa nửa `rpd_cap`; lưu bằng `insertOrIgnore` (không qua model, không nhật ký từng dòng) |
| API gắn bản dịch | `NguPhap::bai` (`translation`, `?goc=1`), `BaiTap::tenBo`, `dichCau` (cờ `mt`, `vi`), `NoiDungController::the` | Giao diện `vi`: kết quả y như trước tuần 3 |
| Màn | `BanDichCuaBai` ở `NguPhap.tsx`; `chung.dichMay` ở `ChayBai.tsx`, `TheTu.tsx`; `lang="vi"` theo cờ `vi` ở `KhoiNguPhap.tsx` | |
| Quản trị | `app/Filament/Resources/BanDichs/**` (`/admin/ban-dich`), hai mã `chuoi_chua_dich`, `ban_dich_chua_duyet` của `KiemTraChatLuong` | `chuoi_chua_dich` nhớ 10 phút (`KHOA_CHUA_DICH`) |
| AI giả | `BoNoiGia` loại `mt`: "EN: " + chuỗi bỏ dấu tiếng Việt | Giữ ü, ß, `→`, `____` để qua `hopLe` |
| Dữ liệu thử | `NoiDungThuSeeder::taoBanDich()` (bài `g-A1-22`, câu `lb3:1`) | Chỉ `run()` gọi; test Pest cần thì tự gọi |

**Có thêm từ việc diễn tập** (G3, giữa tuần 3 và tuần 4)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Diễn tập | `deploy/remote-dien-tap.sh`, `.github/workflows/dien-tap.yml`, test ở `deploy/test_remote.py` (`DienTapTest`) | Chốt: bản thử nối `lernbuch_staging` và khác database của web thật, không thì dừng trước khi ghi |
| `.env` bản thử | `env-production.py --dien-tap` | Không có khoá nào; `AI_DRIVER=fake`, mail ghi log |
| Lệnh dùng trong diễn tập | `app:sao-luu --ra=`, `app:nap-sao-luu` (chặn `lernbuch_app` và production), `app:dem-bang` (`--json`, `--so-voi`), `app:thu-trang` | Test: `DienTapLenhTest`, `SaoLuuLenhTest` |

**Có thêm từ tuần 4 của G3** (lịch ôn FSRS-6)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Luật FSRS | bản tham chiếu `tools/hoc/sinh_ca_fsrs.py` (`--thu` để tính một ca), `app/Support/Hoc/Fsrs.php`, `resources/js/app/lib/fsrs.ts`; bảng chung `tests/chung/fsrs.json` | Ba bản cùng thứ tự phép tính; đổi luật thì sửa bản Python, sinh lại bảng, rồi sửa hai bản kia |
| Công tắc | `LichOn` (`settings.hoc.lich_on`), lệnh `app:chuyen-fsrs` (`--ghi`, `--tat`), workflow `chuyen-fsrs.yml` | Lượt từ mốc bật trở đi tính FSRS; tắt thì như trước tuần 4 |
| Chấm có FSRS | `GhiLuotCham::chamMot` (`$tu`), `PhienHoc::trangThaiFsrs` (khoá `fsrs` của thẻ), `chamThe`, `xemTruoc`, `ngayDaQua` ở `lib/srs.ts`, `useMuiGio` ở `screens/hoc/chung.tsx` | `box` vẫn ghi mỗi lượt (= `Fsrs::muc(S)`), nên Hôm nay, chủ đề, thống kê không đổi |
| Quản trị | khối "Lịch ôn" ở `TrangCaiDatHoc` (chỉ đọc) | |
| Test | `FsrsTest`, `LichFsrsTest`, `ChuyenFsrsLenhTest`, `fsrs.test.ts`, `srs.test.ts`; test trình duyệt chạy ở lịch FSRS (`web-checks.sh`) | Pest không bật công tắc trừ khi test gọi `LichOn::bat` |

**Có thêm từ tuần 5 của G3** (Hôm nay và Cài đặt bổ sung, sổ tay câu sai, tạm ngưng)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Cài đặt mới | `UserSetting` (`study_days`, `review_limit`, `high_contrast`, `reduced_motion` trong `prefs`), `CaiDatController`; cấp muốn đạt là `user_courses.level_goal` (`target_level` ở `toi/ho-so`) | App: `Settings` ở `store.tsx`, `tuApi`, `veApi`, `khacNhau` |
| Tạm ngưng | `card_progress.suspended_at`, `TamNgung` (`dat`, `dem`), `PUT the/{id}/tam-ngung` | `theVaTienDo`, `denHan` đã bỏ thẻ ngưng: truy vấn tiến độ mới nên đi qua hai hàm này; học lại thẻ chưa học thì xoá dòng |
| Sổ tay câu sai | `user_exercise_stats.dismissed_at`, `BaiTap::cauSai`, `demCauSai`, `daHieu`; `GET so-tay/cau-sai`, `PUT bai-tap/cau/{id}/da-hieu` | Lại sai thì `ghiThongKeCau` đặt `dismissed_at` về NULL |
| Hôm nay, giới hạn ôn | `HomNay::cua` (`rest_day`, `review_limit`, `review_left`, `suspended`, `mistakes`, `target`, `days[].rest` chỉ khi là ngày nghỉ), `PhienHoc::onConLai` | App: `soOnHomNay` ở `lib/hoc.ts` |
| Trợ năng | `html[data-contrast="high"]`, `html[data-motion="reduce"]` (`store.tsx`, `app.blade.php`), khối màu ở `design/tokens.css`, `giamChuyenDong()` | `palette_check.py` kiểm bảng tương phản cao ở mức 7:1 |
| Màn | `TroNang`, `LichHoc` ở `CaiDat.tsx`; `ThemHomNay` ở `HomNay.tsx`; `soTay/CauSai.tsx`; `NutTamNgung` ở `TheTu.tsx`; nút Tạm ngưng ở `Hoc.tsx`; `tamNgungTrenMay` ở `offline.ts`; `tenThu` ở `lib/thu.ts` | Test: `Tuan5.test.tsx`, `tests/e2e/tuan5.spec.ts` (tài khoản 20) |

**Có thêm từ tuần 6 của G3** (thẻ từ và tra từ mở rộng)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Dòng động từ của thẻ | `DongTu::cuaThe($the, $du)`: nối `card_id` trước, rồi nguyên mẫu (bỏ "sich ") cho thẻ `verb`, `sepverb` | `NoiDungController::dongTu` (bảng chia ở trang thẻ) cũng đi qua hàm này |
| Khoá thêm của tóm tắt thẻ | `NoiDung::tomTat`: `stems`, `register` (`NoiDung::sacThai`, `SAC_THAI`), `box` (`TienDoThe::muc`) | Chỉ có khi áp dụng. `cotTomTat()` có thêm `cards.extra`; tóm tắt không đưa `extra` ra |
| Lọc theo tiến độ | `TienDoThe::loc($q, $user, $loc)`, `LOC`; tham số `tien_do` ở `tra-tu` và `chu-de/{slug}` | Dùng `whereExists`, không join: truy vấn gốc có chỗ đã join `p`, `so_tay` |
| Gợi ý khi gõ sai | `TraTu::goiY`, `meta.suggestions` (chỉ khi không có kết quả và không lọc) | |
| App | `dongDongTu`, `DongDang`, `coDang`, `tenSacThai` ở `components/Article.tsx`; `TIEN_DO`, `docTienDo`, `TEN_TIEN_DO` ở `lib/noiDung.ts` | Test: `Article.test.tsx`, `Tuan6.test.tsx`, `tests/e2e/tuan6.spec.ts` (tài khoản 21, tiến độ mẫu ở `NoiDungThuSeeder::tienDoMau`) |
| Kiểm tra chất lượng | mục `dong_tu_thieu_dang` | Lọc bằng PHP theo lô 500 thẻ |

**Có thêm từ tuần 7 của G3** (mục tiêu ngày, chuỗi, đóng băng, huy hiệu, nhắc học)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Chuỗi ngày học | `App\Support\Hoc\Chuoi` (`dongBo`, `noiLien`, `laNgayNghi`, `demLai`, `mua`) | Đọc số chuỗi luôn qua `Chuoi::dongBo($user)`; ngày nghỉ, ngày đóng băng (`user_daily_stats.streak_frozen`) không làm đứt |
| Huy hiệu | `HuyHieu` (`xet`, `danhSach`, `nhanTu`), bảng `achievements` (luật JSON `type`, `value`) | Công tắc `config('hoc.huy_hieu')`; `phpunit.xml` tắt (`HUY_HIEU=false`), test của huy hiệu tự bật |
| Thành tích | `ThanhTich::cua`, `GET thanh-tich`, `POST thanh-tich/dong-bang` | App: `screens/ThanhTich.tsx`, `lib/thanhTich.ts` |
| Nhắc học | `NhacHoc` (cài đặt, máy, câu chữ), lệnh `app:nhac-hoc`, `NhacHocHomNay`, `KenhPush`, `TatNhacEmailController`; `CaiDatHoc::nhac()` | API riêng `nhac-hoc`, không nằm trong `toi/cai-dat` |
| Web push | `App\Support\Push\Vapid` (ký JWT), `KhoaPush` (khoá tự sinh), `GuiPush` (push rỗng, chỉ host trong `config/push.php`) | Push không mang nội dung: `sw.js` hỏi `nhac-hoc/noi-dung` rồi luôn hiện thông báo |
| App | `dailyGoal` ở `store.tsx`, `NhacHocPhan` ở `CaiDat.tsx`, `lib/nhacHoc.ts` | Test: `Tuan7.test.tsx`, `lib/nhacHoc.test.ts`, `tests/js/swPush.test.ts`, `tests/e2e/tuan7.spec.ts` (tài khoản 22); push giả ở `resources/js/test/pushGia.ts` |

**Có thêm từ tuần 8 của G3** (đăng nhập Google, tải và xoá dữ liệu, điều khoản, cổng duyệt, sổ giấy phép, đo việc học)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Đăng nhập Google | `App\Support\TaiKhoan\DangNhapGoogle` (`bat`, `xuLy`), `GoogleController`, `<x-nut-google />` | OAuth viết tay bằng `Http`; tắt khi thiếu `services.google.*` hoặc đang xem thử; nhân viên không vào bằng Google. Test: `Http::fake` hai địa chỉ `oauth2.googleapis.com`, `openidconnect.googleapis.com` |
| Đồng ý điều khoản | `DongY` (`ghi`, `daDongY`, `canHoi`), `config/phap_ly.php` (`phien_ban`, `hoi`, `nhap`) | Khoá `legal` của `GET /toi` chỉ khi cần; `phpunit.xml` tắt (`PHAP_LY_HOI=false`), test tự bật. Đăng ký phải có `dong_y` |
| Trang pháp lý | `PhapLyController`, `resources/views/phap-ly/{vi,en}/*.blade.php` | Viết thẳng từng tiếng, không qua `__()` |
| Tải dữ liệu | `XuatDuLieu` (`BANG`, `viet`, `tai`), `GET toi/du-lieu` (3 lần mỗi giờ) | Đọc theo lô `lazy`; bỏ `user_id`, IP, endpoint push |
| Xoá tài khoản | `XoaTaiKhoan` (`yeuCau`, `huy`, `xoaToiHan`, `BANG_XOA`, `BANG_GIU`), lệnh `app:xoa-tai-khoan` (03:37), `HuyXoaController`, `XoaTaiKhoanDaNhan` | Trạng thái `pending_deletion`; nhật ký của người học ghi thẳng `audit_logs` (`NhatKy` chỉ ghi nhân viên) |
| Cổng duyệt | `LuotNhap::duyet($luot, $nguoi, $kiem)`, `KIEM`, `KIEM_DU`, `quyenNguon`, `canChiDuKien` | Test gọi `duyet` luôn truyền `LuotNhap::KIEM_DU`; nguồn mới (chưa có `source_id`) lấy quyền từ `meta.source.license` |
| Sổ giấy phép | `SoGiayPhep` (`demCon`, `dong`, `csv`), nút `tai_so` ở `ListNguons`; mục `nguon_chua_ro_quyen` của Kiểm tra chất lượng | |
| Đo việc học | `DoViecHoc` (`tinh`, `nho`), `TrangDoViecHoc` (`users.view`), lệnh `app:do-viec-hoc --json` | Tính bằng PHP; loại email `@lernbuch.invalid`, `@lernbuch.test`, `@example.test` |
| App | `lib/taiKhoanDuLieu.ts`, `DuLieuPhan` ở `CaiDat.tsx`, `DaiDieuKhoan` ở `HomNay.tsx`; `has_password`, `google`, `legal` trong `Toi` | Test: `Tuan8.test.tsx`, `tests/e2e/tuan8.spec.ts` (tài khoản 23, 24); hàm `dienDuLieuHoc` ở `tests/Pest.php` |

**Có thêm từ tuần 9 của G3** (học khi mất mạng đầy đủ, Sổ lỗi thay Sentry)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Sổ lỗi máy chủ | `App\Support\Loi\SoLoi` (`ghiNgoaiLe`, `ghiMayKhach`, `quenChoTest`), bảng `error_events`, `config/loi.php` (`SO_LOI`), nối ở `bootstrap/app.php` (`report`) | Không bao giờ ném; trần mỗi phút; che email; ngăn xếp không có đối số. `phpunit.xml` tắt (`SO_LOI=false`), test tự bật |
| Sổ lỗi app | `POST loi-may` (`LoiMayController`), `lib/baoLoiMay.ts` (`baoLoiMay`, `batDauBaoLoiMay`), `components/RanhGioiLoi.tsx` (trong `ShellLayout` của `App.tsx`, key theo đường dẫn, và ngoài cùng ở `main.tsx`) | Bỏ `LoiApi`, lỗi mạng, lỗi tiện ích, lúc mất mạng; 5 lỗi mỗi lần tải trang. Lỗi tải chunk: tự tải lại một lần (`sessionStorage`) |
| Trang Sổ lỗi, thư | `LoiResource` (`/admin/so-loi`, `settings.manage`: chỉ super_admin, admin không có), lệnh `app:so-loi {--thu}` (07:13), `LoiMoi` | Test dùng `nhanVien('super_admin')` |
| Bộ bài tải về | `BaiTap::taiBo`, `GET bai-tap/tai/{slug}` (tối đa 500 câu) | Cùng dạng câu như `phien` (`dungCau`) |
| Kho tải của service worker | `KHO_TAI` (`lernbuch-tai-v1`) trong `resources/sw/sw.js` và `lib/taiVe.ts` | `apiMangTruoc` thử `KHO_API` rồi `KHO_TAI`; 401 xoá cả hai |
| Chương ngữ pháp | `lib/taiVe.ts` (`taiChuong`, `cacChuongTai`, `xoaChuongTai`, `phienBoDaTai`), mục lục `lernbuch.tai.chuong`, `components/TaiChuong.tsx` ở `NguPhap.tsx`; `LamBai.tsx` (`useBanTai`) | Chỉ lượt `set` dùng bản tải |
| Ghi sau | `lib/ghiSau.ts` (`suaHoacCho`, `guiGhiSau`, `useGhiSau`), hàng `lernbuch.ghi-sau` | Trả `'cho'` khi mất mạng: giữ trạng thái vừa bấm |
| Tự tải, tải nhiều | `offline.ts` (`tuTai`, `taiNhieu`, `xoaHetTai`, `donMay`), công tắc `useTuTaiChuDe` ở `state/store.tsx` (`lernbuch.tu-tai-chu-de`, không đồng bộ tài khoản), `TaiVeMay slugs` ở cây chủ đề | |
| Cài đặt | `HocNgoaiTuyen` ở `CaiDat.tsx` | Test: `Tuan9.test.tsx`, `tests/e2e/tuan9.spec.ts` (tài khoản 25) |

**Có thêm từ tuần 1 của G5** (bộ thẻ tự tạo, thẻ tự viết)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Bộ thẻ máy chủ | `App\Support\Hoc\BoThe` (`slug`, `idTuSlug`, `lay`, `tao`, `sua`, `xoa`, `themThe`, `boThe`, `trongBo`, `danhSach`, `tenGon`), bảng `decks` (`owner_type` 'user'), `deck_cards` | Hạn mức `QuyenLoi::so($user, 'custom_decks')`; 500 thẻ một bộ, 100 mã một lần thêm |
| Thẻ tự viết | `App\Support\Hoc\TheRieng` (`luat`, `tao`, `sua`, `xoaNeuMoCoi`, `ghepMaoTu`), `cards.owner_user_id` | `front` lưu kèm mạo từ ("die Brezel"); bỏ khỏi bộ cuối thì xoá thẻ; tối đa 1.000 thẻ |
| API | `BoTheController`, 9 route `bo-cua-toi…`, `the-rieng/{id}` (`throttle:60,1,bo`) | Mã lỗi `bo_du_so`, `bo_day`, `the_rieng_du_so` |
| Học bộ | slug `bo-<id>` qua `HocController::phamVi` → `PhienHoc::tao/conLai(..., $bo)`, `goiBo` (`collection` 'deck') | Phiên chung có thẻ tự viết đến hạn, không lấy từ mới từ bộ (cả `lapPhienTrenMay`) |
| Loại thẻ tự viết khỏi | AI (3 chỗ), báo lỗi, `VietCau` (`whereNull('cards.owner_user_id')`) | `own: true` ở tóm tắt và trang thẻ |
| Xoá, tải dữ liệu | `XoaTaiKhoan::xoaBoVaTheRieng` (cũng dùng ở seeder), `XuatDuLieu` (`own_cards`) | |
| App | `lib/boThe.ts` (`slugBo`, `idBo`, `duongVe`, `apiBo`), `screens/BoThe.tsx` (`FormTaoBo`), `BoTheChiTiet.tsx`, `components/FormTheRieng.tsx`, `ThemVaoBo.tsx`, link ở Sổ tay | Test: `BoThe*.test.tsx`, `ThemVaoBo.test.tsx`, `tests/e2e/g5-tuan1.spec.ts` (tài khoản 26) |

**Có thêm từ tuần 2 của G5** (trang công khai cho tìm kiếm)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Công tắc, thẻ và bài được công khai | `App\Support\CongKhai\CongKhai` (`bat`, `luu`, `moA1`, `cacThe`, `cacTheCoNghia`, `khoaThe`, `duongThe`, `duongBai`, `the`, `bai`, `moDau`, `mucLuc`, `dem`) | Mặc định tắt (`settings` `he_thong.cong_khai`); nguồn phải `allowed`, `licensed`; `grammar_lessons.is_public` = hiện đủ bài |
| Route | `routes/cong-khai.php` nạp ở `then:` của `bootstrap/app.php`, nhóm middleware `cong-khai` (không phiên; `throttle:cong-khai` theo IP; `cache.headers` có ETag) | `robots.txt` là route (đã xoá file tĩnh); `/vi`, `/en` là trang chủ theo tiếng (`TrangChuController`, nhóm `web`) |
| View | `layouts/cong-khai.blade.php`, `cong-khai/tu`, `bai`, `ngu-phap`, `_khoi`; `<x-doi-ngon-ngu :duong>` vẽ link thay form | Chữ trong `lang/en.json` |
| Chữ ngữ pháp bản PHP | `App\Support\CongKhai\ChuNguPhap` | Khớp `lib/nguPhap.ts` qua `tests/chung/ngu-phap-chu.json`; sửa bản TS thì sinh lại bảng |
| Quản trị | `TrangCongKhai` (`/admin/trang-cong-khai`, chỉ quản trị cao nhất), ô "Hiện đủ bài" ở `NguPhapResource` | Test: `CongKhai*Test`, `ChuNguPhapTest`, `tests/e2e/g5-tuan2.spec.ts`; helper `batCongKhai()` |

**Có thêm từ tuần 3 của G5** (Nghe 1: chép chính tả, chưa có AI)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Bảng | `listening_clips` (thư viện: `owner_user_id` NULL; đường dẫn riêng: có), `listening_segments` (`sort`), `listening_progress` (khoá `user_id, segment_id`) | Quyền lợi `dictation_links` (free 3, gói khác -1); trần cứng 50 đường dẫn |
| Lời thoại | `App\Support\Nghe\LoiThoai` (`doc`, `xuat`, `moc`), `YouTube::ma` | `doc(xuat(x))` ra lại đúng câu; lỗi ở ô `transcript` |
| Bài nghe | `App\Support\Nghe\BaiNghe` (`thuVien`, `cua`, `xemDuoc`, `lay`, `layRieng`, `taoRieng`, `ghiLoiThoai`, `cacCau`, `xoa`, `ghiKetQua`, `danhSach`, `chiTiet`), `NgheController`, 6 route `nghe…` | Ghi dùng `throttle:60,1,nghe`, kết quả `120,1,nghe-kq`; lỗi `nghe_du_so` kèm `limit` |
| Quản trị | `BaiNgheResource` (trait `LuuBaiNghe`), model `ListeningClip` (xoá thì xoá câu, tiến độ, file), ổ `nghe` (`public/audio/nghe`), `config/nghe.php` (`NGHE_TONG_MB`) | Test dùng `Storage::fake('nghe')` |
| App | `lib/chepChinhTa.ts` (`cham`, `demLoi`), `lib/youtube.ts` (`mayYouTube`, `mayFile`, `duongNhung`), `lib/nghe.ts`, `components/nghe/TrinhPhat.tsx`, `screens/nghe/Nghe.tsx`, `ChepChinhTa.tsx` | Test: `Nghe*Test`, `LoiThoaiTest`, `YouTubeMaTest`, `BaiNgheQuanTriTest`, `*.test.ts(x)` cùng tên, `tests/e2e/g5-tuan3.spec.ts` (tài khoản 27, YouTube giả bằng `page.route`) |
| Dữ liệu mẫu | `NoiDungThuSeeder::baiNgheMau()` ("Im Café" file WAV im lặng, "Am Bahnhof" YouTube `aaaaaaaaaaa`); helper Pest `taoBaiNghe()`, `LOI_THOAI_MAU` | |

**Có thêm từ việc lẻ 0 của G5** (nền AI)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Model, giá theo chức năng | `CaiDatAi::model($cd, $loai)`, `CaiDatAi::gia($cd, $model)` (có `audio_in`), `LOAI_GOI_MODEL`, `docModels`/`docPrices`/`xuat…` | Chức năng AI mới: thêm loại vào `LOAI_GOI_MODEL` và `PromptAi::LOAI` hoặc `LOAI_KHAC`; luôn lấy model và giá qua hai hàm này |
| Chi phí một lượt | `HoiAi::chiPhi($tl, $gia)`; `TraLoiAi::$tokenAmThanh` (Gemini: `promptTokensDetails` AUDIO) | |
| Trần | `TranAi::tranDangCham` (`chi_phi_thang`, `phut`, `ngay`, `chi_phi_ngay`), `chiPhiThang`, `dauThangSau` | Mã `ai_het_ngan_sach` (503, `reset_at`); việc chạy nền gặp `chi_phi_thang` thì dừng, không ngủ chờ |
| Thống kê | `ThongKeAi::thangNay`, `theoThang` | |
| Bậc trả tiền, đồng ý | `ai.paid_tier`, `DongYAi::phienBan($cd)` (`2026-12-free`/`-paid`), `tier` trong khối `ai` của `GET /toi` | App gửi lại `consent_version` máy chủ đưa (`guiDongY(granted, version)`) |
| Gửi video cho Gemini | `YeuCauAi` tham số `tepUri`, `fps` | OpenAI tương thích từ chối |
| Đo chép lời thoại | `App\Support\Nghe\DoLoiThoai`, lệnh `app:do-loi-thoai`, workflow `do-loi-thoai.yml` | Test `DoLoiThoaiTest`; chỉ in số |

**Có thêm từ tuần 4 của G5** (Nghe 2: Tải subtitle, AI chép lời thoại, AI rút từ)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Tách câu phụ đề bị cắt ngang | `App\Support\Nghe\TachCau` (bản Python `tools/nghe/tach_cau.py`, mẫu `tools/nghe/tach_cau_mau.json`, mô tả `docs/tach-cau-phu-de.md`) | `LoiThoai::doc` dùng cho SRT, WebVTT, YouTube mốc riêng dòng; mốc cắt xuống phần mười giây; 600 câu một bài |
| Phụ đề có sẵn | `App\Support\Nghe\PhuDe\` (`TaiPhuDe`, `NguonSupadata`, `NguonPhuDeGia`, `ChonNguonPhuDe`), bảng `video_subtitles` | `SUB_DRIVER=fake` ở test; video "nosub…" của bộ giả không có phụ đề; quyền lợi `subtitle_fetches`; trần tháng `nghe.phu_de.luot_thang` |
| AI chép lời thoại | `ChepLoiThoai` (`xin`, `xem`, `xuLy`), lệnh `app:chep-loi-thoai` (lịch mỗi phút), lõi chung `DoLoiThoai::do` | Công tắc `ai.transcribe_enabled`, `transcribe_max_minutes`; quyền lợi `transcribe_daily`; `CHEP_NGAY=true` chỉ ở job e2e |
| AI rút từ | `RutTu` (`goiY`, `luu`, `laThe`), loại AI `extract`, migration `prompt_rut_tu` | Thẻ có `extra.origin = ai` (nhãn "AI, chưa duyệt", khoá `ai` của thẻ) tới khi người học sửa |
| API, app | 5 route `nghe/phu-de…`, `nghe/{id}/tu-vung…`; `FormThem` (`screens/nghe/Nghe.tsx`), `screens/nghe/TuVungBaiNghe.tsx` | Test: `TachCauTest`, `PhuDeSupadataTest`, `TaiPhuDeTest`, `ChepLoiThoaiTest`, `RutTuTest`, `tests/e2e/g5-tuan4.spec.ts` (tài khoản 28) |

**Có thêm từ tuần 5 của G5** (Đọc)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Bài đọc | Bảng `reading_texts`, `reading_questions`, `reading_progress`; model `ReadingText`, `ReadingQuestion`; `App\Support\Doc\BaiDoc` | Chỉ bài `published` chưa xoá; xuất bản cần nguồn `allowed` có giấy phép, tin cần link `https://`; thân ≥ 200 ký tự |
| API | `BaiDocController`: `GET doc`, `GET doc/{id}`, `PUT doc/{id}/da-doc`, `POST doc/{id}/tra-loi` | Máy chủ chấm; khách xem thử được chấm nhưng không ghi |
| Quản trị | `BaiDocResource` (slug `bai-doc`), `CauHoiRelationManager`, nút "AI soạn câu hỏi nháp" (`SoanCauHoi`, loại AI `read_q`) | Câu AI là nháp tới khi duyệt; tối đa 20 câu một bài |
| App | `lib/doc.ts`, `screens/doc/DanhSachDoc.tsx`, `screens/doc/BaiDoc.tsx`; nút sao trong `BangTraChu` (`CauBamDuoc.tsx`) | Test: `BaiDocApiTest`, `BaiDocTraLoiTest`, `BaiDocQuanTriTest`, `SoanCauHoiTest`, `tests/e2e/g5-tuan5.spec.ts` (tài khoản 29; bài mẫu ở `NoiDungThuSeeder::baiDocMau`) |

**Có thêm từ tuần 6 của G5** (Viết)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Đề viết | Bảng `writing_tasks`, model `WritingTask`, `App\Support\Viet\DeViet` (`docTieuChi`, `vietTieuChi`, `docY`, `thuVien`, `chiTiet`) | Tiêu chí và các ý nhập bằng chữ mỗi dòng một mục ở quản trị; đổi qua lại ở `DeVietResource::chuThanhMang`, `mangThanhChu` |
| AI chấm | `ChamBaiViet` (`nop`, `luot`, `baiNop`), loại AI `write`, quyền lợi `writing_daily` | Bài nộp là `writing_submissions` `kind` `exam_writing`; `result` lưu ảnh chụp tiêu chí; giữ 10 lần mỗi đề; không vào `ai_cache` |
| API, app | `BaiVietController` (4 route `viet…`), `lib/viet.ts`, `lib/soSanh.ts`, `screens/viet/` (`BaiViet` nạp `lazy`) | Nháp ở `localStorage` khoá `viet-nhap:<id>`, `donMay` xoá. Test: `DeVietTest`, `DeVietQuanTriTest`, `BaiVietApiTest`, `BaiVietNopTest`, `tests/e2e/g5-tuan6.spec.ts` (tài khoản 30) |

**Có thêm từ tuần 7 của G5** (Nói)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Đề nói | Bảng `speaking_tasks`, model `SpeakingTask`, `App\Support\Noi\DeNoi`, quản trị `DeNoiResource` | Các ý nhập như đề viết (`DeViet::docY`); 10 đến 30 giây |
| Chấm bài nói | `ChamBaiNoi` (`nop`, `nopDuPhong`, `luot`, `luotNoi`), bảng `speaking_attempts`, loại AI `speak`, quyền lợi `speaking_daily` | Azure hai lượt: `BoCham::nhanChu` (không có đầu chấm phát âm) rồi `cham` với lời chép làm câu mẫu; `azure_ms` cộng vào `HanMucPhatAm::giayThangNay`; lượt cũ quá 10 thành `old` (không xoá dòng) |
| App | `lib/noi.ts`, `screens/noi/` (`BaiNoi` nạp `lazy`, máy trạng thái ghi âm chép từ `NutPhatAm`) | Test: `NhanChuAzureTest`, `DeNoiQuanTriTest`, `BaiNoiApiTest`, `BaiNoiNopTest`, `tests/e2e/g5-tuan7.spec.ts` (tài khoản 31) |

**Có thêm từ tuần 8 của G5** (Đề luyện)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Nghe hiểu | Bảng `listening_questions`, model `ListeningQuestion`, `BaiNghe::cauHoi`, `soCauHoi`, `chamNgheHieu`, `POST nghe/{id}/tra-loi`, quản trị `CauHoiNgheRelationManager` | Chấm không lưu; chỉ bài thư viện. Chấm trắc nghiệm dùng chung `BaiDoc::chamCauHoi` |
| Đề luyện | Bảng `exam_sets`, `exam_parts`, model `ExamSet`, `ExamPart`, `App\Support\De\DeLuyen` (`noiDung`, `cacPhan`, `lay`), quản trị `DeLuyenResource` (bảng con `PhanRelationManager`) | Phần trỏ tới nội dung đã xuất bản theo kỹ năng; phần mà nội dung không còn xem được thì coi như không có |
| Làm đề | Bảng `exam_attempts`, `exam_part_results`, `LamDe` (`batDau`, `capNhat`, `chot`, `ghiNeuCo`, `luot`), `DeLuyenController` | Bốn route nộp (đọc, nghe, viết, nói) nhận `LamDe::LUAT` rồi gọi `ghiNeuCo`; chỉ lần nộp đầu của phần được tính; quá hạn 60 giây thì tự chốt. `exam_prep` đếm số đề khác nhau đã mở |
| Gợi ý kỹ năng | `App\Support\Hoc\KyNangYeu`, khoá `skill_tip` của `GET hom-nay` | 7 ngày; viết, nói chỉ khi dùng được AI |
| App | `lib/deLuyen.ts` (`useThamSoDe`, `thanDe`, `duongPhan`), `components/CauHoiTracNghiem.tsx`, `components/DaiDeLuyen.tsx`, `screens/de/`, `screens/nghe/NgheHieu.tsx` (nạp `lazy`) | Test: `NgheHieuTest`, `DeLuyenApiTest`, `LamDeTest`, `DeLuyenQuanTriTest`, `KyNangYeuTest`, `tests/e2e/g5-tuan8.spec.ts` (tài khoản 32) |

**Có thêm từ tuần 9 của G5** (Lộ trình học)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Module, mục | Bảng `path_modules`, `path_items`, model `PathModule` (xuất bản là duyệt: ghi `reviewed_at`, `reviewed_by`), `PathItem` | Mục trỏ tới nội dung đã có theo `kind` (grammar, topic, read, listen, write, speak, exam) |
| Tính bản đồ | `App\Support\LoTrinh\LoTrinh` (`banDo`, `choApi`, `module`, `homNay`, `nhanh`, `noiDung`, `tenMuc`, `loiXuatBan`) | Tiến độ không lưu riêng: đọc từ bảng tiến độ sẵn có. Không có module đã xuất bản thì `banDo` chỉ một truy vấn |
| Nhánh | `user_courses.track`, `PUT lo-trinh/nhanh`, `LoTrinh::THEO_MUC_TIEU` | Chưa chọn thì theo `goal`; nhánh đó trống thì `general` |
| Quản trị | `LoTrinhResource` (bảng con `MucRelationManager`), nút "Nhập khung đề xuất" ở `ListLoTrinhs` → `KhungDeXuat::nhap` (`database/du-lieu/khung-lo-trinh.json`) | Khung vào dưới dạng nháp, không sửa module đã có |
| App | `lib/loTrinh.ts`, `screens/loTrinh/` (`LoTrinh`, `ModuleLoTrinh`, `chung.tsx`), mục `loTrinh` trong `NAV` của `Shell` (hiện khi `toi.path`), dòng `path` ở Hôm nay | Test: `LoTrinhApiTest`, `LoTrinhTienDoTest`, `LoTrinhNhanhTest`, `LoTrinhQuanTriTest`, `tests/e2e/g5-tuan9.spec.ts` (tài khoản 33) |

**Có thêm từ cổng G5**

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Chi phí theo gói | `app:chi-phi-ai` (`--json`, `--thang`, `--don-gia`), việc `chi-phi-ai` của `cong-beta.yml` | Bảng theo hạn mức (Free, Premium × Trần, Đều, Nhẹ) và theo tháng từ `ai_requests`. Test: `ChiPhiAiTest` |
| Chi phí một lượt bằng model thật | `app:ai-thu --loai=extract,write,speak,read_q`, mẫu ở `resources/ai/mau-thu.json` (`co_loi`, `lap_lai_cua`) | Kết quả ở `ai-thu-g5/` trên `ci-results`. Gemini preview hay trả 503 lúc đông |
| Azure nhận chữ | `app:phat-am-thu --nhan-chu` | Đạt khi khớp từ 70% |
| Đo web G5 | `trangG5` trong `tools/cong-beta/lighthouse.mjs`, `DUONG_DOC_G5` trong `do_tai.mjs`, `khamPhaG5` trong `web.mjs` | Trang chi tiết không có nội dung thì bỏ qua, không tính hỏng |
| Bảng người học | `BangNguoiHocTest` đọc `information_schema` | Bảng mới có `user_id` hay `owner_user_id` phải vào danh sách xoá, giữ hay xử lý riêng của test này |
| Tự kiểm | `tools/tu-kiem/tu_kiem_g5.py` (23 mục, mốc 08/12), `tu_kiem_cong.py` dùng chung với `tu_kiem_g3.py` | Đổi tên file test trong danh sách thì sửa ở đây |

**Có thêm từ tuần 1 của G4** (Quyền lợi theo gói)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Gói của một người | `App\Support\Goi\Goi` (`cua`, `bac`, `khiKhoa`, `gop`, `goiRieng`); `QuyenLoi::cacGoi`, `moTam`, `goiMoTam` | `khiKhoa` trả null khi đã mở hết (bậc 2, công tắc bật): chỗ áp luật gọi hàm này để không tốn truy vấn. `GET toi` có `plan` |
| Luật khoá nội dung | `App\Support\Goi\KhoaNoiDung` (`BANG`, `biKhoa`, `chan`, `loc`, `chuDeKhoa`, `canCheDo`, `canOffline`) | Mở khi `access_tier` ≤ bậc, hoặc cấp nằm trong `levels`; bài nghe riêng không khoá; module A0 tính như A1; phần của đề luyện mở theo đề. Lỗi 403 `can_goi` kèm `kind`, `need` |
| Chặn ở route | middleware `goi:<kind>` (`App\Http\Middleware\KiemGoi`), gắn trong `routes/api.php` | Không thấy nội dung thì đi tiếp (controller 404). Phiên học, tải chủ đề, bài tập kiểm trong controller (`HocController`, `BaiTapController::chanBo`); `PhienHoc::tao` nhận `$goi` để bỏ từ mới của chủ đề khoá. Lượt chấm không bao giờ bị chặn |
| Quản trị | `GoiResource` (`SuaGoi`: ô `ql_<mã>`), `TrangMoDuChucNang` (`MoDuChucNang::xemTruoc`, `choTat()`), hành động "Cấp gói", "Thu hồi gói" ở `ViewNguoiHoc` (`CapGoi`), `QuyenNoiDung::oGoi`, `cotGoi`, `locGoi`, `datGoiHangLoat` ở 9 trang nội dung | Nút tắt công tắc khoá bằng `MoDuChucNang::CHO_TAT` tới cổng mở bán |
| Test | `GoiTest`, `KhoaNoiDungTest`, `KiemGoiTest`, `GoiPhienHocTest`, `GoiQuanTriTest`, `MoDuChucNangTest`, `CapGoiTest`, `GoiNoiDungQuanTriTest`; helper `capGoi($u, $ma, $ngay)`, `nguoiFree()` | Mặc định công tắc bật (seed): test cần luật Free thì gọi `nguoiFree()` |

**Có thêm từ tuần 2 của G4** (Quyền lợi trong app)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Cờ `locked` trong danh sách | `KhoaNoiDung::khoaTrong`, `choDanhSach`, `danhDau`, `danhDauMot`; tám controller danh sách, `LoTrinh::banDo`, `PhienHoc::xemTuMoi`, `conLai`, `HomNay::cua` | Chỉ mục khoá có `locked: true`; `Goi::khiKhoa` null thì không gọi gì, không đọc `access_tier` (`KiemGoiTest` kiểm) |
| Bảng so sánh gói | `Goi::bangSoSanh`, `GET goi` (`GoiController`) | `plan`, `compare.free`, `compare.premium` (null khi không có gói bậc 2 công khai), `offers` |
| Phía app | `lib/goi.ts` (`laFree`, `coCheDo`, `coOffline`, `MA_HAN_MUC`), `components/Goi.tsx` (`DauKhoa`, `CanGoi`, `MoiNangCap`, `OfflineCanGoi`), màn `screens/Goi.tsx` (`/goi?vi=`) | Thiếu `plan` là mở hết. `LoiTai` tự vẽ `CanGoi` khi 403 `can_goi`. Phần "Gói" ở Cài đặt |
| Test | `GoiDanhSachTest`, `GoiApiTest`; Vitest `components/Goi.test.tsx`, `screens/Goi.test.tsx`, `screens/GoiKhoa.test.tsx`; helper `test/goiGia.ts` (`toiFree`, `toiPremium`, `toiBeta`, `bangGoi`); trình duyệt `g4-tuan2.spec.ts` (tài khoản 34) | Trạng thái Free ở trình duyệt dùng `page.route` (công tắc là cài đặt chung của database thử) |

**Có thêm từ tuần 3 của G4** (Đơn hàng và thanh toán)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Cài đặt bán | `App\Support\ThanhToan\CaiDatThanhToan` (`billing.*`: `sales` off/testers/on, `tester_emails`, tài khoản nhận tiền; `khoa()` đọc `config('thanh-toan.sepay.*')`), trang `TrangThanhToan` | Khoá webhook là GitHub Secret `SEPAY_WEBHOOK_SECRET`, `SEPAY_WEBHOOK_SECRET_TEST`; trang chỉ báo "đã đặt" |
| Mã QR | `VietQr::noiDung`, `crc`, `svg` (bacon-qr-code có sẵn do Fortify) | Chuẩn EMVCo của NAPAS, không gọi dịch vụ ngoài |
| Đơn hàng | `DonHang` (`tao`, `choApi`, `qr`, `dangCho`, `choMua`, `hetHan`, `timMa`), `POST don`, `GET don/{id}`, `GET don/{id}/qr`, lệnh `app:don-het-han` mỗi giờ | Mã `LB` + `ymd` + 4 số; giữ 24 giờ; lỗi qua `TuChoiAi` |
| Webhook | `POST /api/webhook/sepay` → `SePay::nhan` (chữ ký, ghi `payment_events`), `xuLy` (khớp, `payments`), `KichHoat::tuDon` (mở gói cộng dồn), thư `DonDaThanhToan` | Trả đúng `{"success": true}`; ký bằng khoá Test chỉ có hiệu lực khi `sales` = `testers` |
| App | `lib/don.ts`, màn `screens/Don.tsx` (`/don/:id`, hỏi lại mỗi 5 giây tới 30 phút), nút Mua ở `screens/Goi.tsx` | `GET goi` có `can_buy`, `pending_order` |
| Test | `VietQrTest`, `CaiDatThanhToanTest`, `DonApiTest`, `DonHetHanLenhTest`, `SePayWebhookTest`, `KichHoatTest`, `DonThuTest`, `ThanhToanQuanTriTest`; helper `batBan`, `goiSePay`, `thanSePay`; Vitest `test/donGia.ts`; trình duyệt `g4-tuan3.spec.ts` (tài khoản 35, tự ký bằng `khoa-gia-cua-ci`) | Máy thử (NoiDungThuSeeder) mở bán `premium_1m` 99.000 đ |

**Có thêm từ tuần 4 của G4** (Quản trị đơn, hoàn tiền, mã giảm giá, dùng thử, nhắc gia hạn)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Luật khớp chung | `KhopDon` (`lyDo`, `ghiNhan`, `baoThu`), dùng ở `SePay::xuLy` và `KhopTay` | Khớp tay bỏ qua hạn 7 ngày, có thể nhận thiếu (`meta.underpaid`) |
| Việc tay | `KhopTay` (`khop`, `ghiTay`, `boQua`, `huyDon`), `HoanTien` (`conLai`, `ghi`) | Lỗi là `ValidationException`; hoàn hết phải thu hồi gói (`CapGoi::thuHoi`) |
| Mã giảm giá | `Coupon`, `MaGiamGia` (`tim`, `kiem`, `giam`, `ghiDung`, `ngayVao`), `POST don` nhận `coupon` | Lượt đếm khi đơn đã trả; kiểu `days` chưa dùng |
| Dùng thử | `DungThu` (`duoc`, `batDau`), `POST goi/dung-thu`, `billing.trial` | Mỗi tài khoản một lần; chỉ khi công tắc mở đủ chức năng tắt |
| Hết hạn, nhắc | `HetHan::chay`, lệnh `app:goi-het-han` mỗi giờ phút 37, cột `subscriptions.reminded_stage`, thư `GoiSapHetHan`, `GoiDaHetHan` | |
| Quản trị | nhóm "Bán hàng": `DonHangResource`, `GiaoDichResource`, `MaGiamGiaResource`, `TrangDoanhThu` (`DoanhThu::thang`, `csv`) | Xem `orders.view`; hoàn, khớp `orders.refund`; mã `plans.manage` |
| Test | `MaGiamGiaTest`, `DungThuTest`, `KhopTayTest`, `HoanTienTest`, `GoiHetHanLenhTest`, `BanHangQuanTriTest`, `MaGiamGiaQuanTriTest`, `DoanhThuTest`; helper `taoMa`, `donDaTraQuaWebhook`; trình duyệt `g4-tuan4.spec.ts` (tài khoản 36) | Máy thử có mã `THU10`, một đơn đã trả, một giao dịch chưa khớp |

**Có thêm từ cổng mở bán** (G4)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Người bán, hạn hoàn | `CaiDatThanhToan` (`seller_*`, `bct_url`, `nguoiBan()`), `config('thanh-toan.hoan_ngay')` | `sales = on` cần tên và địa chỉ người bán; hiện ở Điều khoản, bảng giá, biên nhận, thư |
| Điều khoản mua bán | `resources/views/phap-ly/{vi,en}/dieu-khoan.blade.php` (Mua gói Premium, Hoàn tiền), `quyen-rieng-tu` (SePay) | Bản `2026-12-10`; `PhapLyController` truyền `nguoiBan`, `hoanNgay` |
| Bảng giá công khai | `{tieng}/preise` (`cong-khai.gia`), `CongKhaiController::gia`, `Goi::bangCongKhai`, `lang/{vi,en}/gia.php` | Luôn 200, không theo công tắc trang công khai; chưa mở bán thì không có giá |
| Ngày tắt công tắc | `MoDuChucNang` (`datNgayTat`, `dieuKienTat`, `choTat`, `ngayTat`, `daBao`), `Goi::cua` khoá `open_access_until` | Chỉ quản trị cao nhất; đổi ngày thì xoá dấu đã báo |
| Báo trước, quà beta | `BaoMoBan` (`gui`, `tangQua`, `demNhan`, `demQua`), thư `SapMoBan`; nút ở `TrangMoDuChucNang` | App: dải `DaiBaoMoBan` ở Hôm nay (localStorage `lernbuch.baoMoBan`), câu `goi.betaToi`, `goi.dongYMua` |
| Đối soát SePay | `DoiSoat` (`chay`, `daCo`, `ghi`), lệnh `app:doi-soat-sepay` mỗi 30 phút, `SEPAY_API_TOKEN` | `off`, `report`, `auto` ở trang Thanh toán; thiếu webhook thành dòng chưa khớp lý do `thieu_webhook` |
| Sao lưu ra ngoài | workflow `sao-luu-ngoai.yml`, `tools/cong-beta/sao_luu_ngoai.sh` (`--tu-file` để test) | Chỉ chạy khi có secret `BACKUP_PASSPHRASE`; artifact `.gpg` giữ 30 ngày |
| Test | `PhapLyMuaBanTest`, `BangGiaCongKhaiTest`, `BaoMoBanTest`, `DoiSoatTest`, `ThanhToanRaSoatTest`, `HieuNangG4Test`; `test_sao_luu_ngoai.py`; trình duyệt `cong-mo-ban.spec.ts` (tài khoản 37) | Tự kiểm: `tools/tu-kiem/tu_kiem_g4.py`, `docs/tu-kiem-g4.json`, báo cáo `docs/bao-cao-g4.md` |

**Có thêm từ việc từ, nghe, đọc, nhập JSON** (`docs/viec-tu-nghe-doc.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Phím tắt nghe | `lib/phim.ts` (`usePhimCtrl`: nhả riêng Ctrl), `components/nghe/BangPhimTat.tsx`, `ChepChinhTa.tsx` (Ctrl+Enter chậm, Esc gõ lại) | `MayPhat` có `viTriMs`, `tiepTuc` |
| Màn lời thoại | `screens/nghe/LoiThoai.tsx` (route `nghe/:id/loi-thoai`, nạp lazy), `lib/nghe.ts` (`cauDangPhat`) | Space, ←/→, R lặp, S chậm; không ăn phím trong ô nhập, nút, `[role=group]` |
| Bốn loại câu hỏi đọc | cột `reading_questions.type`, `items`; `ReadingQuestion::loiDang` (`LOAI`, `TFN`, `CHO_TRONG`); `BaiDoc` (`dang`, `luaChonDang`, `chamCauHoi`); `CauHoiRelationManager` (`veCot`, `veForm`); app `CauHoiTracNghiem.tsx` | `order` gửi `{question_id, order}`, xáo theo md5 và không trùng thứ tự đúng; `gap` so không phân biệt hoa thường |
| Lời giải thích thẻ | `card_translations.note`; `NoiDung::nghiaVaGiaiThich`, `tomTat` (`explain`); `PhienHoc::dapAnNhieu` (`audio`, `explain`); `TheResource` mục "Giải thích", `EditThe::luuGiaiThich` | App: `GiaiThich.tsx`, `CauQuiz` khung mở từng đáp án; file nhập cũ `cards[].explain` |
| Nhập theo module | `app/Support/NhapModule/` (`BoNhap`, `NhapModule::chay`, sáu `BoNhap*`, `HuongDanAi`), trait `App\Filament\Concerns\CoNhapJson` (`nutNhapJson`, `nutNhapCu`) | File `lernbuch-module` v1; chỉ tạo nháp; `NhapModule::timRef` cho `ref` |
| Test | `BaiDocDangCauHoiTest`, `TheGiaiThichTest`, `NhapGiaiThichTest`, `NhapModuleTest`, `NhapModuleLoiTest`, `HuongDanAiTest`; trình duyệt `tu-nghe-doc.spec.ts` (tài khoản 38), `quan-tri.spec.ts` (Bài đọc) | Bài mẫu "Ein Tag im Park", ba thẻ chủ đề số đếm có lời giải thích (`NoiDungThuSeeder`) |

**Có thêm từ đợt 1 của giao diện L** (`docs/viec-giao-dien-l-dot-1.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Giao diện đang dùng | `App\Support\GiaoDien` (`chung`, `cuaRequest`, `luu`, `mauThanh`), trang `TrangGiaoDien` (chỉ Quản trị cao nhất), `GET /giao-dien/{cu\|l\|chung}` (cookie `giao_dien`) | Bật thì `<html data-skin="l">` ở app học, trang chủ, trang tài khoản, `/kiem-chu`; trang công khai chỉ theo `chung()` |
| Màu, phông của giao diện L | Bốn khối `[data-skin="l"…]` và khối phông, bo góc, bóng trong `design/tokens.css`; phông ở cuối `resources/css/fonts.css`; luật tiêu đề, `lb-le` ở cuối `app.css` | **Mỗi khối L khai đủ mọi màu** (khối L đứng sau `[data-theme="dark"]` nên thắng nó): thêm màu mới thì thêm vào cả bốn khối; `palette_check.py` báo "khối thiếu màu" |
| Test | `GiaoDienTest`, `design/test_palette_check.py` (bốn test `giao_dien_l`), `tests/e2e/giao-dien-l.spec.ts` (cookie xem thử, không đổi giao diện chung) | Ảnh chụp `l-*` |

**Có thêm từ đợt 2 của giao diện L** (`docs/viec-giao-dien-l-dot-2.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Khung app L | `components/ShellL.tsx` (`NAV_L`, `MUC_TAI_KHOAN`), `lib/giaoDien.ts` (`laGiaoDienL`); `Shell` chọn `ShellL` hay khung cũ | Màn nào cần khác ở giao diện L thì hỏi `laGiaoDienL()` (như ô Ngữ pháp ở `BaiTap.tsx`); test: `ShellL.test.tsx`, `BaiTapL.test.tsx` |
| Trang chủ L | `resources/views/trang-chu-l.blade.php`, `TrangChuController::view` | Ảnh nền tuỳ chọn `public/anh/trang-chu-l.jpg`; giữ dòng `Bản …` (bước deploy dò); test `TrangChuLTest` |
| Lớp `lb-*` | cuối `resources/css/app.css`: `lb-logo` (chữ logo), `lb-dau` (đầu trang nền ngà), `lb-vo` (bỏ lề vở), `lb-le` (lề đỏ) | Chỉ có tác dụng khi `<html data-skin="l">`; giao diện cũ không đổi |

**Có thêm từ đợt 3 của giao diện L** (`docs/viec-giao-dien-l-dot-3.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Bảng và model ảnh mỗi ngày | `daily_photos`, `daily_photo_words`, `daily_photo_days` (migration `2027_04_13_000001_anh_moi_ngay.php`); `App\Models\DailyPhoto`, `DailyPhotoWord`; cấu hình `config/anh_ngay.php` | Ngày là nhãn `YYYYMMDD` (INT), không theo múi giờ; lưu hay xoá ảnh, từ tự xoá nhớ đệm; helper test `taoAnhNgay` ở `tests/Pest.php` |
| File ảnh | `App\Support\AnhNgay\KhoAnhNgay` (`nhan`, `url`, `xoaFile`), ổ `anh-ngay` (`public/anh-ngay`) | Ba cỡ 1920, 960, 480 bằng GD (không phóng to); không có GD thì một file; trần `tran_mb`. Deploy giữ `shared/anh-ngay` cho mọi bản; CI cần extension `gd` |
| Lịch và hai lệnh | `App\Support\AnhNgay\AnhNgay` (`cuaNgay`, `homNay`, `ghim`, `bocLai`, `xepTruoc`, `goi`); `app:xep-anh-ngay` (lịch chạy 16:43 hằng ngày), `app:nap-anh-ngay`; workflow `nap-anh` nạp file dữ liệu lên web thật | Cùng một ảnh cho mọi người trong một ngày lịch; ngày của người học theo múi giờ của họ (`GET /api/v1/anh-hom-nay`), khách theo `mui_gio_khach`; trang chủ L đọc `AnhNgay::homNay` |
| Quản trị | `app/Filament/Resources/AnhNgays/**` (danh sách, tạo, sửa, trang `LichAnhNgay`), view `resources/views/filament/anh-ngay/*` | Bật ảnh đòi ảnh rộng từ 1600px, mô tả, ít nhất một từ (`AnhNgayResource::conThieu`, ảnh mới tải kiểm lúc lưu ở `LuuAnhNgay`); test `AnhNgayQuanTriTest` |

**Có thêm từ đợt 4 và 4b của giao diện L** (`docs/viec-giao-dien-l-dot-4.md`, `docs/viec-giao-dien-l-dot-4b.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Hôm nay L | `screens/HomNayL.tsx`; `HomNay.tsx` chọn `HomNayL` hay `HomNayCu` theo `laGiaoDienL()`; phần dùng chung ở `components/HomNayChung.tsx` (`MuoiBonNgay`, `ThemHomNay`, `DenHanTheoChuDe`, hai dải đầu trang) | Lời chào theo giờ ở múi giờ người học (`gioO`, `loiChao`); test `HomNayL.test.tsx` |
| Ảnh của ngày trong app | `components/AnhNgay.tsx` (`AnhCuaNgay`, `PhieuTu`, `NutNghe`, `NutSao`), `lib/anhNgay.ts`, màn `screens/AnhHomNay.tsx` (`/anh-hom-nay`) | Ảnh không cắt để nhãn đúng toạ độ; "Học N từ này" mở `/hoc?the=1,2` → `POST /hoc/phien` với `cards` (`PhienHoc::taoTuThe`, tối đa 3); fixture `resources/js/test/anhNgayGia.ts` |
| Tiến độ, chế độ gần nhất | `/thanh-tich` ở L thêm `components/TienDoHoc.tsx` và đổi tên thành Tiến độ; `lib/cheDoGanNhat.ts` (`localStorage` `lernbuch.cheDoGanNhat`, `Hoc.tsx` ghi khi lập phiên thường) | Ở L, ô Từ mới mỗi lượt học ở Cài đặt có thêm dòng giải thích |
| Phiên học L | `screens/hoc/KhungTheL.tsx` (khung thẻ phẳng), `screens/hoc/CardL.tsx` (Flashcard); `Hoc.tsx` chọn `CardL`/`CardCu`, `PhienLuyen.tsx` chọn `KhungTheL`/`KhungTheCu`; `CardProps`, `useTieuDiemThe` ở `hoc/chung.tsx`; `DangTungDong`, `cacDangDongTu` ở `components/Article.tsx` | Chỉ đổi phần vẽ: phím, tên đọc ra, logic chấm giữ nguyên; test `CardL.test.tsx`, `PhienLuyenL.test.tsx` |

**Có thêm từ đợt 5a của giao diện L** (`docs/viec-giao-dien-l-dot-5a.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Đầu trang Thẻ từ, cây Chủ đề ở L | `screens/TheTu.tsx` (các khối của `<header>` là biến, L xếp lại thứ tự, `data-dau-the-l`), `components/CayChuDe.tsx` (nút tải cả mục sau danh sách) | Test `TheTuL.test.tsx`, `CayChuDeL.test.tsx` |
| Mục lục trang dài | Đã xoá ở đợt 27h: Cài đặt chia sáu nhóm ở `screens/caiDat/*`, các khối nhắc tới ở trên dưới tên `CaiDat.tsx` nay nằm trong đó | Test `screens/caiDat/CaiDat.test.tsx` |

**Có thêm từ đợt 5b của giao diện L** (`docs/viec-giao-dien-l-dot-5b.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Ô chọn, nút sao bo tròn ở L | `components/Choice.tsx`, `LOP_CHIP` (`screens/luyenTap/chung.tsx`), nút sao ở `TraTu.tsx`, `SoTay.tsx`, `CauBamDuoc.tsx` | Test `ChoiceL.test.tsx` |
| Đổi chế độ, học theo chế độ gần nhất, viết thẻ sau nút | `components/DoiCheDo.tsx`, `duongHocChuDe` (`lib/cheDoGanNhat.ts`), dùng ở `HocChuDe` (`screens/ChuDe.tsx`, cả trang Bộ thẻ); `VietTheMoi` trong `BoTheChiTiet.tsx` | Test `DoiCheDo.test.tsx`, `BoTheChiTietL.test.tsx` |

**Có thêm từ đợt 5c của giao diện L** (`docs/viec-giao-dien-l-dot-5c.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Sáu chặng leo núi và ảnh | `lib/chang.ts` (`CHANG`, `tenChang`, `anhChang`, `mocKe`, `useDemLen`); `stageName` và `LevelIcon` đổi theo giao diện; ảnh ở `public/img/chang/<mức>-800.jpg`, `-1600.jpg` | Đổi ảnh: sửa `design/anh-chang.json`, đẩy nhánh `work/**`, workflow `tai-anh-chang` tải và commit ảnh (máy của Claude không tải được Unsplash) |
| API trang Tiến độ | `GET /api/v1/tien-do` (`moved_up_today`), `GET /api/v1/tien-do/chang/{0..5}` (`TienDoController`, `App\Support\Hoc\TienDoChang`); `POST /hoc/phien` nhận tới 12 `cards` | Test `TienDoChangTest` |
| Màn Tiến độ L | `components/DuongLenNui.tsx`, `PhieuChang.tsx`, `TienDoHoc.tsx`; `MuoiBonNgay` ở L vẽ cột (`[data-cot]`, lớp `lb-moc`) | Test `DuongLenNui.test.tsx`, `MuoiBonNgayL.test.tsx`, `LevelIconL.test.tsx`, `lib/chang.test.ts` |

**Có thêm từ đợt 5d của giao diện L** (`docs/viec-giao-dien-l-dot-5d.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Lọc bằng ô bấm, dòng thư viện | `components/ThuVienL.tsx` (`LocChip`, `DongThuVien`); dùng ở `DanhSachDoc`, `DanhSachViet`, `DanhSachNoi`, `DanhSachDe`, `nghe/Nghe.tsx` | Cả dòng là link, tên đọc ra là toàn bộ chữ trong dòng (test tìm bằng `/^Tên/`); kết quả ở `[data-ket-qua="dat\|chua"]`; test `components/ThuVienL.test.tsx`, `screens/ThuVienL.test.tsx` |
| Nội dung sau nút, Luyện tập hai nhóm | `components/SauNut.tsx` (form thêm đường dẫn ở Nghe); `BaiTap.tsx` ở L vẽ hai `h2` "Kỹ năng", "Ngữ pháp và bài tập" trong `nav` "Cách luyện" | `SauNut` giữ nội dung đã gõ khi đóng; giao diện cũ hiện luôn; test `BaiTapL.test.tsx` |

**Có thêm từ đợt 5e của giao diện L** (`docs/viec-giao-dien-l-dot-5e.md`)

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Dòng có thanh tiến độ, tên khác tiếng | `DongThuVien` thêm `ngon` (lang của tên), `thanh` (0–100, `aria-hidden`, `[data-thanh]`); dùng ở `LoTrinh.tsx`, `ModuleLoTrinh.tsx`, "Đơn của tôi" ở `Goi.tsx` | Lộ trình ở L chọn nhánh bằng ô bấm (chỉ nhánh có module và nhánh đang dùng), nút "Học tiếp"; test `loTrinh/LoTrinhL.test.tsx`, `GoiL.test.tsx` |
| Bảng gói trên điện thoại, mũi tên khối gập | `BangSoSanhL` trong `Goi.tsx` (`role="table"` bằng lưới, không có `<table>`); lớp `lb-gap` trên `summary` (CSS ở `app.css`, chỉ `[data-skin="l"]`) | Thêm khối gập mới thì gắn `lb-gap` và sửa số đếm ở `tests/js/khoiGap.test.ts` |

**Có thêm từ đợt 5f của giao diện L** (`docs/viec-giao-dien-l-dot-5f.md`): `components/BangDiemL.tsx` là bảng điểm theo tiêu chí bằng lưới (`role="table"`; điện thoại: tên và điểm một dòng, nhận xét dưới), dùng ở kết quả Viết và Nói khi `laGiaoDienL()`; `NUT_AI` có `gap-2` ở cả hai giao diện; test `BangDiemL.test.tsx`, `viet/BaiVietL.test.tsx`, `noi/BaiNoiL.test.tsx`, `ai/VeLaiL.test.tsx`.

**Có thêm từ đợt 6 của giao diện L** (`docs/viec-giao-dien-l-dot-6.md`): lệnh `app:giao-dien {l|cu}` (`--thu` chỉ in; ghi tên quản trị cao nhất có `id` nhỏ nhất, có nhật ký) và workflow `giao-dien.yml` (chọn `l`/`cu`, `chay-thu`/`ghi`; ghi xong kiểm `/`, `/vi/preise`, `/dieu-khoan` có `data-skin="l"`). Web thật chạy giao diện L từ 16/12; database của CI không có dòng `he_thong.giao_dien` nên test mặc định vẫn ở giao diện cũ (test L tự đặt cookie hay `data-skin`). Job web của CI có trần 40 phút.

**Có thêm từ đợt 5g của giao diện L** (`docs/viec-giao-dien-l-dot-5g.md`): thư mới luôn tạo bằng `App\Support\Thu::moi()` (không viết `new MailMessage`; `ThuGiaoDienTest.php` canh), giao diện chung là L thì thư dùng theme `lernbuch-l` ở `resources/views/vendor/mail/html/themes/lernbuch-l.css`. `/manifest.webmanifest` là route (`ManifestController`, mẫu `resources/sw/manifest.webmanifest`), `theme_color` và `background_color` theo giao diện chung (`GiaoDien::mauThanh`, `mauNen`); không đặt lại file manifest vào `public/`.

**Có thêm từ đợt 7 của giao diện L** (`docs/viec-giao-dien-l-dot-7.md`): trang lỗi ở `resources/views/errors/` (mỗi mã Laravel có sẵn view một file gọi `errors.khung`; thêm mã mới thì thêm nhánh trong `khung.blade.php`, chữ vào `lang/en.json`; `TrangLoiTest.php`). Đổi icon thì sửa `design/icons.py` rồi chạy `python3 design/icons.py` (sinh cả `public/favicon.ico`). Icon và trang chờ mạng của service worker là file tĩnh, không theo công tắc.

**Có thêm từ việc 3b (100 ảnh mỗi ngày)**: thêm ảnh thì sửa `tools/anh-ngay/chu-de.json` rồi đẩy nhánh `work/**`; workflow `tim-anh` tìm ảnh CC0 hoặc phạm vi công cộng trên Wikimedia Commons và ghi tờ ảnh nhỏ có lưới 10% vào `ci-results:anh-ngay-tim/` để chọn ảnh và đặt toạ độ nhãn. Thêm mục vào `database/data/anh-ngay.json` (url ảnh cỡ 1920px của Wikimedia, `source_note` ghi trang và giấy phép), lên `main`, rồi chạy workflow `nap-anh` (`ghi`). Lệnh nạp gửi tên trình gửi `NapAnhNgay::TEN_TRINH_GUI` vì Wikimedia từ chối yêu cầu không tên.

**Có thêm từ đợt 15 của giao diện L** (`docs/viec-giao-dien-l-dot-15.md`): trang chủ có CSS và script riêng, `resources/css/trang-chu.css` (lớp `lb-tc-…`) nạp qua `resources/js/trang-chu.ts` (điểm vào Vite thứ năm), không nằm trong gói app học. `TrangChu::soLieu()` trả thêm `nghe`, `doc`, `viet`, `noi`, `chuong`, `capCao`, `caps`, `chuongDau`; `TrangChu::bia($ten)` đọc `public/anh/bia/bia.json`. Trên trang: `data-hien` hiện dần khi cuộn tới (script gỡ thuộc tính sau khi hiện), `data-dem` đếm số lên, `html[data-cuon]` khi đã cuộn, lớp `js` trên `html` khi script chạy; không có script thì trang vẫn đủ. e2e trang chủ chạy với `page.emulateMedia({ reducedMotion: 'reduce' })` để nội dung hiện sẵn khi chụp và chạy axe.

**Có thêm từ đợt 12 của giao diện L** (`docs/viec-giao-dien-l-dot-12.md`): lúc xong việc dùng `MungXong` (ảnh, giấy rơi trong khung, dấu tích vẽ nét, h1 nhận focus, nút Đóng), `OSoLieu` (ô số đếm lên, chữ `sr-only` cho trình đọc), `TheTienDoXong`, `TuanHoc` (`components/MungXong.tsx`); số đếm lên bằng `useDemLen` (`lib/demLen.ts`); lớp hiệu ứng `lb-bat`, `lb-ve`, `lb-len`, `lb-day`, `lb-roi`, `lb-anh` (`app.css`), giảm chuyển động thì chỉ mờ dần, không giấy. Màn tổng kết phiên học không có `Header`; danh sách lên chặng nằm trong khối gập `[data-len-chang]`. `ChayBai` có prop `nhung={{ onXong }}` để nhúng vào trình học (không thanh trên, không màn tổng kết). Ảnh bìa có `mau` (màu trung bình, `tools/anh-ngay/mau_bia.py`, chép vào `CAC_BIA`), làm nền khung qua `nenBia`; ảnh mờ dần khi tải xong; `OAnh` có `uuTien`. `biaTheoChuDe(slug)`, `biaChuong(ma)` ở `lib/bia.ts`. `ThanhTienDoNho` dùng chung ở `components/ThanhTienDoNho.tsx`; `DongThuVien` có `ma`, `sau`. e2e: giảm chuyển động bằng `page.emulateMedia`, không qua cài đặt (đồng bộ lên tài khoản dùng chung).

**Có thêm từ đợt 11 của giao diện L** (`docs/viec-giao-dien-l-dot-11.md`): xu ẩn khỏi giao diện bằng `HIEN_XU` (`lib/xu.ts`; máy chủ vẫn tính xu; test nhánh bật dùng `vi.mock`). Ảnh bìa CC0 ở `public/anh/bia/<ten>-600.jpg`, `-1200.jpg`, danh sách ở `lib/bia.ts` (khớp `bia.json`, có test); `biaChuDeVua(slug)` lấy `kNN` từ slug `lw-kNN-…`. Đổi ảnh: sửa `tools/anh-ngay/bia-chon.json`, đẩy nhánh (workflow `tai-bia`), chép từ `ci-results:anh-bia/`. Ô ảnh và đầu trang con: `OAnh`, `BannerTrang` (`components/OAnh.tsx`); tab cấp gạch chân `LOP_TAB`, `LOP_HANG_TAB`, `LocChip dang="tab"`; không còn viên tròn (`LOP_CHIP`, `Choice` bo `rounded-md`). `/bai-tap` là lưới ô ảnh và Luyện nhanh, danh sách bộ bài ở `/bai-tap/bo`. Trang Chủ đề là lưới ô ảnh của chủ đề vừa, `?muc=<slug>` mở màn của mục (banner, chủ đề nhỏ, thanh tiến độ nhỏ); không còn `VongTienDo`. `DongThuVien` chỉ còn tên và kết quả (dòng phụ thành `title`).

**Có thêm từ đợt 19 của giao diện L** (`docs/viec-giao-dien-l-dot-19.md`): mục menu "Luyện tập" thành "Kỹ năng" (vẫn khoá `khung.luyenTap`, đường `/bai-tap`). Màn đầu ở hàm `BaiTap` của `BaiTap.tsx`, ô ảnh `OKyNang`, `OThiThu` ở `screens/luyenTap/OKyNang.tsx`; nhãn "Nên luyện" lấy `skill_tip` của `GET hom-nay`. Tên truy cập của ô là chữ Đức rồi tên theo ngôn ngữ giao diện ("Hören Nghe"). `tools/xem-thu/chup.mjs k` chỉ chụp các cảnh có tên bắt đầu bằng `k`; `ai: true` mở app với tài khoản dùng được AI.

**Có thêm từ đợt 20, đề thi thử tự soạn** (`docs/viec-de-thi-a1.md`): file đề ở `database/data/de-thi/`, `App\Support\De\DeThi` (`kiem`, `chay`, `boKhoiThuVien`), lệnh `app:nhap-de-thi`, workflow `nhap-de-thi`. `CauHoiTungCau` có `thi`: đang làm đề thì không chấm từng câu; test dùng `lamCauThi` (`resources/js/test/tungCau.ts`). (Đợt 26 đã gỡ `thi` và `lamCauThi`: đề làm trong trình thi.)

**Có thêm từ đợt 21, màn làm đề** (`docs/viec-de-thi-dot-21.md`): tự chấm Viết tự do và Nói trong đề (`LamDe::tuCham`, `POST de-luyen/luot/{luot}/phan/{phan}/tu-cham`, `components/de/TuChamPhan.tsx`; `detail.self = 1`; không lưu bài, không gọi AI; công thức `diemTuCham` có ở cả PHP lẫn `lib/deLuyen.ts`, sửa thì sửa cả hai). `components/DaiDeLuyen.tsx` tự tải lượt: phần i/n, đồng hồ (`components/de/DongHoDe.tsx`), nút "Phần tiếp"; màn phần nào cũng chỉ cần truyền `d`, `ghi`. Ngưỡng theo nhóm kỹ năng: `thang.nhom` trong file đề → `scoring.groups` → `QuyDoiDiem::nhom`. Danh sách đề: mã `dt-<họ>-NN[-l|h|s|p]` thì `LamDe::danhSach` trả `mock, family, series, no, module`. Tài khoản thử 48 (không AI). (Đợt 26 đã gỡ `TuChamPhan`, `DaiDeLuyen`, `DongHoDe` khỏi app; route `tu-cham` của máy chủ còn giữ; công thức `diemTuCham` vẫn dùng ở bước tự chấm của trình thi.)

**Có thêm từ đợt 22, đề B1** (`docs/viec-de-thi-dot-22.md`): mỗi mô-đun một file `goethe-b1-0N-{l,h,s,p}.json`, dựng từ `tools/de-thi/noi-dung/b1/dN.py` bằng `tools/de-thi/mau/tao_b1.py` (sửa nội dung ở `noi-dung` rồi dựng lại, không sửa JSON). Đề nói dài trong file đề: `kieu: long`, `giay_min`, `giay_max`, `so_tu`, `bang` (mã bảng tiêu chí `skill = speak`; thiếu bảng thì chỉ tự chấm).

**Có thêm từ đợt 10 của giao diện L** (`docs/viec-giao-dien-l-dot-10.md`): không còn trang Cấp độ (`/cap-do` chuyển về `/chu-de`) và dải ba tab "Xem nội dung theo". Trang Chủ đề, Giao tiếp chỉ hiện một nhóm, chọn bằng dãy ô, nhóm nằm trên đường dẫn `?nhom=<slug>`; mỗi chủ đề có vòng tiến độ (`components/VongTienDo.tsx`) từ `learned_count` của `GET /chu-de` (số thẻ đã học của người đang xem, ở chủ đề và nhóm). Tên chủ đề tách bằng `tachTen(name, dau)` (`lib/noiDung.ts`): chủ đề vừa ở ` · `, chủ đề nhỏ ở ` — `. Trang một chủ đề: bộ lọc (cấp, tiến độ, loại từ, tìm, che cột) nằm trong khối sau nút "Lọc" (tự mở khi đường dẫn có bộ lọc; phím `/` mở khối rồi vào ô tìm); `TaiVeMay` có prop `gon`. Nhãn của ảnh mỗi ngày: lớp hiển thị (`hidden md:inline-flex`…) truyền từ nơi gọi, không để `inline-flex` ở lớp gốc (trong CSS build `.hidden` đứng trước `.inline-flex`).

**Có thêm từ đợt 9 của giao diện L** (`docs/viec-giao-dien-l-dot-9.md`): **chỉ còn một giao diện (L)**. Không còn công tắc, cookie xem thử, trang quản trị "Giao diện website", lệnh và workflow `giao-dien`; các đoạn "Có thêm từ đợt …" ở trên nói về công tắc, xem thử, `GiaoDien::luu` là chuyện cũ. Màu, phông, bo góc trong `design/tokens.css` là của L (không còn khối `[data-skin="l"]`). Thẻ `<html>` vẫn có `data-skin="l"` cho tới khi gỡ xong nhánh `laGiaoDienL()` trong code app.

**Có thêm từ đợt 27 của giao diện L** (`docs/viec-giao-dien-l-dot-27.md`, ghi chú từng bước ở mục 15). Các dòng ở trên nhắc tới `CardCu`, `KhungTheCu`, `VietTheMoi`, `LocChip`, `MucLucTrang`, `DuongDi`, cành theo mùa nói về thứ đã bỏ. Làm màn mới thì lấy các thành phần này, không viết lại:

| Cần gì | Ở đâu | Ghi chú |
| --- | --- | --- |
| Phiếu, menu ẩn | `components/Phieu.tsx` (`Phieu`, `useDongPhieu`), dòng trong phiếu `DongPhieu.tsx` | Điện thoại trượt từ dưới lên, kéo xuống để đóng; máy tính là hộp giữa màn. Truyền `nut` để đóng thì tiêu điểm về nút đã mở |
| Trình độ | `lib/capXem.ts`, `components/thuVien/ChonCapXem.tsx`, `PhieuTrinhDo.tsx`; máy chủ trả `meta.current` | Không bày dãy A1 … C2; mặc định theo lộ trình, đổi trong phiếu, ghi ở `?cap=` |
| Trang danh sách | `components/thuVien/*` (`TrangThuVien`, `KhoiTiep`, `DauThuVien`, `OTim`); mỗi lúc một chương: `components/chuDe/XemChuong.tsx` | Lề chung `KHUNG_THU_VIEN`, hai cột từ `min-[56rem]` |
| Một dòng trong danh sách | bài: `components/chuDe/DongMuc.tsx`; từ trong chủ đề: `OTu.tsx`; từ ở Tra từ, Sổ tay, Bộ thẻ: `components/theTu/DongThe.tsx` | Bấm cả dòng (`PHU_O`), nút cuối dòng phải có `z-[1]`; mức thuộc là `VachThuoc` |
| Hàng ô lọc, số trang, khung chờ | `components/{DayLoc,PhanTrang,KhungXuong}.tsx` | Một hàng vuốt ngang, tự cuộn tới ô đang chọn |
| Nút chính | `LOP_NUT_CHINH` (`screens/luyenTap/chung.tsx`), `NUT_AI`, `NUT_AI_CANH` (`components/ai/KetQuaAi.tsx`) | Mỗi màn một nút màu mơ; nút AI trong màn đã có nút chính thì `NUT_AI_CANH` |
| Về đúng chỗ đã mở | `lib/duongVe.ts`, `components/{NutVe,LinkThe}.tsx` | Link từ trình học mang `?ve=`, giữa các màn khác mang trong `state.tu` |
| Bài ngữ pháp có màu | `lib/{mauNguPhap,soanMd}.ts`, `components/nguPhap/*`, `VanBanMd.tsx` | Màu suy ra từ cấu trúc bảng và nhãn, không cần sửa nội dung |
| Tốc độ nghe | `lib/tocDo.ts`, `components/nghe/ChonTocDo.tsx`, `NgheFile.tsx` | Một mốc chung cho mọi màn nghe, nhớ trên máy |
| Chuyển động và rung | cuối `app.css` (`lb-doi`, `lb-nay`, `lb-hang`, `lb-yen`, `lb-phieu`…), `lib/{rung,huongMan}.ts` | Trạng thái nhấn có sẵn cho mọi nút; thứ không muốn lún thì `lb-yen` |
| Cài đặt | `screens/caiDat/*` (`nhom.ts` là sáu nhóm), `components/{DayChon,CongTac}.tsx` | `/cai-dat/:nhom`; máy tính hai cột |
| Xem thử không cần máy chủ | `tools/xem-thu/` (`chup.mjs` là các cảnh, `du-lieu.ts` là dữ liệu giả) | Chụp mọi màn ở sáu cỡ, báo lỗi axe và tràn ngang; dựng lại một lỗi của CI trong vài giây |

**Có thêm từ Đức–Anh đợt 1** (`docs/viec-de-en-dot-1.md`): bài ngữ pháp và bộ bài tập có `base_lang` `vi` hoặc `en` (`BaiTap::TIENG_GOC`); cùng slug hai tiếng thì `BaiTap::uuTienTieng` (tiếng giao diện → `en` → còn lại) và `BaiTap::idTheoSlug` chọn một bản; bộ và bài `en` không qua kho bản dịch. Nghĩa chính theo tiếng giao diện: `NoiDung::nghiaChinh` (giao diện → `en` → `vi`); form thẻ cần nghĩa Việt hoặc Anh. `cards.extra` có `ipa`, `collocations` (tối đa 6), `patterns` (chỉ đọc ở quản trị); `NoiDung::tomTat` trả `ipa`. Lệnh `app:nhap-lernweb tu-vung <thư mục> [--ghi] [--ban-nhap] [--nguon-ma=]` (`app/Support/NhapLernweb/`; mã 0/1/2/3; chạy thử mặc định), workflow `nhap-lernweb`; thẻ khoá `lw-v-…`, `lw-x-…`, chủ đề `lw-…` (bộ nhập cũ không lưu trữ chúng); nguồn mặc định `lernweb-kurs`, `wiktionary-de` tạo khi ghi (`NguonMacDinh`), chỉ tạo khi file sạch. Trang `/{tieng}/quellen` (`cong-khai.nguon`) liệt kê nguồn có lời ghi công, luôn 200. App: `components/MoRongThe.tsx` (IPA `/…/` `lang="de-fonipa"`, ghi công Wiktionary dẫn `/{tieng}/quellen`, khối cụm từ, mẫu giới từ); nghĩa chính `nghiaChinh`, Flashcard `cacNghiaHien` (`lib/luyen.ts`); `TheTomTat.ipa`. Dữ liệu thô ở nhánh `work/raw-lernweb` (`raw_v7.tar.gz`), workflow tự chép. Test: `NoiDungTiengAnhTest`, `TheNghiaAnhTest`, `NhapLernwebTuVungTest` (mẫu `tests/fixtures/lernweb/raw_v7`), `TrangNguonTest`, `PhienHocNghiaAnhTest`, ca IPA trong `TheMoRongTest`, `components/MoRongThe.test.tsx`.

**Có thêm từ Đức–Anh đợt 2** (`docs/viec-de-en-dot-2.md`): bảng `course_chapters`, `course_sections`, `course_blocks` (migration `2027_04_20_000001_khoa_hoc_chuong.php`, model `CourseChapter`, `CourseSection`, `CourseBlock`), `exercise_sets.context` và `script` (markdown). Gói `khoa-hoc` của `app:nhap-lernweb` (`app/Support/NhapLernweb/GoiKhoaHoc.php`; hàm thuần `ChuyenBaiTap`, `ChuyenVanBan`): dòng `courses` `deutsch-a1-c2`, chương ngữ pháp mã `A1-K01` (`no = 0`, app hiện tên không số), bài `lw-k01a-grammatik` gồm khối `h2` + `md`, bộ `lw-k01-s01-b04` `section = course`, câu `lw:<item_id>`; ghi bằng `ghiBang` (upsert theo khoá, đếm tạo, sửa, giữ). Dạng câu mới `open` (viết, nói; `extra.mode`, `extra.example`): máy chủ không chấm, không xu, không tính vào `total`. `extra.self`: không khớp mẫu thì người học tự bấm, gửi `items.*.self`; đúng nhưng không xu. API câu thêm `self`, `ctx`, `mode`, `example`, `grp`, `set.context`, `set.script` (nhớ: `COT_CAU` và cột riêng của `cauSai`). Bộ `course` (`BaiTap::PHAN_KHOA_HOC`) không hiện ở thư viện, không vào Luyện nhanh; vào qua trang bài ngữ pháp. App: `lib/md.ts` + `components/VanBanMd.tsx` vẽ markdown nhỏ (không HTML), khối `md` của bài ngữ pháp; trang công khai vẽ `md` bằng `Str::markdown` thoát HTML. Màn làm bài: `CauChay.tuCham`, `mo`, `loiDan` (chỉ câu có `grp`), `ctx`, `ngCanhBo`, `loiThoai`; bộ có câu mở hay tự chấm không làm kiểu phiếu. Quản trị: Chương khoá học (`/admin/chuong-khoa-hoc`). Test: `BaiTapCauMoTest`, `NhapLernwebKhoaHocTest` (mẫu `tests/fixtures/lernweb/raw_v7/chapters/K01.json`, `pathways.json`), `QuanTriKhoaHocTest`, `tests/Unit/ChuyenBaiTapLernwebTest`, `lib/md.test.ts`, `components/VanBanMd.test.tsx`, `screens/luyenTap/CauMo.test.tsx`.

**Có thêm từ Đức–Anh đợt 3** (`docs/viec-de-en-dot-3.md`): bảng `user_block_progress` (khối khoá học đã xong; có trong xoá tài khoản, file tải dữ liệu). `app/Support/KhoaHocChuong.php` (chương xuất bản, khoá theo gói viết riêng trong `khoa`: không thêm `chapter` vào `KhoaNoiDung::BANG`; `hocTiep`, `xongTheoBo`), `KhoaHocController` (`/api/v1/khoa-hoc`, `/khoa-hoc/K01`, `/khoa-hoc/K01/S01`, `PUT …/xong`; mã cuối trên đường dẫn, máy chủ ghép `K01.S01`). Nộp một lượt làm bộ thì khối dùng bộ đó thành xong (`BaiTap::ghiKetQua`). Phiên làm theo thứ tự nhận `tu` (bỏ qua câu đầu, bộ hơn 60 câu). `hom-nay` có `course.next` khi có chương; `lo-trinh` có `meta.chapters`. App: `screens/khoaHoc/{KhoaHoc,ChuongKhoaHoc,PhanKhoaHoc}.tsx`, `lib/khoaHoc.ts`; lối vào ở `HomNayL.tsx` (cạnh "Xem tiến độ"), `ThemHomNay` (trang Thành tích), `LoTrinh.tsx`. CI nhập mẫu `tests/fixtures/lernweb` bằng gói `khoa-hoc` trước Playwright (`.github/scripts/web-checks.sh`); tài khoản thử 39 (`tests/e2e/khoa-hoc.spec.ts`). Test: `KhoaHocApiTest`, `screens/khoaHoc/KhoaHoc.test.tsx`.

**Có thêm từ Đức–Anh đợt 4** (`docs/viec-de-en-dot-4.md`): `reading_texts.code`, `objective`, `minutes`, `glossary` (JSON `[{de, en, def?, focus?}]`); `reading_questions.code`, `extra` (JSON), `evidence` tới 700 ký tự (migration `2027_05_04_000001_doc_lernweb.php`). Dạng câu mới `match` (`extra.pairs`, trả lời `{question_id, pairs}`) và `open` (`extra.sample_de`, `sample_en`, `criteria`; không chấm, không gửi, không tính `total`; `BaiDoc::cauDong` bỏ chúng); `kind = vocab` cho câu trắc nghiệm từ (`extra.opt_lang`). Kết quả chấm thêm `note`, `evidences`, `pairs`. `ReadingQuestion::LOAI_TAY`, `DANG_TAY`: loại tạo được bằng tay (quản trị, file JSON); `ORDER_NHIEU = 8`, `GAP_KHAC_TOI_DA = 5`; `BaiDoc::TRA_LOI_TOI_DA = 40` (chỉ bài đọc). `chuanGap` chuẩn NFC, bỏ ngoặc kép và dấu kết câu. Gói `doc` của `app:nhap-lernweb` (`GoiDoc`, lớp thuần `ChuyenBaiDoc`; trait `GhiBang` dùng chung với `GoiKhoaHoc`); dữ liệu Đọc tải lên `~/lernbuch/shared/lernweb/lesen/` bằng `scp`, không qua nhánh công khai. App: `CauHoiTracNghiem` có câu ghép (`select`), tiêu đề nhóm từ vựng, "Còn n câu", "Xem trong bài" (prop `khiXemDanChung`); `CauBamDuoc` có prop `sang`; `screens/doc/CauHoiMo.tsx`; đoạn `## ` của bài thành `h2`. CI nhập mẫu `tests/fixtures/lernweb/lesen` trước Playwright; tài khoản thử 40 (`tests/e2e/doc-lernweb.spec.ts`). Test: `BaiDocLernwebTest`, `NhapLernwebDocTest`, `tests/Unit/ChuyenBaiDocLernwebTest`, `screens/doc/BaiDocLernweb.test.tsx`.

**Có thêm từ Đức–Anh đợt 5** (`docs/viec-de-en-dot-5.md`): bảng `rubrics` (khung, giữ khi xoá nội dung); `writing_tasks.code`, `kind` (`free`, `form`, `rewrite`), `items`, `max_words`, `rubric_id`; `writing_submissions.score_exact` DECIMAL(5,1) (migration `2027_05_11_000001_viet_lernweb.php`). `BangTieuChi`: AI chỉ chọn bậc cho từng tiêu chí, máy chủ đổi ra mức, điểm, nhân hệ số, áp luật 0 điểm (`fulfillment` bậc 0 là lạc đề) và `min_words`; `per_point` tách theo ý. `ChamBieuMau`: chấm ô biểu mẫu theo khoá (chuẩn ngày, giờ, số điện thoại… theo nhãn ô) và câu viết lại (từ bắt buộc, ô tự kiểm); hai kiểu này không gọi AI, không tính lượt. `ChamBaiViet::nop` chia theo `kind`; API nhận `text`, `fields` hoặc `items`. Gói `viet` của `app:nhap-lernweb` (`GoiViet`, lớp thuần `ChuyenDeViet`): bảng tiêu chí, đề, bộ dịch Anh → Đức (`lw-tr-*`, `needs_base_lang = en`); dữ liệu tải lên `~/lernbuch/shared/lernweb/schreiben/` bằng `scp`. App: `screens/viet/{BieuMau,VietLai,ChungDeLe}.tsx`, mức và điểm lẻ ở bảng điểm, `chuSoTu`; `BAI_TOI_DA = 4000`. Quản trị đề viết có cột, bộ lọc Kiểu, ô bảng tiêu chí của kỳ thi, số từ tối đa. CI nhập mẫu `tests/fixtures/lernweb/schreiben`; tài khoản thử 41 (`tests/e2e/viet-lernweb.spec.ts`). Test: `BaiVietLernwebTest`, `NhapLernwebVietTest`, `tests/Unit/{BangTieuChi,ChamBieuMau,ChuyenDeVietLernweb}Test`, `screens/viet/BaiVietLernweb.test.tsx`.

**Có thêm từ Đức–Anh đợt 6** (`docs/viec-de-en-dot-6.md`): bảng `speaking_sentences` (câu đọc theo, nhóm `group_key`, `audio_path` để trống), `speaking_sets`, `speaking_parts` (đề và bài mẫu là dãy khối `{k, l, …}`: `text`, `list`, `qa`, `dialogue`, `group`), `user_speaking_progress` (`kind` `sentence`, `part`); `speaking_tasks` thêm `code`, `kind` (`short`, `long`), `min_seconds`, `long_seconds`, `min_words`, `sample`, `rubric_id`, `set_id`; `pronunciation_attempts.sentence_id`; `rubrics` có dòng `skill = speak` (tiêu chí `[{code, name, max, desc}]`) (migration `2027_05_18_000001_noi_lernweb.php`). Câu đọc theo chấm qua `POST /ai/phat-am` (và `/du-phong`) với `sentence_id`: đạt khi khớp × 2 > tổng (`DiemDocTheo`); trình duyệt so bằng `SoChu::soThuTu` (dãy con chung dài nhất), thẻ giữ `SoChu::so`. Bài nói dài: `POST /noi/{id}/nop/dai` nhận bản chép và số giây (không nhận âm thanh), AI loại `write` cho 0–10 mỗi tiêu chí, `DiemNoiDai` quy điểm, cắt 3.000 ký tự. Bộ đề nói tự luyện: `GET /noi/bo-de`, `/noi/bo-de/{ma}`, `PUT …/phan/{so}/xong`. Gói `noi` của `app:nhap-lernweb` (`GoiNoi`, lớp thuần `ChuyenDuLieuNoi`), sáu file ở `~/lernbuch/shared/lernweb/sprechen/`. App: `screens/noi/{DocTheo,NhomDocTheo,NoiDai,BoDeNoi,BoDeNoiChiTiet,KhoiNoi}.tsx`, `lib/nhanGiong.ts` `nhanGiongDai` (tự mở phiên mới khi máy ngắt), `NutPhatAm` có `sentenceId`, `onKetQua`. CI nhập mẫu `tests/fixtures/lernweb/sprechen`; tài khoản thử 42 (`tests/e2e/noi-lernweb.spec.ts`). Test: `DocTheoApiTest`, `NoiDaiApiTest`, `BoDeNoiApiTest`, `NhapLernwebNoiTest`, `tests/Unit/{SoChuThuTu,DiemNoiDai,ChuyenDuLieuNoiLernweb}Test`, `screens/noi/{DocTheo,NoiDai,BoDeNoi}.test.tsx`, `lib/nhanGiongDai.test.ts`.

**Có thêm từ Đức–Anh đợt 8** (`docs/viec-de-en-dot-8.md`, migration `2027_05_25_000001_de_luyen_chung_chi.php`): `exam_sets` thêm `code` (khoá nhập, `schreiben-<mã bộ>`), `certificate`, `scoring` JSON `{raw_max, scaled_max, factor, pass_points}`; đề có `scoring` thì `LamDe` chấm bằng `QuyDoiDiem::tinh` (quy đổi = min(scaled_max, round(thô × factor)); `pass_points` null thì `passed` null, app không hiện Đạt hay Chưa đạt), lượt có `scaled`, chi tiết đề có `certificate`, `scoring`. `DeLuyen::cacPhanNhieu` gộp truy vấn phần cho cả danh sách. Gói `viet` đọc `mock_sets` thành đề luyện (`GoiViet::ghiDeLuyen`: `ghiBang` theo `code`, phần đồng bộ theo `(set_id, sort)`, không xoá). Đề viết có `rubric.thresholds` khi bảng tiêu chí có `rules.thresholds` (app hiện "Theo thang của kỳ thi: …"). Gói `noi` thêm file thứ bảy `server/speaking_exam_rubrics.json` → `rubrics` dòng `skill = speak_exam` (tiêu chí `[{code: p<n>_<i> | all_<i>, part, name, levels: [{band, points}]}]`, ghi bằng một `ghiBang` riêng mục `bang_thi_noi`; A1 dựng từ `ChuyenDuLieuNoi::DIEM_PHAN_A1`), `speaking_sets.rubric_id`. Tự chấm: `PUT /noi/bo-de/{ma}/tu-cham` `{part (0 là cả bài), ratings}`, lớp thuần `TuChamNoi` (`nhom`, `tinh`, `tong`), dòng `user_speaking_progress` `kind = part` hoặc `set` với `rating`, `score`; chi tiết bộ có `rubric`, `self`, phần có `rating`, `self_score`; danh sách có `score` khi chấm đủ. App: `screens/noi/TuChamNoi.tsx` (`TuChamNhom`). Quản trị đề luyện: cấp tới C2, mã và chứng chỉ chỉ xem. Tài khoản thử 43 (`tests/e2e/de-luyen-chung-chi.spec.ts`). Test: `tests/Unit/{QuyDoiDiem,TuChamNoi,ChuyenBoDeVietLernweb,ChuyenBangThiNoiLernweb}Test`, `DeLuyenChungChiTest`, `TuChamNoiApiTest`, thêm vào `NhapLernwebVietTest`, `NhapLernwebNoiTest`, `BaiVietLernwebTest`, `DeLuyenQuanTriTest`; `screens/de/DeLuyenChungChi.test.tsx`, `screens/noi/TuChamNoi.test.tsx`.

**Có thêm từ Đức–Anh đợt 7a** (`docs/viec-de-en-dot-7a.md`, migration `2027_06_01_000001_bai_nghe_khoa_hoc.php`): `listening_clips` thêm `code` (mã khối khoá học, duy nhất), `voice`; `listening_segments` thêm `speaker`, `translation`; `exercise_sets.clip_id`, `course_blocks.clip_id`. Lớp thuần `ChuyenLoiThoai` (bảng markdown → lượt lời → câu ≤ 400 ký tự); gói `nghe` của `app:nhap-lernweb` (`GoiNghe`) đọc khối trong database, bài mới luôn nháp, bài đã có file thì không sửa câu. Hai lệnh `app:nghe-can-tao`, `app:nghe-dang-ky` (hợp đồng âm thanh, xuất bản khi ghi file); `tools/audio/bai_nghe_im_lang.py` tạo file im lặng cho CI (`web-checks.sh`). API: `BaiNghe::cacCau` thêm `speaker`, `translation` khi có; `BaiTap` `set.audio` `{clip_id, url}`; `KhoaHocChuong::phan` khối có `clip` `{id, audio_url}` (chỉ khi bài đã xuất bản, có file); `BaiNghe::THU_VIEN_TOI_DA` 500. App: trình phát ở `ChayBai` (đặt ngoài `MotCau` để không dựng lại khi sang câu), `PhanKhoaHoc` (trình phát, link chép chính tả), `LoiThoai` (người nói, bản dịch). Quản trị bài nghe: cấp tới C2, mã và giọng chỉ xem. Tài khoản thử 44 (`tests/e2e/nghe-khoa-hoc.spec.ts`). Test: `tests/Unit/ChuyenLoiThoaiLernwebTest`, `NhapLernwebNgheTest`, `NgheAmThanhLenhTest`, `NgheKhoaHocApiTest`, thêm vào `BaiNgheQuanTriTest`; `tools/audio/test_bai_nghe.py`; thêm vào `CauMo.test.tsx`, `KhoaHoc.test.tsx`, `LoiThoai.test.tsx`.

**Có thêm từ Đức–Anh đợt 1b** (`docs/viec-de-en-dot-1b.md`, không có migration): file `lernbuch-import` có `base_lang` (`vi` mặc định, `en`); luật R7 (tiếng gốc phải có) ở cả `KiemTep` và `import/validate_import.py`, ca chung `tests/chung/nhap-kiem-tra.json` có khoá `mau: en` (43 ca). `AnhXa` nhận tham số tiếng gốc (`the`, `khoi`, `bai`, `cau`, `dongTu`, thêm `tenChuDe`, `cacTieng`); dòng bài, bộ mang `base_lang`, câu mang `_goc`, thẻ mang `_giu_note`, chủ đề mang `_co_vi`, `name_en`. `ChayThu` chỉ so tiếng có trong file (nghĩa, bản dịch ví dụ, tên chủ đề, nghĩa động từ); `GhiNhap` tìm bài, bộ theo tiếng gốc của mục, gộp bản dịch ví dụ cũ khi áp dụng sửa. File mẫu tiếng Anh `import/vi-du-a1-essen-en.lernbuch.json`; `fileMauNhap`, `luotMau` (tests/Pest.php) nhận `mau: 'en'`. Test: `tests/Unit/{AnhXaTiengGoc,ChuNguPhapTieng}Test`, `NhapTiengAnhTest`, thêm vào `HuongDanAiTest`; `components/CacTieng.test.tsx`.

**Có thêm từ Đức–Anh đợt 7b** (`docs/viec-de-en-dot-7b.md`, migration `2027_06_08_000001_bai_nghe_giong_may.php` chỉ đổi chú thích cột): `listening_clips.kind` thêm `tts` (giọng có sẵn của máy người học, không file). Gói `nghe` ghi bài chưa có file là `tts` và xuất bản theo nguồn; `app:nghe-dang-ky` đổi sang `file`. API: bài `tts` có `timed = true` và mốc ảo (`BaiNghe::mocAo`, câu i chiếm `[i * 10000, i * 10000 + 9999]`, chỉ ở API, database để `NULL`); `BaiNghe::amThanh` dùng chung cho khối khoá học và bộ câu hỏi nghe (`url` null, `tts`, `lines`). App: `lib/mayGiongMay.ts` (một `MayPhat` đọc từng câu bằng `speakWith`, người nói thứ k dùng giọng thứ k của `germanVoices()`), `components/nghe/DocLoiThoai.tsx` (nút nghe cả lời thoại), `TrinhPhat` kiểu `tts`. Test giọng dùng `resources/js/test/fakeSpeech.ts`; e2e không bấm phát (Chromium headless không có giọng).

**Có thêm từ lộ trình học đợt 1** (`docs/viec-lo-trinh-hoc-dot-1.md`, không migration): trình độ của lộ trình là `user_courses.placement_level` của **khoá có chương** (`KhoaHocChuong::khoaLoTrinh`, không phải `KhoaHoc::hienTai`; ô Trình độ ở Cài đặt vẫn ghi vào khoá `hienTai`). `KhoaHocChuong::cacCap`, `trinhDo`, `datTrinhDo`; `hocTiep` tiếp chương của khối đánh dấu gần nhất nếu không dưới trình độ, không thì chương đầu có `level >= trình độ`, bỏ chương khoá theo gói. API `PUT khoa-hoc/trinh-do` (`level` thuộc `cacCap`), `GET khoa-hoc` có `meta.level`, `meta.levels`. App: `/khoa-hoc` là màn Lộ trình (mục thứ hai của `NAV_L`, thanh dưới 5 cột), người mới (không khách, chưa chọn, chưa có tiến độ) chỉ thấy `screens/khoaHoc/ChonTrinhDo.tsx`; không có `?cap` thì mở sẵn cấp của người học (`capMacDinh`), mọi cấp là `?cap=tat-ca`; trạng thái chương `trangThaiChuong`, phần đang học `phanDangHoc` (`lib/khoaHoc.ts`). Đăng ký (`fortify.redirects.register`) và tài khoản Google vừa tạo vào `/app/khoa-hoc`. Tài khoản thử 45 (`TAI_KHOAN_LO_TRINH_HOC`, `tests/e2e/lo-trinh-hoc.spec.ts`); tài khoản 39 cũng được đặt lại trình độ mỗi lần chạy.

**Có thêm từ lộ trình học đợt 1c** (`docs/viec-lo-trinh-hoc-dot-1c.md`, không migration): màn Lộ trình hiện **một chặng (cấp) mỗi lần** (`?cap=A1`; `?cap=tat-ca` của đợt 1 rơi về chặng của người học): khối đầu nền `bg-box` có thanh chặng, rồi các giai đoạn (nửa cấp, `chiaGiaiDoan`) là `<details>`, chương trên đường đi dọc (`screens/khoaHoc/DuongDi.tsx`: `MucDuong`, `ChamDuong`, `DauGiaiDoan`, `TheDangO`, `ThanhDoan`), chương của `meta.next` là thẻ "Bạn đang ở đây" (tải thêm `GET khoa-hoc/{next}` cho thanh các bài), mốc cuối giai đoạn, ô về đích (`khoaHoc.capVeDich`). Trang chương: khối đầu nền tối, các phần chia bốn giai đoạn theo `NHOM_PHAN` (overview 1, lesson 2, pronunciation/culture/skills 3, selftest 4), phần đang học là thẻ có các bước (`gomBuoc`: gộp khối liền nhau cùng `kind`), ô "Sau chương này". API `GET khoa-hoc/{ma}` thêm `meta.position` (`index`, `total`, `stage`, `stages`) và `meta.after` (`KhoaHocChuong::viTri`).

**Có thêm từ lộ trình học đợt 2** (`docs/viec-lo-trinh-hoc-dot-2.md`, không đổi máy chủ): **trình học từng bước** ở `/app/khoa-hoc/{chuong}/{phan}/hoc`, route nằm ngoài `ShellLayout` (cạnh `bai-tap/lam`, không có thanh điều hướng). Hàm thuần ở `lib/hocBai.ts`: `cacBuoc` (bước mở đầu khi có intro, rồi mỗi khối một bước; nhóm = khối liền nhau cùng `kind`, thanh tiến độ đếm theo nhóm), `buocMacDinh`, `docBuoc` (vị trí ở `?b=<n>` đếm từ 1, `?b=xong` là màn Xong bài), `tachBang`, `tachTuVung` (bảng cột đầu "Deutsch"), `tachHoiThoai` (cột đầu "Wer"), `tachTrang` (ngữ pháp cắt tại "**1. …"), `maoTu`, `chuDoc`, `tenBuoc`. Màn ở `screens/khoaHoc/hocBai/` (`HocBai`, `BuocTuVung`, `BuocHoiThoai`, `BuocNoiDung`, `XongBai`). Luật đánh dấu: "Tiếp" ở khối không có `set` gọi `danhDauKhoi(…, maCuoi(code))` rồi mới sang bước kế (đã xong thì không gọi); khối có `set` chưa làm thì "Làm bài" mở `duongLamBo(slug, items, ve)` với `ve` = `…/hoc?b=<n>` của chính bước đó (máy chủ tự đánh dấu khi nộp lượt), "Bỏ qua" không đánh dấu. Mọi lối "Học tiếp" và dòng bài ở trang chương trỏ `…/hoc`; trang cả bài cũ giữ làm "Xem cả bài" (có nút "Học từng bước"). Tài khoản thử 46 cho `tests/e2e/hoc-bai.spec.ts`.

**Có thêm từ lộ trình học đợt 3** (`docs/viec-lo-trinh-hoc-dot-3.md`, không migration): `BaiTap::thongKeBo($user, $boIds)` đếm theo bộ trên `user_exercise_stats` (lần trả lời gần nhất của từng câu: `items`, `scored` trừ câu `open`, `answered`, `correct`, `wrong` theo điều kiện sổ tay câu sai; khách rỗng). `KhoaHocChuong::ketQuaBo` trả kết quả theo mã khối cho `meta.sets` của `GET khoa-hoc/{ma}` và `GET khoa-hoc/{ma}/{phan}`; khối của phần `kind = selftest` có thêm `need`, `passed`. Luật đạt: `canDat` = `max(1, ceil(scored × lernweb.diem_dat / 100))` (mặc định 70), bộ không có câu tính điểm thì đạt khi đã trả lời hết. Khối bộ của bài tự kiểm **không** xong theo lượt (`xongTheoBo` bỏ phần `selftest`) mà theo `xetTuKiem`, gọi trong `ghiKetQua` sau `ghiThongKeCau` với các bộ của câu vừa chấm (nên lượt ôn câu sai nhiều bộ cũng tính); đánh dấu tay khối đó khi chưa đạt: 422 `api.chua_dat`. App: `duongOnSai`, `tongKetQua`, `trangThaiTuKiem` ở `lib/hocBai.ts`; ôn câu sai dùng `/bai-tap/lam?bo=a,b&on=1&n=60&ve=…` sẵn có.

**Có thêm từ lộ trình học đợt 3b** (`docs/viec-lo-trinh-hoc-dot-3b.md`, không migration): `GET khoa-hoc/{ma}/{phan}/the` trả thẻ chung của chủ đề gắn với phần (`course_sections.topic_id`) qua `PhienHoc::theCuaChuDe` (như thẻ của phiên: `box`, `due_at`, ví dụ; không xét khoá chủ đề vì chương đã qua `chan`). Bước Từ vựng (`BuocTuVung.tsx`): khối có `topic` thì tải thẻ; có thẻ thì `BuocTheTu.tsx` (thẻ thật), không thì chế độ bảng của đợt 2 (`HangThe` dùng chung). "Nhớ rồi" = Tốt, "Chưa nhớ" = Quên, chỉ ghi **lượt đầu của thẻ `box` 0** trong một lần mở trình học (tập `daCham` ở `TrinhHoc`), qua `useGhiLuot(null, 'flashcard', …)` và hàng chờ `lib/hangCho.ts`; khách không ghi. Gói `tu-vung` **không** nhập trong `web-checks.sh` (thẻ mẫu làm lệch các test trình duyệt khác), nên e2e chỉ chạy chế độ bảng; chế độ thẻ thật thử bằng Pest (`HocBaiTheTuTest.php`) và Vitest.

**Chương mở hay khoá với gói Free (lộ trình học đợt 1b)** (`docs/viec-lo-trinh-hoc-dot-1b.md`, một migration): cột `course_chapters.free_access` (null theo quyền lợi `levels` của gói, 1 mở, 0 khoá; chỉ tính với gói dưới bậc `access_tier`). `KhoaHocChuong::khoa` xét cột này trước luật cấp; `chuongTheoGoi($goi, $chiChon)` chia chương đã xuất bản thành mở, khoá (nhớ theo đối tượng request; `quenBoNho()` sau khi sửa thẳng bảng trong cùng request, model `CourseChapter` tự gọi khi lưu). `KhoaNoiDung`: bộ bài tập, bài nghe, bài ngữ pháp (và chủ đề, nhưng chỉ theo chương đã chọn) mà `course_blocks` của chương trỏ tới đi theo chương trong `biKhoa`, `loc`, `khoaTrong`, `chuDeKhoa` (mở khi thuộc ít nhất một chương mở); nội dung không thuộc chương nào giữ luật cũ; ngoại lệ bài nghe riêng, phần của đề luyện mở giữ nguyên. Bộ nhập không ghi cột này nên lựa chọn được giữ. Quản trị: ô "Gói Free", cột kết quả thật (`ChuongKhoaHocResource::nhanFree` với `Goi::goiFree()`), lọc, ba thao tác hàng loạt (nhật ký `content.free_access`).

**Bài kiểm tra xếp trình độ (lộ trình học đợt 4)** (`docs/viec-lo-trinh-hoc-dot-4.md`, không migration): `GET khoa-hoc/xep-trinh-do?cap=` trả tối đa `lernweb.xep_trinh_do.cau` (8) câu trắc nghiệm của một cấp và `meta.need` (`dat` 75%), `levels`, `locked` (`KhoaHocChuong::capKhoa`). Câu lấy bằng `BaiTap::cauTracNghiem(KhoaHocChuong::boTuKiem($cap), n)`: chỉ câu `mc` từ 3 lựa chọn, không `ctx`, bộ không có `context`, `script`, `clip_id`; bỏ `hint`, `explanation`; **không xét gói** (người Free cần câu cấp trên để được xếp lên). Màn `/khoa-hoc/xep-trinh-do` (`screens/khoaHoc/XepTrinhDo.tsx`, ngoài `ShellLayout`) chấm ở máy bằng `chamCau`, mỗi cấp một vòng dừng sớm (`lib/xepTrinhDo.ts`), chỉ lưu trình độ bằng `PUT khoa-hoc/trinh-do`; khách mở bản đồ ở chặng gợi ý. Lối vào: link trong `ChonTrinhDo`, link cho khách ở đầu bản đồ. e2e (`xep-trinh-do.spec.ts`, tài khoản 47) giả câu bằng `page.route` vì dữ liệu e2e không có câu trắc nghiệm 3 lựa chọn.

**Có thêm từ đợt 26, chế độ thi** (`docs/viec-de-thi-dot-26.md`, không migration): vào đề là làm như thi thật. Ba màn: trang bìa `/de-luyen/:id` (`screens/de/DeLuyen.tsx`: tải trước nội dung mọi phần, thử loa, bật AI chấm, "Bắt đầu thi" hay "Làm tiếp"), trình thi `/de-luyen/:id/thi` (`screens/thi/TrinhThi.tsx`, route ngoài `ShellLayout`; vào thẳng hay tải lại thì về bìa), kết quả `/de-luyen/:id/ket-qua/:luot` (`screens/de/KetQuaThi.tsx`, có xem lại). Hàm thuần ở `lib/thi/`: `deThi.ts` (dựng tờ đề từ `GET de-luyen/{id}` và `GET doc|nghe|viet|noi/{id}`; `lamDuoc`, `aiCham`, `loaiTuDo`), `trangThai.ts` (bài đang làm `lb.thi.<mã đề>` trong `localStorage`, kết quả gần nhất `lb.thi.kq.<mã đề>`; đồng hồ là mốc hết giờ nên vắng mặt vẫn trừ giờ; `thanNopPhanThi`, `thanNopCuoi`), `taiDe.ts` (tờ đề đã dựng, nhớ theo khuôn của đề), `mayNgheThi.ts` (bài nghe tự phát đúng số lần bằng giọng của máy), `cauLenh.ts` (chữ Đức in trên tờ đề). Mảnh của trình thi: `KhungThi.tsx` (khung mực, đồng hồ `role="timer"`, thanh dưới), `ManPhu.tsx` (tấm đầu phần thi, chờ AI, tự chấm, phiếu trả lời), `TeilNghe.tsx`, `ToDe.tsx` (Đọc, biểu mẫu, viết tự do), `VietLai.tsx`, `TeilNoi.tsx`, `CauThi.tsx`. Máy chủ: `DinhDangThi::cua` (khoá `format`: phần thi, số phút, số lần nghe), `LamDe::nopBai` (`POST de-luyen/{id}/nop-bai`: nộp theo phần thi, `final` thì chốt lượt; phần đã có kết quả giữ nguyên), `NgheTam` (`POST noi/{id}/nghe-tam`: chữ của một đoạn ghi âm, số giây ghi vào dòng `speaking_attempts` trạng thái `live`). Khối ghi âm dùng chung với màn Bài nói: `components/noi/KhoiGhiAm.tsx` (dải sóng, ô "App nghe được"), `lib/catDoan.ts` (cắt đoạn 16 kHz), `lib/ngheTam.ts`. AI chấm Viết tự do và Nói đi qua đường nộp sẵn có kèm `exam_attempt`, `exam_part`; không có AI thì tự chấm theo bài mẫu (`diemTuCham`). Test: `resources/js/test/deThiGia.ts` (`DE_THI`, `mayChuThi`), e2e dùng bước chung ở `tests/e2e/thi.ts`. Xem tại máy: `node tools/xem-thu/chup.mjs thi-` (đề 30 đến 34 của `tools/xem-thu/de-thi.ts`, biến thể `bt=khach-ai`).

**Nghĩa Việt, câu ví dụ, mẹo giống từ của thẻ từ khoá học (hoàn thiện A1, A2 chặng 3)** (`docs/viec-hoan-thien-a1-a2.md`, không migration): gói `tu-vi` của `app:nhap-lernweb` (`GoiTuVi`, đọc file bằng `DocTuVi`, dữ liệu `database/data/lernweb-vi/`), chạy sau `tu-vung`. Từ đây một thẻ có thể có câu ví dụ chỉ dịch tiếng Anh cạnh câu chỉ dịch tiếng Việt, và một chủ đề có thẻ đã có nghĩa Việt lẫn thẻ chỉ có nghĩa Anh:
- Chỗ nào cần **một** câu ví dụ thì lấy phần tử đầu của `NoiDung::xepViDu($cau)` (câu có bản dịch tiếng giao diện đứng trước), đừng lấy `sort = 0`. Trang thẻ lọc bằng `cauHien` (`lib/luyen.ts`).
- Chỗ nào bày **nhiều** nghĩa cạnh nhau để chọn thì mọi nghĩa phải cùng một thứ tiếng, không thì đáp án khác tiếng lộ ngay: `NoiDung::tiengChinh`, `PhienHoc::dapAnNhieu`, `dapAnQuiz`.
- Mẹo giống từ ở `cards.extra.gender_tip` dạng mã (`App\Support\MeoGiong`), tóm tắt thẻ trả `gender_tip`, app viết thành câu ở `components/theTu/MeoGiong.tsx` (nhóm chữ `meoGiong`). Thêm loại mẹo thì sửa cả ba chỗ và `DocTuVi`; app bản cũ gặp loại lạ thì không vẽ gì.
- Gói ghi thẻ từ khác (`tu-vung`, `tu-chu-de`, `cum-tu`) phải giữ phần này: `GhiThe` chừa câu của nguồn `lernbuch-tu-vi`, mang bản dịch tiếng khác sang câu ghi lại; khoá `extra` cần giữ thì thêm vào `GIU_EXTRA`.
- Thử nhập bằng dữ liệu thật mà không đụng web thật: workflow `lernweb-thu` (tự chạy khi đẩy, khoảng một phút; `docs/nhap-noi-dung.md`), thay cho `dien-tap`.

## 5. Bẫy đã gặp

- **Đổi dạng dữ liệu nằm trong nhớ đệm (`Cache::remember`) thì đổi khoá.** Deploy không xoá nhớ đệm: bản mới đọc phải dạng cũ tới khi hết hạn. Đợt 15 giao diện L: trang chủ trả 500 sau deploy vì `TrangChu::soLieu()` dạng cũ thiếu khoá; deploy tự quay lại. Test được vì nhớ đệm trong test luôn mới, nên viết thêm test đặt sẵn dạng cũ.

**PHP, Pint, Larastan**

- Lệnh gom dòng rồi ghi một lần ở cuối lô: chế độ chạy thử phải chặn cả chỗ ghi gom, không chỉ các lệnh ghi lẻ (26/12: gói `tu-vi` chạy thử vẫn chèn 1.339 câu ví dụ). Test của chế độ chạy thử so số dòng của mọi bảng liên quan trước và sau, không chỉ đọc báo cáo.
- `$this->artisan(...)` trong test nuốt output của lệnh con mà lệnh đang thử tự chạy (`$lenh->run($vao, $ra)`): `$ra` rỗng, nhánh code đọc output đó đi sai đường. Cần output thật thì dùng `Artisan::call(...)` rồi `Artisan::output()`.
- `GET doc/{id}` không bao giờ có `answer`, `evidence`, `distractors`; thứ tự lựa chọn tính từ mã câu (`BaiDoc::luaChon`, md5), nên giữ nguyên qua các lần gọi. Test so lựa chọn theo tên, đừng theo vị trí.
- Vitest với `vi.useFakeTimers({ toFake: [..., 'setInterval'] })`: `findBy...` của testing-library dò lại bằng `setInterval` (đang bị giả) nên có thể không bao giờ thấy phần tử mới trên máy CI bận; dùng `vi.waitFor(...)` (tự đẩy đồng hồ giả).
- Filament truyền tham số closure theo tên: `$query` (`defaultSort`, `modifyQueryUsing`), `$record` (`state`, `description` của cột); đặt tên khác thì nhận đối tượng rỗng và trang danh sách hỏng ("newQueryWithoutRelationships() on null").
- Filament `->defaultSort(closure)` của bảng: tham số phải tên `$query` (Filament truyền theo tên); đặt tên khác thì nhận null và trang danh sách hỏng.
- Filament: luật `rules([closure])` không chạy khi ô trống; điều kiện "bắt buộc khi xuất bản" phải dùng `required(fn (Get $get) => ...)`. Mô tả hộp xác nhận kiểm bằng `assertActionExists('ten', fn (Action $a) => str_contains((string) $a->getModalDescription(), ...))`, đừng `assertSee` (hộp chưa vẽ).
- Pest: dataset là closure mà tham số test gõ kiểu `Closure` thì Pest truyền nguyên closure, không gọi trước; đừng bọc thêm `fn () =>`.
- Bảng quản trị đếm qua quan hệ (`withCount('cauHoi as ...')`) vỡ ở trang danh sách Filament ("cauHoi() on null"); đếm bằng `DB::table` trong `state()`.
- Thêm quyền lợi hay dòng `ai_prompts`: sửa cả số đếm ở `.github/scripts/php-checks.sh`, `tools/schema/test_schema.py` (số dòng seed và hai ca "gói mở đủ", "trọn đời"), `AiPromptBan2Test`; thêm loại AI thì sửa danh sách ở `AiChenLenhTest`, `AiThuLenhTest`, và `BoNoiGia::mau` phải ra đúng khuôn cả khi tham số là chữ bất kỳ (`AiKhuonTest`).
- Test gọi một route có `throttle:10,1` hơn 10 lần: `$this->travel(61)->seconds()` giữa các lần.
- `LoiBoNoi::TAM_THOI` được `HoiAi` thử lại một lần, nên trong kịch bản AI giả lần sau là mẫu đúng khuôn; muốn thấy lỗi thì dùng `CAU_HINH`.
- Pint chạy preset `laravel` trên CI. Chép cách trình bày của file bên cạnh: `! $x` có dấu cách, nối chuỗi không dấu cách (`'a'.$b`), `fn ()` có dấu cách, dấu phẩy cuối ở mảng nhiều dòng, `use` xếp theo bảng chữ cái, không để `use` thừa.
- Larastan mức 5: giá trị lấy từ `DB::table(...)` là `mixed`, phải ép kiểu (`(int)`, `(string)`) hoặc ghi `/** @var ... */` như code đang có.
- `settings.value` là cột JSON: ghi bằng `json_encode`, đọc bằng `json_decode((string) ..., true)`.
- Chuỗi mẫu có ngoặc nhọn của JSON: thay `{ten}` bằng `strtr` với danh sách khoá rõ ràng, đừng dùng regex bắt mọi `{...}`.
- `seed.sql` phải chạy hai lần không nhân đôi; CI đếm 5 gói, 40 quyền lợi, 10 prompt. Đừng thêm dòng vào ba bảng đó.
- Test Pest gọi hàm trợ giúp của file test khác: đừng `require_once` file đó (Pest nạp mọi file test, khai báo hàm hai lần là lỗi); chép hàm sang file mình với tên khác.
- Thêm khoá vào một mảng API mà test cũ so nguyên mảng (`toBe([...])`): chỉ thêm khoá khi khác giá trị trung tính, như `days[].rest`, để test cũ khỏi phải sửa.
- Cột `FLOAT` (stability, difficulty) đọc qua PDO ra `2.3099999…`: luôn đọc qua `Fsrs::doc`; test so thì `round(…, 2)`.
- MySQL 8 trả tên cột của `information_schema` viết hoa (`TABLE_NAME`): luôn đặt bí danh (`selectRaw('table_name as ten')`).
- Bash: `${*##mẫu}` cắt **từng** tham số rồi mới nối lại; muốn cắt cả chuỗi thì gán `a="$*"` trước.
- Test chạy trên Windows nữa: tách dòng bằng `preg_split('/\R/', ...)`, đừng dùng `explode("\n")`.
- Larastan báo "luôn sai" khi kiểm `null` một biến PHPStan đã biết không `null`, và báo `?->` đi với `??` là thừa: viết `$x === null ? 0 : $x->y`.
- Mảng JSON có khoá `"0"`, `"1"` PHP vẫn coi là danh sách (`array_is_list`): test "trả lời sai khuôn" dùng khoá chữ.
- Ghi hàng loạt bằng `DB::table()->insert` không qua model nên không có nhật ký từng dòng: lệnh chạy lô tự ghi một dòng tổng (`noi_dung.dich_may`).

- `throttle:N,M` không có tham số thứ ba thì mọi route throttle dùng **chung một bộ đếm** theo người dùng (hay IP): vài lần ghi bộ thẻ ăn mất 3 lần tải dữ liệu mỗi giờ. Luôn đặt tiền tố riêng: `throttle:3,60,xuat`.

**Filament 5.12**

- Tên lớp lấy từ file mẫu: `Filament\Schemas\Schema`, `Filament\Schemas\Components\Section`, `Filament\Forms\Components\TextInput`, `Filament\Actions\Action`.
- Bản dịch tiếng Việt còn thiếu thì thêm vào `lang/vendor/<gói>/vi/`; `tests/Feature/BanDichFilamentTest.php` bắt khoá chưa dịch.
- Nhãn không tự viết hoa (`Resource::titleCaseModelLabel(false)` đã đặt). Nút màu phải qua `tests/Feature/MauQuanTriTest.php`: chỉ dùng bảng màu trong `app/Support/QuanTri/MauQuanTri.php`.
- Trang đăng nhập admin chặn quá 5 lần mỗi phút: test trình duyệt đăng nhập một lần trong `dang-nhap.setup.ts` rồi dùng lại phiên.
- Ô chọn trong trang cài đặt của admin dùng `->native()` (ô chọn gốc của trình duyệt): ô chọn kiểu Filament có nút xoá nhỏ, axe báo `target-size`.
- Trong test Livewire, sau một lần `callAction` bị lỗi kiểm dữ liệu thì tạo `Livewire::test(...)` mới cho lần gọi sau; gọi tiếp trên bản cũ ném `ActionNotResolvableException`.
- Thêm việc vào lịch (`routes/console.php`) làm cột của `schedule:list` đổi độ rộng: test so bằng regex, đừng so nguyên dòng.
- Hàm truyền cho Filament (`modifyQueryUsing`, `query` của bộ lọc) phải đặt tên tham số là `$query`: Filament đưa giá trị theo tên, đặt `$q` thì nhận null và trang lỗi 500.
- Hàng của bảng bấm được mà có ô rỗng thì axe báo `link-name`: ô không có giá trị hiện chữ "Không".
- Vùng cuộn ngang (bảng rộng trong trang Blade) cần `tabindex="0"`, không thì axe báo `scrollable-region-focusable`.
- Trong test, sau một lượt gọi API (guard `sanctum`) mà muốn `NhatKy` ghi đúng nhân viên thì gọi `actingAs($nhanVien, 'web')` trước khi thao tác trang quản trị.
- Chắc hơn nữa: trong test trang quản trị, dựng dữ liệu bằng lớp xử lý (`LienHe::gui(...)`), đừng gọi API trước: gọi API xong, `actingAs` không còn đổi người của guard `web`.
- Bảng Filament rộng trên điện thoại là vùng cuộn ngang: cần ít nhất một cột `->sortable()` (tiêu đề cột thành nút nhận tiêu điểm), không thì axe báo `scrollable-region-focusable`.
- Nút gửi trong hộp thoại của một hành động trùng tên với nút mở nó: đặt `->modalSubmitActionLabel('…')` riêng để test trình duyệt bấm đúng.
- Larastan báo `nullCoalesce.offset` khi dùng `??` trên khoá mà kiểu `@param` đã ghi là luôn có: bỏ `??`, hoặc nới kiểu.
- Pint xếp `use` theo bảng chữ cái cả phần sau dấu `\`: `App\Notifications\…` đứng trước `App\Support\…`.
- Cột `sort` của `grammar_chapters` (và vài bảng cũ) là SMALLINT có dấu, tối đa 32767: số thứ tự "xếp sau cùng" của chương mới dùng `30000 + n`, không dùng `90000`. Xem kiểu cột trong `schema.sql` trước khi đặt số lớn.
- Pest: giá trị kiểu `Closure` trong `->with([...])` bị Pest gọi để lấy dữ liệu, trừ khi tham số của test khai kiểu `Closure` (khi đó Pest đưa nguyên hàm). Khai `Closure $tep` thì bọc một lớp `fn () => …`; bọc hai lớp thì test nhận một hàm trả về hàm. Chắc nhất: truyền tên ca (chuỗi) rồi `match` trong test.
- Thêm trường vào API: test cũ so cả mảng bằng `toBe` (vd `LuyenTapApiTest`) sẽ hỏng; thêm trường mới vào mảng mong đợi, đừng đổi sang `toMatchArray`.
- Cột `JSON` (vd `cards.extra`) từ chối chuỗi JSON hỏng ở cả MariaDB và MySQL: test "extra hỏng" gọi thẳng hàm đọc (`NoiDung::sacThai('{hỏng')`), đừng ghi vào database.
- Cài đặt có nhiều nhóm số giống nhau (từ mới mỗi lượt, mục tiêu ngày, giới hạn ôn): test tìm ô số thì khoanh trong nhóm (`getByRole('group', { name })`), đừng tìm `radio` "50" trên cả trang.
- Test Vitest nạp file không phải module (vd `resources/sw/sw.js`) bằng `readFileSync` + `new Function` phải ghi `// @vitest-environment node` ở dòng đầu (jsdom làm `import.meta.url` không phải `file:`).
- Đọc chuỗi ở chỗ mới thì gọi `Chuoi::dongBo`, đừng tính lại từ `streak_last_day`: hàm đó mới biết ngày nghỉ và lượt đóng băng.
- Phiên bài tập có ít nhất 3 câu (`BaiTap::N_TOI_THIEU`): test trình duyệt hỏi `n=1` vẫn nhận 3 câu.
- Phiên bài tập không theo thứ tự: máy chủ chọn câu theo ưu tiên (đang sai, chưa làm, …) rồi **trộn** (`tron`); test so tập câu (`toEqualCanonicalizing`), đừng so vị trí.
- Larastan đọc sai docblock một dòng có nhiều thẻ (`/** @template T @param … */`): viết mỗi thẻ một dòng.
- Larastan: ghi đè `getEloquentQuery()` thì đừng ghi `@return Builder<Model>`; để như `NguoiHocResource`.
- `ChonBoNoi::ten()` ngoài production tự về `fake` khi thiếu khoá: test cảnh báo "thiếu khoá" phải `app()->detectEnvironment(fn () => 'production')` rồi trả lại.
- Test đổi `database.default` (vd sang sqlite) phải trả lại ở `afterEach`, không thì RefreshDatabase lùi transaction nhầm kết nối.
- **MySQL xếp lại khoá của cột JSON** (ngắn trước, rồi theo chữ cái); MariaDB giữ thứ tự. CI chính là MariaDB, máy người dùng là MySQL 9.7: mảng có khoá chữ đọc từ cột JSON thì so bằng `toEqual`, không dùng `toBe`. Code không được dựa vào thứ tự khoá của cột JSON. Viết test đọc cột JSON thì chạy `nightly` trên nhánh trước khi đưa lên `main`: tám test viết ngày 18 và 20/12 quên điều này làm `nightly` đỏ từ 20/12 tới 25/12 mà không ai thấy, vì `xem_ci.py` chỉ đọc `ci`.
- Test chạy cả trên Windows: quyền file (`chmod 0600`) không có ở đó, kiểm quyền thì bọc `PHP_OS_FAMILY !== 'Windows'`.
- `ANALYZE TABLE`, `TRUNCATE` và mọi lệnh đổi cấu trúc tự commit: dùng trong test thì `RefreshDatabase` không lùi được, phải tự xoá dữ liệu trong `finally`.
- Bộ dò Impeccable báo `monotonous-spacing` khi mọi ô bảng cùng một đệm dọc: tiêu đề cột không đệm trên, có chiều cao, chữ nằm đáy; ô dữ liệu đệm dọc 0, đặt chiều cao (mẫu ở `tu-hay-tra.blade.php`). Thử trên bản DOM đã lưu trước khi sửa mã.
- Không chạy `prettier` trên file của repo: không có cấu hình, bản mặc định đổi nháy và thụt lề cả file. Chỉ `eslint` và `tsc`; trình bày chép theo file bên cạnh.
- Nhập tĩnh một hàm từ file màn AI (`import { … } from '../../screens/ai/HoiAi'`) kéo cả màn vào gói chính: dùng `lazy(() => import(...).then((m) => ({ default: m.Ten })))`.
- Pest: tên test trong `KIEM_TEST` của công cụ tự kiểm phải khớp từng chữ, kể cả dấu ngoặc và dấu chấm phẩy.

- Tách câu (G5 tuần 4): bản PHP `TachCau` và bản Python `tools/nghe/tach_cau.py` phải cùng qua `tools/nghe/tach_cau_mau.json`; sửa một bên thì sửa bên kia. Dạng "mốc chữ" mỗi dòng (dạng `xuat` in ra) không bị tách lại, nên `doc(xuat(x))` giữ nguyên câu.
- Supadata: luôn `mode=native` (chỉ phụ đề có sẵn, 1 lượt); `auto` hay `generate` là AI chép, tốn 2 lượt mỗi phút video. 429 của Supadata là cả hết lượt lẫn gọi quá nhanh.
- AI chép lời thoại chạy ở lệnh nền, không gọi Gemini trong yêu cầu web (trừ `CHEP_NGAY` với AI giả). Nhật ký AI của rút từ chỉ ghi "bài nghe #mã", không ghi lời thoại.
- `seed.sql` bật `plans.open_access`: test về hạn mức theo gói miễn phí phải gọi `datGoiMo(false)` trước.

**App học và test**

- Test Pest có `travelTo` mà gọi webhook tự ký: ký bằng `now()`, không bằng `time()` (lệch giờ quá 300 giây thì 401).
- Màn lập dữ liệu ngay khi mở (vd màn Học) chạy trước khi `GET toi` về: `toi` còn null, mà `coOffline(null)` là true. Việc phụ thuộc gói phải đợi có tài khoản (xem `choTuTai` ở `Hoc.tsx`).
- Trình phát YouTube (G5 tuần 3): không nạp script của YouTube, chỉ iframe `youtube-nocookie` + `postMessage`; không đặt `referrerpolicy` (YouTube báo lỗi cấu hình); iframe chỉ tạo sau khi bấm tải. Nhận tin thì kiểm cả `origin` lẫn `source`.
- Phiên bản lời đồng ý AI gồm cả bậc: lấy bằng `DongYAi::phienBan()`, đừng viết thẳng chuỗi trong test PHP; test giao diện dùng chuỗi nào cũng được (app gửi lại chuỗi máy chủ đưa).
- Sửa lời thoại một bài nghe là xoá hết tiến độ của bài đó (câu mới có mã mới). Đổi tên mà giữ lời thoại thì không.
- Test màn có `useEffect` gọi `setState` ở con (vd trình phát báo đã sẵn sàng): `findBy…` có thể trả về trước lần vẽ sau; kiểm trạng thái nút bằng `waitFor`. Nút gọi vào một thứ dựng ở hiệu ứng (vd máy đọc giữ trong `ref`) thì dựng nó bằng `useLayoutEffect`, hoặc khoá nút tới khi có: để ở `useEffect` thì cú bấm đầu bị mất khi máy bận, và test `findBy…` rồi bấm ngay hỏng ngẫu nhiên (25/12: `useGiongMay`, `DocLoiThoai`).
- Trang công khai (G5 tuần 2): không `@vite` (nonce đổi mỗi lần làm ETag đổi; dùng `Vite::asset`), không thẻ `<script>`, không `{!! !!}`, không phiên. Thêm route công khai thì để trong `routes/cong-khai.php`, đừng để trong `web`.
- Blade: `<h1 @if ($x) lang="de" @endif class=…>` ra hai khoảng trắng liền nhau (`<h1  lang`); test dùng biểu thức chính quy `\s+`, đừng `assertSee('<h1 lang=')`.
- Dataset của Pest (`->with(fn () => …)`) chạy trước khi có app: không gọi `base_path()` trong đó, dùng `__DIR__`.
- Slug `bo-<số>` (G5) đi mọi đường của slug chủ đề (`hoc/phien`, `con-lai`, `hoc/tai`, `/app/hoc?chu-de=`, kho gói tải): chỗ nào dựng link "về chủ đề" từ slug thì dùng `duongVe` (bộ về `/bo-the/<id>`), đừng ghép `/chu-de/${slug}`. `idBo` trả `null` khi số vượt `Number.MAX_SAFE_INTEGER`.
- E2E hỏng tuỳ lúc trên CI (26/12, ba lượt liền của `main`): soát axe giữa lúc màn đang cuộn mượt (`kiemMan` ở `tests/e2e/thi.ts` nay chờ trang thôi cuộn; `scrollIntoView({ behavior: 'smooth' })` không theo `reducedMotion` của Playwright); tới trang Blade bằng gửi form hay bấm link thì tiêu đề có trước CSS, axe báo `target-size` (gọi `waitForLoadState('load')` trước khi soát); máy CI chậm thì 5 giây chờ không đủ (`expect.timeout` 15 giây trên CI). Job web hỏng vì một test không liên quan tới phần vừa sửa: đọc log xem có thuộc ba loại này không trước khi chạy lại.
- Trang dài thêm (một nút mới) làm phần tử nằm dưới thanh trên sticky lúc axe chạy, axe báo `target-size` giả: cuộn `window.scrollTo(0, 0)` trước axe.
- Repo không có cấu hình Prettier: `npx prettier --write` không tuỳ chọn đổi cả file (nháy kép, độ rộng 80). Chỉ chạy cho file mới, kèm `--print-width 160 --single-quote --tab-width 4`; file đang có thì sửa tay theo cách trình bày sẵn có.

- Màn tải bằng `lazy` (trang Hỏi AI): trong Vitest phải `await waitFor`/`findBy…` trước khi tìm nội dung.
- Thêm trường vào `Toi` thì sửa cả `toiMau()` trong `resources/js/test/fakeApi.ts`.
- Test trình duyệt chạy song song hai cỡ màn hình trên cùng database: test nào ghi dữ liệu thì mỗi cỡ dùng một tài khoản riêng (`emailHoc(duAn, so)` trong `phien.ts`).
- Service worker bị chặn trong test trình duyệt, trừ `pwa.spec.ts`.
- Cần cập nhật giao diện ngay rồi đặt con trỏ: dùng `flushSync`, không dùng `requestAnimationFrame`.
- Không lồng khung trong khung. Chia phần bằng dải kẻ `border-y border-line py-3`. Vùng bấm tối thiểu `min-h-11`.
- Mọi màn mới có test axe WCAG 2.2 AA ở giao diện sáng và tối, hai cỡ màn hình, kèm `chupDu(page, info, 'ten-man')`.
- Đo axe ngay sau khi đổi giao diện sáng, tối: tắt hiệu ứng chuyển màu trước (thêm thẻ `style` tắt `transition`), không thì báo lỗi tương phản giả. Cuộn về đầu trang trước khi đo: thanh đầu trang dính che nút làm axe báo `target-size` giả.
- Ô chọn (`radio`) có nhãn chứa `span`: trong Playwright bấm vào chữ của nhãn, `.check()` bị `span` chặn và hết giờ.
- `giaApi` (`fakeApi.ts`) không trả được 204 có thân: ca xoá dùng mã 200 với `null`.
- Nhãn nhìn thấy và tên trợ năng của nút phải khớp nhau (`label-content-name-mismatch`): phần thêm cho trình đọc màn hình đặt trong `span` lớp `sr-only` ở cuối.
- Gói Free chỉ có 3 lượt AI mỗi ngày: tài khoản thử cần nhiều lượt thì seeder cấp gói `premium_12m`.
- Playwright: chữ "Lernbuch" có cả ở thanh đầu trang; tìm chữ trong nội dung thì bắt đầu từ `page.locator('#noi-dung')`.
- Test trình duyệt nào làm nội dung mới hiện ra với người học thì làm lệch test khác đang chạy song song: giữ nội dung ở trạng thái nháp, phần xuất bản kiểm bằng Pest.
- `MariaDB 10.11` trả các dòng có cùng giá trị `orderBy` theo thứ tự khác các bản mới: test so danh sách thì thêm cột phụ vào `orderBy` (như `client_uid`).
- Vitest có lúc hỏng một test vì hết giờ khi máy bận; chạy lại cả bộ trước khi kết luận.
- Bộ chấm giả của bài nói (`BoChamGia`) đổi lời chép khi bản ghi dài từ 4 giây: test e2e nào chen thêm bước vào giữa lúc ghi âm (đo dải sóng, chụp ảnh) thì chen ở lượt ghi dài, đừng chen ở lượt "khoảng 2 giây" (`g5-tuan7.spec.ts`).
- Vừa ghi âm vừa nhận giọng bằng trình duyệt không chạy được trên điện thoại (Android: hai bên giành micro; iPhone: luồng micro bị tắt tiếng; `SpeechRecognition.start(audioTrack)` chưa có trên Chrome Android, tra 25/12/2026). Cần chữ trong lúc ghi thì nhận chữ từng đoạn ở máy chủ (`docs/viec-de-thi-dot-26.md` mục 4b).
- Ô chọn kiểu Filament có nút xoá giá trị (`.fi-select-input-value-remove-btn`) nhỏ hơn 24px: theme admin đã nới cỡ nút; ô chọn mới vẫn nên kiểm `target-size` ở `quan-tri.spec.ts`.
- `nhap.spec.ts` chỉ chạy ở dự án `may-tinh` và không bấm Xuất bản (hai cỡ màn hình dùng chung database và chung khoá của file mẫu).
- `quan-tri.spec.ts` hỏng tuỳ lúc vì rời trang sửa nguồn khi script của ô nhiều dòng chưa nạp xong (`textareaFormComponent is not defined`): từ 26/12 `suaNguon` chờ `networkidle` trước khi sửa và lưu. Test mới mở form Filament có ô nhiều dòng rồi lưu ngay thì cũng chờ như vậy.
- **Từ G3 tuần 2:** giao diện mặc định là tiếng Anh, tiếng Việt là lựa chọn. Chữ mới của app học thêm vào cả `vi.ts` và `en.ts`; chữ của email thêm vào `lang/vi/thu.php` và `lang/en/thu.php`; chuỗi mới trong `__('...')` của view thêm một dòng vào `lang/en.json` (`BanDichMayChuTest` bắt thiếu). Nội dung do quản trị soạn lưu kèm mã ngôn ngữ.
- Test PHP chạy với `NGON_NGU_MAC_DINH=vi` (`phpunit.xml`), test trình duyệt cũng vậy (`playwright.config.ts`), nên test cũ vẫn thấy tiếng Việt. Ca tiếng Anh tự đặt cookie hoặc dùng tài khoản `ui_locale = en`.
- Pest: `getJson`/`postJson` không gửi cookie trừ khi gọi `withCredentials()` trước; `withUnencryptedCookie` giữ qua các request trong cùng test, xoá bằng `$this->unencryptedCookies = []`.
- Số nhiều trong `en.ts` (`'một||nhiều'`): chỗ gọi thường truyền `n: so(x)` là chữ; `t()` coi `'1'` là số ít. Tiếng Việt không dùng `||`.
- Đổi tên một test Pest có trong danh sách của công cụ tự kiểm (`tools/tu-kiem/tu_kiem_g1.py`, `tu_kiem_g2.py`) thì sửa tên ở đó luôn, không thì bước "Test công cụ tự kiểm" của CI hỏng.
- Đọc từ khi web **chưa bật** bộ giọng Lernbuch (`nghe()` trong `amThanh.ts`, từ G3 tuần 2; đã bật thì xem mục "Giọng Lernbuch" ở cuối file): giọng trình duyệt trước, file Piper sau; `interrupted` (bấm nghe lại) không rơi xuống file. Không có giọng trình duyệt, hoặc mất mạng với giọng qua mạng (`localService: false`), thì phát file ngay. `fakeSpeech()` nhận `localService` cho từng giọng.

- Hàm async có dấu "đang chạy" (`let dangGui: Promise | null`): đừng xoá dấu trong `finally` của chính hàm đó. Khi không có `await` nào, hàm chạy xong đồng bộ, `finally` chạy trước phép gán, dấu kẹt mãi. Gán trước rồi xoá bằng `lan.then(xoa, xoa)` (mẫu ở `ghiSau.ts`).
- Kho trạng thái ngoài React (biến của module có danh sách người nghe): đọc bằng `useSyncExternalStore`, đừng `useState` + đăng ký trong `useEffect` (lỡ thay đổi tới giữa lúc vẽ và lúc nghe). Test hỏng kiểu này chỉ lộ khi máy bận: thử `taskset -c 0,1 npx vitest run`.
- Test gọi API (`getJson`) rồi mới mở trang quản trị bằng Livewire: middleware `auth:sanctum` đã đổi guard mặc định sang `sanctum`, nên `actingAs($nhanVien)` không đặt người cho guard `web` và `NhatKy` không ghi. Viết `actingAs($nhanVien, 'web')`.
- Thay chuỗi bằng Python `str.replace` khi chuỗi có ở nhiều chỗ (hai màn làm bài trong `LamBai.tsx`): kiểm `count == 1` trước khi thay.- Thẻ `<html>` có thuộc tính tuỳ chọn: viết liền dấu nháy (`lang="vi"@if (…) data-skin="l"@endif>`); viết có dấu cách thì khi tắt ra `<html lang="vi" >`, sáu test so nguyên chuỗi `<html lang="vi">` hỏng.
- Màu đọc bằng `getComputedStyle` trong Chrome ra dạng `oklch(…)`, không phải `rgb(…)`: test so màu thì so hai trạng thái với nhau, đừng so với một chuỗi `rgb` cố định.
- `AnhThe` rộng hết khung chứa (`w-full`): đặt cạnh chữ thì bọc trong một khối có bề ngang, không thì chữ bị ép còn một cột hẹp.
- Phần tử chứa `sr-only` nằm giữa chữ: Playwright ghép tên đọc có thêm dấu cách ("Plural , đã đọc"), Testing Library thì không. Tìm bằng biểu thức có ` ?`.
- Đưa tiêu điểm tới kết quả vừa hiện: dùng `useLayoutEffect`. `useEffect` chạy sau một nhịp nên test hỏng ngẫu nhiên khi máy bận, và trình đọc màn hình đọc trễ.
- Khối có `overflow-hidden` mà bên trong có thứ nhận tiêu điểm hoặc mở thêm ra: trình duyệt cuộn bên trong khối và đẩy mất phần trên. Dùng `overflow-clip`, hoặc bo góc ở phần tử con.
- Ô nhỏ (28px trở xuống) mang `rounded-md` trông thành hình tròn: dùng `rounded-[8px]` hoặc nhỏ hơn.

**CI và máy người dùng**

- `latest-ci-*.txt` trên nhánh `ci-results` là của lần chạy mới nhất, có thể là commit khác. `xem_ci.py` đã so mã commit.
- Đẩy lần nữa lên cùng nhánh thì lần chạy trước bị huỷ.
- Bước `composer audit` tự đỏ khi có lỗ hổng mới công bố, dù code không đổi. Có bản vá thì cập nhật qua nhánh `deps/**`; chưa có thì hỏi người dùng rồi ghi mã cảnh báo vào `config.audit.ignore` của `composer.json` kèm ngày, lý do và lúc nào gỡ. Đang có một ngoại lệ: openspout (23/12/2026), gỡ khi Filament nhận openspout 5; `ArchTest` canh để app không đọc file ODS, XLSX.
- Máy chủ alwaysdata có lúc chậm gấp vài chục lần (29/11: `du` mất 13 phút thay vì 11 giây, deploy bị huỷ hai lần). Lệnh chạy trên máy chủ trong deploy phải có giới hạn thời gian; deploy bị huỷ giữa chừng để lại thư mục dở trong `releases/`.
- `xem_ci.py` chỉ đọc workflow `ci`. Workflow `windows`, `nightly`, `ai-thu`, `phat-am-thu`: đọc file `latest-<workflow>-<job>.txt` trên `ci-results`, hoặc `gh run list --workflow <tên> --limit 3`.
- Script trong `setup\`: `.ps1` phải có BOM và CRLF, `.bat` chỉ chữ không dấu; sửa thì chạy workflow `windows`.
- Gói triển khai (`ci.yml`, bước Đóng gói) loại `*.md`, `tests/`, `tools/`: code chạy trên máy chủ không được đọc file ở đó. `import/` được giữ (trừ `*.py`), `import/huong-dan-claude.md` thêm riêng bằng `tar rf`.
- Ca thử chung `tests/chung/*.json` đọc ở PHP bằng `json_decode(..., true)`: `{}` thành `[]`. Ca cần đối tượng rỗng thì tạo bằng thao tác `xoa` trên đối tượng có sẵn.
- **Lỗi người dùng báo trên web thật thì dựng lại ở đúng vai của họ, trước và sau khi sửa.** Web thật đang tắt đăng nhập: mọi người, kể cả người dùng, là "khách xem thử" (`KhachXemThu`), và nhiều chức năng chặn khách. 22/12 người dùng báo "ấn vào đề luyện chỉ hiện các phần"; đợt 21 chỉ thử bằng tài khoản thử, sửa vị trí nút Bắt đầu, trong khi khách không hề có nút đó (`docs/viec-de-thi-dot-26.md` mục 1). Màn nào có nhánh `khach` thì e2e phải có kịch bản ở vai khách.
- **Khách xem thử dùng đủ tính năng (24/12/2026, người dùng yêu cầu).** `config('app.khach_day_du')` (env `KHACH_DAY_DU`, mặc định bật; `phpunit.xml` đặt `false` để các test cũ của khách chỉ xem còn đúng, test của khách đủ tính năng tự đặt `config(['app.khach_day_du' => true])`, xem `tests/Feature/KhachDayDuTest.php`). Ba hàm ở `KhachXemThu`: `la()` là "có phải tài khoản khách dùng chung không", `hanChe()` là "khách chỉ được xem", `chungDayDu()` là "khách đang dùng đủ tính năng". **Chặn khách ở phần học (lưu tiến độ, nộp bài, tạo nội dung riêng, AI) thì hỏi `hanChe()`; chỉ phần thuộc về một người mới hỏi `la()`**: hồ sơ, cài đặt (khách lưu ở trình duyệt), mua gói, xoá và xuất dữ liệu, đồng ý điều khoản, yêu cầu hỗ trợ, nhắc học, thống kê và thư, giới hạn tần suất theo IP. Hỏi nhầm `la()` thì khách vẫn bị chặn (sai về phía an toàn) nhưng người dùng lại gặp ngõ cụt.
  - Gói của khách đủ tính năng: mọi gói bậc 2 trở lên thay cho gói free (`QuyenLoi::cacGoi`). Lượt theo ngày của khách không bao giờ là "không giới hạn" (`QuyenLoi::TRAN_NGAY_KHACH`): mọi người lạ dùng chung một tài khoản nên một ngày cả web chỉ tốn bằng một tài khoản Premium.
  - AI của khách: mở khi AI bật chung, không theo danh sách thử. Ngày sinh và lời đồng ý là của từng trình duyệt, nằm ở cookie `khach_ai` (`App\Support\TaiKhoan\KhachRieng`, không mã hoá, khai ở `bootstrap/app.php`; có chữ ký HMAC theo APP_KEY nên chỉ máy chủ ghi ra được, tự viết hay sửa cookie thì coi như chưa khai), không ghi vào dòng users chung; dòng `consents` của khách là dấu vết của từng lần đồng ý. Test Pest không có Referer của app thì không qua lớp cookie của Sanctum: muốn thử đúng đường của trình duyệt thì gửi kèm Referer (`KhachDayDuTest`). Việc cần cổng AI mà chạy ở lệnh nền thì không có cookie: kiểm cổng ngay trong request, đừng kiểm lại ở lệnh nền.
  - `GET toi`: khách chỉ xem có `guest: true`; khách đủ tính năng có `shared: true` (không có `guest`, có `streak`). App: `toi.guest` ẩn nút lưu, nộp, AI; phần thuộc về một người hỏi `laKhachChung(toi)` (`state/taiKhoan.tsx`).
  - Dữ liệu học của khách là của chung mọi người xem thử (Cài đặt, mục Gói và tài khoản có lời dặn). `php artisan app:don-khach` xoá dữ liệu học của khách (kể cả bộ thẻ, thẻ tự viết, bài nghe riêng: `DonKhach::BANG_RIENG`; bảng mới có cột người học mà lệnh chưa xử lý thì `DonKhachTest` hỏng), chưa có lịch chạy tự động. Hệ quả của tài khoản chung cần nhớ khi làm màn mới: người vào sau thấy lượt làm đề đang dở, hàng ôn và bộ thẻ của người trước; trần 50 bộ thẻ, 50 bài nghe riêng là trần chung; giới hạn tần suất ghi kiểu `throttle:60,1,...` tính theo tài khoản nên cũng là chung (chỉ giới hạn `api` tính theo IP).
  - Test trình duyệt ở vai khách: `playwright.config.ts` chạy thêm một máy chủ với `XEM_THU=true` (cổng `E2E_PORT + 1`) cho dự án `khach`; kịch bản ở `tests/e2e/khach.spec.ts`. Các dự án khác bỏ qua file này.
  - Test Pest có cookie: `getJson`, `putJson`, `postJson` chỉ gửi cookie khi đã gọi `withCredentials()` (trình duyệt thật luôn gửi cookie cùng nguồn); cookie không mã hoá thì đặt bằng `withUnencryptedCookie`. Thiếu `withCredentials()` thì test thấy như chưa có cookie (24/12: bốn test AI của khách đỏ vì vậy, code không sai).

**Chế độ thi (đợt 26)**

- Trong test, vào phòng thi qua trang bìa (bấm "Bắt đầu thi" hay "Làm tiếp"): `TrinhThi` chỉ mở khi `duocVao(mã đề)`, vào thẳng đường `/thi` thì bị chuyển về bìa. Trang bìa dựng lại khi dữ liệu của đề đổi (`key` theo lượt đang làm và số lượt đã làm): nút lấy trước đó rời khỏi trang, tìm lại nút trong `waitFor`. Đầu mỗi test xoá ba chỗ nhớ: `quenHetChoTest()` (bài đang làm), `quenDeThiChoTest()` (tờ đề đã dựng), `quenDaTai()` (`useApi`).
- `findBy…` xong là bấm ngay thì có lúc cú bấm tới trước khi các `useEffect` của màn vừa hiện kịp chạy (máy CI bận). Việc mà cú bấm đầu tiên cần tới (đăng ký theo dõi kho trạng thái, dựng máy đọc) thì đặt trong `useLayoutEffect` (`PhongLam` với `ngheBai`, `useGiongMay`); ESLint cấm gọi `setState` thẳng trong thân effect nên không "lấy lại trạng thái" ở đó được. Khẳng định về thứ đặt trong `useEffect` (tên trang) thì bọc `waitFor`.
- Cỡ điện thoại trong Playwright là máy chạm: đang gõ ở ô tiếng Đức thì `ThanhNhap` hiện và ẩn mọi thanh `[data-an-khi-go]` (thanh dưới của phòng thi, nút dính đáy). Test gõ xong phải rời ô (`goXong` ở `tests/e2e/thi.ts`, hoặc bấm "Xong" của thanh nhập) rồi mới bấm nút ở thanh dưới; không thì cú bấm chờ tới hết giờ.
- `ShellL` đặt tiêu điểm vào `<main>` sau mỗi lần chuyển màn bên trong khung app. Màn tự đặt tiêu điểm vào tên trang (kết quả) chỉ giữ được khi đi tới từ màn toàn màn hình (trình thi); test đừng đòi tiêu điểm ở tên trang khi mở từ một màn khác trong khung.
- Đề có phần Nghe cần giọng tiếng Đức của máy: Chromium của CI không có, test gọi `giaGiongDoc(page)` trước khi mở trang (không có thì bìa mở phiếu "Máy chưa có giọng đọc tiếng Đức").
- Chạy thử một kịch bản e2e của chế độ thi tại máy mà không cần PHP: bản xem thử có `?ls=1` (đường dẫn sau dấu `#`, lịch sử thật), nên `toHaveURL(/\/de-luyen\/\d+\/thi$/)` và tải lại trang chạy được. Chép spec ra một thư mục tạm trong kho, thay đoạn đăng nhập bằng `page.goto('/tools/xem-thu/index.html?ls=1&ai=1&d=%2Fde-luyen%2F30')`, chạy bằng một `playwright.config.ts` tạm trỏ `baseURL` về cổng 5199. API giả quên điểm đã nộp khi tải lại trang và điểm AI là số cố định: điểm chờ đợi khác CI.
- `nop-bai` giới hạn 20 lần mỗi phút theo người (khách theo IP): test nộp nhiều lần liên tiếp thì chia ra nhiều tài khoản.
- Lớp bo góc chỉ có `rounded-sm` (6px), `rounded-md` (12px), `rounded-lg` (20px), `rounded-pill`; cỡ khác viết `rounded-[16px]`. Ở nền tối `--color-tim` trùng `--color-nhan`, `--color-tim-tint` là màu mơ nhạt (dùng cho lựa chọn đang chọn): nhãn trung tính dùng `bg-sunken`.
- Nút có `aria-label` mà bên trong có chữ nhìn thấy (ô của phiếu trả lời: số câu và ký hiệu đã chọn): nhãn phải chứa các chữ đó theo đúng thứ tự (WCAG 2.5.3), và giữa hai chữ nhìn thấy phải có khoảng trắng thật để trình đọc không dính chữ ("Câu 1, a: Im zweiten Stock." cho ô in "1" rồi "a").
- Trình duyệt tích hợp chạy trên máy và IP của người dùng: đừng gọi dồn API của web thật từ đó (25/12: gần 180 lượt GET liền nhau chạm giới hạn theo IP, 429).

**Hôm nay, Bài đọc, mục lục theo chương ở máy tính (sửa 26/12)**

- Bảng 14 ngày (`MuoiBonNgay` ở `components/HomNayChung.tsx`, vỏ L): 14 cột trên màn 375px chỉ rộng 17px, nên dưới `sm` tên thứ lấy ở bảy khoá hẹp `ngay.cnHep` … `ngay.t7Hep` (tiếng Việt CN, T2 …; tiếng Anh một chữ), từ `sm` mới là tên ngắn và chữ "Nay". Hai bản cùng nằm trong DOM (`sm:hidden`, `max-sm:hidden`): test tìm theo chữ thì dùng `data-thu`, `data-so-ngay`.
- Bài đọc (`screens/doc/BaiDoc.tsx`, hàm `Nguon`): không còn dòng "Nguồn: …". Chỉ còn `source.attribution` (khi giấy phép đòi ghi công) và link "bài gốc" của tin; không có cả hai thì không có chân bài. Khoá `doc.nguon` còn trong `vi.ts`, `en.ts` nhưng không dùng.
- `components/chuDe/XemChuong.tsx` ở máy tính (`useKhopMan(MAN_RONG)`, từ `56rem`): khung chương đang xem (ảnh bìa đứng yên bên trái, dưới ảnh là `ThanhDoan` với mũi tên chương trước, sau ở hai đầu; bên phải là tên chương, nút `cuoi` (tải về máy), các dòng) rồi tới kệ `KeChuong` (`aside` tên `tenKe`, lưới ô ảnh mọi chương). Bấm một ô: chương đổi tại chỗ, trang cuộn về khung (`scroll-mt-44`, mượt trừ khi giảm chuyển động), tiêu điểm vào tên chương; bấm ô đang xem cũng đưa khung về tầm nhìn. Cột danh sách có thanh cuộn riêng đã bỏ; `DanhSachChuong` chỉ còn dùng cho phiếu "Tất cả chương" của điện thoại. Hàng cuối (Tất cả chương, mũi tên, tải) chỉ dựng khi không phải máy tính. **Bốn màn dùng chung và cùng đổi:** Chủ đề, Hội thoại (`CayChuDe`), Nghe (`screens/nghe/Nghe.tsx`), Ngữ pháp (`screens/luyenTap/DanhSachNguPhap.tsx`). Test: `components/chuDe/XemChuong.test.tsx`; e2e nhánh máy tính của "Chủ đề (đợt 27g)" trong `giao-dien-l.spec.ts`. jsdom không khớp media nên test mặc định thấy bố cục điện thoại; muốn bố cục máy tính thì giả `matchMedia` như test này.
- Ảnh của ngày ở dải ngang (`KhungNgang` của `components/AnhNgay.tsx`; chiều cao khung và luật chọn ảnh: mục "bộ ảnh nghệ thuật" bên dưới). Chỗ cắt (`object-position`) do `chonChoCat` (`lib/anhNgay.ts`) tính từ khung đã đo: điểm giữ (`focus`) chỉ là gợi ý, phần nhìn thấy dời ít nhất khỏi đó sao cho vật của từ chính và nhiều vật có nhãn nhất nằm trọn trong khung (lề 48px, từ chính 72px); vật không chứa nổi thì tâm được đẩy ra ngoài khung (tới 11% chiều cao ảnh, không quá một phần tư khung, ít nhất 72px; không đủ chỗ thì để yên). `biMepCat`: vật nằm sát một mép khung mà ảnh còn tiếp ngoài mép đó thì nhãn của nó ẩn (bề rộng 0, `visibility: hidden`, bàn phím và trình đọc bỏ qua). Ảnh ẩn tới khi đo xong (`useLayoutEffect` cùng `ResizeObserver`) để không nháy chỗ cắt theo điểm giữ. Trang chủ (`trang-chu-l.blade.php`) vẫn cắt theo điểm giữ.
- Vị trí từ trong `database/data/anh-ngay.json` (`x`, `y`: tâm của vật, phần trăm của ảnh gốc) phải đo trên ảnh thật: nhãn ở Hôm nay đặt theo đó (trừ từ có `label`), và thẻ lật ở trang chủ lấy góc cận của ảnh tại đúng điểm đó (`lb-tc-can`). Workflow `soat-anh` (`tools/anh-ngay/soat.py`; tự chạy khi đẩy nhánh `work/**` có sửa file dữ liệu, công cụ hay workflow, hoặc `gh workflow run soat-anh.yml`) tải từng ảnh, vẽ tờ soát (lưới 10%, chấm số ở vị trí từng từ, dấu cộng ở điểm giữ) và ghi `to-NN.jpg`, ảnh sạch `anh/<mã>.jpg` (640px), `kich-co.json` vào `ci-results`, thư mục `anh-ngay-soat/`; báo cáo `latest-soat-anh-soat.txt` ghi ảnh nào không tải được và vì sao. Xem tờ soát: `git fetch -q origin ci-results && git show origin/ci-results:anh-ngay-soat/to-01.jpg > /tmp/to-01.jpg`. 26/12: soát 99 ảnh, sửa vị trí từ của 37 ảnh (một ảnh đổi cả điểm giữ); `bo-bien-thanh-pho` không tải được nên chưa soát.
- Sửa file dữ liệu ảnh xong, sau khi lên `main`: chạy `nap-anh` (`-f che_do=chay-thu` rồi `-f che_do=ghi`). Lệnh thay tên, mô tả, điểm giữ và **toàn bộ từ** của ảnh đã có theo file: vị trí kéo tay trong trang quản trị (Ảnh mỗi ngày) sẽ bị ghi đè, nên sửa vị trí thì sửa trong file.
- Bản xem thử (`tools/xem-thu/`) có thêm: `?tieng=en` (giao diện tiếng Anh như web thật), `?co=1.125` (cỡ chữ), `?tre=3000` (API trả chậm để xem khung chờ), `?anh=<mã>` (ảnh của ngày là một ảnh thật của file dữ liệu, kèm vị trí từ và điểm giữ; ảnh tải thẳng từ nguồn nên cần mạng: môi trường không ra mạng thì trong Playwright dùng `page.route` trả file `anh/<mã>.jpg` lấy từ `ci-results`). `chup.mjs` nhận biến `TIENG=en`, `CHU=1.125`.
- Soát một thay đổi về chỗ cắt ảnh trên cả 99 ảnh thật mà không cần trình duyệt: gói `lib/anhNgay.ts` bằng esbuild rồi gọi `chonChoCat`, `diemTrongKhung`, `biMepCat`, `xepNhan` với kích thước ở `kich-co.json` cho ba khung 980 × 304, 1280 × 397, 1920 × 420, đếm số nhãn hiện và vẽ lên ảnh sạch. Số của bản đang chạy: 171, 186, 161 nhãn hiện trên 262 (cắt theo riêng điểm giữ: 159, 159, 105, và 43, 33, 13 nhãn bị đẩy lệch khỏi vật).
- Kết quả 26/12 (bản `9ae6151`): CI trên `main` PHP 22/22, web 11/11 (Vitest 1.920, Playwright 433), deploy "✔ Web đã chạy bản 20261225195441-9ae6151", `giam-sat` 4/4. Trên web thật ở vai khách (chỉ xem): bảng 14 ngày ở 375px in "W T F S S M T …", cột 18px, chữ rộng nhất 11px, không đè nhau; bài đọc số 3 không còn dòng Source; Chủ đề ở 1280 và 980 là khung chương và kệ 13 ô, không còn vùng cuộn riêng; Hôm nay ở 980 đã cắt ảnh theo code mới nhưng nhãn còn theo vị trí cũ của database.
- **`nap-anh` với `che_do=ghi` là lệnh ghi lên database web thật: hỏi người dùng riêng cho bước này, kể cả khi việc đưa lên `main` đã được đồng ý trước** (26/12: chế độ tự động của Claude chặn lệnh khi chưa có lời đồng ý riêng). `chay-thu` thì chạy tự do: 26/12 in 100 dòng "sẽ cập nhật", kho ảnh dùng 69,3 trên 200 MB.
- Nguồn ảnh có thể biến mất: 26/12 `soat-anh` báo `bo-bien-thanh-pho` trả 404 ở cả bản 960px lẫn bản gốc (file trên Wikimedia Commons không còn mở được). Ảnh đã nạp vẫn nằm trên máy chủ nên web không hỏng, nhưng `nap-anh` với `tai_lai=co` sẽ không tải lại được ảnh đó và giấy phép không còn kiểm được ở nguồn: báo người dùng để quyết định thay ảnh.
- 26/12 05:59 người dùng đồng ý, `nap-anh` `ghi` đã chạy (run 51861098856: "Tạo mới 0, cập nhật 100, bỏ qua 0"). Trên web thật ở vai khách: `/api/v1/anh-hom-nay` trả der Nebel 22/47, der Baum 73/38, die Bank 70/80; Hôm nay ở 980px và 1280px có nhãn der Nebel trên dải sương, der Baum trên thân cây, ghế nằm ngoài khung và nhãn của nó ẩn (ở 1280: chỗ cắt `50% 42.11%`, đúng số của test).
- Bẫy khi soát ảnh của ngày bằng script trong ô trình duyệt đang ẩn: trang nền không dựng khung hình nên `ResizeObserver` chưa gọi, ảnh và nhãn còn ở trạng thái chưa đo (`visibility: hidden`, chỗ cắt theo điểm giữ). Chụp màn hình trước (việc chụp buộc trang dựng một khung hình) rồi mới đọc DOM.

**Ảnh của ngày: bộ ảnh nghệ thuật hợp với khung (26/12)**

- Người dùng 26/12, hai lần. 06:06, kèm ảnh chụp Hôm nay trên máy tính chỉ có hai nhãn: "ảnh vẫn không hiển thị đủ 3 từ trong hình vui lòng chỉnh lại / tìm ảnh khác". Lần đó mình chỉ đặt lại từ của 80 ảnh cũ (commit `b84226baf`, chưa lên web). 07:44: "vấn đề không nằm ở nhãn mà nằm ở ảnh không phù hợp với tỉ lệ của khung, những yếu tố chính trong bức ảnh bị cắt mất. bạn hãy tìm cho tôi những bức ảnh mới, yêu cầu ảnh mang tính nghệ thuật thay vì tìm ảnh chụp 1 vật cụ thể". **Từ nay ảnh được chọn vì hợp với khung và vì đẹp, từ vựng tính sau.**
- **Bộ mới: 91 ảnh, 273 từ** (59 ảnh CC0, 12 ảnh Public Domain, 20 ảnh Unsplash; 54 ảnh có địa danh), đứng đầu `database/data/anh-ngay.json`. 100 ảnh cũ còn trong file với `"status": "off"`: lệnh nạp tắt chúng trên web, file và chữ giữ nguyên, bật lại được trong trang quản trị. Ảnh cũ chụp từng vật (ổ bánh, đôi giày, cái máy pha cà phê), vật cao hơn dải nhìn thấy nên bị cắt ở mọi màn máy tính.
- **Khung ở Hôm nay** (`LOP_KHUNG_NGANG` của `lib/anhNgay.ts`, dùng chung cho ảnh và khung xương): điện thoại 16:10; từ `md` `clamp(17.5rem, 31vw, max(26.25rem, min(25vw, 60vh)))`. Dẹt nhất là 4:1 (1680px trở lên), khi đó ảnh 3:2 hiện 37,5% chiều cao, 16:9 hiện 44%, 4:3 hiện 33%; ở 1536px (màn của người dùng) là 3,66:1, hiện 41%. Màn siêu rộng 21:9 cửa sổ thấp thì dẹt tới 4,5:1.
- **Dữ liệu một ảnh** có thêm hai khoá so với đợt 3:
  - `keep`: `[y trên, y dưới]`, dải ngang chứa trọn phần chính của ảnh. Lệnh nạp bỏ qua khoá này; test dùng nó để giữ luật "phần chính không bao giờ bị cắt". Phần chính cao hơn khung thì đổi ảnh, không nới số.
  - `label` của một từ: `[x, y]`, có khi vật là **nhân vật của ảnh** (mặt trời, ngôi nhà nhỏ, một người): nhãn đứng ngay trên vật thì che mất nó, nên nhãn đứng cạnh vật và `label` là chỗ của **mép nhãn gần vật**, từ đó nhãn toả ra phía xa vật (nhãn dài hay ngắn, tiếng Việt hay tiếng Anh, đều không đè lên vật). Không có `label` thì nhãn đứng ngay trên vật. 75 trên 273 từ có `label`. `x`, `y` của từ **luôn là tâm của vật** (vật cao mà hẹp như người thì lấy phần đầu, vai): thẻ lật ở trang giới thiệu phóng cận ảnh 310% tại đó (`lb-tc-can`), nên đừng dời `x`, `y` để né nhãn.
- Từ chính (`main`) là từ duy nhất có nhãn trên điện thoại, ở đó nhãn rộng gần nửa ảnh: lấy nhân vật của ảnh khi cạnh nó còn chỗ, không thì lấy một mảng rộng (trời, hồ, rừng).
- **Database:** `daily_photo_words` có thêm `label_x`, `label_y` (migration `2027_07_06_000001_cho_nhan_tu_tren_anh.php`, NULL là nhãn đứng ngay trên vật). API `anh-hom-nay` trả `words[].label` (`{x, y}` hoặc null). Form quản trị có hai ô "Mép nhãn cạnh vật" (điền thì phải đủ cả hai), bản xem trước vẽ chấm số ở tâm vật và ô chữ đứng cạnh vật.
- **Đặt ảnh và nhãn** là một hàm, `datNhan` của `lib/anhNgay.ts` (`AnhNgay.tsx`, test dữ liệu và công cụ đều gọi nó, đừng tính lại ở chỗ khác):
  - Chỗ cắt ảnh (`chonChoCat`) tính theo chỗ của các nhãn: lề đầy đủ (48px, từ chính 72px) không chứa nổi thì co dần về `LE_NHO` 36px; vẫn không nổi mới bỏ bớt. `focus` y chọn sao cho dải `keep` lọt khung với phần dư lớn nhất ở mọi bề ngang.
  - Chỗ của nhãn (`xepNhan`): ảnh có nhân vật thì `xepNeVat` thử mọi cách xếp mà không nhãn nào che nhân vật, lấy cách rẻ nhất (`giaCho`). Nhãn của nhân vật chọn chỗ trước, được sang phía khác của nó (phải, trái, trên, dưới) hay trượt dọc cạnh nó, giá rẻ; nhãn đứng trên vật nhích theo, bị đẩy hẳn khỏi vật thì đắt. Đặt `label` thì chọn phía **hướng vào giữa ảnh**: ở đó cỡ màn nào cũng đủ chỗ nên nhãn không phải sang phía khác (26/12: "die Hütte" ghi ở bên trái, sát mép ảnh, thì ở 768px nhãn bay lên trời). Không có cách nào (khung quá nhỏ) hoặc ảnh không có nhân vật thì như trước: đặt lần lượt, còn nhãn không có chỗ trong 72px thì `xepDanDoc` dàn theo chiều dọc.
  - Vì sao cần: chỗ nhãn ghi bằng phần trăm chỉ đúng ở màn lớn. Ảnh thu còn 350px trên điện thoại thì khoảng cách co lại mà nhãn vẫn to như cũ: soát 26/12 thấy 70 chỗ nhãn đè lên con thuyền, mặt trời, người. Nay là 0 ở mọi bề ngang.
- **Dưới ảnh:** tên ảnh và địa danh kèm tên nước bằng tiếng Đức ("Zermatt, Schweiz"; tên ảnh đã có địa danh thì chỉ ghi tên nước). Máy tính một dòng; điện thoại địa danh xuống dòng riêng, vì cùng dòng thì bị cắt cụt giữa chữ.
- **Phép kiểm tự động** `tests/js/anhNgayDuTu.test.ts` (Vitest, trong CI) chạy đúng code đặt ảnh và đặt nhãn của app trên file dữ liệu thật, cỡ ảnh ở `database/data/anh-ngay-kich-co.json`: dải `keep` của mọi ảnh nằm trọn trong khung (753px tới 2560px, và khung điện thoại 320 tới 767px); mọi từ có nhãn ở ngay vật của nó và không nhãn nào che nhân vật của ảnh (tới 3440px, điện thoại, tiếng Việt và tiếng Anh; màn Ảnh hôm nay 320 tới 620px); vật có tên nằm trong dải `keep`, `label` cách tâm vật không quá 20. Công thức chiều cao khung chép từ `LOP_KHUNG_NGANG`, có một dòng giữ hai bên khớp nhau.
- **Kiểm bằng trình duyệt thật** `tools/xem-thu/quet-anh.mjs` (đổi phông, kiểu nhãn, cách đặt ảnh thì chạy lại): mở từng ảnh một lần rồi đổi bề ngang cửa sổ, đọc nhãn thật trong DOM. 26/12, bộ mới, 91 ảnh: Hôm nay ở 16 bề ngang từ 320 tới 2560px (1.456 lượt tiếng Việt) và 6 bề ngang (546 lượt tiếng Anh), màn Ảnh hôm nay ở 7 và 4 bề ngang (637 và 364 lượt); không lượt nào thiếu nhãn, nhãn xa vật, nhãn che nhân vật, chồng nhau hay sát mép. Cả bộ ở chín bề ngang mất chừng sáu phút. Bản xem thử chạy nền quá 30 phút thì bị dừng, nên quét cả bộ thì bật nó với thời hạn dài; đừng quét hai tiến trình cùng lúc (hết bộ nhớ).
- **Thêm ảnh:** luật chọn ảnh, cách đo và mẫu ở `docs/prompt-tim-anh-hom-nay.md`. Đẩy nhánh `work/**` thì `soat-anh` tải ảnh bằng đúng link sẽ nạp, kiểm giới hạn của lệnh nạp rồi vẽ tờ soát (chấm ở tâm vật, khối nhãn đúng cỡ đứng cạnh vật, hai vạch xanh của dải `keep`); chép cỡ ảnh từ `anh-ngay-soat/kich-co.json` vào `anh-ngay-kich-co.json`, không thì test đỏ ở ca đầu. Công cụ tìm ảnh đẹp của đợt này (tìm trên Commons theo chủ đề, chấm điểm thẩm mỹ bằng CLIP, tìm dải hợp khung, vẽ tờ xem) ở nhánh `thu/anh-nghe-thuat`: `tools/anh-ngay/tim_dep.py`, `chu-de-dep.json`, `xem_unsplash.py`, `tai_chon.py`, workflow `thu-anh-*.yml`. Máy chấm chỉ để lọc thô; ảnh nào dùng cũng đã xem bằng mắt ở cỡ lớn.
- **Lệnh nạp** `app:nap-anh-ngay`: mục `"status": "off"` xét sau cùng (ảnh mới bật xong mới tắt ảnh cũ, web không lúc nào hết ảnh); có ảnh mới nạp hỏng mà số ảnh còn bật không hơn `anh_ngay.tranh_lap` thì chưa tắt ảnh nào và in cảnh báo, chạy lại lệnh là nạp tiếp. Tải ảnh gặp 429 hay 5xx thì chờ 1, 5, 15 giây rồi thử lại. Tắt ảnh đang nằm trong lịch thì ngày đó (kể cả hôm nay) tự bốc ảnh khác. `chay-thu` in "sẽ tạo", "sẽ tắt". Bật lại một ảnh cũ: xoá khoá `status` khỏi file rồi bật trong trang quản trị (lệnh nạp không tự bật ảnh đã có).
- Đưa dữ liệu ảnh lên web thật vẫn hai bước: lên `main` (deploy, có migration) rồi `nap-anh` `chay-thu`, `ghi`; cả hai đều hỏi người dùng (`ghi` hỏi riêng).
- **Kết quả 26/12** (người dùng 11:25: "đồng ý cả 2"): bản `525c44e` trên web thật, "✔ Web đã chạy bản 20261226051018-525c44e", migration 189 ms, `giam-sat` 4/4; `chay-thu` báo sẽ tạo 91, sẽ tắt 100; `ghi` (run 51901402154, cả lượt hai phút rưỡi) "Tạo mới 91, cập nhật 0, bỏ qua 0", đã tắt 100, kho ảnh 119,2 trên 200 MB. Ảnh hôm nay đổi ngay sang ảnh mới. Xem ở vai khách (chỉ GET): Hôm nay ở 1536px đủ ba nhãn, ở 390px một nhãn, màn Ảnh hôm nay ba nhãn, thẻ lật ở trang giới thiệu phóng đúng vật.
- Lần đẩy lên `main` đó web job đỏ một lần vì `tests/e2e/de-luyen-chung-chi.spec.ts` soát axe lúc trang còn cuộn mượt tới phần xem lại (`target-size` của nút "Làm lại"), chạy lại thì đạt. Đã sửa: bước soát nào đứng sau "Xem lại bài làm" thì gọi `choThoiCuon(page)` của `tests/e2e/thi.ts` trước.

**Giọng Lernbuch (26/12, `docs/viec-giong-lernbuch.md`)**

- Mọi chữ tiếng Đức lấy từ nội dung có file MP3 tạo sẵn; tên file tính từ chữ nên app không cần máy chủ gửi địa chỉ. Bật bằng file `bo-giong.json` trong thư mục audio; chưa có thì web như trước.
- Thêm nút nghe mới: gọi `nghe(chữ)`. Chữ đó lấy từ nội dung thì `lib/gomGiong.ts` phải gom được đúng chữ ấy; thêm một ca vào `gomGiong.test.tsx` (dựng màn thật, so chữ nút nghe đọc với chữ gom được). Đổi hàm cắt câu hay bỏ dấu nào mà nút nghe dùng (`tachCauMau`, `chuBaiMau`, `chuKhoiViDu`, `chuCuaViDu`…) thì tên file đổi theo: chạy lại `tao` rồi `chep`.
- Test cần tiếng: `fakeAudio()` (`resources/js/test/fakeAudio.ts`) cho file, `fakeSpeech()` cho giọng của máy, `datThuMucGiong('/audio')` để bật bộ giọng. Thẻ `<audio>` dùng chung cả app, nên một test chỉ gọi `fakeAudio()` một lần.
- iPhone chỉ cho phát tiếng trong cú bấm: đừng thêm `await` trước `play()` hay `speak()`; mã file tính bằng `sha1` đồng bộ cũng vì vậy.
- Đọc sai một từ: `python3 tools/giong/doc_chu.py "<chữ>"` để xem chữ gửi cho máy đọc, sửa `tools/giong/cach-doc.json`, chạy lại `tao`, `chep`.
- `.htaccess`: file giọng không có thì Apache trả 404 ngay, không gọi Laravel; file có thì trình duyệt giữ 30 ngày. Tạo lại một file cùng chữ thì người đã nghe có thể còn nghe bản cũ tới 30 ngày.

**Đổi ảnh bìa đỉnh núi (người dùng 26/12 22:01: "Tôi không thích tấm hình người đàn ông này lắm")**

- Ảnh `xong` (người đứng trên đỉnh núi) đã bỏ hẳn, thay bằng `dinh-nui` (núi trên biển mây trong nắng vàng; Pascal Debrunner, Unsplash License, nguồn ở `public/anh/bia/bia.json`). Có mặt ở: khối cuối trang giới thiệu, đầu trang bảng giá, đầu màn Gói, khối mời mở khoá (`CanGoi`), màn đơn đã trả, các màn học xong không có bìa riêng, chủ đề "Natur und Umwelt" (`t21`).
- **Thay một ảnh bìa thì đặt tên mới**, đừng ghi đè tên cũ: Apache không gửi `Cache-Control` cho `/anh/bia`, máy đã mở web có thể còn hiện ảnh cũ. Đổi tên thì sửa hết chỗ gọi: `lib/bia.test.ts` đọc mọi `bia('…')` trong code và báo tên không có thật (`bia()` trả null thì màn mất ảnh mà không báo lỗi), đồng thời báo file ảnh thừa trong `public/anh/bia/`.
- Ảnh phủ hết bề ngang màn hình cần bản 1920px: ghi `cac_rong` ở mục của ảnh trong `tools/anh-ngay/bia-chon.json`. Khung cao mà hẹp (khối cuối trang giới thiệu trên điện thoại) thì `sizes` phải tính theo chiều cao: `max(100vw, 57rem)` là 38rem cao nhân tỉ lệ 3:2.
- Chọn ảnh cho khối này: phần chính nằm ở nửa trên, nửa dưới bên trái tối và ít chi tiết vì chữ đứng ở đó; soi cỡ lớn xem có chữ, nhãn hiệu trên vật không (tấm khinh khí cầu đẹp nhất bị loại vì thân có tên một công ty).
- **Kết quả**: lên `main` và web thật 26/12 (người dùng 23:22: "đưa lên web"), "✔ Web đã chạy bản 20261226164525-7df9309", `giam-sat` 4/4. Đã xem ở vai khách (chỉ GET): trang giới thiệu ở 1536px và 390px, bảng giá, màn Gói, chủ đề Natur und Umwelt; hai file `xong-*.jpg` trả 404. Workflow `may-ao-thu` đỏ một lần vì Apache trên máy của GitHub không khởi động được, chạy lại thì đạt.

**Lời giải thích AI lưu chung (26/12, `docs/viec-giai-thich-chung.md`)**

- "Giải thích từ này" là chức năng AI duy nhất lưu câu trả lời cho mọi người: bảng `card_ai_explanations`, một dòng cho một thẻ và một tiếng giao diện. Đọc bằng `GiaiThichTu::lay()` (một thẻ) hay `coSan()` (nhiều thẻ, một truy vấn); đừng gọi `HoiAi` loại `word` ở chỗ khác.
- Từ 01/01/2027: không còn câu ví dụ AI (`examples` luôn rỗng); mọi danh sách đi qua `NoiDung::tomTat()` có `ai_explained: true` ở từ đã có bài lưu, đó là chỗ duy nhất được ghi "Miễn phí". Lời nhắc bản 2 và số đo hai model: `docs/viec-giai-thich-chung.md` mục 8.
- Đã có bản thì API trả ngay, không qua cổng AI: màn nào hiện `ai_explain` thì hiện cho cả người chưa bật AI. Chỗ mời bấm "Giải thích từ này" mới cần `coTabAi(toi.ai)`.
- Người khác cũng đọc bản đó nên prompt dùng cấp của thẻ (`GiaiThichTu::trinhDo`), không dùng `TrinhDoAi::cua($user)`.
- Test: lời giải thích nằm lại trong database, nên hai lần gọi liền nhau cho một thẻ thì lần hai không tới AI. Muốn đếm lượt AI thì xoá dòng giữa hai lần hoặc dùng `hoiTraTuAi()` của `AiCacheTest`. E2E: mỗi ca và mỗi cỡ màn hình một từ riêng.
- Ô câu ví dụ có nút nghe, bấm chữ để tra: `components/theTu/OViDu.tsx`. Phiếu báo lỗi dùng ở nhiều chỗ: `components/theTu/PhieuBaoLoi.tsx`.
- Phiếu đóng lại mà nút mở nó đã biến mất (chữ thay chỗ nút): tiêu điểm phải về khối chứa nó, đặt trong `useLayoutEffect` (`useOLai` ở `GiaiThichAi.tsx`).

**Trang giới thiệu, ngữ pháp công khai, bảng giá làm lại (27/12, `docs/viec-trang-cong-khai.md`)**

- Bậc thang ảnh sáu chặng: `<x-bac-thang :cac="[1,2,3]" ten="chang" …>` (chọn được) hoặc không có `ten`, có `:mo` (chỉ xem). Dữ liệu ở `App\Support\Chang`. CSS riêng của trang công khai: `resources/css/cong-khai.css`.
- Trang công khai không có script: thêm tương tác bằng `<details>`, ô chọn và `:has()`. Ẩn hiện nhiều lời nhắn thì xếp chồng một ô lưới và đổi `visibility` (lời đang hiện dùng `inherit`, để khối cha ẩn thì nó ẩn theo), đừng đổi `display`: khối đổi chiều cao thì trang nhảy.
- axe đo chữ nằm trong phần tử `position: fixed` bằng nền ở **giữa trang** chứ không phải nền ở chỗ nó đang đứng, nên thêm bớt một khối ở trang giới thiệu cũng có thể làm menu trong suốt bị báo tương phản. Menu có vệt nền riêng (`::before`) thì hết.
- `lang/en.json`: test `BanDichMayChuTest`, `ChangTest` báo chuỗi `__()` thiếu bản tiếng Anh; chuỗi không còn dùng thì xoá luôn.
- **Chạy đủ test ngay trong môi trường của Claude (từ 27/12):** xem mục 3, "Chạy test tại chỗ".

**Ảnh bìa nghệ thuật cho mọi chủ đề; chữ của gói Free (27/12, người dùng 07:20: "bở gói free tới cấp B2. tìm lại các hình ảnh cho chủ đề. yêu cầu nghệ thuật")**

- Trước đó chỉ K01 đến K12 có ảnh, 60 chương còn lại là ô sọc, chủ đề ngoài lộ trình mượn ảnh. Nay **108 ảnh, mỗi mục một ảnh riêng**: `ch-01` … `ch-72` (chương), `cd-t01` … `cd-t30` (Wortschatz nach Themen), `cd-p1` … `cd-p3` (Redemittel), `cd-gv`, `cd-ga`, `cd-gn` (Wörter mit Präpositionen), `cd-x1` … `cd-x6` (Extra vocabulary A1 … C2). 106 ảnh CC0, 2 ảnh phạm vi công cộng, đều từ Wikimedia Commons; nguồn, giấy phép ở `public/anh/bia/bia.json`. `lt-*`, `dinh-nui` giữ nguyên; `k04` chỉ còn là ảnh bánh cuộn của trang giới thiệu.
- Nối slug với ảnh: `biaTheoChuDe`, `biaChuong` ở `lib/bia.ts` (không còn bảng mượn ảnh). Test giữ: đủ 72 chương, đủ mọi mục đang có, không ảnh nào dùng hai lần. Nhập thêm chủ đề mới (slug `lw-t…`) thì thêm một ảnh `cd-t…`, chưa có thì ô sọc có số như cũ.
- Tìm ảnh: `tools/anh-ngay/tim_bia_dep.py` và `chu-de-bia.txt` (mỗi chủ đề một câu tả cảnh và vài từ khoá), workflow `thu-anh-bia`, ở nhánh `thu/anh-nghe-thuat`: hỏi Commons, chấm đẹp và hợp nghĩa bằng CLIP, vẽ tờ xem ở `ci-results:anh-bia-dep/` (cả lượt chừng 65 phút). Chọn bằng mắt, soi lại bản lớn trong khung 16:10 và khung vuông: bỏ ảnh có nhãn hiệu, chữ lớn, mặt người cận cảnh, và xem cả mô tả của file gốc (một ảnh đẹp bị bỏ vì tác giả đặt tên theo một bệnh).
- `focus` trong `bia-chon.json` là `object-position`, không phải tâm vật: tính từ tâm vật và bề rộng khung vuông, vì ô nhỏ (Lộ trình, Hôm nay) cắt vuông.
- Ô số trên ảnh có bóng nhẹ, ô của mục đang xem có viền sáng: ảnh mới có tấm rất sáng và rất tối nên ô số không viền thì lẫn vào ảnh.
- **Chữ của gói Free** đi theo quyền lợi `levels` của gói, không ghi cố định A1 nữa: `GiaGoi::khoangCap` (trang giá), `khoangCap`, `chuNoiDungFree` ở `lib/goi.ts` (bảng Gói, khối "thuộc gói Premium"). `[1,2,3,4]` ra "A1 đến B2", cấp rời nhau thì kể từng cấp, không cấp nào thì "Các bài mẫu". Web thật đang đặt Free mở tới B2; đổi trong trang quản trị thì ảnh bậc thang và chữ tự đổi.

**Năm trang của Kỹ năng, mỗi trang một kiểu riêng (27/12, người dùng 11:32; thiết kế ở `DESIGN.md` dòng "Sửa 27/12 lần hai")**

- `TrangThuVien` nhận thêm `rieng` (`KieuRieng`: `khoiDau`, `ve`, `luoi`) và `xuong`. Có `rieng` thì khối đầu chiếm cả bề ngang và mỗi bài vẽ theo `ve`; không có thì vẫn là khuôn hai cột cũ (Bộ đề nói, Sổ tay, Nghe ở cấp chỉ có bài lẻ…). Lọc, chia nhóm, cấp, trạng thái tải và lỗi vẫn do khuôn lo, đừng viết lại ở từng trang.
- Mảnh dùng chung: `components/thuVien/DauLon.tsx` (`DauLon`, `NutLon`, `TenBai`, `DauKetQua`, `XuongDauLon`), `Song.tsx` (dải sóng), `screens/viet/ToGiay.tsx` (`ToGiay`, `MatGiay`).
- API danh sách có thêm: `/doc` `code`, `teaser` (trọn câu, tối đa 220 ký tự; **bài thuộc Premium trả rỗng**), `/viet` `preview` (không bao giờ có đáp án), `/noi` `points`, `/de-luyen` `modules` (số phút từng phần thi, lấy từ `DinhDangThi`).
- Đề luyện viết tên dạng "… · Schreiben 01" thì `tachSo()` đổi thành tờ đề có số; tên khác khuôn thì vẫn là dòng chữ.
- Phần vẽ minh hoạ trên thẻ là `aria-hidden`; tên bài, cấp, độ dài, kết quả nằm trong tên của link nên test và trình đọc dùng như cũ.
- **Ảnh của bài đọc:** `ls-<cấp>-<số>` theo **cấp hiện trên web** (`biaBaiDoc()` ở `lib/bia.ts` đổi từ mã bài; bẫy: mười bài cuối cấp B1 có mã `lesen-b2-01` đến `-10`, bảy bài B2 là `lesen-b2-11` đến `-17`), 100 ảnh CC0 từ Wikimedia Commons, tìm và chọn như ảnh chủ đề. Nhập thêm bài đọc thì thêm ảnh cùng quy tắc tên; chưa có thì ô sọc có số.
- Ảnh trang Đề luyện đổi từ `lt-de` (phòng thi) sang `lt-thi` (bàn học trước kệ sách): dùng ở trang Đề luyện, bìa đề thi, Bộ đề nói, ô Prüfung của trang Kỹ năng.
- **Tám chỗ sửa giao diện 28/12/2026** (người dùng 16:07, nhánh `work/may-ao`; luật ở `DESIGN.md` "Sửa 28/12"). Trang giới thiệu: khối lộ trình cao `--cao` (một màn, 600 đến 820px) từ 1000px, chiều cao các bậc tính ngược từ bậc B2 vì B2 là bậc cao nhất nằm dưới khối chữ (`trang-chu.css`); bỏ hai câu cạnh thẻ lật và dải nhịp ôn minh hoạ cho chúng. `XemChuong` có `day` cho chương hơn 12 chủ đề (ảnh nhỏ cạnh tên, ba cột hết bề ngang; điện thoại hiện 8 dòng rồi nút xem hết). `BaiDoc.tsx`: `DauBai` dùng ảnh riêng của bài (API `/doc/{id}` thêm `code`), `CauHoiTungCau` có `kin`. `ToGiay.tsx` đã bỏ. `DenHanTheoChuDe` hiện `DEN_HAN_SAN` = 3. Link "n từ trong ảnh" của Hôm nay nằm cạnh lời chào.

## Giao diện 29/12: vừa một màn máy tính, bớt chữ (nhánh `work/may-ao`)

Mười ba chỗ người dùng nêu 29/12 01:17. Luật rút ra ở `DESIGN.md` "Sửa 29/12".

- **Trình học** (`screens/khoaHoc/hocBai/`): máy tính có cột các bước (`CacBuocHoc.tsx`), điện thoại mở bằng nút ở đầu trang. Bỏ mọi link sang chủ đề, bài ngữ pháp, chép chính tả, trang cả bài; trang cả bài `/khoa-hoc/K01/S01` vẫn mở được bằng địa chỉ. Hai điểm ngữ pháp ngắn đứng cạnh nhau (`gomTrang`, `uocCao` ở `lib/hocBai.ts`). Bộ bài tập chưa làm thì vào thẳng câu đầu (trừ bài tự kiểm); đường bỏ qua là mục "Xong bài" của danh sách bước. Lời thoại của bài nghe đi kèm bước nghe (`kem`). Lời mở đầu ngắn hơn 160 chữ không thành một bước.
- **Câu hỏi bài đọc, nghe hiểu**: máy tính hiện mọi câu trong một khung, chọn là chấm (`components/CauHoiCaTrang.tsx`); điện thoại vẫn từng câu (`CauHoiTungCau.tsx`). Test trình duyệt: `laCaTrang`, `chonDap` ở `tests/e2e/tungCau.ts`.
- **Viết, Nói, bài ngữ pháp**: `components/KhungLam.tsx`. Bài viết có hai mặt "Bài viết của bạn" và "Kết quả x/y". Bộ đề nói mỗi lúc một phần. Bài ngữ pháp trên máy tính chia thành màn, mỗi màn vài điểm vừa chiều cao cửa sổ (`lib/xepPhan.ts`), nút "Phần kế" (`toiPhan` ở `tungCau.ts`).
- **Trang giới thiệu**: ảnh và câu của "Một câu, sáu cách học" đổi theo ngày, bảy câu cùng khung "Ich … eine … und einen …" (`app/Support/CauKyNang.php`, file đọc ở `public/am-thanh`). Thêm câu thì tạo file đọc và đo mốc từng từ.
- jsdom không có `matchMedia` nên test đơn vị chạy bố cục điện thoại; muốn bố cục máy tính thì gọi `giaManRong()` (`resources/js/test/manRong.ts`).
- Chữ mới bấm nghe được (ô chữ cái, ô âm, câu hay dùng ở bài tổng quan) chưa có file đọc sẵn thì dùng giọng của máy; muốn có thì chạy `giong-doc` `tao` rồi `chep` (`chep` hỏi người dùng trước).

## Dãy núi A1–C2, ảnh cho màn trống, ảnh thẻ từ đợt 3 (30/12, người dùng 01:25, nhánh `work/may-ao`)

- **Bậc thang là một dãy núi liền** (`resources/css/bac-thang.css`, `<x-bac-thang>`): sáu ảnh khác nhau (người dùng 30/12 04:52: "6 tấm khác nhau cắt thành 1 dãy núi") ghép thành một file `public/img/chang/day-nui6-*.jpg` bằng `tools/anh-chang/ghep_day_nui.py` theo `design/anh-day-nui.json` (cột cắt của từng ảnh; độ cao sườn núi ở chỗ nối là `MOC`), chỗ nối nằm trong khe; sáu bậc rộng bằng nhau nhìn vào file đó, ảnh rộng bằng cả bậc thang (`100cqw`), bậc thứ n dịch ảnh sang trái n bậc. Bậc đang chọn chỉ sáng lên, không nở ra: nở là đứt dãy núi. Các số 26, 6,8, 8,5cqw đo theo sườn núi; đổi ảnh thì giữ `MOC` và đặt tên file mới. Tìm ảnh có sườn đi lên đúng độ dốc: `tools/nui/suon.py` trên nhánh `thu/anh-tu-vung`. `--bac-cat` cắt chân mọi bậc ở chỗ thấp. Trang giới thiệu trên máy tính: chữ rộng tới hết bậc B1 nên chiều cao tính ngược từ B1. Đừng ghi ảnh này vào `design/anh-chang.json`: workflow `tai-anh-chang` tải lại theo file đó.
- **Ảnh cho màn chưa có ảnh** (`components/AnhPhu.tsx`): `AnhPhu` (ảnh trang trí, alt rỗng) và `KhoiCoAnh` (ảnh một bên, chữ và nút một bên). Đang dùng ở Tra từ lúc ô tìm trống, Sổ tay và Bộ thẻ lúc trống, Trợ giúp, trang không tìm thấy; khối đầu của ngữ pháp công khai có ảnh ở nửa phải (máy tính). Tên ảnh lấy trong `lib/bia.ts`, test báo khi gõ sai.
- **Ảnh thẻ từ đợt 3**: `docs/ke-hoach-anh-tu-vung.md` mục 9.

## Vừa tầm mắt, từ vựng một thẻ, bài đọc ba chặng, ảnh cho mọi thẻ A1, A2 (30/12, người dùng 05:50, nhánh `work/may-ao`)

- Luật ở `DESIGN.md` "Sửa 30/12 lần hai". **Trang giới thiệu và trang Hôm nay không được đổi**: hai trang giữ bo góc cũ bằng lớp `lb-bo-cu` (thanh trên, `HomNayL`) và khối `html:root` ở `trang-chu.css`. Khối đó phải đứng sau `@import`: đặt trước thì trình duyệt bỏ cả `bac-thang.css`.
- Biến mới `--lam-max` (`design/tokens.css`). Khung: `KhungLam`, `lb-hai`, `lb-hai-xong`, `lb-cot-canh`, `lb-co-cot` ở `app.css` có bề rộng và chiều cao tối đa.
- **Từ vựng của bài** (`HangThe`): `vong` là các thẻ của vòng này, `vt` là chỗ đang đứng, `tl` là câu trả lời. Phím nghe ở `window`; nút khác đang có tiêu điểm thì để trình duyệt bấm nút đó. Flashcard (`Hoc.tsx`) cũng lật qua lật lại bằng Space, không còn tự chấm Tốt.
- **Bài đọc** (`BaiDoc.tsx`): `?chang=tu|bai|hoi`. `CacTrang` đo từng đoạn rồi chia trang bằng `chiaTrang` (`lib/xepPhan.ts`); điện thoại không chia. Trên máy tính, khung câu hỏi đã mở thì giữ lại (ẩn) khi lật về bài.
- **Câu hỏi trên máy tính** (`CauHoiCaTrang`, dùng cả ở nghe hiểu): `gomCau` ba câu một trang, câu ghép và xếp thứ tự đứng một mình. Test trình duyệt: `sangChang`, `hienCau`, `moCauHoi` ở `tests/e2e/tungCau.ts`.
- Ảnh thẻ từ đợt 4 và hình tự vẽ: `docs/ke-hoach-anh-tu-vung.md` mục 10.
- **Lên `main` và web thật 30/12 (bản `4b59809`)**, kèm tiêu đề cỡ vừa (`DESIGN.md` "Sửa 30/12 lần ba"). Cỡ chữ cũ của trang giới thiệu và Hôm nay giữ ở cùng hai khối với bo góc. Kiểm bằng cách so ảnh chụp trước, sau từng điểm ảnh.
- Test bấm phím ngay sau khi nút sáng lên có thể bấm trước lúc màn gắn phím (`LoiThoai.test.tsx` trượt một lần trên CI): thêm `await act(async () => {})` trước lần bấm đầu.

### Thẻ, bảng, khung vừa nội dung (30/12, người dùng 11:54 và 11:58, nhánh `work/may-ao`)

- Luật ở `DESIGN.md` "Sửa 30/12 lần bốn". Lên `main` và web thật 30/12 (bản `2c31662`).
- **Phiên Flashcard** (`Hoc.tsx`): hàng là các lượt `{k, id}`, `pos` là chỗ đang đứng, `daCham[k]` là lượt đã chấm. Mũi tên (nút dưới thẻ, phím ← →) đi qua mọi thẻ mà không chấm; phiên chỉ xong khi mọi lượt đã chấm. Nút Tạm ngưng trong phiên đã bỏ (người dùng yêu cầu); vẫn còn ở nút ba chấm của trang thẻ và Sổ tay.
- **Câu ví dụ lặp**: cột ghi chú của bảng từ có khi là một câu nghiêng (`*Wir haben Umzugsstress.*`); `BuocTheTu` bỏ ghi chú kiểu đó vì thẻ đã có câu ví dụ kèm bản dịch.
- **Bảng** (`components/nguPhap/KhungVua.tsx`): đo rồi đặt `data-muc` 0 đến 7, kiểu nằm ở cuối `app.css`. Ô có `data-dai` (n, v, d) và `data-nhan`. Trang công khai không có script: `ThanBai::bocBang` ghi `data-xep`, `data-nhan`, kiểu ở `cong-khai.css`.
- `KhungLam`: khối đề không cuộn riêng; `deGon` bỏ dòng gạch đầu dòng trùng với ô đánh dấu. Hội thoại và lời thoại cuộn theo trang, máy phát dính đáy.
- `tools/soat-giao-dien/cuon.mjs 1536x730 /duong …`: mở từng màn (web chạy ở 127.0.0.1:8001), in khung nào còn cuộn, từ nào bị ngắt, trang nào tràn ngang.

## Câu chữ của giao diện (30/12, người dùng 10:46: dùng từ tự nhiên như người bản xứ)

- Tiếng Việt: xưng "bạn", app là "Lernbuch" hay "chúng tôi", không xưng "mình". Báo lỗi có lối ra: "Chưa lưu được, bạn thử lại nhé." Không nối hai vế bằng dấu chấm phẩy. Đếm viết "Câu 2/7", không "Câu 2 trên 7".
- Từ thống nhất: trình độ (không "cấp" khi đứng một mình), buổi học (không "phiên"), danh sách ôn (không "hàng ôn"), mức ghi nhớ (không "mức thuộc"), link (không "đường dẫn"), tính năng (không "chức năng"), âm thanh (không "audio"), sao chép (chép vào bộ nhớ máy), kích hoạt gói (không "mở gói"), tự kiểm tra (không "tự kiểm").
- Tiếng Anh: viết kiểu Mỹ (practice, color, license), dùng dạng rút gọn (don't, you've), "sample answer" (không "model answer").
- Lời dặn của câu gõ chữ theo đề (`nhanGo` ở `ChayBai.tsx`): có chỗ trống là "Điền vào chỗ trống", đề tiếng Việt hay tiếng Anh là "Dịch sang tiếng Đức", còn lại "Viết câu trả lời".
- Trang giới thiệu và trang Hôm nay giữ nguyên chữ (nhóm `homNay`, `homNayL`, `hopThe`, `goi.baoTruoc`).

### Dùng hết bề ngang (30/12, người dùng 14:29, nhánh `work/may-ao`)

- Luật ở `DESIGN.md` "Sửa 30/12 lần năm". Lên `main` và web thật 30/12 (bản `56edfbc`). Trang giới thiệu và Hôm nay không đổi.
- `ChangTu` (`screens/doc/BaiDoc.tsx`): chặng từ cần biết, ảnh rộng 18rem bên trái; bấm xem hết từ thì bỏ ảnh, danh sách ba cột.
- Bộ màu đêm sương (bốn tông theo artifact) chỉ là mô phỏng, người dùng không duyệt 30/12: giữ màu hiện tại, không hỏi lại.

### Không khung quanh chữ (30/12, người dùng 18:30, duyệt từng màn 19:01, nhánh `work/may-ao`)

- Luật và danh sách màn ở `DESIGN.md` "Sửa 30/12 lần sáu". Lên `main` và web thật 30/12 (bản `f489e66`). Lần đầu bước "Nạp khoá SSH" lỗi vì mất kết nối thoáng qua: `gh run rerun <id> --failed` là đủ.
- `DongMuc` mặc định không khung; màn còn giữ khung (Đề luyện, thư viện) truyền `khung`. `NutCap`, `ChonCapXem`, `NutHoc` có `tran` cho nút không viền.
- `XemChuong` có `rongDs` cho Hội thoại: ảnh hẹp, danh sách hai cột rộng.
- `KhoiGap` (`ChuongKhoaHoc.tsx`): phần gập của trang chương, là `<details>`.
- Bỏ: `TranNgang`, hình xem trước sáng tối ở Cài đặt, câu mẫu cỡ chữ, dòng "A1 · Truyện · 300 từ" và dòng mục tiêu của bài đọc.
- Kiểm màn không được đổi bằng cách so từng điểm ảnh trước và sau.

### Gập sẵn, chỉ tên, tắt tải về máy (31/12, người dùng 30/12 23:59, nhánh `work/may-ao`)

- Luật ở `DESIGN.md` "Sửa 31/12". Lên `main` và web thật 31/12 (bản `766e771`), người dùng đồng ý 01:20, kèm bỏ câu "Mất mạng vẫn học được…" ở trang giới thiệu.
- **Tắt tải về máy** (`app.tai_ve`, biến `TAI_VE`, mặc định `false`): `KhoaNoiDung::canTaiVe()` chặn hai API gói tải (`hoc/tai`, `bai-tap/tai`) với mọi người, cả khi gói mở hết; `Goi::gop` coi quyền lợi `offline` là không có nên bảng giá và màn Gói không kể; `/toi` có `no_downloads`, app hỏi bằng `choTaiVe()`. Code tải và dữ liệu giữ nguyên, bật lại bằng một biến. `phpunit.xml` và `playwright.config.ts` bật sẵn cho các test tải cũ; test khi tắt ở `TatTaiVeTest.php`, `TaiVeMay.test.tsx`.
- Cái đã tải từ trước: phần "Học khi mất mạng" ở Cài đặt chỉ hiện khi còn thứ để xoá hay kết quả chờ gửi.
- `ThanhDoan`: `xong` vẽ thanh liền, `chon` là vệt chỉ chỗ đang xem, `ngat` chỉ dành cho Hôm nay.
