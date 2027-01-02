---
name: Lernbuch Online
description: Vở ô li và hộp thẻ để người Việt học tiếng Đức
colors:
  paper: "oklch(98.4% 0.006 275)"
  sheet: "oklch(100% 0 0)"
  sunken: "oklch(95.6% 0.012 278)"
  line: "oklch(87.5% 0.03 278)"
  line-strong: "oklch(64% 0.05 280)"
  ink: "oklch(24% 0.035 285)"
  ink-2: "oklch(45% 0.04 282)"
  ink-3: "oklch(55% 0.035 282)"
  tim: "oklch(40% 0.17 285)"
  tim-strong: "oklch(33.5% 0.15 285)"
  tim-tint: "oklch(94.5% 0.026 285)"
  on-tim: "oklch(99.5% 0.002 285)"
  pen: "oklch(53% 0.2 27)"
  pen-tint: "oklch(95.5% 0.02 27)"
  box: "oklch(31% 0.11 285)"
  on-box: "oklch(96% 0.012 285)"
  box-pen: "oklch(53% 0.2 27)"
  danger: "oklch(50% 0.19 25)"
  danger-tint: "oklch(95.5% 0.02 25)"
  warning-ink: "oklch(45% 0.09 70)"
  focus: "oklch(52% 0.16 255)"
  der: "oklch(47% 0.15 255)"
  die: "oklch(48% 0.19 350)"
  das: "oklch(48% 0.1 165)"
  plural: "oklch(50% 0.11 60)"
  level-0: "oklch(92.5% 0.014 280)"
  level-1: "oklch(86% 0.045 283)"
  level-2: "oklch(77% 0.08 284)"
  level-3: "oklch(65% 0.12 285)"
  level-4: "oklch(52% 0.15 285)"
  level-5: "oklch(38% 0.16 286)"
typography:
  display:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.3
  study-word:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "clamp(2rem, 7vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  handwritten:
    fontFamily: "Patrick Hand, Be Vietnam Pro, cursive"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.4
  chinese:
    fontFamily: "PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: "3px"
  md: "5px"
  lg: "8px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
  "8": "64px"
components:
  button-primary:
    backgroundColor: "{colors.tim}"
    textColor: "{colors.on-tim}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "12px 20px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.tim-strong}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.tim}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.tim-tint}"
  grade-forgot:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    height: "56px"
  grade-hard:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.warning-ink}"
    rounded: "{rounded.md}"
    height: "56px"
  grade-good:
    backgroundColor: "{colors.tim}"
    textColor: "{colors.on-tim}"
    rounded: "{rounded.md}"
    height: "56px"
  grade-easy:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.tim}"
    rounded: "{rounded.md}"
    height: "56px"
  chip:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.tim-tint}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "44px"
  top-bar:
    backgroundColor: "{colors.box}"
    textColor: "{colors.on-box}"
    typography: "{typography.label}"
    height: "56px"
  page:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "32px"
  card-box:
    backgroundColor: "{colors.box}"
    textColor: "{colors.on-box}"
    rounded: "{rounded.md}"
    padding: "12px 10px 0"
  topic-card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px 12px"
  study-card:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "24px 20px 24px 56px"
  nav-item:
    textColor: "{colors.ink-2}"
    typography: "{typography.label}"
    height: "64px"
  nav-item-active:
    textColor: "{colors.tim}"
---

# Design System: Lernbuch Online

<!-- impeccable:design-map -->
Name: Lernbuch Online
Colors: primary: tim oklch(40% 0.17 285); neutral: paper oklch(98.4% 0.006 275); semantic: pen oklch(53% 0.2 27); primary: tim-strong oklch(33.5% 0.15 285); primary: tim-tint oklch(94.5% 0.026 285) (+26 more in the sidecar)
Fonts: Be Vietnam Pro (display, headline, title, body, label, study-word); Patrick Hand (handwritten); PingFang SC (chinese, nghĩa tiếng Trung); ui-monospace (mono, ô gợi ý chữ cái, mã trong trang quản trị)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 5 24px, 6 32px, 7 48px, 8 64px
Radius: sm 3px, md 5px, lg 8px
North Star: "Vở ô li và hộp thẻ"
Rules:
- The One Ink Rule. Mực tím chỉ dành cho hành động chính, mục đang chọn và mức thuộc.
- The Red Pen Rule. Bút đỏ chỉ để chấm (tích, khoanh, số đến hạn, lề); không dùng cho nút, chữ thường hay lỗi.
- The Spoken Article Rule. Màu der/die/das chỉ làm nổi chính mạo từ; người mù màu vẫn đọc được mạo từ.
- The Season Sprig Rule. Màu mùa chỉ tô cành nhỏ cạnh ngày; không dùng cho nút, chữ hay trạng thái.
- The Thin Line Rule. Trang, thẻ chủ đề, ô ngày dùng viền 1 px, không bóng; không bóng đổ phẳng không nhoè.
Elevation:
- Thẻ: 0 1px 2px oklch(30% 0.06 285 / 0.10), 0 3px 8px oklch(30% 0.06 285 / 0.06)
- Nổi: 0 2px 4px oklch(30% 0.06 285 / 0.12), 0 10px 24px oklch(30% 0.06 285 / 0.14)
Don't:
- Don't dùng nền kem, giấy ngả vàng hay be làm nền.
- Don't dùng chữ tròn kiểu app thiếu nhi, nút viên thuốc, bo góc lớn.
- Don't vẽ minh hoạ cảnh (đồi, cây tròn, mặt trời) hay hình nền sọc lặp.
- Don't dùng bút đỏ cho nút hay lỗi; lỗi dùng màu gạch kèm chữ.
- Don't đặt nhãn nhỏ phía trên tiêu đề, lời chào chung chung ở đầu trang.
- Don't dùng emoji thay biểu tượng; dùng Lucide hoặc SVG riêng.
- Don't dùng ô số lớn kèm nhãn nhỏ kiểu bảng số liệu.
- Don't chen bảng nâng cấp vào giữa phiên học.
Do:
- Do giữ từ tiếng Đức là chữ lớn nhất trên màn hình học.
- Do nói số liệu bằng câu ("Hôm nay có 12 thẻ cần ôn và 9 từ mới") và kèm tên mức bên cạnh hình cây.
- Do đi kèm chữ và biểu tượng với mọi màu trạng thái.
- Do đặt `lang="de"` cho chữ tiếng Đức.
- (+2 more)
Full: .impeccable/design-full.md (read a section when you need its detail)

