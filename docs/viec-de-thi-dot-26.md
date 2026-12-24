# Đề thi thử đợt 26: chế độ thi (vào đề là làm như thi thật)

Người dùng (23/12, 23:57): "hãy xem lại phần thi thử tại sao vào đề xong sau đó không tương tác gì được. tôi muốn khi vào đề thì người dùng có thể làm đề thi đó như đề thi thật".

Trạng thái: **bản mẫu chờ người dùng duyệt** (24/12). Chưa sửa dòng code nào của app. Duyệt xong thì Opus làm theo mục 7. Đưa lên `main` phải hỏi người dùng (đổi màn hình và cách chấm).

## 1. Vì sao vào đề không làm được gì

- Web thật đang tắt đăng nhập (người dùng chọn, để xem thử). `KhachXemThu` coi mọi người chưa đăng nhập là một tài khoản khách dùng chung.
- Phần đề luyện từ G5 tuần 8 chặn khách ở cả hai đầu: app không vẽ nút Bắt đầu (`screens/de/DeLuyen.tsx`, `nutBatDau = !dang && !khach && …`) và không có câu nào giải thích; máy chủ trả 403 ở `LamDe::batDau`, `LamDe::tuCham`, và `LamDe::ghi` trả `false`. Khách mở `/app/de-luyen/92` chỉ thấy tên đề, lời giới thiệu và danh sách phần.
- Ngày 22/12 người dùng đã báo đúng lỗi này ("ấn vào đề luyện chỉ hiện các phần thay vì bài tập để làm"). Đợt 21 chẩn đoán sai thành "nút Bắt đầu nằm dưới danh sách phần" và chỉ thử bằng tài khoản thử trong CI, không dựng lại ở vai khách trên web thật. **Bài học đã ghi vào `docs/huong-dan-lam-viec.md`: lỗi người dùng báo trên web thật thì dựng lại ở đúng vai của họ trước khi sửa và thử lại ở đúng vai đó sau khi sửa.**
- **24/12, 07:29, người dùng: "hãy làm cho khách xem thử full tính năng như người đã nạp premium và được bật AI".** Đã làm cùng ngày (`KhachXemThu::hanChe`, config `app.khach_day_du` mặc định bật; ghi ở `docs/huong-dan-lam-viec.md` mục 5): khách dùng chung nay bắt đầu và nộp được đề ngay trong cách làm cũ của đợt 21, lượt làm lưu ở tài khoản khách. Đợt 26 vì vậy không còn phải mở đường cho khách; việc còn lại là làm đề **như thi thật**.
- Kể cả với tài khoản, cách làm đề hiện nay (đợt 21) không giống thi: mỗi phần là màn luyện thường có thêm dải đồng hồ, nên vẫn tra được nghĩa từng chữ, có bảng từ của bài, bài nghe tua và nghe lại tuỳ ý, câu hỏi hiện từng câu một, thanh menu của app còn nguyên.

## 2. Quyết định thiết kế

