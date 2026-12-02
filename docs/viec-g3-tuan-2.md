# G3 tuần 2: giao diện tiếng Anh mặc định, tiếng Việt là lựa chọn (danh sách việc)

Viết 29/11/2026, sửa 02/12 theo trả lời của người dùng. Nhánh `work/g3-tuan2`, tách từ `main` (`f5da991`); các commit sửa lỗi ngày 02/12 (vai trò của tài khoản quản trị cũ, `app:ai-thu`) đã lên `main` ở `4c9f148`; làm tiếp từ đầu nhánh. Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 2: các chỗ cần sửa đã dò sẵn và ghi kèm tên file, không cần dò lại.

**Xong tuần này thì có gì:** người mới vào thấy giao diện tiếng Anh (người dùng chốt 02/12: không dò tiếng của trình duyệt); ai cũng đổi được tiếng ở Cài đặt và ở trang đăng nhập, kể cả khách xem thử; chữ của app, trang tài khoản, thư, thông báo lỗi, câu hỏi thường gặp có đủ bản tiếng Anh; tên bài ngữ pháp có tên tiếng Anh; nghĩa trên thẻ ưu tiên tiếng đang chọn; AI được dặn trả lời bằng tiếng đang chọn; phần giải thích chỉ có tiếng Việt được báo rõ; nút nghe của từ đọc bằng cùng giọng với câu ví dụ (giọng trình duyệt, ưu tiên giọng nữ), file Piper lùi xuống làm dự phòng; quản trị cao nhất tự bật, tắt chức năng đăng nhập của website bằng một nút trong trang quản trị, không cần deploy. Trang quản trị vẫn tiếng Việt.

**Không làm tuần này:** diễn tập thay staging (`docs/viec-dien-tap.md`, làm sau tuần này); mọi việc cần khoá Gemini hay Azure thật; dịch máy bài ngữ pháp và giải thích bài tập (tuần 3); tên tiếng Anh của nhóm bộ bài (`group_name_en`: tên nhóm chỉ có trong database thật, để tuần 3 hoặc sửa tay ở quản trị); ghi chú trên thẻ; tiếng Trung; đường dẫn theo tiếng (`/en/...`); quản trị tiếng Anh; cột hay bảng mới; gói PHP hay npm mới; đọc, ghi hay cầm khoá; tự đưa lên `main`; tự chạy `dien-goi.yml`.

## 0. Tình trạng lúc soạn và việc còn treo

- `main` ở `4c9f148`, đã deploy 02/12 (bản sửa vai trò quản trị, có bản sao lưu).
- `dien-goi` đã chạy `ghi` trên web thật ngày 02/12 (953 dòng). Code vẫn phải chạy đúng khi các cột của tuần 1 trống (database thử không có dữ liệu gói).
- Người dùng đã đặt khoá Gemini và Azure (02/12); gói Free không tạo được site staging, nên đổi sang diễn tập trên bản sao database (`docs/viec-dien-tap.md`). Không việc nào tuần này chờ những thứ đó.
- Lộ trình G3 (mục 0 file tuần 1) đổi hai chỗ: staging rời khỏi tuần 2 và đổi thành diễn tập (`docs/viec-dien-tap.md`), làm sau tuần 2, trước tuần FSRS; tuần 3 (dịch máy) cần khoá Gemini, chưa có khoá thì đổi chỗ với tuần 5.

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `config/app.php`, `app/Support/NgonNgu.php`, `app/Http/Middleware/DatNgonNgu.php`, `bootstrap/app.php`, `routes/web.php` | chọn tiếng (1.2) |
| `ToiController`, `app/Actions/Fortify/CreateNewUser.php`, `tests/TestCase.php`, `playwright.config.ts` | 1.2, 1.9 |
| `lang/en/{api,auth,passwords,thu,validation}.php`, `lang/en.json`, `resources/views/welcome.blade.php`, `layouts/tai-khoan.blade.php` | mới, sửa (1.4) |
| `app/Support/HoTro/FaqMau.php`, `TroGiup.php`, `app/Filament/Pages/TrangTroGiup.php`, `database/migrations/2026_12_15_000001_faq_tieng_anh.php` | 1.4 |
| `resources/js/app/i18n/en.ts` (mới), `index.ts`, `vi.ts`, `main.tsx` | 1.3 |
| `resources/js/app/screens/CaiDat.tsx`, `state/store.tsx`, `state/taiKhoan.tsx`, `lib/luyen.ts`, màn bài ngữ pháp, màn làm bài, `BaiTap.tsx`, `BaiTap.php` | 1.5, 1.6 |
| `app/Support/Ai/HoiAi.php`, `SoanLoiNhac.php`, `AiController.php` | 1.7 |
| `database/du-lieu/goi-2911.json`, `app/Support/NhapNoiDung/DienGoi.php` | 1.8 |
| `resources/js/app/lib/amThanh.ts`, `amThanh.test.ts`, `resources/js/test/fakeSpeech.ts`, `tests/e2e/che-do.spec.ts`, `docs/tao-audio.md` | giọng đọc của từ (1.10) |
| `app/Support/QuanTri/DangNhapWebsite.php`, `app/Filament/Pages/TrangDangNhapWebsite.php`, `resources/views/filament/pages/dang-nhap-website.blade.php` (mới), `app/Http/Middleware/KhachXemThu.php`, `tests/e2e/quan-tri.spec.ts` | nút bật, tắt đăng nhập (1.11) |
| `public/manifest.webmanifest`, `tests/e2e/tieng-anh.spec.ts` (mới), test ở mục 3, `docs/huong-dan-lam-viec.md` | mới, sửa |