## Giao diện L (sau công tắc `data-skin="l"`, đang làm)

Bật bằng `<html data-skin="l">` (trang quản trị "Giao diện website", hoặc xem thử trên một trình duyệt ở `/giao-dien/l`). Những điều "Don't" ở trên viết cho giao diện cũ; giao diện L theo mẫu L mới (kế hoạch ngày 11/12/2026, `docs/viec-giao-dien-l.md`). Giá trị màu nằm ở `design/tokens.css`, bốn khối `[data-skin="l"…]`; mỗi khối khai đủ mọi màu, `palette_check.py` kiểm riêng từng khối.

- `paper`, `sheet`: nền ngà sáng; `ink`: xanh mực đậm.
- `tim`: ở bản sáng là xanh mực (nút chính nền xanh mực, chữ ngà); ở bản tối là màu mơ. `tim-tint`: màu mơ nhạt cho mục đang chọn.
- `nhan`, `nhan-strong`, `on-nhan`: màu mơ đậm cho đúng một nút chính mỗi màn. Đợt 1 mới khai, chưa dùng; ở giao diện cũ bằng mực tím.
- `pen`: cam cháy, vẫn chỉ để chấm. Lề đỏ của trang vở ẩn (lớp `lb-le`).
- Sáu mức thuộc đi từ ngà (hạt) tới nâu đậm (quả).
- Phông: Wix Madefor Text cho chữ thường, Wix Madefor Display cho `h1` đến `h3` và từ đang học. Ký tự hai phông này không có (`→`, `✓`) rơi về phông kế tiếp; `→` không có cả trong Be Vietnam Pro nên hiện bằng phông của máy, như ở giao diện cũ.
- Bo góc 4, 6, 10px (`rounded-sm`, `md`, `lg`; trước 30/12 là 6, 12, 20px); bóng mềm và dài hơn.
- Vòng tiêu điểm giữ màu xanh dương của giao diện cũ.
- Khung app (`components/ShellL.tsx`, đợt 2): thanh trên nền ngà, 4 mục (Hôm nay, Chủ đề, Luyện tập, Tra từ) dạng viên thuốc, mục đang mở nền `tim-tint`; ô Tài khoản (Sổ tay, Hỏi AI, Thành tích, Cài đặt, Góp ý) là danh sách link trong `nav`, không phải `role="menu"`.
- Điện thoại: thanh dưới 4 mục; biểu tượng của mục đang mở nằm trong viên `tim-tint`.
- Trang chủ (`trang-chu-l.blade.php`, làm lại ở đợt 15): sáu khối xen kẽ sáng tối. Đầu trang là ảnh của ngày phủ kín, câu trả lời tiếng Đức màu mơ là chữ lớn nhất (tự gõ ra rồi đổi câu); menu nằm thẳng trên ảnh, cuộn quá 24px thì thành thanh nổi nền ngà cao 56px. Tiếp theo: thẻ lật từ các từ của ảnh ngày (mặt trước là góc cận của ảnh), lộ trình là bậc thang ảnh trên khối mực, kỹ năng là một câu với sáu cách học (hai khối này làm lại 27/12/2026, xem "Sửa 27/12"), dải câu tiếng Đức trôi ngược chiều theo cuộn, khối kết ảnh đỉnh núi. Chuyển động khi cuộn (hiện dần theo lượt, ảnh trôi chậm, số đếm lên) và khi rê chuột (thẻ nghiêng theo chuột, bậc thang nở ra) đều tắt khi giảm chuyển động. CSS và script riêng: `resources/css/trang-chu.css`, `resources/js/trang-chu.ts`.
- Trang tài khoản, trang công khai: đầu trang nền ngà (`lb-dau`), bỏ lề vở (`lb-le`, `lb-vo`); chữ logo `lb-logo`, thay bằng logo thật khi có file.
- Thư (email, đợt 5g): theme `lernbuch-l` (`resources/views/vendor/mail/html/themes/lernbuch-l.css`) khi giao diện chung là L: nền ngà, khung giấy bo 12px, nút chính xanh mực chữ ngà (không dùng màu mơ: chỉ 1,9:1 trên giấy), vạch ô ghi chú màu mơ. Chỉ bản sáng, không nạp phông từ mạng.
- Icon app và favicon (đợt 7): nền xanh mực `#161a25`, chữ L màu ngà, chấm màu mơ (`design/icons.py`); cùng dấu với logo. Trang lỗi (đợt 7): khung trang tài khoản, một nút chính (về trang chủ; 419 và 429 là quay lại trang trước).
- Logo (đợt 8): dấu "L." giống icon app đứng trước chữ Lernbuch (`lb-logo::before`, ảnh `public/logo/dau.svg`); bản đầy đủ có chữ ở `design/logo/logo.svg` (nền sáng) và `logo-toi.svg` (nền tối). Sửa logo thì sửa `design/logo/ve.py` rồi chạy lại.
- Danh sách dài (đợt 10): chọn một nhóm bằng dãy ô thay vì hiện hết; mỗi dòng một việc (tên và một vòng tiến độ, không ô số, không mũi tên); mục gập mở; bộ lọc nằm sau nút "Lọc" chỉ có biểu tượng (chấm màu mơ khi đang lọc); nút phụ ở đầu danh sách chỉ có biểu tượng, chữ thành tên cho trình đọc màn hình.
- Hôm nay và Tiến độ là một màn (đợt 16): kéo xuống dưới phần Hôm nay là khối Tiến độ (`id="tien-do"`); mục Tiến độ ở ô Tài khoản và link "Xem tiến độ" cuộn tới khối đó.
- Lúc xong việc (đợt 12): một lượt ăn mừng ngắn dưới 2,5 giây, chạy một lần, không chặn nút: ảnh, giấy rơi chỉ trong khung ảnh, dấu tích vẽ nét, số đếm lên, thanh tiến độ dài ra. Giảm chuyển động thì chỉ mờ dần; không âm thanh. Ảnh chưa tải xong thì khung mang màu trung bình của ảnh, ảnh mờ dần vào.
- Ảnh thay chữ (đợt 11): trang mục lục (Luyện tập, Chủ đề) là lưới ô ảnh, mỗi ô chỉ có tên; ô ảnh có lớp phủ tối từ dưới lên và chữ màu ngà cố định (không theo bản sáng tối); ảnh lỗi hay không có ảnh thì ô chữ trên nền `sunken`. Trang con mở đầu bằng banner ảnh có nút quay lại. Không hình tròn: ô lọc và ô chọn bo `rounded-md`, chọn cấp là tab gạch chân, tiến độ là thanh ngang mảnh. Khối tối dùng `box`/`on-box`; không ghép `tim` với `nhan` (bản tối hai màu này trùng nhau).
- Chữ nghiêng tiếng Việt (đợt 9): Wix Madefor Text nghiêng thiếu hầu hết chữ có dấu, nên `:is(em, i, .italic):lang(vi)` dùng Be Vietnam Pro; chữ nghiêng tiếng Đức vẫn là Wix.

