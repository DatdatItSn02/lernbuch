# Giao diện L, đợt 27: dọn chỗ thừa và làm lại Hôm nay, Lộ trình, Ngữ pháp, Thẻ từ, Chủ đề, Cài đặt

**Trạng thái:** Fable soạn 23/12/2026 theo yêu cầu của người dùng (23/12, 11:36). **Chờ người dùng duyệt bản mẫu**, sau đó Opus làm theo file này. Chưa có dòng code nào của app bị sửa.

**Bản mẫu (chuẩn về bố cục, khoảng cách, màu):** `design/mau/dot-27/*.html`, dùng chung `chung.css`, `chung.js`, `icon.js`. Mở thẳng file bằng trình duyệt, hoặc chụp cả bộ ở 390px và 1280px: `node design/mau/dot-27/chup.mjs` (ảnh ra `/tmp/dot-27`, lệnh báo lỗi khi có phần tử tràn ngang). Chữ trong bản mẫu là chữ minh hoạ; chữ thật lấy từ dữ liệu và `i18n`.

| Bản mẫu | Màn thật | Bước |
| --- | --- | --- |
| `hom-nay.html` (`?mo=chuoi`: phiếu chuỗi mở) | `/hom-nay`, thanh trên `ShellL` | 27b |
| `lo-trinh.html` | `/khoa-hoc` | 27c |
| `chuong.html` | `/khoa-hoc/:chuong` | 27c |
| `ngu-phap.html` | `/ngu-phap/:slug`, bước Ngữ pháp của trình học, trang cả bài | 27d |
| `nghe.html` | `/nghe/:id/loi-thoai`, chép chính tả, nghe hiểu, bước Hội thoại | 27e |
| `the-tu.html` (`?mo=ghi&anh=1`: có ảnh, khung ghi âm mở) | `/tu/:ma` | 27f |
| `chu-de.html`, `chu-de-bai.html` | `/chu-de`, `/giao-tiep`, `/chu-de/:ma` | 27g |
| `cai-dat.html` (`?xem=muc`: màn một nhóm trên điện thoại) | `/cai-dat`, `/cai-dat/:nhom` | 27h |

## 0. Luật của đợt

1. **Luật thiết kế mới của người dùng (23/12), áp dụng từ đợt này cho mọi màn:** thiết kế đi vào từng chi tiết, chỉnh chu; người học không bị rối, dễ học, nhưng vẫn bắt mắt. Cụ thể hoá ở `DESIGN.md`, mục "Luật thiết kế từ 23/12". Trước khi giao một màn, tự soát đủ sáu câu hỏi của mục đó.
2. Nhánh `work/giao-dien-l`. Mỗi bước (27a … 27i) một commit riêng, CI xanh rồi mới sang bước sau, báo người dùng một câu sau mỗi bước. **Đợt này đổi màn hình: đưa lên `main` phải hỏi người dùng** (ngoại lệ 22/12 chỉ cho các đợt thêm đề).
3. Không có migration. Máy chủ chỉ đổi một chỗ: `/toi` thêm hai trường (27b).
4. File của phiên khác: xem mục 10. Đầu lượt làm đọc lại `docs/phoi-hop.md`.
5. `vi.ts`, `en.ts`: chỉ thêm khoá ở cuối nhóm; khoá cũ không còn dùng thì để nguyên. Không có chữ tiếng Việt trong code React.
6. Màu mới (mục 9) thêm vào **đủ bốn khối** `[data-skin="l"…]` của `design/tokens.css` rồi chạy `palette_check.py`. Bản mẫu chỉ vẽ bản sáng; bản tối và tương phản cao tự suy theo cách các màu cùng họ đang được suy.
7. Mỗi chỗ bấm cao từ 44px, có tên cho trình đọc màn hình; màu không bao giờ là dấu hiệu duy nhất (luôn kèm chữ, icon hoặc vị trí); mọi hiệu ứng tắt khi người dùng bật Giảm chuyển động.
8. Test: mỗi bước có vitest cho thành phần sửa (có trường hợp lỗi và trạng thái rỗng), sửa e2e đang chụp các màn đó, commit cuối của mỗi bước mang `[anh]` để có ảnh ở nhánh `ci-results`. Soát ảnh điện thoại và máy tính, bản sáng và tối, trước khi báo xong.
9. Không bỏ chức năng nào ngoài những thứ người dùng đã nêu đích danh (mục 1). Chức năng nằm trong khối bị bỏ thì chuyển chỗ, không mất.

## 1. Bước 27a: dọn chỗ thừa (không đổi bố cục lớn)