1. **Một trình thi riêng**, đường `/de-luyen/:id/thi`, nằm ngoài `ShellL` như trình học từng bước (`khoa-hoc/:chuong/:phan/hoc`). Trang `/de-luyen/:id` thành **trang bìa** của đề. Các màn luyện Đọc, Nghe, Viết, Nói không còn được mở với `?de=&luot=&phan=`.
2. **Khách đi đúng đường của tài khoản.** Từ 24/12 khách xem thử dùng đủ tính năng: lượt làm đề của khách lưu ở tài khoản khách dùng chung như mọi dữ liệu học khác, không có nhánh "chấm không lưu" (bản đầu của file này định làm nhánh đó; đã bỏ). Khi `KHACH_DAY_DU=false` (khách chỉ xem, `KhachXemThu::hanChe`): trang bìa nói rõ "Chế độ xem thử này chỉ xem được đề" ở chỗ của nút Bắt đầu, không im lặng như trước.
3. **Bài làm nằm ở máy người học tới lúc nộp**, như tờ đề trên bàn. Nộp theo từng phần thi (Hören, Lesen, Schreiben, Sprechen); nộp rồi không quay lại. Lưu tạm vào `localStorage` sau mỗi thay đổi để tải lại trang, đóng tab, hết pin không mất bài.
4. **Đồng hồ theo từng phần thi**, đúng thời lượng của kỳ thi; hết giờ thì phần đó tự nộp. Trang đầu mỗi phần thi là quãng nghỉ: đồng hồ chưa chạy.
5. **Bài nghe tự phát**, đúng số lần của kỳ thi, không dừng, không tua, không nghe lại, tốc độ cố định 1×. Vẫn đọc bằng giọng có sẵn của máy (quyết định của người dùng 18/12); file âm thanh là việc khác (mục 9).
6. **Không có trợ giúp khi đang thi**: không tra từ, không bảng từ, không lời thoại, không chấm từng câu, không gợi ý. Câu hỏi của một Teil hiện đủ, trả lời theo thứ tự nào cũng được, bỏ trống được (bỏ trống là sai).
7. **Viết tự do và Nói: tự chấm theo bài mẫu sau khi nộp cả đề** (cùng công thức `LamDe::diemTuCham` của đợt 21). Chế độ thi không gọi AI. Hiện AI chỉ bật cho danh sách thử nên không ai mất gì lúc này, nhưng đây là thay đổi so với đợt 20 (tài khoản có AI thì AI chấm trong đề): **đã nêu với người dùng trong báo cáo 24/12; muốn giữ AI chấm trong đề thì thêm một bước ở mục 9**.
8. **Chữ in trên tờ đề là tiếng Đức** (tên phần thi, Teil, câu lệnh), như đề thật. Chữ của app (nút, lời dặn ở bìa, hộp hỏi nộp) theo ngôn ngữ giao diện.

## 3. Định dạng dùng trong chế độ thi

Chỉ là định dạng (số phần, thời lượng, số lần nghe); không lấy câu hỏi, bài đọc, lời thoại hay hình nào từ đề có bản quyền.

| Họ đề (mã `dt-<họ>-NN`) | Thời lượng từng phần thi, phút | Số lần nghe từng Teil của Hören |
| --- | --- | --- |
| `goethe-a1` | Hören 20, Lesen 25, Schreiben 20, Sprechen 15 (tổng 80) | 2, 1, 2 |
| `goethe-a2` | Lesen 30, Hören 30, Schreiben 30, Sprechen 15 (tổng 105) | 2, 1, 1, 2 |
| `goethe-b1` (mỗi mô-đun một đề) | theo `minutes` của từng đề: Lesen 65, Hören 40, Schreiben 60, Sprechen 30 (có giờ chuẩn bị) | 2, 1, 1, 2 |

- Thời lượng: trang "Weitere Informationen" của từng kỳ thi trên goethe.de (xem ngày 24/12/2026). Số lần nghe của A1: dòng hướng dẫn ở tờ Kandidatenblätter của bộ đề mẫu chính thức. **Số lần nghe của A2 (Teil 3, 4) và B1 mới theo trí nhớ: trước khi ghi vào code, mở bộ đề mẫu chính thức trên goethe.de và chỉ đọc dòng "einmal / zweimal" của từng Teil để đối chiếu.**
- Thứ tự phần thi lấy theo thứ tự phần trong đề (`exam_parts.sort`): các phần liền nhau cùng kỹ năng là một phần thi. Đề A1 đã xếp Hören, Lesen, Schreiben, Sprechen; A2 xếp Lesen, Hören, Schreiben, Sprechen (đã kiểm trong `database/data/de-thi/`).
- Tên từng phần trên dải lấy từ tên phần trong đề ("Teil 1", ở B1 Schreiben là "Aufgabe 1"), không viết cứng chữ "Teil".
- Đề không thuộc họ nào trong bảng (90 đề luyện Viết, đề quản trị tự tạo): mỗi phần thi không có đồng hồ riêng, cả đề một đồng hồ `minutes`; bài nghe 2 lần.

## 4. Bản mẫu