### Luật thiết kế từ 23/12/2026 (người dùng yêu cầu, áp dụng cho mọi màn từ đợt 27)

Thiết kế phải đi vào từng chi tiết, chỉnh chu: người học không bị rối, dễ học, nhưng vẫn bắt mắt. Trước khi giao một màn (bản mẫu hay code), tự trả lời đủ sáu câu:

1. **Một việc chính.** Màn có đúng một nút màu mơ không? Người mới nhìn ba giây có biết bấm vào đâu không?
2. **Chữ nào cũng có việc.** Mỗi dòng chữ có trả lời một câu hỏi của người học không? Chữ chỉ để đếm, tả, lặp lại tiêu đề (số chương, số giờ, mã bài, tên phụ) thì bỏ, hoặc thay bằng hình: thanh tiến độ, ảnh nhỏ, dấu tích.
3. **Hai việc khác nhau thì khác cả tên, hình và màu.** Ví dụ ở Hôm nay: "Học bài mới" là khối tối có ảnh chương, nút màu mơ; "Ôn thẻ từ" là khối sáng có hình chồng thẻ, nút xanh mực. Không dùng hai nút gần nghĩa cho hai việc.
4. **Màu có nghĩa cố định, và không đứng một mình.** Động từ màu `gp-verb`; `der`, `die`, `das` giữ ba màu giống; Mẹo xanh lá, Chú ý cam, Nhớ xanh dương; chỗ cần nhớ là nền bút dạ `but-da`. Màu luôn đi kèm chữ, icon hoặc vị trí.
5. **Điện thoại 390px trước.** Việc chính nằm trong màn đầu; không cuộn ngang, không vùng cuộn lồng nhau, không chữ bị cắt; chỗ bấm cao từ 44px.
6. **Soát chi tiết.** Khoảng cách đều theo nhịp 4px; trạng thái rỗng, lỗi, đang tải, bị khoá; bản tối; tiêu điểm bàn phím; từ tiếng Đức dài có `lang="de"` và được ngắt đúng.

Kèm theo, từ các góp ý trước của người dùng: không hình tròn; ảnh nhiều hơn chữ nhưng **chữ không đè lên ảnh** (tên nằm dưới hoặc cạnh ảnh; nhãn từ trên ảnh hôm nay có nền đặc riêng); màn nào làm lại thì vẽ bản mẫu trong `design/mau/` cho người dùng duyệt trước khi sửa code.

- Đợt 27 (`docs/viec-giao-dien-l-dot-27.md`, bản mẫu `design/mau/dot-27/`): lửa chuỗi và số nằm trên thanh trên cạnh ô Tài khoản; ảnh hôm nay phủ hết bề ngang; Chủ đề mỗi lúc hiện một chương (điện thoại vuốt dải ảnh bìa 16:9, máy tính có danh sách chương bên trái; từ 26/12 máy tính là khung chương và kệ ảnh, xem dòng "Sửa 26/12" bên dưới), chữ không nằm trên ảnh (thay cho lưới ô ảnh có lớp phủ tối của đợt 11); danh sách từ là các ô bấm được cả ô, có năm vạch mức thuộc, giữ quyết định đợt 14 (ảnh 48px cuối ô, không có ô thay thế); Cài đặt chia sáu nhóm; bài ngữ pháp tô màu theo cấu trúc Markdown.