| # | Chỗ | Việc | File |
| --- | --- | --- | --- |
| 1 | Trang chủ, khối chương | Bỏ câu `:n chương, từ :dau tới :cap` (và bản `bắt đầu với`) cùng đoạn "Mỗi chương là một chuyện đời thường…". `h2#h-lo` giữ lại cho trình đọc màn hình bằng lớp ẩn chữ (`sr-only`) với nội dung "Các chương"; hai nút mũi tên và dải ảnh chương giữ nguyên, căn lại để hàng đầu khối không trống. | `resources/views/trang-chu-l.blade.php` dòng 227 đến 238, CSS của `lb-tc-lo-dau` |
| 2 | Trang chủ, lưới kỹ năng | Bỏ dòng chú thích dưới tên từng kỹ năng (phần tử thứ tư của `$kyNang`, thẻ `<span>` thứ hai trong `lb-tc-ten`). Ô chỉ còn ảnh và tên. | cùng file, dòng 73 đến 80 và 278 |
| 3 | Hôm nay, khối thẻ | Bỏ dòng chi tiết có tên chủ đề của thẻ (`d.new_topic`). | `screens/HomNayL.tsx` (`TheChinh`) |
| 4 | Hôm nay | Bỏ link `homNayL.xemTienDo`. | `screens/HomNayL.tsx` |
| 5 | Khối Tiến độ | Bỏ mục Chuỗi ngày (`tt-chuoi`) khỏi khối Tiến độ; nội dung của nó chuyển vào phiếu chuỗi ở 27b (làm 27b xong mới xoá mục này, để không có lúc nào mất số đóng băng). Ẩn mục Huy hiệu (`tt-huy-hieu`) bằng hằng `HIEN_HUY_HIEU = false` ở đầu file, **không xoá code**: người dùng sẽ bảo bật lại. | `screens/ThanhTich.tsx` |
| 6 | Lộ trình | Bỏ `khoaHoc.changThu`, `khoaHoc.changTomTat`, dòng phụ của giai đoạn (số chương, số giờ), dòng phụ của từng chương (`phu`: mã, tên phụ, số giờ), câu mô tả của mốc và của ô về đích. Bỏ hẳn khối `<details>` "Lọc theo chủ đề" và việc đọc tham số `tuyen` ở màn này (API giữ nguyên). | `screens/khoaHoc/KhoaHoc.tsx` |
| 7 | Thẻ từ | Bỏ ba ô bật tắt VI / EN / 中 trong `MeaningTab`; nghĩa hiện theo `settings.langs` như cũ. | `screens/TheTu.tsx` |
| 8 | Cài đặt | Bỏ mục "Cành theo mùa ở Hôm nay" (giữ trường `settings.season` trong kho, không xoá dữ liệu). | `screens/CaiDat.tsx` dòng 119 đến 130 |
| 9 | Mọi dải tab cuộn ngang | Dải `overflow-x-auto` có nút `-mb-px` làm hiện **thanh cuộn dọc thừa** trên Windows (lỗi người dùng tả là "phải kéo lên kéo xuống" ở thẻ từ và trang khác). Thêm `overflow-y-hidden` cho cả 7 chỗ. | `components/{KhoiNguPhap,MucLucTrang,VanBanMd}.tsx`, `screens/ai/HoiAi.tsx`, `screens/TheTu.tsx`, `screens/luyenTap/{chung,DongTu}.tsx` |
| 10 | Markdown | `manhMd` không đọc được chữ đậm chứa chữ nghiêng: `**2. *haben* or *sein*?**` hiện nguyên dấu sao. Sửa để đậm bọc nghiêng (và ngược lại) ra đúng mảnh `dam`, `nghieng`; thêm test cho `**a *b* c**`, `*a **b** c*`, `**3. *sein*.**`, dấu sao lẻ vẫn để nguyên. | `lib/md.ts`, test của nó |

Xong khi: ảnh CI của trang chủ, Hôm nay, Lộ trình, thẻ từ, Cài đặt không còn các dòng trên; test cũ đang tìm các dòng đó được sửa theo (không xoá cả test).

## 2. Bước 27b: lửa chuỗi trên thanh trên, màn Hôm nay mới

### 2.1 Lửa chuỗi (`components/LuaChuoi.tsx`, đặt trong `ShellL` ngay trước `OTaiKhoan`)

- Nút: icon `Flame` và con số, cao 44px. Đã học hôm nay: lửa tô màu `lua-nen`, nét `lua`, số màu `ink`. Chưa học hôm nay: lửa chỉ có nét màu `ink-2`, số màu `ink-2`. Trên 999 ghi `999+`. Tên cho trình đọc: "Chuỗi {n} ngày, bấm để xem".
- Dữ liệu: `GET /api/v1/toi` thêm `streak` (số nguyên, `Chuoi::dongBo($user)['streak']`) và `streak_today` (bool: hôm nay đã chấm ít nhất một thẻ, tính đầu ngày như `HomNay`). Kiểu `Toi` thêm hai trường. Sau mỗi lượt chấm, phản hồi đã có `today.streak`: cập nhật ngay số trên thanh (thêm `datChuoi` vào `state/taiKhoan.tsx`), không gọi lại `/toi`. Khách xem thử: không hiện nút.
- Bấm mở phiếu (không chặn màn, `role="dialog"`, Esc và bấm ra ngoài thì đóng, tiêu điểm quay về nút). Mở mới gọi `/thanh-tich`: "{n} ngày liên tiếp", bảy ô của tuần này bắt đầu từ thứ Hai (ngày có học: ô `lua-nen` có dấu tích; hôm nay chưa học: viền nét đứt màu `lua`), "Chuỗi dài nhất", "Đóng băng chuỗi: còn {n} lần". Nếu mục Chuỗi cũ đang có nút mua đóng băng thì chuyển nguyên nút đó vào phiếu. Hôm nay chưa học: thêm một dòng nhắc "Hôm nay chưa học. Ôn một thẻ là giữ được chuỗi." Mất mạng: hiện số đã biết, phần còn lại báo cần mạng.
- Test PHP: `/toi` có hai trường, `streak_today` đổi sau một lượt chấm; khách không có. Vitest: hai trạng thái lửa, mở đóng phiếu, lỗi tải.