- `design/mau/thi/`: `index.html`, `thi.css`, `thi.js` là bản mẫu bấm được; `tao_de.py` tạo `de.js` (nội dung đề tự soạn `goethe-a1-01`) và `icon.js`; `chup.mjs` chụp 25 cảnh (`node design/mau/thi/chup.mjs [cảnh…] [--toi] [--mt]`, ảnh ở `/tmp/thi`, tự soát tràn ngang, vùng bấm dưới 44px, quá một nút màu mơ); `dong_goi.py` đóng gói để đăng.
- Trang bấm thử cho người dùng: "Lernbuch: bản thử chế độ thi (đợt 26)" (trang riêng tư trong claude.ai của người dùng).
- Cảnh: `bia`, `bia-do` (đang làm dở), `bia-xong` (có lần gần nhất), `vao0`, `vao1` (đầu phần thi), `nghe-cho`, `nghe-dang`, `nghe-xong`, `nghe2`, `doc` (ngăn câu hỏi mở), `doc-thu`, `doc2` (còn dưới 5 phút), `nhieu` (câu 11 lựa chọn của B1), `phieu` (phiếu trả lời), `nop` (hỏi nộp), `viet1` (biểu mẫu), `viet2`, `noi`, `noi-ghi`, `noi-xong`, `cham`, `cham2` (tự chấm), `kq`, `kq-rot`, `xem` (xem lại).
- Ý hình: ngoài phòng thi (bìa, kết quả) là nền giấy ngà như mọi màn. Vào thi thì khung chuyển sang mực tối (`box`, dấu "đang thi" có từ đợt 21): dải trên có nút rời phòng thi, tên phần thi và Teil, đồng hồ; dưới là thanh bốn đoạn rộng theo số phút; tờ đề là giấy trắng; thanh dưới có Trước, Phiếu trả lời, Tiếp. Ô chọn là ô vuông có chữ a, b, c hoặc R, F; chọn thì ô đảo màu, dòng có nền `tim-tint` và chữ đậm (không dùng dấu ✗ để khỏi lẫn với "sai").

## 5. Máy chủ (bước 26a)

Không migration. Không đổi route cũ (app bản cũ còn trong bộ nhớ đệm PWA vẫn chạy).

### 5.1 `app/Support/De/DinhDangThi.php` (mới)

`DinhDangThi::cua(stdClass $de, array $phan): array` trả `['modules' => [['skill', 'minutes' (int hoặc null), 'parts' => [id…]]…], 'plays' => [part_id => 1|2]]`.

- Gom phần thi: các phần liền nhau cùng `skill`.
- Họ đề lấy từ `exam_sets.code` (`dt-goethe-a1-01` → `goethe-a1`; bỏ đuôi mô-đun `-l`, `-h`, `-s`, `-p`). Bảng ở mục 3 là hằng số trong lớp này.
- Đề chỉ có một phần thi: `minutes` của phần thi là `exam_sets.minutes`. Đề nhiều phần thi thuộc họ có trong bảng và tổng bảng bằng `exam_sets.minutes`: lấy theo bảng. Còn lại: `minutes` null (app dùng một đồng hồ cho cả đề).
- `plays`: Teil nghe thứ k của đề lấy phần tử k của bảng; không có thì 2.

`LamDe::chiTietDe` thêm khoá `format` bằng kết quả trên (cả khách). Test: A1 ra 4 phần thi 20, 25, 20, 15 và plays 2, 1, 2; B1 `-h` ra một phần thi 40 phút, plays 2, 1, 1, 2; đề luyện Viết ra `minutes` của đề; đề lạ nhiều kỹ năng ra null và plays 2.

### 5.2 Chấm được bài bỏ trống

`BaiDoc::chamCauHoi(Collection $cau, mixed $traLoi, bool $choThieu = false)`: `$choThieu` thì không ném lỗi "Cần trả lời đủ mọi câu hỏi"; câu không có trong `$traLoi` ra `['question_id', 'correct' => false, 'answer', 'evidence', 'answered' => false]`. Mặc định giữ nguyên (các màn luyện không đổi). `BaiNghe::chamNgheHieu` nhận thêm cùng tham số và chuyển xuống. Test: thiếu câu khi `false` vẫn 422; khi `true` thì đếm sai, `total` vẫn là số câu của bài; câu lạ, câu lặp, lựa chọn không thuộc câu vẫn 422.

### 5.3 `POST /api/v1/de-luyen/{id}/nop-bai` (mới)

Route đặt ngay sau dòng `de-luyen/{id}/bat-dau`, middleware `['throttle:20,1,de-luyen-nop', 'goi:exam']`, `whereNumber('id')`. Controller `DeLuyenController::nopBai`, việc chính ở `LamDe::nopBai(User $user, stdClass $de, array $vao): array`.