- Sửa 26/12 (người dùng 25/12: trang Chủ đề ở máy tính "xấu quá", ảnh của ngày "bị lệch"):
  - **Mục lục theo chương ở máy tính (từ 56rem): khung rồi tới kệ.** Trên cùng là khung của chương đang xem: ảnh bìa lớn 16:10 bên trái (đứng yên khi cuộn, ô số ở góc, dưới ảnh là thanh đoạn với hai mũi tên chương trước, chương sau ở hai đầu), bên phải là tên chương, số đã học, nút tải và các dòng của chương. Dưới một vạch kẻ là kệ "Tất cả chương": lưới ô ảnh 16:10, tên nằm dưới ảnh, ô số có nền đặc, dấu tích xanh khi xong, thanh tiến độ chỉ hiện khi đã học dở, ổ khoá khi bị khoá; ô đang xem có viền mực kép. Bấm một ô thì khung phía trên đổi tại chỗ và trang cuộn về khung. Không còn cột danh sách có thanh cuộn riêng (vùng cuộn lồng nhau) và khoảng trống bên phải. Dùng chung cho Chủ đề, Hội thoại, Nghe, Ngữ pháp; điện thoại và máy tính bảng giữ dải vuốt của đợt 27.
  - **Ảnh của ngày: ảnh nghệ thuật, hợp với khung, nhãn không che vật** (người dùng 26/12: "vấn đề không nằm ở nhãn mà nằm ở ảnh không phù hợp với tỉ lệ của khung, những yếu tố chính trong bức ảnh bị cắt mất … yêu cầu ảnh mang tính nghệ thuật thay vì tìm ảnh chụp 1 vật cụ thể"). Bốn luật: (1) **Ảnh chọn theo khung.** Trên máy tính khung là dải ngang từ 2,7:1 tới 4:1, chỉ thấy 37% đến 50% chiều cao ảnh 3:2, nên phần chính của ảnh (núi từ chân tới đỉnh, ngôi nhà từ nền tới nóc, người từ đầu tới chân, mặt trời cùng chân trời) phải nằm gọn trong một dải như thế và không bao giờ bị cắt; phần chính cao hơn khung thì đổi ảnh. (2) **Ảnh là một khoảnh khắc** có ánh sáng và không khí (bình minh, sương, tuyết, phố lên đèn, một người nhỏ giữa khung cảnh lớn), không phải ảnh chụp một vật. (3) **Nhãn không che nhân vật của ảnh:** mặt trời, ngôi nhà nhỏ, con người, cái cây đứng một mình thì nhãn đứng ngay cạnh; mảng rộng (trời, hồ, rừng) thì nhãn nằm trên mảng đó; ba nhãn so le trái, giữa, phải. Ảnh thu nhỏ trên điện thoại thì nhãn tự sang phía còn trống của vật, vẫn không che nó. Trên điện thoại chỉ có nhãn của từ chính: nhân vật của ảnh khi cạnh nó còn chỗ, không thì một mảng rộng. (4) **Đủ mọi nhãn ở mọi bề ngang.** Khung từ `md` cao 31% bề ngang, dừng ở 420px, từ 1680px lại cao theo bề ngang (25vw, không quá 60% cửa sổ) để không dẹt hơn 4:1. Dưới ảnh là tên ảnh và địa danh kèm tên nước bằng tiếng Đức ("Zermatt, Schweiz"); điện thoại địa danh xuống dòng riêng, không cắt cụt giữa chữ. Test `tests/js/anhNgayDuTu.test.ts` giữ luật 1, 3, 4 cho cả bộ ảnh; luật 2 soát bằng mắt. Cách chọn và đo ảnh: `docs/prompt-tim-anh-hom-nay.md`.
  - **Trục nhỏ trên điện thoại.** Bảng 14 ngày: dưới 640px tên thứ là một, hai chữ (T2 … CN; tiếng Anh M, T, W …), số ngày giữ nguyên; không thu nhỏ chữ dưới 11px để nhét cho vừa.
  - **Chữ không có việc thì bỏ.** Cuối bài đọc không còn dòng "Nguồn: …" của nội dung tự soạn; chỉ còn dòng ghi công khi giấy phép của nguồn đòi và link "bài gốc" của tin. Cuối tab Nghĩa của thẻ từ cũng không còn dòng "Phiên âm: Wiktionary …" (người dùng 26/12 23:59): ghi công chung một chỗ ở trang Nguồn và giấy phép, link ở Cài đặt, Trợ giúp.