### 2.2 Ảnh hôm nay phủ hết bề ngang (`AnhCuaNgay` thêm `kieu="ngang"`)

- Khung ảnh rộng bằng cả màn hình, sát mép, ngay dưới thanh trên. Điện thoại: tỉ lệ 16:10. Từ 900px: cao `clamp(280px, 31vw, 420px)`. Ảnh `object-fit: cover`, điểm giữ là `focus_x`, `focus_y` của ảnh.
- Để tràn mép trong `ShellL`: phần tử ảnh `relative left-1/2 w-screen -translate-x-1/2`, gốc `ShellL` thêm `overflow-x-clip` (không dùng `overflow-x-hidden`: thanh trên đang `sticky`).
- Nhãn từ vẫn nằm đúng vật trong ảnh khi ảnh bị cắt: làm như bản mẫu (`.hn-anh-khung` là `container-type: size`; lớp `.hn-anh-lop` có đúng tỉ lệ của ảnh, tự tính rộng, cao, lệch bằng đơn vị `cqw`, `cqh`; nhãn đặt theo `x`, `y` phần trăm của lớp đó). Nhãn nào có tâm cách mép khung nhìn thấy dưới 24px thì ẩn (tính bằng `ResizeObserver`), không để nhãn bị cắt nửa.
- Điện thoại: chỉ hiện nhãn của từ chính; dòng dưới ảnh có tên ảnh, nơi chụp và link "{n} từ trong ảnh" tới `/anh-hom-nay`. Máy tính: hiện mọi nhãn còn trong khung; có nhãn bị ẩn thì cũng hiện link đó. Bấm nhãn mở `PhieuTu` như cũ.
- Hôm nay không có ảnh: bỏ cả khối, lời chào lên đầu. Ảnh chưa tải xong: khung mang màu trung bình của ảnh như đang làm.

### 2.3 Hai khối việc: không thể bấm nhầm

Lý do rối hiện nay: hai thẻ cùng dáng, hai nút gần nghĩa ("Học tiếp", "Bắt đầu học"). Cách sửa: mỗi khối một thế giới riêng, tên việc là tiêu đề, nút gọi đúng việc.

| | Học bài mới (lộ trình) | Ôn thẻ từ (thẻ đến hạn và từ mới) |
| --- | --- | --- |
| Nền | khối tối `box`, bóng lớn | khối sáng `sheet`, viền `line` |
| Hình | ảnh bìa chương (không có bìa: ô số chương nền `tim-tint`) | hình chồng thẻ có con số |
| Tiêu đề `h2` | icon `Route` trong ô màu `nhan` + "Học bài mới" | icon `Layers` trong ô màu `tim` + "Ôn thẻ từ" |
| Nội dung | tên chương tiếng Đức (chữ lớn), "Chương {x} · bài {y} trên {n}", thanh đoạn theo số bài | "{n} thẻ hôm nay", "{a} từ mới · {b} thẻ ôn lại", thanh mục tiêu ngày "{x}/{y} mục tiêu ngày" |
| Nút | "Vào bài học" + mũi tên, màu `nhan` (nút chính duy nhất của màn); link "Xem lộ trình" | "Ôn {n} thẻ", màu `tim`; nút vuông chỉ có icon để đổi chế độ học (mở `ChonCheDo`, tên đọc "Chế độ học: {tên}. Bấm để đổi") |

- Thứ tự: bài mới trước, ôn thẻ sau. Điện thoại xếp dọc, ảnh chương là ô 88px bên phải tiêu đề để **cả hai khối cùng lọt màn đầu**. Từ 900px: hai cột 3fr và 2fr, ảnh chương 220px cao hết khối.
- Mọi trạng thái đang có của `TheChinh` và thẻ lộ trình giữ nguyên logic, chỉ đổi hình: chưa chọn trình độ (khối bài mới thành lời mời "Chọn trình độ", nút tới `/khoa-hoc`); học hết lộ trình hoặc cấp bị khoá (ẩn khối bài mới, khi đó nút "Ôn {n} thẻ" mang màu `nhan`); hết thẻ hôm nay (khối ôn thẻ thu gọn còn dấu tích và câu đang có, nút phụ "Học thêm" nếu logic cũ có); ngày nghỉ; khách xem thử; mất mạng.
- Bỏ dòng tên chủ đề và link Xem tiến độ (đã làm ở 27a). Khối Tiến độ bên dưới giữ nguyên, trừ hai mục đã bỏ, đã ẩn.
- Vitest cho từng trạng thái ở bảng; e2e: bấm "Vào bài học" tới `/khoa-hoc/…/hoc`, bấm "Ôn {n} thẻ" tới `/hoc`.