Thân:

```json
{
  "attempt": 123,
  "final": false,
  "parts": [
    { "part": 41, "answers": [{ "question_id": 9, "choice": "Richtig" }] },
    { "part": 47, "fields": { "1": "Rossi" } },
    { "part": 48, "self": { "done": [true, false, true], "language": 1 } }
  ]
}
```

- Luật: `attempt` `required|integer|min:1`; `final` `required|boolean`; `parts` `required|array|list|min:1|max:16`; `parts.*.part` `required|integer|min:1`, không lặp; `answers` như `tra-loi` (tối đa `BaiDoc::CAU_HOI_TOI_DA`); `fields` `array|max:20`, mỗi giá trị `nullable|string|max:200`; `self.done` `array|list|max:20` các `boolean`, `self.language` `integer|between:0,2`.
- Mỗi phần phải thuộc đề `{id}` (không thì 422 `parts`). Chấm theo kỹ năng của phần:
  - `read`, `listen`: `chamCauHoi(…, choThieu: true)`; không gửi `answers` coi như bỏ trống cả phần. Tỉ lệ `correct / total`; `detail` `{correct, total}`; `review` là `results`.
  - `write` kiểu `form`: `ChamBieuMau::cham(DeViet::cacO($de), fields)`; tỉ lệ `score / max`; `detail` `{score, max}`; `review` là `fields` (có `key`).
  - `write` kiểu `free`, `speak`: cần `self`; số phần tử `done` phải bằng số ý của đề (như `LamDe::tuCham`, tách phần tính điểm của hàm đó ra dùng chung); điểm `diemTuCham`; `detail` `{self: 1, done, total, language}`; không có `self` thì 0 điểm, `detail` `{self: 1, done: 0, total, language: 0}`. `write` kiểu `rewrite` (không có trong đề thi thử): 422.
- **Khách chỉ xem** (`KhachXemThu::hanChe`): 403 `khach_khong_gui` (qua `BaiNghe::chanKhach` như các route nộp khác). Khách đủ tính năng là một tài khoản như mọi tài khoản.
- `attempt` bắt buộc (`required|integer|min:1`): là lượt `doing` của chính mình thuộc đề này (`layLuot`; không thì 404; lượt đã chốt thì không ghi, trả lượt như đang có). Mỗi phần ghi bằng `self::ghi` (vẫn `insertOrIgnore`: phần đã có kết quả thì `recorded: false`). `final` thì `chot`.
- Trả `200`: `{ "data": { "attempt": <hình của LamDe::luot>, "parts": { "<part id>": { "recorded": true|false, "score": 4, "points": 6, "review": … } } } }`.

### 5.4 Hạn của lượt

`LamDe::batDau`: `deadline_at = now + minutes * 60 + DeLuyen::DU_GIAY` với hằng số mới `DU_GIAY = 1800`. Đồng hồ thật là đồng hồ từng phần thi ở app; hạn ở máy chủ chỉ để chốt lượt bỏ dở và phải đủ rộng cho các quãng nghỉ giữa phần thi và bước tự chấm. `GIA_HAN_GIAY` giữ nguyên. Sửa các test đang tính hạn bằng `minutes * 60`.

### 5.5 Test máy chủ (`tests/Feature/LamDeNopBaiTest.php`, `DinhDangThiTest.php`)

Khách chỉ xem (`config(['app.khach_day_du' => false])`): 403, không dòng nào thêm. Khách đủ tính năng: làm trọn một đề như tài khoản, lượt nằm ở tài khoản khách. Tài khoản: nộp từng phần thi rồi `final` thì lượt `done`, điểm khớp `luot`; nộp lại phần đã có thì `recorded` false và điểm không đổi; lượt của người khác 404; lượt quá hạn thì không ghi; `self.done` sai số ý thì 422; đề A2 có ngưỡng theo nhóm kỹ năng vẫn ra `groups` đúng. Giới hạn tần suất có trong `web-check` nếu file đó đang liệt kê route (đợt 21 đã thêm một dòng).

## 6. App (bước 26b đến 26e)