### 1.2 Chọn tiếng giao diện

- `config/app.php`: `'ngon_ngu_giao_dien' => ['en', 'vi']`; thêm `'ngon_ngu_mac_dinh' => env('NGON_NGU_MAC_DINH', 'en')` (web thật không đặt biến này nên là `en`; chỉ test đặt, xem 1.9; không thêm vào `.github/scripts/env-production.py`). Giữ nguyên `locale` và `fallback_locale` là `vi`: chữ thiếu bản dịch vẫn lùi về tiếng Việt; lệnh và job chạy ngoài request vẫn tiếng Việt.
- `NgonNgu::chon(?string)`: mã hợp lệ thì dùng, không thì `ngon_ngu_mac_dinh`. Thêm `NgonNgu::cuaRequest(Request): string`, theo thứ tự:
  1. đường dẫn hoặc `Referer` nằm dưới `/admin` → `vi` (trang quản trị luôn tiếng Việt, kể cả request cập nhật của Livewire; request từ app có `Referer` là `/app` nên không dính);
  2. người đã đăng nhập thật (không phải `KhachXemThu::la`) → `chon(ui_locale)`;
  3. cookie `ngon_ngu` hợp lệ;
  4. `ngon_ngu_mac_dinh`. **Không** đọc `Accept-Language`: trình duyệt để tiếng Việt vẫn thấy tiếng Anh cho tới khi tự đổi.
- `DatNgonNgu`: `App::setLocale(NgonNgu::cuaRequest($request))`; nếu cookie `ngon_ngu` khác tiếng vừa chọn và không phải trường hợp 1 thì `Cookie::queue`: một năm, đường dẫn `/`, SameSite Lax, **không** HttpOnly (app đọc bằng JS), không mã hoá (`$middleware->encryptCookies(except: ['ngon_ngu'])` trong `bootstrap/app.php`).
- Đổi tiếng, hai đường:
  - `PATCH /api/v1/toi` có `ui_locale` (đã có sẵn): người thật thì lưu vào tài khoản như cũ; **khách xem thử thì không lưu** (tài khoản khách dùng chung); cả hai đều đặt cookie. `ToiController::duLieu()['ui_locale']` trả `App::getLocale()`.
  - `POST /ngon-ngu` (web, có CSRF, `throttle:30,1`), ô `ma` thuộc danh sách: đặt cookie, người thật đang đăng nhập thì lưu `ui_locale`, rồi `back()`. Mã lạ: 422.
- Đăng ký: `CreateNewUser` ghi `ui_locale = App::getLocale()`. Tài khoản đang có giữ `vi`; mặc định của cột và của model giữ `vi` (không migration).
- Không đổi đường dẫn nào theo tiếng.

### 1.3 Từ điển tiếng Anh của app

- `en.ts`: `export const en: TuDien` (kiểu đầy đủ, không phải `BanDich`), cùng thứ tự khoá với `vi.ts` để `typecheck` bắt khoá thiếu. Đọc `vi.ts` theo ba đoạn 300 dòng, viết `en.ts` bằng một lần Write; không chạy prettier không tuỳ chọn (bẫy ở hướng dẫn).
- Tải lười: `main.tsx` lấy tiếng từ cookie `ngon_ngu` (hợp lệ) rồi mới tới `<html lang>`; là `en` thì `await import('./i18n/en')`, `themBanDich('en', en)`, `datNgonNgu`, đặt lại `document.documentElement.lang`, sau đó mới render. Không import tĩnh `en.ts` ở đâu khác (trừ test). `pwa.spec.ts` phải vẫn đạt; chunk `en` phải nằm trong danh sách file service worker giữ sẵn.
- Số nhiều: `t()` nhận dạng `'{n} card||{n} cards'`: chuỗi có `||` và tham số `n` là số thì `n === 1` lấy vế trước, còn lại lấy vế sau. Chỉ dùng trong `en.ts`.
- Tên tiếng viết bằng chính tiếng đó: thêm `ngonNgu.tenRieng: { en: 'English', vi: 'Tiếng Việt' }` vào cả hai từ điển, giá trị giống nhau.
- Giọng văn: tiếng Anh Mỹ, câu ngắn, chữ hoa đầu câu (không viết hoa từng từ), không dấu chấm than, không thuật ngữ máy. Từ tiếng Đức giữ nguyên.