- Sửa 27/12 (người dùng 27/12: làm lại lộ trình và kỹ năng ở trang giới thiệu, trang ngữ pháp công khai, bảng giá, vì "đang rối mắt quá"; `docs/viec-trang-cong-khai.md`):
  - **Bậc thang ảnh** (`<x-bac-thang>`) là hình chung của các trang trước khi vào app: sáu chặng A1 đến C2 là sáu bậc ảnh từ thung lũng lên đỉnh, bậc sau cao hơn, bậc đang chọn nở rộng và sáng, bậc khác dịu đi. Tên cấp đứng trên bậc, không đè lên ảnh. Ba việc: chọn chặng ở lộ trình và ở trang ngữ pháp, cho thấy gói đi được tới đâu ở bảng giá (bậc chưa mở là ô ngà trống). Không mã chương, không tên chương.
  - **Cho làm thử thay cho kể ra.** Kỹ năng không còn là lưới ô có số lượng mà là một câu tiếng Đức hiện theo cách học của từng kỹ năng, mỗi kỹ năng một việc làm được ngay. Khối giữ nguyên chiều cao ở mọi trạng thái: các lời nhắn xếp chồng một ô (`visibility`, không phải `display`).
  - **Danh sách dài ở trang công khai:** đầu trang là một việc (ô tìm), rồi một nhóm nhỏ cửa vào có hình (tám mẫu câu tô màu theo nghĩa màu của app), rồi mới tới danh sách, mỗi lúc một chặng. Một dòng là một tên ngắn và một dòng phụ, không số bài, không mã.
  - **Bảng giá:** hai gói cạnh nhau, các điều xếp cùng thứ tự để đọc ngang; gói chính là khối mực, giá màu mơ, nút màu mơ duy nhất của trang; mọi so sánh chi tiết gập lại.
  - **Chữ trên ảnh của ngày tự mang nền tối của nó.** Menu trang giới thiệu có vệt tối riêng (đo trên 91 ảnh: từ 5:1), không trông vào ảnh có tối hay không.
  - **Hàng ô nhỏ thì đủ một hàng.** Luyện nhanh ở trang Kỹ năng: số cột theo số ô; ô có nghĩa khác (Câu sai) là một dòng riêng bên dưới chứ không phải ô thứ năm.
- Sửa 27/12 lần hai (người dùng 11:32: từng trang trong Kỹ năng "chưa đẹp", muốn "gọn gàng bắt mắt thu hút"): năm trang dùng chung một khuôn nên giống hệt nhau và không cho biết bài bên trong là gì. Nay mỗi kỹ năng có một "vật" riêng, cùng một khối đầu (`DauLon`: ảnh lớn, vật nền đặc đặt chờm lên ảnh, trên vật là bài nên làm lúc này và nút màu mơ duy nhất):
  - **Đọc: tủ truyện.** Mỗi bài một ảnh và tên; khối đầu cho đọc thử vài câu mở đầu, chữ mờ dần.
  - **Viết: tờ giấy gấp góc.** Biểu mẫu là ô kẻ từng chữ như tờ khai (không giống ô nhập của web), thư là các ý và dòng kẻ (bài càng dài càng nhiều dòng), viết lại câu là câu gốc và từ tô bút dạ. Đã nộp thì có nét mực xanh.
  - **Nói: lời nói** (góc dưới trái nhọn) với dải sóng âm và gợi ý; Đọc theo, Bộ đề nói là hai ô nền tối.
  - **Đề luyện: tờ đề** số lớn; khối đầu có dải các phần thi, phần dài thì ô rộng; đề có phần thi làm riêng (B1) là bảng bộ đề × phần thi, tên phần và số phút chỉ ghi một lần.
  - **Nghe:** giữ khung chương và kệ ảnh, tiến độ của mỗi bài là dải sóng âm.
  - Thứ gì giống nhau ở mọi ô (số phút, số từ, dàn ý dùng chung) thì ghi một lần ở khối đầu hay đầu cột, không lặp trên từng ô; trình đọc màn hình vẫn nghe đủ.
- Sửa 28/12 (người dùng gửi tám ảnh chụp: chỗ thì tràn, chỗ thì thừa chỗ trống, chỗ thì rối; "vừa với màn hình, gọn gàng, thẳng hàng, dễ nhìn, chân thật", "hạn chế giao diện AI"):
  - **Vừa một màn hình trên máy tính.** Khối nào là một việc (lộ trình ở trang giới thiệu, bài đọc với câu hỏi, một chương nhiều chủ đề) thì xem trọn được ở màn cao 750px. Bài đọc: hai khung cao đúng phần còn lại của màn, chỉ thân bài cuộn. Điện thoại vẫn cuộn cả trang.
  - **Không vẽ hình thay cho nội dung.** Danh sách Viết và Nói là các dòng (`components/thuVien/DongBai.tsx`): chỉ có tên bài, đã làm thì cuối dòng có điểm (người dùng 28/12 18:35: "chỉ hiện mỗi tiêu đề"). Bỏ ô kẻ như tờ khai, dòng kẻ, nét mực, dải sóng giả. Dải sóng chỉ còn ở chỗ có tiếng thật.
  - **Đầu trang chương** có ảnh của chương; ảnh, tên với nút học, ngữ pháp cao bằng nhau. Không để cột chữ ngắn đứng cạnh cột dài.
  - **Danh sách phụ hiện ba dòng** (Đến hạn theo chủ đề), còn lại mở bằng nút.
  - **Ảnh không phóng to khi rê chuột** nếu mép ảnh là mép khối; ảnh của bậc thang bo đủ bốn góc và có lề dưới. Dưới ảnh của ngày không có chữ.