File mới ở `resources/js/app/screens/thi/` và `resources/js/app/lib/thi/`; chữ ở nhóm i18n mới `thi.*` (thêm cuối `vi.ts`, `en.ts`). Câu lệnh tiếng Đức in trên tờ đề là nội dung, đặt trong `lib/thi/cauLenh.ts` (bốn mẫu câu ở `HUONG_DAN` của `design/mau/thi/thi.js`); nếu `chuVietThang.test.ts` bắt cả chữ Đức thì chuyển thành khoá `thi.de.*` giống nhau ở hai file ngôn ngữ.

### 6.1 Trạng thái và lưu tạm (`lib/thi/trangThai.ts`, thuần, có test)

- Hình trạng thái như `S` của bản mẫu: màn (`bia`, `vao`, `lam`, `cham`, `kq`), phần thi và Teil đang ở, câu trả lời theo phần, trạng thái nghe từng Teil (`cho`, `dang`, `xong`, đoạn, lần), giây còn lại từng phần thi, các phần thi đã nộp, tự chấm, giây đã ghi âm, mã lượt (tài khoản), kết quả đã nhận.
- Khoá `localStorage`: `lb.thi.<set_id>` (mỗi đề một bài đang làm). Đọc và ghi trong `try/catch`; không có `localStorage` thì vẫn làm được, chỉ mất khả năng làm tiếp sau khi tải lại.
- Rời phòng thi hoặc tải lại giữa chừng: về trang bìa với "Bạn đang làm dở: phần …" và nút "Làm tiếp". Đồng hồ vẫn chạy khi vắng mặt: lúc quay lại trừ thời gian đã trôi; phần thi đã hết giờ trong lúc vắng thì tự nộp ngay khi quay lại. Bài nghe đang phát dở thì quay về đầu đoạn đang nghe, chờ bấm "Nghe tiếp". Bản ghi âm chỉ nằm trong bộ nhớ: tải lại thì mất bản ghi, vẫn tự chấm được.
- `bat-dau` khi bấm "Bắt đầu thi" (hết lượt của gói thì báo như hiện nay); máy chủ báo lượt đã chốt (quá hạn) thì xoá bài lưu tạm và hiện kết quả của lượt đó.
- Máy chủ báo đang có lượt làm dở (`doing`) mà máy này không có bài lưu tạm của lượt đó (làm ở máy khác; với khách dùng chung thì là lượt của một người xem thử khác): trang bìa nói "Có một lượt đang làm dở ở máy khác" với hai lựa chọn "Nộp lượt đó, bắt đầu lượt mới" (gọi `nop` rồi `bat-dau`) và "Xem đề". Không tự nộp thay người khác khi chưa hỏi.

### 6.2 Trang bìa (`screens/de/DeLuyen.tsx`, viết lại)

Theo cảnh `bia`, `bia-do`, `bia-xong`: tên đề; dải thời gian; bốn dòng phần thi (icon, tên tiếng Đức, tên theo ngôn ngữ giao diện, số phút); "Cả đề … phút", "Đạt từ …"; ba dòng luật; "Thử loa"; dòng "Đề do Lernbuch tự soạn … Das ist keine offizielle Prüfung." (lấy `intro` của đề); nút màu mơ "Bắt đầu thi" dính đáy trên điện thoại.

- Tải trước mọi phần bằng các API sẵn có (`GET doc/{id}`, `nghe/{id}`, `viet/{id}`, `noi/{id}`) ngay khi mở bìa; nút Bắt đầu chỉ bật khi đủ. Lỗi tải: câu báo và nút "Thử lại" ngay tại bìa. Đang tải: khung xương.
- "Thử loa": đọc một câu tiếng Đức bằng `lib/speech.ts`. Máy không có giọng Đức: báo ngay ở bìa, kèm cách thêm giọng (Android: cài giọng tiếng Đức của Google trong phần Chuyển văn bản thành giọng nói; iPhone: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Deutsch) và cho bắt đầu với lựa chọn "Làm đề, bỏ phần Nghe" (phần Nghe 0 điểm, bìa và kết quả ghi rõ "không làm"). Đề không có phần Nghe thì không hiện "Thử loa".
- Danh sách các lần trước (`attempts`) thành dòng "Lần gần nhất … điểm" mở kết quả; còn lượt và hết lượt như hiện nay.
- Đề chỉ có một phần thi (B1 theo mô-đun, đề luyện Viết): bìa chỉ có một dòng phần thi, bỏ dải thời gian.