## 3. Bước 27c: Lộ trình và trang chương

### 3.1 Bản đồ lộ trình (`screens/khoaHoc/KhoaHoc.tsx`)

- Đầu chặng (khối tối): sáu ô trình độ hình vuông bo 10px nối nhau bằng vạch (bỏ hình tròn): chặng đang xem nền `nhan`, chặng cần gói có ổ khoá ở góc; tên chặng `h1`; link "Đổi trình độ"; một thanh đoạn, mỗi đoạn một chương (xong: `nhan`; đang học: `on-box`).
- Giai đoạn đang học: mở. Đầu khối: "Giai đoạn {n}", nhãn `A1.1`, thanh đoạn nhỏ. Mỗi chương một dòng cao 72px: ảnh bìa 56px (không có bìa: ô số), số thứ tự, **chỉ tên tiếng Đức**, trạng thái ở cuối dòng: ô tích xanh (xong), nút "Học tiếp" màu `nhan` trên dòng nền `tim-tint` (đang học), mũi tên nhạt (chưa học), ổ khoá (cần gói). Tên cho trình đọc của dòng vẫn đủ: "Chương 3, Im Büro, đang học". Từ 900px: hai cột, xếp theo cột (1 đến 3 bên trái, 4 đến 6 bên phải).
- Giai đoạn khác: gập, thay dòng chữ nhỏ bằng dãy ảnh bìa 30px của các chương (điện thoại 4 ảnh, máy tính đủ).
- Mốc giữa hai giai đoạn: một vạch nét đứt có cờ và chữ "Mốc A1.1".
- Về đích (thay nút "Sang chặng A2"): cả dòng là một link; trái là cờ và "Về đích A1", **phải là nút mũi tên** nền `tim` ghi tên chặng kế ("A2 →"). Chặng kế cần gói: nút thành ổ khoá, bấm tới `/goi`. Chặng cuối: không có nút, chỉ còn cờ và chữ.
- Bỏ mục Lọc theo chủ đề (27a). Ảnh bìa chương: dùng đúng cách màn Chủ đề đang tìm bìa (`public/anh/bia/bia.json`), không thêm dữ liệu mới.

### 3.2 Trang chương (`screens/khoaHoc/ChuongKhoaHoc.tsx`)

- Đầu trang hai cột trên nền tối. **Cột trái:** ô số chương màu `nhan`, tên tiếng Đức `h1`, tên dịch, thanh đoạn theo bài kèm "{x}/{n} bài". **Cột phải:** ô "Ngữ pháp" (icon bảng, nền `box-2`), mỗi điểm ngữ pháp của `c.grammar` một dòng có chấm vuông màu `nhan` (thay câu dài nối bằng dấu phẩy); từ 900px xếp hai cột con. Chương không có ngữ pháp: cột trái chiếm cả hàng.
- Điện thoại vẫn hai cột (tỉ lệ 1,05 : 1), chữ `h1` 1,32rem, cho phép ngắt từ tiếng Đức (`hyphens: auto`, `lang="de"`).
- Dưới hai cột: một nút chính "Học tiếp bài {n}" (màu `nhan`, điện thoại rộng hết hàng) tới bài chưa xong đầu tiên (`…/hoc`). Chương xong: nút phụ "Ôn lại chương".
- Bỏ dòng "Chương 1 trên 12 · K13 · 12 giờ" và dòng "đang ở giai đoạn 2".
- Danh sách bốn giai đoạn của chương giữ cấu trúc; chỉ chỉnh cho khớp bản mẫu: tiêu đề giai đoạn có ô số (xong: ô tích xanh), bài đang học viền `ink` và có dãy bước, bài khác một dòng.

## 4. Bước 27d: bài ngữ pháp có màu

Nội dung là Markdown không có ngữ nghĩa, nên màu suy ra từ cấu trúc. Làm trong `components/VanBanMd.tsx` (và `KhoiNguPhap.tsx`) để **mọi nơi hiện ngữ pháp cùng đổi**: trang bài, bước Ngữ pháp của trình học, trang cả bài.