- Nghĩa của màu, chốt thêm ở đợt 27i: đúng là `success-ink` trên `gp-meo-nen`, sai là `danger-ink` trên `danger-tint`, gần đúng là `gp-chu-y` trên `gp-chu-y-nen`, giống nhau ở mọi chế độ luyện và bài tập, luôn kèm dấu tích hoặc dấu nhân. Bốn nút chấm thẻ: Quên đỏ, Khó cam, Tốt xanh lá nền đặc (nút hay bấm nhất), Dễ xanh dương. Thanh tiến độ luôn là `nhan-strong` trên `line`. Ghi chú riêng của người học nằm trên nền `gp-nho-nen`.
- Mẹo giống từ (26/12, `components/theTu/MeoGiong.tsx`): một dòng nền `gp-meo-nen` có bóng đèn, chữ mực, `der`, `die`, `das` tô đúng màu giống; nằm giữa nghĩa và câu ví dụ, chỉ hiện sau khi lật thẻ hay trả lời (và ở trang thẻ từ), mỗi thẻ một câu ngắn. Thẻ không có mẹo thì không có dòng, không để chỗ trống. Nghĩa ở mặt sau thẻ: một nghĩa chính chữ lớn, tiếng khác nhỏ hơn bên dưới, giống nhau ở Flashcard, bước Từ vựng của trình học và trang thẻ.
- Lời giải thích AI ở trang thẻ từ (26/12, `components/ai/GiaiThichAi.tsx`): nằm trong tab Nghĩa và ví dụ, sau nghĩa, mẹo, câu ví dụ và ghi chú, ngăn bằng một vạch `line`; không có thẻ nền riêng, chữ đọc liền với phần trên. Nhận ra bằng tên "AI giải thích" có hình ánh sao màu `lua`, và dòng "AI viết, có thể sai." ở cuối; bản quản trị đã duyệt thì bỏ cả hai. Chưa có thì là **một dòng** (ô hình 44px nền `tim-tint`, tên, một câu phụ), không phải nút màu mơ vì nút chính của trang là Nghe. Lỗi hay gặp dùng ô cam của `HopGhiChu`. Máy tính: cột từ và nút nghe đứng yên trong lúc cuộn đọc.
- Nút chính đổi theo việc kế tiếp: ở Chép chính tả, chưa gõ gì thì nút màu mơ là Nghe, gõ rồi thì là Kiểm tra. Nút AI trong một màn đã có nút chính khác thì nền mực.

### Trình độ và cảm giác khi chạm (người dùng 23/12/2026, lần 2)

- **Không có dãy A1 … C2 hiện sẵn.** Màn nào chia theo trình độ thì mặc định mở trình độ người dùng đang học theo lộ trình; đổi bằng một nút nhỏ ghi tên cấp (`nut-cap`) mở phiếu trình độ. Lựa chọn chỉ cho lần xem đó, không lưu.
- **Mỗi lúc một thứ.** Màn mục lục ưu tiên hiện thứ đang học (ví dụ Chủ đề: một chương, vuốt ngang sang chương khác), phần còn lại nằm sau một cử chỉ hoặc một phiếu, thay vì bày hết ra.
- **Menu ẩn là phiếu trượt từ dưới lên** trên điện thoại (kéo xuống để đóng), hộp nhỏ giữa màn trên máy tính.
- **Chạm là thấy:** nhấn thì thu nhỏ ngay (60ms; nút 0,95, dòng và thẻ 0,98), nhả thì nảy nhẹ (320ms, `cubic-bezier(.34, 1.56, .64, 1)`). Đổi mục ở thanh dưới: một viên nền trượt theo, màn mới vào từ phía đó. Nội dung đổi tại chỗ thì mờ dần và nhích lên 10px.
- **Rung nhẹ** ở các mốc có nghĩa (chọn, mở phiếu, đúng, sai, xong), chỉ trên máy có `navigator.vibrate` (Android); iPhone chỉ có phản hồi bằng hình. Có công tắc trong Cài đặt.
- Mọi chuyển động tắt khi bật Giảm chuyển động. Không âm thanh.
- Chi tiết và số liệu: `docs/viec-giao-dien-l-dot-27.md` mục 13, 14; bản thử: `design/mau/dot-27/` (`dong_goi.py` gộp thành một trang để chạm thử trên điện thoại).

### Sửa 30/12 lần hai (người dùng 30/12 05:50: "tôi cần giao diện của website là trang FIT", "quá ngộp", "website đang ngày dần bo tròn")

Thay cho phần "dùng hết bề ngang" của 29/12: thừa nền thì để thừa, không phóng to cho kín.

1. **Vừa tầm mắt, không vừa cửa sổ.** Chỗ làm bài (bài học, đọc, nghe, viết, nói, ngữ pháp, thẻ từ) đứng giữa màn, rộng tối đa `--lam-max` (68rem); một thẻ hay một danh sách ngắn thì 44rem. Chiều cao theo nội dung và có mức tối đa. Màn 1920px và 1366px thấy cùng một cỡ. Trang duyệt (Chủ đề, Lộ trình, Hôm nay) vẫn theo `--sheet-max`.
2. **Chữ chỉ có bốn cỡ:** 14px, 16px, 20px (`title`), 26px (`headline`, tiêu đề màn), như nhau trên điện thoại và máy tính. Ngoại lệ: từ đang học (32 đến 36px), con số kết quả (`display`). Không thêm `lg:text-[…]` để lấp chỗ.
3. **Mỗi lúc một việc.** Bài đọc có ba chặng: Từ vựng, Bài đọc (dài thì lật trang), Câu hỏi (bài bên trái, ba câu một trang). Từ vựng trong bài học là một tấm thẻ; danh sách từ nằm trong phiếu.
4. **Người học tự sang.** Space lật thẻ ra sau rồi lật lại phía trước, mũi tên sang thẻ; Enter không bao giờ sang từ mới. Sang thẻ xong thì tiêu điểm về chính tấm thẻ.
5. **Bo góc 4, 6, 10px** (`rounded-sm`, `md`, `lg`), không ghi số lẻ. Trang giới thiệu, trang Hôm nay và thanh trên giữ 6, 12, 20px vì người dùng đã chốt hai trang đó (`lb-bo-cu`, đầu `trang-chu.css`).
6. **Danh sách là danh sách:** dòng kẻ mảnh trong một tờ trắng, không phải mỗi dòng một khối màu. Ảnh cạnh chỗ làm chỉ là dải thấp (8 đến 9rem) nói đang ở bài nào.
7. **Hình tự vẽ chỉ cho thứ ảnh chụp không nói được** (số, giờ, thứ, hướng, giới từ chỉ chỗ, phân số): nền ngà, nét mực, một màu mơ, vật cần nhìn là chỗ có màu; công cụ `tools/anh-tu/ve_hinh.mjs`.