### 6.3 Trình thi (`screens/thi/TrinhThi.tsx` và các mảnh)

Route `de-luyen/:id/thi` đặt cạnh route `khoa-hoc/:chuong/:phan/hoc` (ngoài `ShellL`). Vào thẳng đường này khi chưa có bài đang làm thì chuyển về bìa.

- **Khung** (`KhungThi.tsx`): dải trên dính (nút rời phòng thi mở phiếu hỏi; "Hören · Teil 1/3"; đồng hồ `role="timer"`, còn 5 phút thì đổi nền màu mơ kèm icon cảnh báo và một câu báo `role="status"` đúng một lần; hết giờ thì tự nộp phần thi và báo); thanh bốn đoạn; thanh dưới (Trước, nút phiếu trả lời có số đã làm, Tiếp hoặc "Nộp phần …" ở Teil cuối). Mỗi màn đúng một nút màu mơ: ở Nghe là "Nghe" cho tới khi phát xong, ở Nói là "Ghi âm" cho tới khi ghi xong, lúc đó nút Tiếp ở thanh dưới mới thành màu mơ.
- **Đầu phần thi** (cảnh `vao0`, `vao1`): tên phần thi, số phút, từng Teil kèm "nghe 2 lần", "nói 30 giây", "khoảng 30 từ"; từ phần thi thứ hai có dòng "Đã nộp phần …". Đồng hồ bắt đầu khi bấm "Bắt đầu phần …".
- **Nghe** (`TeilNghe.tsx`): tách lời thoại thành từng đoạn ở các dòng người nói `Ansage` ("Nummer N."); Teil không có dòng `Ansage` nào (A2 Teil 2 và 4, B1 Teil 2 đến 4: một bài dài) là một đoạn. Mỗi đoạn phát `plays` lần liền nhau (lần đầu có đọc dòng `Ansage`), nghỉ 1,5 giây giữa hai lần, nghỉ 4 giây trước đoạn sau; dùng `useGiongMay` hoặc `speakWith` với tốc độ 1 (không đọc tốc độ đã lưu ở `useTocDo`). Dải máy nghe chỉ có: trước khi nghe là số đoạn, số lần và nút "Nghe"; đang nghe là "Nummer N", "Lần i trên n", vạch từng đoạn; xong là "Đã phát xong Teil N". Không nút dừng, không tua, không chọn tốc độ, không lời thoại. Số câu đang nghe được tô nền màu mơ khi số đoạn bằng số câu (A1) hoặc số câu chia hết cho số đoạn (B1 Teil 1: mỗi bài hai câu, tô cả hai); Teil một đoạn thì không tô. Teil một đoạn: dòng trên của dải là tên Teil thay cho "Nummer N". Bấm Tiếp khi chưa nghe xong: phiếu hỏi "Sang phần sau thì Teil N không nghe lại được". Giọng đọc lỗi giữa chừng (`error`, `no-voice`): dừng ở đầu đoạn đó, hiện "Nghe tiếp" kèm câu báo; đoạn bị lỗi không tính là đã nghe. Dòng "Bỏ qua đoạn nghe" trong bản mẫu chỉ để duyệt, **không làm vào app**. Bài nghe kiểu file hay YouTube (đề quản trị tự tạo): phát bằng trình phát sẵn có, ẩn điều khiển, đếm số lần bằng sự kiện kết thúc.
- **Đọc** (`TeilDoc.tsx`): bài đọc trên tờ đề, mỗi khối `## …` là một khung có tên; không bấm chữ tra nghĩa, không bảng từ, không "Đánh dấu đã đọc". Điện thoại: câu hỏi nằm trong ngăn kéo dính đáy (mở sẵn, cao tối đa 46dvh, bấm đầu ngăn để thu lại, ô nhỏ cho biết câu nào đã trả lời) để vừa đọc vừa thấy câu hỏi; từ 960px: hai cột, bài trái, câu hỏi phải (dính). Dùng lại `useAnDieuHuong` nếu cần.
- **Câu hỏi** (`CauThi.tsx`, dùng cho Nghe, Đọc và màn xem lại): nhóm `radiogroup` đúng chuẩn (mũi tên đổi lựa chọn), ô bấm cao từ 48px. Mọi câu của đề thi thử hiện có đều là chọn một (2, 3, 7, 8 hoặc 11 lựa chọn). Hai hoặc ba lựa chọn: như cảnh `nghe-cho`, `doc`. Từ năm lựa chọn: nếu các lựa chọn có mã sẵn ("Anzeige A" … "Anzeige J", kèm "Keine Anzeige passt.") thì vẽ lưới năm cột chỉ in chữ cái, lựa chọn lẻ là một dòng riêng có ô "0" (cảnh `nhieu`), `aria-label` vẫn là chữ đầy đủ; nếu là cụm từ (A2 Hören Teil 2: tám việc) thì xếp hai cột. Phiếu trả lời in đúng ký hiệu đó. Dạng `order`, `match` nếu sau này có trong đề: dùng các mảnh sẵn có của `CauHoiTungCau`, không có nút Kiểm tra.
- **Viết**: biểu mẫu theo cảnh `viet1` (ô nhập `spellcheck="false"`, `autocapitalize="off"`); viết tự do theo cảnh `viet2` (giấy kẻ dòng, đếm từ, bốn phím ä ö ü ß lấy từ `ThanhNhap`/`OGoDuc`, `spellcheck="false"`).
- **Nói**: thẻ gợi ý từ `points`; ghi âm bằng mảnh ghi của `GhiNgheLai`, thời lượng tối đa lấy từ đề (`max_seconds`; đề nói dài `kind: long` của B1 lấy giới hạn trên của đề và hiện thêm mốc tối thiểu), **một lần ghi** (ghi dưới 3 giây hoặc máy báo lỗi thì được ghi lại); không cho micro thì nút "Tôi đã nói xong" để vẫn tự chấm được. Bản ghi không rời máy.
- **Phiếu trả lời** (`PhieuTraLoi.tsx`, phiếu trượt sẵn có của đợt 27): lưới số câu và chữ đã chọn theo từng Teil, ô trống viền đứt; bấm một ô thì nhảy tới câu đó (đang phát bài nghe thì không rời Teil). Viết, Nói: mỗi Teil một dòng trạng thái. Có nút "Nộp phần …".
- **Hỏi nộp**: liệt kê số câu chưa trả lời; "Nộp rồi thì không quay lại phần này được."; Xem lại, Nộp.
- **Nộp**: gửi `nop-bai` (`final: false`) với các phần chấm máy của phần thi vừa nộp; mất mạng thì giữ bài, hiện "Chưa gửi được, thử lại" và không cho sang phần thi sau cho tới khi gửi xong hoặc người học chọn "Làm tiếp, gửi sau" (gửi gộp ở lần nộp kế).
- **Tự chấm** (cảnh `cham`, `cham2`): sau phần thi cuối, mỗi phần Viết tự do và Nói một màn: bài của mình (hoặc nghe lại bản ghi) cạnh bài mẫu (`sample`), đánh dấu các ý, chọn mức tiếng Đức (ba mức, chữ của `tuChamDe.*`), điểm xem trước bằng `diemTuCham` của `lib/deLuyen.ts`; thanh dưới có điểm phần này và nút Tiếp. Xong thì gửi `nop-bai` `final: true`.
- **Kết quả** (cảnh `kq`, `kq-rot`): dấu "Bestanden" hay "Nicht bestanden" (màu kèm icon và chữ), điểm quy đổi lớn, thước có vạch ngưỡng đạt, từng phần thi một dòng có thanh và điểm; đề có ngưỡng theo nhóm kỹ năng (A2) thì thêm dòng báo nhóm chưa đạt như `KetQua` hiện có. Nút: "Xem lại bài làm" (màu mơ), "Làm lại", "Đề khác".
- **Xem lại** (cảnh `xem`): từng Teil với lựa chọn của mình, đáp án đúng (xanh, dấu tích, chữ "Đáp án" hoặc "Bạn đúng"), lựa chọn sai (đỏ, dấu nhân, "Bạn chọn"), câu bỏ trống, câu dẫn chứng (`evidence`); biểu mẫu: từng ô đúng sai và đáp án; Viết tự do: bài của mình và bài mẫu; Nói: bài mẫu. Dữ liệu lấy từ `review` của `nop-bai`, giữ ở máy cùng kết quả gần nhất (`lb.thi.kq.<set_id>`). Tài khoản mở lại kết quả cũ từ máy khác chỉ thấy điểm (máy chủ không lưu từng lựa chọn; xem mục 9).

