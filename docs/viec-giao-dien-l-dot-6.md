# Giao diện L, đợt 6: cổng bật công tắc và bật giao diện L trên web thật

Viết 16/12/2026, `main` ở `dabd2b9` (đợt 1 đến 5f đã lên `main`, công tắc giao diện đang tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 6. Không dò lại, không tra web, không bàn lại quyết định.

**Xong đợt này thì có gì:**

- Lệnh `app:giao-dien` và workflow `giao-dien` để bật (và lùi) giao diện chung của web thật mà không cần vào trang quản trị.
- Test trình duyệt cho ba trang công khai ở giao diện L (trước giờ chưa có: trang công khai không theo cookie xem thử).
- **Giao diện L được bật cho mọi người trên lernbuch.alwaysdata.net.** Giao diện cũ vẫn còn trong code để lùi được ngay.

**Người dùng đã đồng ý trong lời giao việc:** đưa lên `main` khi CI xanh, rồi bật giao diện L trên web thật. Không hỏi lại. Nếu bước kiểm sau khi bật (mục 1.4) hỏng thì lùi về giao diện cũ bằng chính workflow đó rồi báo, không thử bật lại.

**Không làm đợt này:** thư (email), 100 ảnh mẫu, logo, gỡ giao diện cũ khỏi code, sửa test cũ đang chạy ở giao diện cũ.

## 0. Tình trạng lúc soạn (đã kiểm trong code, không cần dò lại)

- Công tắc là dòng `he_thong.giao_dien` trong bảng `settings` (`app/Support/GiaoDien.php`): chưa có dòng thì `cu`. Database của CI không có dòng này, nên **mọi test hiện có vẫn chạy ở giao diện cũ sau khi bật trên web thật**; không test nào phải sửa.
- Khi giao diện chung là `l`: `app.blade.php`, `layouts/tai-khoan.blade.php`, `layouts/cong-khai.blade.php`, `welcome.blade.php` thêm `data-skin="l"`; trang chủ dùng `trang-chu-l.blade.php`. `tests/Feature/GiaoDienTest.php` đã phủ phần máy chủ (11 test). Trang quản trị (Filament) không đổi theo công tắc.
- Service worker (`resources/sw/sw.js`, `khungApp`) lấy khung app từ mạng trước và lưu lại mỗi lần lấy được: bật công tắc xong, người đang dùng thấy giao diện L ở lần mở trang kế tiếp; không cần build lại.
- Trang công khai dùng cùng `app.css` và các lớp `lb-dau`, `lb-logo`, `lb-vo`, `lb-le` như trang tài khoản (đã xem ở L, ổn). Khác biệt duy nhất giữa hai giao diện ở các trang này là thuộc tính `data-skin` trên `<html>`, nên test trình duyệt đặt thuộc tính đó ở phía trình duyệt là đủ (mục 3).
- `NhatKy::ghi` chỉ ghi khi `Auth::guard('web')` có người dùng là nhân viên: lệnh phải đặt người làm trước khi gọi `GiaoDien::luu`.
- Phiên Xoá nội dung giữ: `app/Console/Commands/XoaNoiDung.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `tests/Feature/XoaNoiDungLenhTest.php`, `.github/workflows/xoa-noi-dung.yml`, `docs/nhap-noi-dung.md`, `playwright.config.ts`. Không đụng.
- Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 6; giữ thêm `app/Console/Commands/GiaoDienLenh.php`, `tests/Feature/GiaoDienLenhTest.php`, `.github/workflows/giao-dien.yml`, `.github/workflows/ci.yml` (chỉ dòng `timeout-minutes` của job web)), commit có `[skip ci]`, đẩy.
- Không migration, không gói mới, không chữ mới trong `i18n`. Pint xếp `use` theo bảng chữ cái.
- **CI chậm:** job web khoảng 24 phút, trần 30 phút (đợt này nâng lên 40, mục 1.3). Gộp code, test, tài liệu vào **một lần đẩy**; chờ bằng `python3 tools/ci/xem_ci.py --cho --toi-da 570` (gọi lại tới khi có kết quả). Không đẩy commit nào có `[anh]`.
- Lỗi chập chờn trên CI đã biết, không phải do code: `tuan8.spec.ts:74` (`target-size`), `quan-tri.spec.ts` bản điện thoại nền tối, `DeLuyen.test.tsx` (tiêu điểm ở `h2`), `HieuNangG5Test.php` và `HieuNangAiTest.php` (đo p95), job không kéo được ảnh `mariadb`. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed -R DatdatItSn02/lernbuch`.

## 1. Quyết định đã chốt

### 1.1 Lệnh `app/Console/Commands/GiaoDienLenh.php` (mới)

```php
/** Đổi giao diện chung của website (giao diện L, đợt 6): chạy trên máy chủ bằng workflow giao-dien, thay cho nút ở trang quản trị. */
class GiaoDienLenh extends Command
{
    protected $signature = 'app:giao-dien {ma : l hoặc cu} {--thu : chỉ in sẽ đổi gì, không ghi}';

    protected $description = 'Đổi giao diện chung của website (l hoặc cu)';

    public function handle(): int
    {
        $ma = (string) $this->argument('ma');

        if (! GiaoDien::hopLe($ma)) {
            $this->error('Giao diện không hợp lệ: '.$ma.' (chỉ nhận l hoặc cu).');

            return self::FAILURE;
        }

        $nguoi = User::role(Role::CAO_NHAT)->where('is_staff', true)->orderBy('id')->first();

        if (! $nguoi instanceof User) {
            $this->error('Chưa có quản trị cao nhất nào: tạo bằng app:create-admin trước.');

            return self::FAILURE;
        }

        $truoc = GiaoDien::chung();
        $this->line("Giao diện chung: {$truoc} → {$ma} (ghi tên {$nguoi->name})");

        if ($this->option('thu')) {
            $this->info('Chạy thử: chưa ghi gì.');

            return self::SUCCESS;
        }

        Auth::guard('web')->setUser($nguoi);
        GiaoDien::luu($ma, $nguoi);
        $this->info('Đã ghi. Giao diện chung bây giờ: '.GiaoDien::chung());

        return self::SUCCESS;
    }
}
```

Tên lệnh tạo quản trị lấy đúng theo `CreateAdmin.php` (sửa chữ trong câu báo cho khớp `$signature` của nó). `User::role()` không dùng được với cách gắn vai trò của dự án thì viết lại truy vấn theo cách `CreateAdmin.php` và `hasRole` đang dùng, ghi vào mục 5.

### 1.2 Workflow `.github/workflows/giao-dien.yml` (mới)

```yaml
name: giao-dien

# Đổi giao diện chung của web thật (giao diện L, đợt 6): php artisan app:giao-dien trên alwaysdata. Bấm chạy ở
# Actions → giao-dien → Run workflow.
#   giao_dien: l (giao diện L) hoặc cu (giao diện cũ, dùng để lùi).
#   che_do: chay-thu (mặc định) chỉ in sẽ đổi gì; ghi thì đổi thật rồi kiểm ba trang.
# Báo cáo ghi vào nhánh ci-results (latest-giao-dien-giao-dien.txt).
on:
  workflow_dispatch:
    inputs:
      giao_dien:
        description: 'l: giao diện L; cu: giao diện cũ'
        type: choice
        options: [l, cu]
        default: l
      che_do:
        description: 'chay-thu: chỉ in; ghi: đổi trên web thật'
        type: choice
        options: [chay-thu, ghi]
        default: chay-thu

permissions:
  contents: write   # chỉ để ghi kết quả vào nhánh ci-results

concurrency:
  group: deploy-production
  cancel-in-progress: false

jobs:
  giao-dien:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    env:
      SSH_HOST: ssh-lernbuch.alwaysdata.net
      SSH_USER: lernbuch
      SITE_URL: https://lernbuch.alwaysdata.net
      GIAO_DIEN: ${{ inputs.giao_dien }}
      CHE_DO: ${{ inputs.che_do }}
    steps:
      - uses: actions/checkout@v4
      - name: Nạp khoá SSH
        run: |
          mkdir -p ~/.ssh && chmod 700 ~/.ssh
          printf '%s\n' "${{ secrets.ALWAYSDATA_SSH_KEY }}" > ~/.ssh/id_ed25519 && chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H "$SSH_HOST" >> ~/.ssh/known_hosts 2>/dev/null
      - name: Chạy app:giao-dien trên máy chủ
        run: |
          set -o pipefail
          case "$GIAO_DIEN" in l|cu) ;; *) echo "✘ giao_dien không hợp lệ" | tee /tmp/giao-dien.log; exit 1 ;; esac
          co="--thu"; [ "$CHE_DO" = ghi ] && co=""
          echo "== app:giao-dien $GIAO_DIEN ($CHE_DO), bản $(ssh "$SSH_USER@$SSH_HOST" 'basename "$(readlink -f ~/lernbuch/current)"')" | tee /tmp/giao-dien.log
          ssh "$SSH_USER@$SSH_HOST" "php ~/lernbuch/current/artisan app:giao-dien $GIAO_DIEN $co -n" 2>&1 | tee -a /tmp/giao-dien.log
      - name: Kiểm ba trang trên web thật
        if: inputs.che_do == 'ghi'
        run: |
          hong=0
          for duong in / /vi/preise /dieu-khoan; do
            so=$(curl -sS -L --max-time 20 "$SITE_URL$duong" | grep -c 'data-skin="l"' || true)
            echo "$duong: data-skin=\"l\" xuất hiện $so lần" | tee -a /tmp/giao-dien.log
            if [ "$GIAO_DIEN" = l ]; then [ "$so" -ge 1 ] || hong=1; else [ "$so" -eq 0 ] || hong=1; fi
          done
          [ "$hong" -eq 0 ] || { echo "✘ Có trang chưa theo giao diện $GIAO_DIEN" | tee -a /tmp/giao-dien.log; exit 1; }
          echo "✓ Ba trang đã theo giao diện $GIAO_DIEN" | tee -a /tmp/giao-dien.log
      - name: Ghi kết quả vào nhánh ci-results
        if: always()
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: bash .github/scripts/report.sh giao-dien "${{ job.status }}" /tmp/giao-dien.log
```

### 1.3 `.github/workflows/ci.yml`

Job `web`: `timeout-minutes: 30` thành `40` (bộ test trình duyệt đã dài tới 24 phút). Không đổi gì khác trong file.

### 1.4 Trình tự bật (sau khi `main` đã deploy xong bản của đợt này)

1. `gh workflow run giao-dien.yml -R DatdatItSn02/lernbuch --ref main -f giao_dien=l -f che_do=chay-thu`; chờ (`gh run list -R DatdatItSn02/lernbuch -w giao-dien -L 1`, `gh run watch <id> -R … --exit-status`); đọc `git show origin/ci-results:latest-giao-dien-giao-dien.txt` (sau `git fetch`): phải có dòng `Giao diện chung: cu → l`.
2. Chạy lại với `-f che_do=ghi`; chờ; đọc báo cáo: phải có `✓ Ba trang đã theo giao diện l`.
3. Bước 2 hỏng ở phần kiểm ba trang: chạy `-f giao_dien=cu -f che_do=ghi` để lùi, chờ xong, rồi báo người dùng kèm báo cáo. Hỏng ở phần SSH hay lệnh (chưa đổi gì): báo, không lùi.
4. Thành công: ghi kết quả (giờ bật, mã lần chạy) vào mục 5 của file này, `docs/viec-giao-dien-l.md` và `docs/phoi-hop.md` trên nhánh `work/giao-dien-l`, commit có `[skip ci]`, chỉ đẩy nhánh (không đẩy `main` thêm lần nữa).

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

- [x] 1. `docs/phoi-hop.md` (mục 0), đẩy với `[skip ci]`.
- [x] 2. Mục 1.1 và `tests/Feature/GiaoDienLenhTest.php`.
- [x] 3. Mục 1.2, 1.3.
- [x] 4. Test trình duyệt ở mục 3. Chạy `npm run typecheck`, `npm run lint`.
- [x] 5. Tài liệu: một dòng trong bảng lệnh của `docs/huong-dan-lam-viec.md` (lệnh `app:giao-dien` (`--thu`), workflow `giao-dien.yml`; web thật chạy giao diện L từ 16/12, database của CI vẫn giao diện cũ nên test mặc định ở giao diện cũ), bảng đợt trong `docs/viec-giao-dien-l.md` (dòng 6 trỏ tới file này: "lên `main` 16/12; bật bằng workflow `giao-dien` ngay sau khi deploy"), `docs/phoi-hop.md` (cùng câu đó). Đẩy một lần (không `[anh]`, không `skip ci`), đọc CI (php và web).
- [x] 6. CI xanh: đưa lên `main` (thông điệp commit không có chữ `skip ci`), chờ job deploy đạt.
- [x] 7. Mục 1.4.

## 3. Test

**`tests/Feature/GiaoDienLenhTest.php`** (Pest; dùng `nhanVien()`, `dongNhatKy()` của `tests/Pest.php`):

- Bật: có quản trị cao nhất tên "Quản trị Đạt"; `app:giao-dien l` thành công, in `Giao diện chung: cu → l`; `GiaoDien::chung()` là `l`; `GiaoDien::lanSuaCuoi()['ten']` là "Quản trị Đạt"; nhật ký `setting.update` có `before`/`after` đúng và `actor_id` là người đó. Chạy lại `l`: thành công, không thêm nhật ký. `app:giao-dien cu`: về `cu`, nhật ký thành 2 dòng.
- Có hai quản trị cao nhất: ghi tên người có `id` nhỏ hơn.
- `--thu`: thành công, in "Chạy thử", không có dòng `settings`, không có nhật ký.
- Lỗi: mã lạ (`xanh`) thất bại, không ghi gì; không có quản trị cao nhất nào (chỉ có nhân viên vai trò `admin` và một người học) thì thất bại, không ghi gì; quản trị cao nhất nhưng `is_staff` là `false` thì coi như không có.

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một `test.describe` cuối file, không đăng nhập: `test.use({ storageState: { cookies: [], origins: [] } })`):** một test "trang công khai ở giao diện L: bảng giá, mục lục ngữ pháp, một trang từ; sáng và tối; đạt WCAG, không tràn ở 320px":