### Sửa 30/12 (người dùng 30/12 01:25: "sử dụng ảnh nghệ thuật để minh hoạ cho toàn bộ website", "1 dãy núi từ thấp đến cao đi lên")

1. **A1 đến C2 là một dãy núi liền qua sáu bậc**, ghép từ sáu ảnh khác nhau: thung lũng xanh, đồi, rừng thu, rồi núi tuyết, đỉnh ở C2; sườn núi ảnh này nối vào ảnh kế. Bậc đang chọn sáng lên, không nở ra.
2. **Màn trống và màn chỉ có chữ thì có một ảnh nghệ thuật** (`AnhPhu`, `KhoiCoAnh`): một ảnh một màn, đứng cạnh chữ, không nằm dưới chữ.

### Sửa 29/12 (người dùng 29/12 01:17: "không gian dư quá nhiều", "nhiều chữ gây nhàm chán", "kéo lên kéo xuống gây bất tiện")

1. **Máy tính (từ 64rem) là hai vùng, vừa một màn.** Một khối tối bên trái (ảnh, tên, việc cần làm) đứng yên; chỗ làm bên phải, phần nào dài thì cuộn trong khung của nó hay chia thành từng phần. Không trải bố cục điện thoại ra giữa màn máy tính. Khung chung: `KhungLam` (đề và chỗ làm), `lb-hai` (câu hỏi và đáp án), `lb-co-cot` (cột các bước của bài), `lb-cot-canh` (nghe).
2. **Bề ngang chung `--sheet-max`** (88vw, 1120 đến 1480px): nội dung của mọi màn thẳng mép với thanh trên.
3. **Trong một bài học không có link ra ngoài bài.** Chỉ có nút thoát về chương và danh sách các bước. Muốn thêm link sang trang khác thì đặt ở trang chương, không đặt trong bài.
4. **Chữ dài thì đổi thành thứ bấm được:** bảng chữ cái, bảng âm là lưới ô nghe; từ của bài là ô; ý của đề là ô đánh dấu; tiêu chí chấm là ô có thanh; phần phụ gập lại. Câu chỉ nhắc lại điều đã thấy trên màn thì bỏ.
5. **Tiến độ chỉ vẽ khi có thật.** Từ chưa học, bài chưa nghe thì không vẽ vạch hay chấm trống; không vẽ hình trang trí giả (dải sóng, dòng chữ giả).
6. **Trang giống nhau thì sửa cùng một thành phần.** Mọi trang xem theo chương (Từ vựng, Hội thoại, Nghe, Ngữ pháp) dùng `XemChuong` không tuỳ chọn riêng.
7. Bấm chuột mà thứ gì đó thu lại làm nút chạy chỗ thì cú bấm rơi ra ngoài: nút đứng dưới một phần tự thu (hàng phím ä ö ü) phải giữ tiêu điểm (`onMouseDown` + `preventDefault`).

### Sửa 30/12 lần ba: tiêu đề cỡ vừa

Người dùng 30/12 09:57: tiêu đề "hiển thị vừa vừa thôi", chỉnh đồng loạt.

- Cỡ tiêu đề của app: `text-title` 17px, `text-headline` 20px; `text-display` 32px chỉ cho điểm số và giá tiền. Từ đang học (`TuLon`) giữ cỡ riêng vì đó là nội dung.
- Không đặt cỡ tiêu đề riêng theo màn (`text-[2rem]`, `min-[56rem]:text-…`).
- Trang công khai (ngữ pháp, bảng giá): tiêu đề trang tối đa 28 đến 32px, tiêu đề mục 19 đến 20px.
- Trang giới thiệu và trang Hôm nay giữ cỡ cũ và không tự ý sửa.
- Hình của thẻ số chỉ là con số trên nền giấy, không khung ô vuông.

### Sửa 30/12 lần bốn: không tràn, không cuộn trong khung

Người dùng 30/12 11:54 và 11:58: chữ không được ngắt giữa từ, "khung hiển thị phải vừa nội dung không được kéo qua kéo lại", "không muốn trong không gian nhỏ mà vẫn phải cuộn".

- **Không khung nào trên màn máy tính có thanh cuộn riêng**, ngang hay dọc. Nội dung dài thì khung cao thêm và cả trang cuộn. Ngoại lệ: phiếu mở ra trên màn (hộp thoại), hai cột của trình thi, dải ảnh vuốt trên điện thoại.
- Bảng dùng `KhungVua` (không dùng `overflow-x-auto`): mỗi ô một dòng, không đủ chỗ thì chữ và lề nhỏ lại, rồi cột chữ dài xuống dòng, cuối cùng mỗi hàng thành một khối nhãn và chữ. Bảng rộng không chia nửa màn.
- Từ tiếng Đức chỉ ngắt bằng gạch nối khi từ 20 chữ cái; `#app :lang(de)`.
- Thẻ từ: từ 28px, nghĩa 17px, câu ví dụ 15px; thẻ rộng ra để câu nằm một dòng. Mỗi thẻ một câu ví dụ.
- Lùi, tới bằng mũi tên dưới thẻ; không có câu dặn, câu hỏi hay thông báo lên mức giữa phiên.
- Quét bằng `tools/soat-giao-dien/cuon.mjs` trước khi giao: không được có khung cuộn, chữ bị ngắt, trang tràn ngang.