### 6.4 Dọn phần cũ

- `DaiDeLuyen`, `DongHoDe`, khối tự chấm trong `BaiViet`, `BaiNoi`, `NoiDai`, prop `thi` của `CauHoiTungCau`, `useThamSoDe`, `thanDe`, `duongPhan`, `phanTiep`: gỡ khỏi app sau khi trình thi chạy đủ bốn kỹ năng (cùng commit với bước 26e), kèm test của chúng. Đây là thay cách làm của cùng một chức năng, không bỏ chức năng nào.
- Route máy chủ cũ (`tra-loi` kèm `exam_attempt`, `tu-cham`, `nop`) giữ nguyên.
- `DanhSachDe.tsx`: không đổi, trừ nhãn nút nếu cần.

### 6.5 Test app

- Vitest: `trangThai.test.ts` (lưu, mở lại, trừ giờ khi vắng, hết giờ khi vắng), `TeilNghe.test.tsx` (đúng số lần, thứ tự đoạn, không nghe lại, lỗi giọng), `TeilDoc.test.tsx`, `PhieuTraLoi.test.tsx`, `TrinhThi.test.tsx` (đi hết một đề nhỏ, mất mạng lúc nộp, hết giờ tự nộp, có lượt làm dở ở máy khác), `DeLuyen.test.tsx` viết lại cho trang bìa (khách đủ tính năng có nút Bắt đầu; khách chỉ xem có câu báo; máy không có giọng Đức).
- E2E: **một kịch bản ở vai khách**, đi từ danh sách đề tới kết quả, viết vào `tests/e2e/khach.spec.ts` (dự án `khach` và máy chủ xem thử của `playwright.config.ts` có từ 24/12; thay kịch bản làm đề kiểu cũ ở đó); `tests/e2e/che-do-thi.spec.ts`: một kịch bản tài khoản thử số 48 làm đề, tải lại giữa chừng, làm tiếp, kết quả còn sau khi đăng nhập lại; kiểm khung 390px không tràn ngang. Sửa `de-thi-tu-cham.spec.ts`, `de-luyen-chung-chi.spec.ts` theo luồng mới. Chụp ảnh `[anh]`.
- Thêm cảnh vào `tools/xem-thu/` thay các cảnh `t{i}b` đến `t{i}e` và `n{i}e-hieu-de`.