| Tiếng Việt | Tiếng Anh |
| --- | --- |
| Hôm nay, Chủ đề, Ngữ pháp, Bài tập, Tra từ, Sổ tay, Hỏi AI, Cài đặt | Today, Topics, Grammar, Exercises, Dictionary, Notebook, Ask AI, Settings |
| thẻ, bộ thẻ, ôn, thẻ mới, đến hạn | card, deck, review, new card, due |
| Quên, Khó, Tốt, Dễ | Again, Hard, Good, Easy |
| Mới, Đang học, Quen, Khá, Thuộc, Thành thạo | New, Learning, Familiar, Solid, Known, Mastered |
| Hạt, Mầm, Lá, Nụ, Hoa, Quả | Seed, Sprout, Leaf, Bud, Flower, Fruit |
| chuỗi {n} ngày, xu, mục tiêu ngày | {n}-day streak, coins, daily goal |
| bộ bài, câu, phiên, đang sai, cả bộ | set, question, session, to fix, whole set |
| nghĩa, câu ví dụ, số nhiều, mạo từ, giống | meaning, example, plural, article, gender |
| tải về máy, không có mạng | download, offline |
| báo lỗi, liên hệ, trợ giúp | report a problem, contact, help |

### 1.4 Chữ ở máy chủ

- `lang/en/*.php`: đủ năm file, cùng khoá và cùng tham số (`:phut`) với `lang/vi`.
- `lang/en.json`: mỗi chuỗi tiếng Việt đang nằm trong `__('...')` ở `resources/views/**` và `app/Actions/**` có một dòng dịch (khoá là chuỗi tiếng Việt). Sáu khoá tiếng Anh của Laravel trong `vi.json` không cần dòng nào. Hai chuỗi chưa bọc `__()` ở `CreateNewUser.php` và `UpdateUserPassword.php`: bọc lại.
- `welcome.blade.php`: `<html lang>` theo tiếng, chữ bọc `__()`. `welcome` và `layouts/tai-khoan`: cuối trang có form `POST /ngon-ngu` với hai nút "English", "Tiếng Việt" (nút của tiếng đang dùng có `aria-current="true"`, mỗi nút có `lang`).
- Câu hỏi thường gặp: thêm `FaqMau::CAU_EN` (dịch đủ 12 câu); `TroGiup::napMau()` tạo cả `faq.en` khi chưa có; migration dữ liệu `2026_12_15_000001_faq_tieng_anh.php` gọi `napMau()` (mẫu: `2026_11_30_000001_trang_tro_giup_mau.php`), `down()` không làm gì. Trang quản trị Trợ giúp thêm ô chọn "Bản tiếng" (Tiếng Việt, Tiếng Anh); `TroGiup::luu` nhận thêm mã tiếng, mặc định `vi`.
- Nhãn trong `BaoLoi`, `LienHe`, các `Model` là chữ của quản trị: giữ nguyên.
- `manifest.webmanifest`: `"lang": "en"`, `"description": "Learn German from A1 to B2"`.

### 1.5 Màn hình

- Cài đặt, nhóm đầu trang: "Interface language" / "Ngôn ngữ giao diện", hai lựa chọn dạng radio hiện `ngonNgu.tenRieng.*` có `lang`. Chọn xong: `PATCH /toi {ui_locale}`, xoá kho `KHO_API` (`lib/offline.ts`; không đụng hàng chờ và gói đã tải), rồi `location.reload()`. Lỗi mạng: báo lỗi như các ô khác, không tải lại. Thêm `ui_locale` vào `HoSoMoi`.
- Nghĩa trên thẻ: `nghiaChinh` (`lib/luyen.ts`) thử tiếng giao diện trước, rồi tới các tiếng còn lại theo thứ tự cũ. Máy chưa lưu cài đặt và giao diện là `en`: mặc định `langs = { vi: false, en: true, zh: false }`; giao diện `vi` giữ mặc định cũ; cài đặt đã lưu không bị đổi.
- Giải thích chỉ có tiếng Việt: khi giao diện không phải `vi`, phần thân bài ngữ pháp và phần giải thích sau khi trả lời có `lang="vi"`, phía trên có một dòng chữ nhỏ `chung.chiCoTiengViet` ("Available in Vietnamese only for now."). Giao diện `vi` không hiện gì thêm.
- Nhãn loại câu (`extra.label` là chữ Việt trong dữ liệu): khi giao diện không phải `vi`, hiện nhãn theo `kind` lấy từ từ điển.
- Màn Bài tập: `BaiTap::danhSach` trả thêm `title_de`, `title_local` cho `lessons`; màn dùng `tenBai` (`lib/nguPhap.ts`) thay cho tách `title`.

### 1.6 Tên nội dung theo tiếng

Đã có sẵn và không sửa: `NoiDung::tenTheoNgonNgu` (chủ đề, chương, bộ thẻ, bộ bài), `NguPhap::tenTheoTieng`. Thiếu tên tiếng Anh thì hiện tên tiếng Việt, không để trống. Tuần này chỉ thêm tên tiếng Anh của bài ngữ pháp (1.8).

### 1.7 AI trả lời theo tiếng đang chọn