### Sửa 30/12 lần năm: có chỗ thì dùng hết

Người dùng 30/12 14:29: chữ "để thành 1 cục" trong khi bên cạnh còn trống, "có không gian thì phải tận dụng".

- Chữ của bài (đoạn văn, Mẹo, ghi chú, đề, bài mẫu) dài hết bề ngang khung chứa nó. Không đặt `max-w-prose` hay bề rộng riêng cho một đoạn chữ nằm trong khung rộng hơn. Khung quá rộng thì thu cả khung (`--lam-max`), không thu riêng chữ.
- Chỉ chia hai cột chữ khi bài cao, trên ba khối và không có bảng (`haiCot`, `BuocNoiDung.tsx`).
- Ảnh đứng cạnh một danh sách giữ chiều cao của nó. Danh sách mở dài ra thì ảnh nhường chỗ, không kéo dãn theo.
- Phần phụ (mẹo giống từ, bốn nút chấm) cỡ nhỏ, một hàng, cao tối thiểu 44px.
- Không ghi câu dặn cách bấm chữ để tra.
- `tools/soat-giao-dien/cuon.mjs` in thêm `phi`: đoạn chữ xuống dòng trong khi khung còn trống từ 140px. Bong bóng hội thoại và gạch đầu dòng ngắn là chủ ý.

### Sửa 30/12 lần sáu: không khung quanh chữ

Người dùng 30/12 18:30 và 19:01 duyệt theo từng màn. "Bỏ hết các khung bao quanh văn bản, chỉ hiển thị mỗi văn bản và kí hiệu."

- **Màn không khung:** Path, trang chương, bước Mục tiêu, menu bài học, Cài đặt, Trợ giúp, Chủ đề, một chủ đề, Hội thoại, Nghe, Tra từ, từ cần biết của bài đọc, trang bìa một đề, Ngữ pháp (danh sách), Động từ, Sổ tay, Bộ thẻ.
- **Màn giữ khung (đừng đổi):** nội dung trong bài học, thẻ từ, hội thoại, bài tập, trang của một từ, Kỹ năng, lời thoại, phần đọc của bài đọc, một bài ngữ pháp, thanh trên cùng, trang giới thiệu, Hôm nay.
- **Khoan làm:** Gói, Tiến độ, Đọc, Viết, Nói, Đề luyện, bài tập theo chương, chọn trình độ.
- Ở màn không khung: mục đang chọn có màu `text-pen` (thêm gạch chân nếu là dãy giá trị), mục đã xong là dấu ✓ xanh, ô nhập chỉ có gạch chân, dòng ngăn nhau bằng khoảng trống hoặc một vạch mảnh. Nút việc chính của màn vẫn có nền.
- Chữ thẳng mép với ảnh ở trên nó; số chương đứng trước tên, không đè lên ảnh.
- Path và trang chương là một cột dọc (`MOT_COT`, 46rem); trang chương chỉ mở phần đang học.
- Menu bài học: mở, thu nhỏ, ẩn, đổi bằng một nút, máy nhớ (`lib/menuBai.ts`).
- Công tắc kiểu YouTube: rãnh mảnh, núm tròn. Cài đặt: tên bên trái, giá trị bên phải, mỗi mục một hàng.

### Sửa 31/12: gập sẵn, chỉ tên, bo góc mềm hơn

Người dùng 30/12 23:59.

- **Bo góc của app: 6, 10, 16px** (`--radius-sm`, `-md`, `-lg`). Trang Kỹ năng giữ dáng trước 30/12: bo 6, 12, 20 (`.lb-bo-ky-nang`), các ô nghiêng so le (`goc` của `OKyNang`). Trang giới thiệu và Hôm nay không đổi.
- **Không ngắt quãng ngang:** thanh tiến độ là một thanh liền (`ThanhDoan`), không chia đoạn, không vạch đứt giữa các giai đoạn. Chỉ Hôm nay còn chia đoạn (`ngat`).
- **Gập sẵn:** mọi phần của trang chương đóng khi vào, người học tự bấm ra xem. Path: giai đoạn nào cũng có mũi tên gập, giai đoạn đang học mở sẵn.
- **Danh sách chỉ có tên:** không có dòng chữ xám dưới tên hay số phút, số bài cạnh tên; phần đó để ở `title` và chữ cho trình đọc màn hình.
- Dòng của danh sách ngoài trang học cao 48px; nút cuối dòng cao 36px trên máy tính, 44px trên điện thoại. Kệ bài đọc: bảy ảnh một hàng ở máy tính, ba ở điện thoại.
- **Không cho tải nội dung về máy** (`config/app.php` `tai_ve`, biến `TAI_VE`, mặc định tắt).
- **Nhãn giá của AI** (02/01/2027): "Miễn phí" nền `tim-tint`, chỉ cho bài đã lưu và bài đó hiện sẵn; "1 lượt" chỉ viền, cho việc phải trừ lượt. Danh sách từ dùng dấu ngôi sao (`DauMienPhi`) kèm một dòng chú thích.