| Cấu trúc trong Markdown | Hiện thành |
| --- | --- |
| Tiêu đề `##` | tiêu đề có ô số nền `tim` (1, 2, 3 theo thứ tự trong bài); cùng số ở dải mục lục đầu bài |
| Đoạn mở đầu bằng chữ đậm có số (`**1. …**`) | ô quy tắc: nền `sheet`, viền, bóng nhẹ, số trong ô vuông màu `nhan`; các dòng ví dụ ngay sau nằm trong ô |
| Bảng | khung bo 12px, hàng đầu nền `tim-tint`, cột đầu đậm màu `ink-2`, hàng chẵn nền nhạt; trên điện thoại các cột trừ cột cuối không xuống dòng |
| Cột bảng có tiêu đề bắt đầu bằng một trong các chữ `verb`, `position 2`, `haben`, `sein`, `werden`, `hilfsverb`, `partizip`, `konjugation` (không phân biệt hoa thường) | cột động từ: nền `gp-verb-nen`, chữ `gp-verb` đậm |
| Cột có tiêu đề là `der`, `die`, `das` hoặc bắt đầu bằng `maskulin`/`masculine`, `feminin`/`feminine`, `neutr`/`neuter` | đầu cột nền `der-nen`, `die-nen`, `das-nen`; chữ trong cột màu `der`, `die`, `das` |
| Chữ đậm trong ô bảng và trong dòng ví dụ tiếng Đức | "bút dạ quang": nền `but-da`, chữ `ink` đậm, bo 4px, đệm ngang 2px (đánh dấu được cả một phần của từ: `ge`mach`t`) |
| Khối trích bắt đầu bằng `Tip`, `Tipp`, `Mẹo` | ô Mẹo: nền `gp-meo-nen`, icon `Lightbulb` |
| Khối trích bắt đầu bằng `Achtung`, `Vorsicht`, `Careful`, `Note`, `Lưu ý`, `Chú ý` | ô Chú ý: nền `gp-chu-y-nen`, icon `TriangleAlert` |
| Khối trích bắt đầu bằng `Merke`, `Regel`, `Remember`, `Rule`, `Nhớ` | ô Nhớ: nền `gp-nho-nen`, icon `Bookmark` |
| Khối trích khác | ô ví dụ nền `sunken` |
| Dòng danh sách dạng `*câu tiếng Đức* – nghĩa` | dòng ví dụ: câu Đức đậm vừa, nghĩa nhỏ màu `ink-2` bên dưới, nút nghe ở cuối dòng |

- Ba loại ô ghi chú luôn có icon và nhãn chữ (Mẹo, Chú ý, Nhớ) theo ngôn ngữ giao diện; chữ nhận dạng ở đầu khối trích được bỏ khỏi nội dung để không lặp.
- Trang bài (`screens/luyenTap/NguPhap.tsx`): dưới tiêu đề còn hai nhãn (cấp, chương) thay dòng "A1 · K01 · Hallo! · Hello!"; một dòng chú giải màu chỉ hiện các màu bài đó có dùng; dải mục lục là các ô có số; nút "Luyện tập bài này" chuyển xuống cuối bài thành khối tối có nút `nhan` ("Luyện bài này · {n} câu"), đầu bài không còn nút.
- Không tự tô màu chữ `der`, `die`, `das` trong câu thường (dễ sai cách), chỉ tô theo tiêu đề cột.
- Test: mỗi dòng của bảng trên một ca; bảng không có hàng tiêu đề; khối trích không có chữ nhận dạng; bài không có `##`.

## 5. Bước 27e: mốc tốc độ nghe, và quay về đúng bài đang học

### 5.1 Mốc tốc độ

- Năm mốc: 0,5× · 0,75× · 1× · 1,25× · 1,5×. Thành phần `components/nghe/ChonTocDo.tsx`: `role="radiogroup"`, phím mũi tên trái phải đổi mốc, mỗi nút cao 40px trở lên; hai cỡ (trong máy phát nền tối như `nghe.html`, và bản gọn cạnh nút nghe).
- Mốc đang chọn lưu trên máy (`localStorage`, khoá `lb-toc-do-nghe`, mặc định 1), dùng chung cho mọi bài nghe.
- Thay vào: công tắc "Chậm (0,75×)" ở `screens/nghe/LoiThoai.tsx`; nút "Nghe chậm" ở `ChepChinhTa.tsx`; `NgheHieu.tsx`; nút "0,75×" ở `screens/khoaHoc/hocBai/BuocHoiThoai.tsx`. Phím tắt "nghe chậm" đang có giữ lại: bấm thì đổi qua lại giữa mốc đang chọn và 0,75×.
- Máy phát: `lib/youtube.ts` `datTocDo` nhận cả năm mốc (YouTube và thẻ `audio` đều có các mốc này). Giọng của máy (`lib/mayGiongMay.ts`): bảng `TOC_DO` thành `{0.5: 0.5, 0.75: 0.7, 1: 0.95, 1.25: 1.15, 1.5: 1.35}`; nhịp mốc ảo ở `lib/docDong.ts` (`nhip`) chia theo mốc thay cho hai giá trị; `useGiongMay` đổi `cham` thành `tocDo`.
- Nút "Nghe chậm" của thẻ từ (`AudioButton slow`) không đổi.
- Test: đổi mốc gọi `datTocDo` đúng số; mốc được nhớ sau khi vào bài khác; `localStorage` bị chặn thì vẫn chạy với mốc 1.

### 5.2 Quay về bài đang học

Lỗi: trong trình học (`/khoa-hoc/K13/S02/hoc?b=3`) bấm "Mở bài ngữ pháp", "Học từ của bài", "Luyện chép chính tả bài này" rồi bấm nút quay lại của màn đó thì về danh sách, không về bài.