- Không thêm phiên bản prompt, không sửa bảng `ai_prompts`.
- `HoiAi` (quanh dòng 80): khi `App::getLocale() !== 'vi'` thì thêm `$thamSo['lang'] = <mã>` trước khi tính khoá bộ nhớ (`BoNhoAi::khoa` băm mọi tham số, nên câu trả lời tiếng Việt đã lưu không bị dùng nhầm; khoá cũ của tiếng Việt không đổi).
- `SoanLoiNhac::soan`: có `lang` khác `vi` thì nối vào cuối prompt hệ thống câu cố định `SoanLoiNhac::CAU_TIENG['en']`: `Người học đọc tiếng Anh, không đọc tiếng Việt: mọi lời giải thích, bản dịch và nghĩa viết bằng tiếng Anh, kể cả ở các trường có "vi" trong tên.` Tên trường trong khuôn JSON giữ nguyên.
- `AiController`: dòng 52 `'tiếng Việt'` đổi thành tên tiếng đang chọn (`NgonNgu::tenTrongLoiNhac()`: `tiếng Việt`, `tiếng Anh`); dòng 155 lấy nghĩa theo tiếng đang chọn, thiếu thì `vi`.
- Trang thử prompt của quản trị và lệnh `app:ai-thu` không đổi. Kiểm bằng AI thật để khi có khoá (ghi vào báo cáo cuối tuần).

### 1.8 Tên tiếng Anh của 219 bài ngữ pháp

- Thêm khoá gốc `lesson_titles_en` (`{slug: tên}`) vào `goi-2911.json`, đủ 219 bài. Dịch từ `title_vi` trong chính file đó; thuật ngữ ngữ pháp theo sách tiếng Anh (Akkusativ → accusative, Konjunktiv II giữ nguyên); không chấm cuối; tối đa 200 ký tự. Ghi lại file bằng đúng cách trình bày đang có: `git diff --stat` chỉ được thêm dòng.
- `DienGoi`: thêm khoá vào `KHOA`, thêm phần `bai_ten_anh` ("Tên tiếng Anh của bài ngữ pháp"), chạy **sau** phần `lessons`, điền khi `title_en` trống (từng cột, như bộ bài). Tên tiếng Anh do người dịch, chưa duyệt (không có cột đánh dấu, như ghi chú tuần 1).

### 1.9 Test hiện có vẫn chạy tiếng Việt

- Test hiện có giữ tiếng Việt bằng biến `NGON_NGU_MAC_DINH=vi`: thêm `<env name="NGON_NGU_MAC_DINH" value="vi"/>` vào `phpunit.xml`, và `env: { NGON_NGU_MAC_DINH: 'vi' }` vào `webServer` của `playwright.config.ts`. Không sửa `tests/TestCase.php`. Vitest không đổi (từ điển gốc vẫn là `vi`).
- Test của luật mới tự đặt `config(['app.ngon_ngu_mac_dinh' => 'en'])`; thêm một ca đọc chữ của `config/app.php` để chắc mặc định ghi trong file là `'en'`.
- `NgonNguTest` sửa theo luật mới, không xoá ca. `chuVietThang.test.ts`: cho phép `ngonNgu.tenRieng.vi` trong `en.ts`.
- Test tiếng Anh trên trình duyệt dùng **tài khoản thử riêng** có `ui_locale = en` và phiên riêng (thêm vào chỗ đang tạo tài khoản thử và `dang-nhap.setup.ts`, `phien.ts`): các test đang chạy song song dùng chung một tài khoản, không được đổi tiếng của tài khoản đó.

### 1.10 Giọng đọc của từ giống giọng đọc câu

Người dùng yêu cầu lại ngày 30/11. Làm đúng theo `docs/viec-giong-doc.md` (đã soát lại với code hiện tại; mục 1.2 của file đó là luật, mục 2 là việc và 10 ca test bắt buộc). Tóm tắt:

- `nghe()` trong `amThanh.ts`: đọc bằng giọng trình duyệt trước (`speak`, đã ưu tiên giọng nữ), nên từ và câu luôn cùng một giọng trên mỗi máy.
- File Piper không bỏ, chỉ là dự phòng: dùng khi máy không có giọng tiếng Đức, trình duyệt không có `speechSynthesis`, giọng báo lỗi, hoặc máy mất mạng mà giọng là giọng qua mạng (`localService === false`).
- `interrupted` không được rơi xuống file. Chức năng tải audio để học khi mất mạng giữ nguyên.
- Không đổi `AUDIO_GIONG`, không chạy workflow `audio`, không sửa PHP.

### 1.11 Nút bật, tắt chức năng đăng nhập của website

Người dùng yêu cầu ngày 02/12. Hiện nay đăng nhập bật hay tắt do biến `XEM_THU` trong `.env` quyết định (web thật đang để `true`: đăng nhập tắt, ai cũng vào bằng tài khoản khách dùng chung), muốn đổi phải deploy. Việc này cho quản trị cao nhất tự đổi trong trang quản trị. Mọi chỗ đọc trạng thái đã đi qua `KhachXemThu::bat()` (middleware, `FortifyServiceProvider` dòng 42), nên chỉ cần đổi nguồn của hàm đó.