- Ba đường: `/vi/preise`; `/vi/grammatik`; một trang từ lấy từ sitemap (`page.request.get('/sitemap.xml')`, lấy `<loc>` đầu tiên có `sitemap-wort-vi-`, tải file đó, lấy `<loc>` đầu tiên, dùng `new URL(...).pathname`).
- Với mỗi đường, mỗi `colorScheme` trong `light`, `dark` (`page.emulateMedia({ colorScheme })`), ở khung mặc định của project rồi khung 320 × 720: `goto`, đặt `document.documentElement.dataset.skin = 'l'` bằng `page.evaluate`, chờ `h1` thấy được, gọi `kiemMan(page, tên)`.
- Thêm một khẳng định ở `/vi/preise`: màu nền của `header` khác với lúc chưa đặt `data-skin` (đọc `getComputedStyle(header).backgroundColor` trước và sau khi đặt), để chắc bảng màu L có tác dụng ở trang công khai.
- `kiemMan` báo lỗi axe hay tràn ngang ở trang công khai: sửa trong `resources/css/app.css` bằng luật bắt đầu bằng `[data-skin="l"]` (hoặc lớp `lb-…` có sẵn), không đổi giao diện cũ, không đổi cấu trúc HTML của trang công khai (ETag và test `g5-tuan2` dựa vào đó); ghi vào mục 5.