- Mọi link rời trình học và trang cả bài mang `?ve=` là đường hiện tại (đường và tham số, đã mã hoá): `hocBai/BuocNoiDung.tsx` (dòng 46, 133, 140), `BuocTuVung.tsx` (184), `BuocHoiThoai.tsx` (86), `PhanKhoaHoc.tsx` (175, 199, 200).
- Màn đích đọc `ve` bằng `duongVe` có sẵn (`screens/luyenTap/chung.tsx`, chỉ nhận đường trong app): `NguPhap.tsx` (bài), `ChuDe.tsx` (`TopicPage`), `nghe/{ChepChinhTa,LoiThoai,NgheHieu}.tsx`. Có `ve` bắt đầu bằng `/khoa-hoc/` thì nút quay lại ghi "Về bài đang học" và trỏ tới `ve`.
- Từ trang chủ đề sang thẻ từ rồi quay lại: `ve` đi theo (`/tu/:ma?ve=…`, link về chủ đề giữ `ve`).
- Test: `ve` hợp lệ, `ve` ngoài app (`//x`, `https://…`) bị bỏ; e2e đi từ bước Ngữ pháp sang bài ngữ pháp và về đúng bước.

## 6. Bước 27f: thẻ từ (`screens/TheTu.tsx`, nhánh giao diện L)

- **Không phải kéo:** điện thoại, một từ có hai ví dụ lọt trong một màn (bản mẫu 846px kể cả thanh dưới). Từ 900px: thẻ hai cột (trái 380px: ảnh nếu có, từ, dạng, nút; phải: tab và nội dung), cả thẻ lọt 800px, không có vùng cuộn lồng nhau. Nội dung dài hơn thì cả trang cuộn.
- Dòng trên cùng: link về chủ đề (hoặc "Về bài đang học" khi có `ve`) và cụm chuyển từ "‹ 12/42 ›" (tên đọc: "Từ trước: …", "Từ sau: …"). **Bỏ thanh chuyển từ ở cuối trang.** Phím mũi tên trái phải vẫn chuyển từ.
- Đầu thẻ: từ (mạo từ mang màu giống), dòng "số nhiều · phiên âm", hai nhãn (cấp, loại từ). Có ảnh: điện thoại ô 92px bên phải từ; máy tính ảnh 16:10 trên đầu cột trái. Không ảnh: không chừa chỗ.
- **Một hàng nút:** "Nghe" (nền `tim`, có chữ), nghe chậm (icon), **ghi âm (icon micro)**, khoảng trống, sao, nút ba chấm.
- **Ghi âm gọn:** nút micro mở một khung nhỏ ngay dưới hàng nút (nút ghi màu `pen`, sóng âm, "Bạn", "Mẫu"); bấm lại thì đóng. Dòng chữ "Ghi âm và nghe lại" không còn. **Chỉ hiện nút micro khi có bài mẫu để phát:** `word.audio` có file, hoặc máy có giọng tiếng Đức (`germanVoice()`; giọng nạp trễ nên dùng một hook nghe `voiceschanged`). Không có mẫu thì không hiện nút. Máy không có micro: không hiện, như cũ. Khi chấm phát âm bằng AI đang bật, khung này là giao diện chấm phát âm đang có.
- Nút ba chấm mở danh sách: Thêm vào bộ, Tạm ngưng thẻ này, Báo lỗi (ba chức năng đang nằm thành một hàng dưới đầu thẻ). Thẻ riêng và trạng thái đang tạm ngưng vẫn hiện như cũ.
- Tab: gạch chân 3px màu `ink`; `overflow-y-hidden` (27a). Tab Nghĩa: nghĩa chính chữ lớn, nghĩa tiếng khác theo Cài đặt, "Cụm từ thường gặp" là các nhãn, ví dụ là các ô nền `sunken` có nút nghe.
- Phiên "Ví dụ tiếng Anh" có kế hoạch sửa phần chọn tiếng trong `TheTu.tsx`: đọc mục Yêu cầu của `docs/phoi-hop.md` trước khi sửa.

## 7. Bước 27g: Chủ đề

### 7.1 Trang Chủ đề và Giao tiếp (`screens/ChuDeIndex.tsx`, `components/CayChuDe.tsx`)

- Đầu trang: `h1` "Chủ đề" hiện ra (không còn chỉ cho trình đọc) cùng hàng với dãy chọn "Từ vựng | Giao tiếp" dạng ô vuông bo (bỏ viên thuốc).
- Nhóm: tab gạch chân A1 … C2; sau một vạch ngăn là các nhóm theo chủ đề (tên lấy từ dữ liệu).
- "Học tiếp": một dải tối gọn (ảnh 72px, tên, thanh tiến độ, "{x}/{n} từ", nút `nhan`).
- **Lưới ô chương:** điện thoại 2 cột, từ 900px 4 cột. Ô: ảnh 16:9 (nhỏ hơn hiện nay nhiều), số chương ở góc ảnh, **tên nằm dưới ảnh** (không đè chữ lên ảnh), thanh tiến độ và "{x}/{n}". Chương xong: số màu xanh. Không có ảnh bìa: ô sọc chéo màu mơ với số chương lớn (không để ô trơn).
- **Bấm một ô thì các chủ đề con mở ngay dưới hàng của ô đó** (ô mở viền `ink`), không sang trang khác: lưới `grid-auto-flow: dense`, khung mở `grid-column: 1 / -1`. Mỗi chủ đề con một dòng: ô chữ A, B, C, tên, thanh tiến độ, "{x}/{n}", mũi tên; chủ đề đang học nền `sheet`, ô chữ màu `nhan`. Chân khung: "{n} chủ đề · {m} từ" và nút tải chương về máy (chỉ icon). Mỗi lúc mở một ô; mặc định mở ô đang học. `aria-expanded`, `aria-controls`; mở xong cuộn khung vào tầm nhìn.
- Link cũ `?nhom=…&muc=…` vẫn chạy: mở đúng tab và đúng ô. Màn riêng của một chương (`ManMuc`: banner lớn và ba dòng trơ trọi) không còn.