**Nguồn trạng thái**

- `App\Support\QuanTri\DangNhapWebsite`:
  - `TEN = 'he_thong.dang_nhap'` (một dòng trong bảng `settings`, `value` là JSON `true` hoặc `false`; `true` = đăng nhập bật).
  - `bat(): bool`: có dòng và giá trị đúng là `true` hay `false` thì theo dòng đó; chưa có dòng, hoặc giá trị lạ, thì `! config('app.xem_thu')`. Nhờ vậy web thật giữ nguyên trạng thái hiện tại cho tới lần bấm đầu tiên, và các test đang đặt `config(['app.xem_thu' => true])` vẫn chạy như cũ.
  - `nguon(): string`: `'quan_tri'` khi theo dòng trong `settings`, `'env'` khi theo cấu hình.
  - `luu(bool $bat, User $nguoiSua): void`: người sửa không có vai trò `Role::CAO_NHAT` thì ném `AuthorizationException`; `upsert` dòng (mẫu: `CaiDatHoc::luuNguong`), ghi nhật ký `NhatKy::ghi('setting.update', null, [TEN => <trước>], [TEN => <sau>])`. Giá trị không đổi thì không ghi gì.
- `KhachXemThu::bat()` trả `! DangNhapWebsite::bat()`. Sửa lời chú thích đầu lớp: bỏ chữ "tạm thời", ghi nơi bật tắt mới. Không sửa gì khác trong middleware, route, `FortifyServiceProvider`.
- Hàm `bat()` được gọi một hai lần mỗi request: đọc thẳng database bằng khoá chính, không thêm cache.
- Không sửa `.env.example`, `.env.production.example`, `env-production.py`: `XEM_THU` từ nay chỉ là giá trị ban đầu khi chưa ai bấm nút.

**Trang quản trị**

- `TrangDangNhapWebsite`: slug `dang-nhap-website` (không trùng `/admin/login`), tiêu đề và nhãn "Đăng nhập của website", nhóm "Hệ thống", xếp sau Cài đặt AI.
- `canAccess()`: `auth()->user()?->hasRole(Role::CAO_NHAT) ?? false`. Chỉ vai trò cao nhất, **không** dùng quyền `settings.manage` (vai trò khác được gán quyền đó vẫn không thấy trang).
- Nội dung trang (mẫu trình bày: `tu-hay-tra.blade.php`, không dùng bảng):
  - Một dòng trạng thái có nhãn chữ, không chỉ dựa vào màu: "Đăng nhập đang **bật**: người học phải đăng ký, đăng nhập mới vào được app." hoặc "Đăng nhập đang **tắt**: ai cũng vào xem thử được bằng tài khoản khách dùng chung, không cần tài khoản."
  - Khi `nguon()` là `'env'`: thêm dòng "Đang theo cấu hình ban đầu của máy chủ; sau lần đổi đầu tiên sẽ theo lựa chọn ở đây."
  - Dòng cuối: ai sửa lần cuối và lúc nào (từ `updated_by`, `updated_at`; chưa ai sửa thì không hiện).
  - Một nút (Filament `Action` ở đầu trang, có `requiresConfirmation()`): đang bật thì nút là "Tắt đăng nhập", đang tắt thì "Bật đăng nhập". Hộp xác nhận nói rõ hệ quả:
    - Tắt: "Các trang đăng nhập, đăng ký, quên mật khẩu sẽ đóng. Người học đã có tài khoản không đăng nhập mới được cho tới khi bật lại; ai đang đăng nhập vẫn dùng tiếp. Trang quản trị không bị ảnh hưởng."
    - Bật: "Người đang xem thử sẽ được đưa về trang đăng nhập ở lần bấm kế tiếp. Tiến độ của tài khoản khách dùng chung được giữ nguyên."
  - Bấm xong: gọi `DangNhapWebsite::luu`, hiện thông báo "Đã bật đăng nhập" hoặc "Đã tắt đăng nhập", trang hiện trạng thái mới.
- Trang quản trị (`/admin/login` của Filament) không phụ thuộc trạng thái này: tắt đăng nhập của website không bao giờ khoá quản trị ở ngoài.
- Không làm: hẹn giờ bật tắt, bật tắt riêng đăng ký, thông báo cho người học, xoá tài khoản khách.

## 2. Việc

### Đợt 1: máy chủ

- [x] **T1. Chọn tiếng.** 1.2, 1.9.
- [x] **T2. Chữ ở máy chủ, trang tài khoản, trang chủ.** 1.4 (trừ câu hỏi thường gặp).
- [x] **T3. Câu hỏi thường gặp tiếng Anh.** 1.4.
- [x] **T11. Nút bật, tắt đăng nhập của website.** 1.11, test ở mục 3 dòng 10. Thêm `['dang-nhap-website', '/admin/dang-nhap-website', null]` vào danh sách trang của `tests/e2e/quan-tri.spec.ts`; **không bấm nút trong test trình duyệt** (các test chạy song song dùng chung một máy chủ, đổi trạng thái sẽ làm hỏng test khác).
- [ ] **Đẩy đợt 1.** CI xanh.