## 7. Thứ tự làm

1. **26a** máy chủ (mục 5), CI xanh.
2. **26b** trạng thái, trang bìa, khung, đầu phần thi, Đọc, phiếu trả lời, hỏi nộp, kết quả. Làm xong là làm trọn được một đề B1 mô-đun Lesen trong trình thi.
3. **26c** Nghe.
4. **26d** Viết, Nói, tự chấm.
5. **26e** xem lại, dọn phần cũ, e2e, ảnh, cập nhật `docs/huong-dan-lam-viec.md` (bản đồ code, bẫy), `docs/lo-trinh-de-thi.md`, `CLAUDE.md`.
6. Soát sáu câu của `DESIGN.md` mục "Luật thiết kế từ 23/12/2026" trên ảnh thật ở 390px, bản sáng và tối. **Thử trên web thật ở vai khách** sau khi đưa lên: mở một đề A1, làm tới kết quả.
7. Hỏi người dùng trước khi đưa lên `main`.

## 8. Việc của người dùng

- Duyệt bản mẫu (bấm thử trên điện thoại).
- Sau khi lên web thật: làm thử một đề A1 trên điện thoại thật, nghe thử phần Hören bằng giọng của máy.

## 9. Để sau, cần người dùng quyết

- File âm thanh thay giọng máy cho phần Nghe (đang hoãn theo `docs/viec-nghe-thu-giong.md`).
- AI chấm Viết, Nói trong đề (sau trang kết quả, cho tài khoản có AI).
- Lưu từng lựa chọn của tài khoản ở máy chủ để xem lại bài từ máy khác (thêm khoá vào `exam_part_results.detail`, không cần migration).
- Phần Nói có người hỏi (giọng máy đọc câu hỏi của giám khảo).