### 7.2 Trang một chủ đề (`screens/ChuDe.tsx`, `TopicPage`)

- Đầu trang: link về (tên chương), tên chủ đề `h1`, tên dịch; **một thanh ba màu** (đã thuộc `pen`, đang học `nhan`, chưa học `line`) và chú giải ba con số; nút chính "Học {n} từ mới" hoặc "Ôn {n} thẻ" theo logic đang có, cạnh nút vuông đổi chế độ học. Nếu API chỉ có số đã học thì thanh hai màu, không bịa số.
- Thanh công cụ dính dưới thanh trên: "{n} từ", ba nút icon (tìm, che nghĩa để tự kiểm, tải về máy). Mọi chức năng lọc và che đang có vẫn còn, chỉ gom về đây.
- Danh sách từ thành các ô (điện thoại 1 cột, từ 900px 3 cột): từ có mạo từ mang màu giống, nghĩa, năm vạch mức thuộc; ảnh từ 48px ở **cuối dòng**, trước nút nghe; từ không có ảnh thì dòng chỉ có chữ (giữ quyết định đợt 14: không có ô hay hình thay thế). Link tới thẻ từ và nút nghe là hai phần tử cạnh nhau (không lồng nút trong link). Phân trang "‹ 1/3 ›" ở cuối.

## 8. Bước 27h: Cài đặt theo nhóm

- Thay một trang dài bằng sáu nhóm. Điện thoại: `/cai-dat` là danh sách nhóm, mỗi dòng có icon, tên và **giá trị đang đặt** ("Tiếng Việt · Sáng · Chữ vừa"); bấm vào mở `/cai-dat/:nhom` có link "‹ Cài đặt". Từ 900px: hai khung, danh sách bên trái (dính), nhóm đang chọn bên phải; `/cai-dat` tự vào `hien-thi`.
- Nhóm và các mục đang có (chỉ chuyển chỗ, không đổi logic):
  - `hien-thi` Hiển thị: Ngôn ngữ giao diện, Giao diện (ba ô có hình xem trước: Sáng, Tối, Theo máy), Cỡ chữ (ba mốc kèm câu mẫu), Trợ năng (hai công tắc).
  - `viec-hoc` Việc học: Nghĩa hiện trên thẻ, Từ mới mỗi lượt học, Lịch học (mục tiêu mỗi ngày, ngày học trong tuần, số thẻ ôn tối đa), Mục tiêu học, mục AI nếu đang có.
  - `nhac-hoc` Nhắc học.
  - `tai-khoan` Gói và tài khoản: Gói, Tài khoản (tên, email, múi giờ, liên kết Google), Máy đang đăng nhập.
  - `app` App và dữ liệu: Cài app lên máy, Học khi mất mạng, Dữ liệu của bạn (tải dữ liệu, xoá tài khoản).
  - `tro-giup` Trợ giúp: hướng dẫn, góp ý.
  - Đăng xuất: một dòng riêng dưới danh sách, màu `pen`.
- **Bỏ mục Cành theo mùa** (27a). Các link cũ có dấu `#` tới từng mục (`/cai-dat#…`) chuyển sang nhóm tương ứng.
- Mỗi mục là một ô `sheet` bo 20px; chọn một trong vài giá trị dùng dãy ô (`chon-doan`), bật tắt dùng công tắc vuông bo (không tròn). Dòng "Đã lưu. Cài đặt lưu theo tài khoản." ở cuối nhóm thay cho thông báo rải rác.
- Tách file 1.092 dòng thành `screens/caiDat/` mỗi nhóm một file; test cũ của từng mục chuyển theo, thêm test danh sách nhóm (giá trị tóm tắt, điều hướng, link `#` cũ).

## 9. Màu và hình mới

| Tên | Bản sáng | Dùng cho |
| --- | --- | --- |
| `lua`, `lua-nen` | `oklch(58% 0.17 45)`, `oklch(82% 0.14 75)` | nét và nền của lửa chuỗi |
| `der-nen`, `die-nen`, `das-nen` | `oklch(94.5% 0.03 255)`, `oklch(95% 0.03 350)`, `oklch(94.5% 0.035 165)` | nền đầu cột theo giống, ô chữ cái của từ |
| `gp-verb`, `gp-verb-nen` | `oklch(48% 0.16 35)`, `oklch(94% 0.04 45)` | động từ trong bài ngữ pháp |
| `gp-meo`, `gp-meo-nen` | `oklch(38% 0.09 165)`, `oklch(95% 0.035 165)` | ô Mẹo |
| `gp-chu-y`, `gp-chu-y-nen` | `oklch(43% 0.13 45)`, `oklch(94.5% 0.05 62)` | ô Chú ý |
| `gp-nho`, `gp-nho-nen` | `oklch(38% 0.13 255)`, `oklch(95% 0.028 255)` | ô Nhớ |
| `but-da` | `oklch(91% 0.1 88)` | nền bút dạ quang |