### Đợt 2: app

- [ ] **T4. `en.ts`, số nhiều, tải lười.** 1.3.
- [x] **T5. Cài đặt, nghĩa trên thẻ, dòng "chỉ có tiếng Việt", nhãn loại câu, màn Bài tập.** 1.5.
- [x] **T10. Giọng đọc của từ.** 1.10, làm theo `docs/viec-giong-doc.md` (T1 đến T4 của file đó; tích ô ở cả hai file).
- [x] **Đẩy đợt 2.**

### Đợt 3: AI, dữ liệu, kiểm

- [x] **T6. AI theo tiếng.** 1.7.
- [x] **T7. Tên tiếng Anh của bài.** 1.8.
- [x] **T8. `tieng-anh.spec.ts`, manifest.** Mục 3 dòng 6.
- [x] **T9. Tài liệu.** `docs/huong-dan-lam-viec.md`: bảng "Có thêm từ tuần 2 của G3", bẫy mới; dòng "Chữ giao diện" ở mục 2 và mục 4 sửa thành hai từ điển. `docs/huong-dan-alwaysdata.md`: một đoạn "Bật, tắt đăng nhập của website" (bấm ở trang quản trị, thay cho sửa `XEM_THU` rồi deploy).
- [ ] **Đẩy đợt 3**, thông điệp có `[anh]`. CI xanh rồi chạy bộ dò Impeccable và `nightly` như tuần 1 (lệnh ở mục 2 file tuần 1, đổi tên nhánh).

## 3. Tự kiểm tuần 2 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Khách, mặc định `en`: không cookie thì `en` dù `Accept-Language` là `vi-VN` hay `de`; có cookie thì theo cookie; cookie lạ bị bỏ qua. Mặc định ghi trong `config/app.php` là `en`. Người thật: theo `ui_locale`, cookie không thắng. `/admin` luôn `<html lang="vi">` dù nhân viên có `ui_locale = en`. Response có cookie `ngon_ngu` đúng tiếng, không mã hoá | `NgonNguTest` |
| 2 | `PATCH /toi {ui_locale: en}`: người thật được lưu; khách xem thử **không** đổi dòng tài khoản khách nhưng có cookie; mã lạ 422. `POST /ngon-ngu` tương tự. Đăng ký khi đang `en` thì tài khoản mới có `ui_locale = en` và thư xác minh bằng tiếng Anh | `NgonNguTest`, `ApiTaiKhoanTest` (thêm ca) |
| 3 | `lang/en` cùng khoá, cùng tham số với `lang/vi`; mọi chuỗi trong `__('...')` của view và `app/Actions` có trong `en.json`; trang đăng nhập, đăng ký, trang chủ hiện tiếng Anh khi `en`; `faq.en` có 12 câu, chạy `napMau()` hai lần không nhân đôi, `faq.vi` đã sửa không bị đè; quản trị sửa được bản tiếng Anh, có nhật ký | `BanDichMayChuTest` (mới), `TroGiupTest` |
| 4 | `en.ts` đủ khoá (typecheck), cùng tập `{tham số}` với `vi.ts` ở từng khoá, không còn chữ có dấu tiếng Việt (trừ `ngonNgu.tenRieng.vi`); số nhiều đúng với 0, 1, 2; thiếu bản dịch thì lùi về `vi` | `i18n.test.ts` |
| 5 | Cài đặt: chọn tiếng gọi `PATCH`, xoá `KHO_API`, tải lại; lỗi mạng thì không tải lại. `nghiaChinh` ưu tiên tiếng giao diện; mặc định `langs` theo 1.5, cài đặt đã lưu giữ nguyên. Dòng "chỉ có tiếng Việt" và `lang="vi"` hiện khi `en`, không hiện khi `vi`. Nhãn loại câu theo `kind` khi `en` | Vitest của `CaiDat.tsx`, `luyen.test.ts`, màn bài, màn làm bài |
| 6 | Trình duyệt, tài khoản tiếng Anh, hai cỡ màn hình: Hôm nay, Chủ đề, một bài ngữ pháp, Bài tập, Cài đặt không còn chữ Việt ở phần khung (điều hướng, tiêu đề, nút), không tràn ngang, đạt axe. Trang đăng nhập có cookie `ngon_ngu=en` là tiếng Anh, bấm "Tiếng Việt" thì đổi (máy chủ của test để mặc định `vi`, nên ca này tự thêm cookie). Năm màn tiếng Anh có trong bộ ảnh `[anh]`; Impeccable 0 lỗi | `tieng-anh.spec.ts` |
| 7 | AI: `en` thì prompt hệ thống có câu ở 1.7 và khoá bộ nhớ khác với `vi`; `vi` thì prompt và khoá y như trước (so chuỗi với bản hiện tại). Dịch: đích là "tiếng Anh" khi `en` | `SoanLoiNhacTest` hoặc test AI đang có (thêm ca) |
| 8 | `lesson_titles_en` đủ 219 slug trùng `lessons`; `--ghi` điền `title_en` trống, không đè tên đã sửa tay, chạy lại điền 0; file thật vẫn đúng các con số cũ; tám bảng tiến độ không đổi | `DienGoiLenhTest` (thêm ca) |