## 4. Xong đợt 6 khi

1. Mọi ô ở mục 2 đã tích.
2. CI trên `main`: php, web, deploy đạt; workflow `giao-dien` (ghi) đạt và báo cáo có `✓ Ba trang đã theo giao diện l`.
3. Báo người dùng tối đa 7 dòng: giao diện L đã bật lúc nào, đã kiểm những trang nào; cách lùi (Actions → giao-dien → `cu` + `ghi`, hoặc trang quản trị "Giao diện website" → "Về giao diện cũ"); số test mới; việc lệch ở mục 5; nhắc: ai đang mở app sẽ thấy giao diện mới ở lần mở trang kế tiếp.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này, lý do, và kết quả bật công tắc.)

- Opus, kết quả bật: workflow `giao-dien` chạy 16/12 lúc 09:05 giờ Việt Nam (lần `chay-thu` 49698277169, lần `ghi` 49698401686), cả hai đạt. Lúc chạy thử thấy giao diện chung **đã là `l` từ trước** (`l → l`: có người đã bật ở trang quản trị "Giao diện website"), nên lần ghi không đổi gì và không thêm nhật ký; phần kiểm ba trang báo `✓ Ba trang đã theo giao diện l` (`/`, `/vi/preise`, `/dieu-khoan`).
- Opus, lúc làm: test trang công khai đạt ngay (sáng, tối, hai cỡ, 320px), không phải sửa CSS.