Chữ trên mỗi nền trên đều phải đạt 4,5:1 (thêm cặp vào `palette_check.py`). Không hình tròn: ô trình độ, công tắc, dãy chọn đều vuông bo.

## 10. File của phiên khác

- Phiên Nội dung và luyện tập đang giữ `screens/khoaHoc/*`, `screens/luyenTap/NguPhap.tsx`, `components/{KhoiNguPhap,VanBanMd}.tsx`, `lib/{md,khoaHoc}.ts`. Nhánh của phiên đó không có commit nào chưa lên `main` từ 21/12 và người dùng (23/12) giao thẳng các thay đổi này cho phiên Giao diện L: đã ghi ở mục Yêu cầu của `docs/phoi-hop.md`. Trước khi sửa mỗi file: `git fetch` và `git log origin/main..origin/work/lo-trinh-hoc-5 -- <file>`; có commit mới thì dừng, hỏi người dùng.
- Phiên Ví dụ tiếng Anh (kế hoạch, chưa có code) định sửa phần chọn tiếng ở `Hoc.tsx`, `TheTu.tsx`: 27a và 27f bỏ ba ô chọn tiếng trên thẻ từ, đã báo ở mục Yêu cầu.
- `ShellL.tsx`, `App.tsx`, `routes/api.php` (không đổi), `vi.ts`, `en.ts`: file dùng chung, chỉ thêm.

## 11. Bước 27i: các màn khác đã rà (việc nhỏ, mỗi việc một commit)

Fable đã xem ảnh CI của các màn dưới đây ngày 23/12. Mỗi việc kiểm lại trên code trước khi sửa (ảnh có thể cũ hơn code).

| # | Màn | Thấy gì | Sửa |
| --- | --- | --- | --- |
| 1 | Trình học từng bước | Trên tiêu đề có dòng nhỏ "K01A · Bước 2 · Từ vựng" lặp lại tiêu đề và thanh bước; ở bước bài tập có tới ba dòng nhỏ chồng nhau trước câu hỏi. | Bỏ dòng nhỏ (mã bài và số bước đưa vào tên đọc của thanh bước); bước bài tập còn một dòng yêu cầu, viết thường. |
| 2 | Trình học, link "Xem cả bài" | Tên không nói sẽ đi đâu. | Đổi thành nút icon mục lục có tên đọc "Xem cả bài trên một trang". |
| 3 | Phiên học thẻ (`/hoc`) | Điện thoại: thẻ nằm sát trên, giữa thẻ và nút "Lật thẻ" trống hơn nửa màn. | Căn thẻ vào giữa khoảng trống theo chiều dọc; từ đang học to thêm một cỡ. |
| 4 | Sổ tay | Câu mô tả dưới tiêu đề, sáu ô lọc hình viên thuốc xuống ba hàng. | Bỏ câu mô tả; ô lọc vuông bo, một hàng cuộn ngang (`overflow-y-hidden`). |
| 5 | Tra từ | Nhãn dài trên ô tìm, năm ô lọc viên thuốc hai hàng. | Nhãn thành `placeholder` kèm tên đọc; ô lọc như Sổ tay. |
| 6 | Bài đọc, Nghe (danh sách) | Banner ảnh có tên trang đè lên ảnh; ô lọc viên thuốc. | Tên trang xuống dưới ảnh hoặc ảnh nhỏ bên cạnh như trang Chủ đề mới; ô lọc vuông bo. |
| 7 | Danh sách bài ngữ pháp | 220 link liền nhau. | Gom theo chương, mở ra tại chỗ như lưới Chủ đề (7.1); giữ ô tìm. |
| 8 | Tên việc trong cả app | "Học tiếp", "Bắt đầu học", "Vào bài học" dùng lẫn cho lộ trình và thẻ. | Lộ trình luôn là "Học bài" ("Vào bài học", "Học tiếp bài {n}"); thẻ luôn là "Ôn thẻ" ("Ôn {n} thẻ", "Học {n} từ mới"). Soát `vi.ts`, `en.ts`. |

**Chờ người dùng trả lời (chưa làm):** màn Kỹ năng trong app cũng có chữ nhỏ dưới tên kỹ năng ("Nghe", "Đọc" dưới "Hören", "Lesen", câu mô tả dưới tiêu đề và trong ô Prüfung). Yêu cầu "bỏ chú thích ở dưới từng kỹ năng" đã được hiểu là lưới kỹ năng của trang chủ (27a việc 2); có bỏ cả ở màn này không thì hỏi.

## 12. Không làm ở đợt này

Không đổi API ngoài `/toi`; không đổi cách chấm, lịch ôn, dữ liệu; không tạo file giọng đọc; không thêm ảnh bìa A2 đến C2 (đợt 13); không đụng trang quản trị, trang Gói, đề thi thử.