| 9 | Từ và câu cùng một giọng (so `voice.name`); không giọng Đức, giọng lỗi, hoặc mất mạng với giọng qua mạng thì phát file; `interrupted` không tạo `Audio`; đủ 10 ca ở mục 2 của `viec-giong-doc.md` | `amThanh.test.ts`, `che-do.spec.ts` |

| 10 | Chưa có dòng trong `settings`: theo `config('app.xem_thu')` (cả hai giá trị). Có dòng: dòng thắng cấu hình cả hai chiều (cấu hình tắt đăng nhập mà dòng bật thì app đòi đăng nhập, trang đăng nhập mở; và ngược lại khách vào được, trang đăng nhập về trang chủ). Giá trị lạ trong dòng thì theo cấu hình. Trang: quản trị cao nhất 200 và thấy mục trong thanh điều hướng; vai trò `admin`, `content_editor`, người học 403 và không thấy mục. Bấm nút (Livewire `callAction`): đổi trạng thái, dòng `settings` có `updated_by`, nhật ký `setting.update` có trước và sau; bấm lần nữa đổi lại. `DangNhapWebsite::luu` với người không phải cao nhất: ném lỗi, không ghi gì. Đăng nhập đang tắt: `GET /admin/login` vẫn 200 (không về trang chủ), quản trị cao nhất vẫn mở được trang và bật lại. `XemThuTest` hiện có đạt nguyên, không sửa ca nào | `DangNhapWebsiteTest` (mới), `quan-tri.spec.ts` |

## 4. Xong tuần 2 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan2`, không chạy `dien-goi.yml`.
4. Báo người dùng tối đa 8 dòng: mười mục tự kiểm đạt hay chưa kèm số test; việc lệch ở mục 5; thứ tự đưa lên web thật (hỏi đưa lên `main`; lần này có migration dữ liệu nên sẽ sao lưu trước; deploy xong chạy `dien-goi` ở chế độ `chay-thu`, đọc báo cáo, được đồng ý mới chạy `ghi`: lần `ghi` này điền luôn phần của tuần 1 nếu chưa chạy); việc còn chờ người dùng (database thử cho diễn tập, chọn giọng Piper nữ cho chỗ dự phòng). Danh sách đầy đủ việc của người dùng ở `docs/viec-cua-nguoi-dung.md`: việc nào xong hay phát sinh thì sửa file đó.

## 5. Ghi chú

Mỗi quyết định tự chọn ngoài file này ghi một dòng ở đây: ngày, việc, chọn gì, vì sao.