- Fable, lúc soạn: lộ trình cũ ghi đợt 6 gồm "chụp mọi màn, bộ dò, Lighthouse". Rút gọn vì: mọi màn L đã có `kiemMan` (axe WCAG 2.2 AA và tràn ngang ở 320px) từ đợt 2 đến 5f; hai lần khảo sát 15/12 và 16/12 chụp 54 màn không có lỗi axe; lần đẩy có `[anh]` làm job web vượt giờ. Phần còn thiếu thật sự là trang công khai ở L và cách bật không cần đăng nhập quản trị: đó là đợt này.
- Fable, lúc soạn: chưa chụp ảnh trang công khai ở L (cookie xem thử không có tác dụng ở đó). Dựa vào: cùng khung và cùng lớp với trang tài khoản đã xem. Sau khi bật, người dùng xem trực tiếp `lernbuch.alwaysdata.net/vi/preise`.
- Fable, lúc soạn: `public/manifest…` còn `theme_color` tím `#2d2364` (màu thanh của app đã cài lúc mới mở); trang đã có `meta theme-color` theo giao diện nên chỉ lệch trong lúc khởi động. Để sau.
- Fable, lúc soạn: web thật mới có một ảnh mẫu cho "Ảnh hôm nay" (đợt 5a); 100 ảnh (đợt 3b) và logo của người dùng vẫn chờ.