- 02/12 (người dùng chốt): người mới vào luôn thấy tiếng Anh, không dò tiếng của trình duyệt. Tài khoản đang có giữ `vi`. Vì thế test hiện có giữ tiếng Việt bằng biến `NGON_NGU_MAC_DINH=vi` (chỉ đặt trong `phpunit.xml` và máy chủ của Playwright), không bằng `Accept-Language`.
- 02/12 (người dùng chốt): chỗ dự phòng (file Piper) sẽ đổi sang giọng nữ. Việc này không thuộc tuần 2: chờ người dùng chọn giọng, rồi Fable chạy workflow `audio` và đổi `AUDIO_GIONG`.
- 29/11 (Fable): tiếng giao diện cũng là tiếng người học dùng để học (bộ `needs_base_lang`, nghĩa ưu tiên, AI). Chưa tách thành hai cài đặt.
- 29/11 (Fable): khách xem thử đổi tiếng bằng cookie vì tài khoản khách dùng chung; cookie không mã hoá để app đọc được, chỉ chứa mã tiếng.
- 29/11 (Fable): trang quản trị luôn tiếng Việt, nhận biết bằng đường dẫn hoặc `Referer` dưới `/admin` (không dựa vào API của Filament vì máy này không có `vendor` để kiểm).
- 29/11 (Fable): AI theo tiếng làm bằng một câu nối vào prompt hệ thống thay vì phiên bản prompt mới, để không đụng prompt người dùng đã sửa ở quản trị; chưa kiểm được bằng model thật.
- 29/11 (Fable): tên tiếng Anh của bài đặt vào `goi-2911.json` (trái với "không sửa" của tuần 1) để vẫn chỉ có một lệnh, một file, một lần chạy trên web thật.
- 02/12 (Fable): thêm việc T11 (nút bật, tắt đăng nhập) theo yêu cầu của người dùng. Trạng thái lưu ở bảng `settings`, chưa có dòng thì theo `XEM_THU`, để lúc deploy web thật không tự đổi trạng thái: đăng nhập vẫn tắt cho tới khi người dùng bấm nút. Chỉ vai trò cao nhất thấy trang, đúng lời người dùng; không tạo quyền mới.
- 30/11 (Fable): thêm việc T10 (giọng đọc của từ) theo yêu cầu của người dùng; chi tiết để ở `docs/viec-giong-doc.md` cho khỏi lặp. Máy không có giọng tiếng Đức vẫn nghe file Piper giọng nam cho tới khi người dùng chọn giọng nữ và đồng ý tạo lại audio.
- 02/12 (Opus, T1): đổi tiếng qua API dùng đường có sẵn `PUT /api/v1/toi/ho-so` (file ghi `PATCH /toi`, đường này không có). Cookie `ngon_ngu` đặt thẳng lên response (`headers->setCookie`) thay vì `Cookie::queue`: request API không qua `AddQueuedCookiesToResponse` khi không đến từ app (test, app di động sau này).
- 02/12 (Opus, T1): `NgonNgu::chon` với mã lạ lùi về tiếng mặc định (web thật: tiếng Anh), không còn về `app.locale`. Tài khoản đang có đều `vi` nên không ai đổi tiếng.
- 02/12 (Opus, T2): hai chuỗi ở `CreateNewUser`, `UpdateUserPassword` đã bọc `__()` sẵn, chỉ thêm bản dịch. Chân trang chủ giữ nguyên chữ "Bản <tên bản>" ở mọi tiếng vì bước deploy dò chữ này.
- 02/12 (Opus, T3): sửa câu 7 của `FaqMau::CAU` (tiếng Việt) cho khớp T10: từ và câu đều đọc bằng giọng trình duyệt. Chỉ đổi bản soạn sẵn cho database mới; `faq.vi` trên web thật giữ bản quản trị đang có. Nhật ký `tro_giup.sua` ghi thêm `ngon_ngu`.
- 02/12 (Opus, T5): khách chưa đăng nhập và khách xem thử đổi tiếng ở Cài đặt chỉ ghi cookie trong trình duyệt (cùng dạng `NgonNgu::cookie`), không gọi API; người có tài khoản riêng gọi `PUT /toi/ho-so` trước, lỗi thì không ghi cookie, không tải lại. Hàm tải lại trang gom vào `trang.taiLai` (`i18n/index.ts`) để test thay được.
- 02/12 (Opus, T5): số nhiều `'một||nhiều'` coi `n` là số ít khi `String(n) === '1'`, vì phần lớn chỗ gọi truyền `n: so(x)` (chữ, không phải số).
- 02/12 (Opus, T5): thân bài ngữ pháp gắn `lang="vi"` ở `<article>`; khối có sẵn bản tiếng Anh (`L.en`) vẫn có `lang` riêng ở từng dòng nên đọc đúng tiếng. Dòng "chỉ có tiếng Việt" vẫn hiện theo file, kể cả bài có vài khối tiếng Anh.
- 02/12 (Opus, T5): màn Bài tập giữ cách trình bày cũ (tên theo tiếng là dòng đậm, tên Đức nhỏ có `lang="de"`), chỉ đổi nguồn sang `tenBai`.
- 02/12 (Opus, T1): danh sách test bắt buộc của công cụ tự kiểm G1, G2 (`tools/tu-kiem/tu_kiem_g1.py`, `tu_kiem_g2.py`) đổi sang tên test mới, vì ba test cũ mô tả lúc chưa có tiếng Anh. `docs/tu-kiem-g1.json`, `tu-kiem-g2.json` là bản ghi cũ, để nguyên.
- 02/12 (Opus, T6): nghĩa gửi AI theo tiếng giao diện ở cả ba chỗ của `AiController` (Giải thích từ, Kiểm đáp án, Viết câu), không chỉ dòng 155, cho cùng một cách; thiếu nghĩa tiếng đó thì dùng nghĩa tiếng Việt. Tiếng Việt vẫn y như cũ.
- 02/12 (Opus, T7): tên tiếng Anh 219 bài do Claude dịch từ `title_vi` (và `title_de`), chưa duyệt. Tên cách và thì theo sách tiếng Anh (accusative, simple past, past perfect); Perfekt, Konjunktiv I/II, Mittelfeld, Nachfeld giữ tiếng Đức. File chỉ thêm dòng (`git diff --stat`: 221 dòng thêm, 0 dòng bớt).
- 02/12 (Opus, T8): tài khoản tiếng Anh cho test trình duyệt là tài khoản học số 19 của `NguoiHocThuSeeder` (`ui_locale = en`, đặt lại mỗi lần seed); test đăng nhập trong `tieng-anh.spec.ts` bằng trang đăng nhập như các test có chấm thẻ.
- 03/12, xong: CI php, web đạt ở `3fd3428`; nightly đạt cả MySQL 8.4, 9.7 và MariaDB 10.11, 11.4, 11.8; Impeccable 0 lỗi trên 161 trang (có 5 màn tiếng Anh). Chưa thử AI thật bằng tiếng Anh (cần khoá Gemini trên web thật, làm sau khi lên `main`).
