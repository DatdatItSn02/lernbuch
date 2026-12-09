# Cổng G5 (việc cuối của G5): đo chi phí AI, đo lại web, rà soát, báo cáo (danh sách việc)

Viết 08/12/2026, sau khi tuần 1 đến 9 của G5 đã lên `main` (`3e06f570`). Nhánh `work/cong-g5` (đã tạo, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước, rồi `docs/viec-cong-beta.md` mục 1.2 đến 1.6 và mục 5 (công cụ đo đã có, dùng lại nguyên). File này đủ để làm hết việc. Được tra web **chỉ** cho: một cảnh báo ZAP lạ, và giá Azure Speech nếu cần (mục 1.3).

**Xong việc này thì có gì:**

- **Số chi phí AI** cho G4 đặt giá: chi phí một lượt của từng chức năng (đo bằng model thật), và chi phí một người học một tháng theo ba mức dùng.
- **Bốn kỹ năng đã chạy với AI thật** ít nhất một lần (tới nay CI chỉ dùng AI giả cho chấm viết, chấm nói, Azure nhận chữ).
- **Số đo lại của web** sau khi thêm 9 tuần chức năng: Lighthouse, quét bảo mật, đo tải, khôi phục bản sao lưu, hiệu năng, dung lượng.
- **Điều khoản và Quyền riêng tư bản mới**, khớp với bốn kỹ năng.
- **Tự kiểm G5 và báo cáo G5**, chấm từng mục như báo cáo G2.

**Không làm:** chức năng mới; đổi giao diện (người dùng đang cân nhắc làm lại giao diện, là việc riêng); đặt giá, đổi số quyền lợi của gói, tắt công tắc "mở đủ chức năng" (G4); mở AI cho mọi người; bật bậc trả tiền của Gemini, bật "AI chép lời thoại", bật trang công khai (người dùng bấm); bài nghe tự soạn bằng giọng máy; quét chủ động web thật; gói PHP mới; tự đưa lên `main`; tự bật đăng nhập.

## 0. Tình trạng lúc soạn

- **Web thật vẫn ở chế độ xem thử, beta chưa mở.** Chưa có người học thật, AI chỉ mở cho danh sách thử. Vì vậy "chi phí AI thật mỗi người mỗi tháng" **không lấy được từ người dùng thật**: việc này đo chi phí một lượt bằng model thật rồi tính theo hạn mức (mục 1.2). Báo cáo phải nói rõ điều đó ở dòng đầu của mục chi phí.
- **Cổng beta còn nợ đợt 3** (rà soát, `tu_kiem_g3.py`, `bao-cao-g3.md`) và đợt 4 (mở beta, việc của người dùng). Đợt 3 làm ở đây, trước (đợt 0 bên dưới): hai báo cáo dùng chung một lần chạy các phép đo.
- G5 đã thêm 16 bảng (schema có 112 bảng), 5 quyền lợi (13 tất cả), 6 loại AI (`transcribe`, `extract`, `read_q`, `write`, `speak`, và `mt` đã có). Không migration nào trong việc này.
- `resources/ai/mau-thu.json` chỉ có 10 loại của G2 (mỗi loại 4 câu); **chưa có** `extract`, `write`, `speak`, `read_q`. `app:ai-thu` ghi token nhưng chưa ghi chi phí.
- Giá đã kiểm 08/12/2026 (https://ai.google.dev/gemini-api/docs/pricing): Gemini 3.1 Flash-Lite bậc trả tiền 0,25 USD mỗi triệu token vào (chữ, ảnh, video), 0,50 USD âm thanh, 1,50 USD mỗi triệu token ra; Batch API nửa giá; không có thông báo ngừng model. Khớp `CaiDatAi::MAC_DINH['prices']`, không sửa.
- Chép lời thoại đã đo 05/12 (`docs/do-loi-thoai.md`): khoảng 0,0021 USD mỗi phút video. Dùng lại, không đo lại.
- Azure: gói F0 có 5 giờ âm thanh mỗi tháng (18.000 giây) cho cả hệ thống. Trang giá của Azure không hiện số khi đọc bằng máy (08/12); báo cáo chỉ ghi **số giây**, giá do người dùng xem ở cổng Azure.
- Supadata: gói miễn phí 100 lượt mỗi tháng; gói Basic 5 USD cho 300 lượt, Pro 17 USD cho 3.000 lượt (https://supadata.ai/pricing, đọc 06/12). Trang dừng ở 90 lượt (`nghe.phu_de.luot_thang`).
- Cái đã có, dùng lại:

| Việc | Ở đâu |
| --- | --- |
| Bảy phép đo trên web thật | `.github/workflows/cong-beta.yml` (ô `viec`), `tools/cong-beta/*`; kết quả ở `ci-results:cong-beta/<việc>/ket-qua.json` |
| Thống kê AI theo tháng và chức năng (lượt, số người, chi phí, chi phí mỗi người) | `App\Support\QuanTri\ThongKeAi::theoThang`, `theoLoai`, `thangNay` |
| Tính chi phí một lượt | `HoiAi::chiPhi(TraLoiAi, giá)`, `CaiDatAi::gia($cd, $model)` |
| Giây Azure trong tháng; lượt Supadata trong tháng | `HanMucPhatAm::giayThangNay()`; `video_subtitles.credits` (cách đếm ở `TaiPhuDe` dòng 82) |
| Thử model thật, thử Azure thật | `app:ai-thu` + `ai-thu.yml`; `app:phat-am-thu` + `phat-am-thu.yml` (WAV do Piper tạo trong runner) |
| Azure nhận chữ (bài nói dùng) | `BoChamAzure::nhanChu(string $wav)` |
| Lời nhắc và khuôn trả lời của từng loại AI | `SoanLoiNhac::THAM_SO`, `KhuonAi::jsonSchema`, `KhuonAi::doc`; câu hỏi đọc hiểu đi riêng qua `SoanCauHoi::loiNhac` |
| Mọi route API có lớp bảo vệ; người B không đọc được của người A | `RouteBaoVeTest`, `DuLieuNguoiKhacTest` (hai test này tự hỏng khi thiếu route, nên đã phủ G5) |
| Bảng của một người học | `XoaTaiKhoan::BANG_XOA`, `BANG_GIU`; `XuatDuLieu` |
| Tắt "mở đủ chức năng" trong test | hàm `datGoiMo(false)` (10 file test đang dùng) |
| Khuôn công cụ tự kiểm, báo cáo | `tools/tu-kiem/tu_kiem_g2.py`, `test_tu_kiem_g2.py`, `docs/bao-cao-g2.md`, `docs/tu-kiem-g2-tay.json` |
| Tên test của từng tuần G5 | mục 3 của `docs/viec-g5-le-0.md` và `viec-g5-tuan-1.md` đến `-9.md` |

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `resources/ai/mau-thu.json`, `app/Console/Commands/AiThu.php`, `AiThuLenhTest` | thêm mẫu G5, ghi chi phí (1.2) |
| `app/Console/Commands/PhatAmThu.php`, test của nó | thêm ca Azure nhận chữ (1.3) |
| `app/Console/Commands/ChiPhiAi.php`, `ChiPhiAiTest` | `app:chi-phi-ai --json` (1.4) |
| `.github/workflows/cong-beta.yml` | thêm việc `chi-phi-ai` (1.4) |
| `tools/cong-beta/lighthouse.mjs`, `do_tai.mjs`, test của chúng | thêm trang và đường của G5 (1.5) |
| `tests/Feature/HieuNangG5Test.php`, `QuyenLoiG5Test.php`, `BangNguoiHocTest.php` | mới (1.6, 1.7) |
| `config/phap_ly.php`, `resources/views/phap-ly/{vi,en}/*.blade.php`, test pháp lý | bản mới (1.8) |
| `tools/tu-kiem/tu_kiem_g5.py`, `test_tu_kiem_g5.py`, `docs/tu-kiem-g5-tay.json`, `tu-kiem-g5.json`, `impeccable-g5.json`, `bao-cao-g5.md` | mới (1.9) |
| `docs/lo-trinh-g5.md`, `lo-trinh-g4.md`, `viec-cua-nguoi-dung.md`, `huong-dan-lam-viec.md`, `huong-dan-ai.md`, `README.md`, `CLAUDE.md` | sửa |

### 1.2 Chi phí một lượt, đo bằng model thật

- Thêm vào `mau-thu.json` mỗi loại **3 câu**: `extract`, `write`, `speak`. Tham số theo `SoanLoiNhac::THAM_SO`. Nội dung do Opus tự viết (không chép từ sách hay video), cỡ sát thực tế:
  - `extract`: lời thoại A1 khoảng 150 từ, A2 khoảng 400 từ, B1 khoảng 900 từ.
  - `write`: bài A1 40 từ, A2 80 từ, B1 150 từ, mỗi bài có 3 đến 5 lỗi cố ý; đề, ý cần có và tiêu chí lấy theo khuôn `NoiDungThuSeeder::deVietMau`.
  - `speak`: lời chép 20, 45 và 70 từ (cỡ 30 giây nói), có lỗi ngữ pháp; đề theo `deNoiMau`.
- `read_q` không đi qua `ai_prompts`: thêm vào `app:ai-thu` một nhánh riêng gọi đúng lời nhắc của `SoanCauHoi::loiNhac` cho 2 bài đọc mẫu của seeder (A1, B1). Không được thì ghi lý do ở mục 5 và bỏ `read_q` khỏi bảng (ghi "chưa đo").
- `app:ai-thu` thêm cho mỗi lượt: `chi_phi_micro` (bằng `HoiAi::chiPhi` với `CaiDatAi::gia`), và cuối `ket-qua.md` một bảng theo loại: số lượt, token vào và ra trung bình, **chi phí trung vị và lớn nhất một lượt (USD, 5 chữ số thập phân)**. Thêm cờ `--loai=a,b` để chỉ chạy vài loại (mặc định như cũ: mọi loại).
- Chạy `ai-thu.yml` một lần với `--loai=extract,write,speak,read_q` và một lần đủ 10 loại cũ (lấy chi phí của `translate`, `lookup`, `chat`…). Workflow dùng secret `GEMINI_API_KEY` trong runner, không đụng web thật. Khoá đang ở bậc miễn phí: nội dung gửi đi chỉ là mẫu tự viết, không có dữ liệu người học.
- **Đạt:** mọi lượt của ba loại mới trả đúng khuôn (`KhuonAi::doc` không lỗi); bài `write` và `speak` có lỗi cố ý thì kết quả nêu ít nhất một lỗi; chạy hai lần cùng một bài `write` thì điểm tổng không lệch quá một bậc (lấy luật so từ test tuần 6).
- Test (AI giả): mẫu mới đúng tham số; bảng chi phí tính đúng trung vị; `--loai` lạ thì báo lỗi, mã 2.

### 1.3 Azure thật cho bài nói

- `app:phat-am-thu` thêm kết luận thứ năm `nhan_chu`: "Azure nhận chữ tiếng Đức khi không có câu mẫu", gọi `BoChamAzure::nhanChu` với 2 file WAV sẵn có của bộ mẫu; đạt khi HTTP 200 và chữ nhận được trùng câu mẫu ít nhất 70% số từ (so không phân biệt hoa thường, bỏ dấu câu). Ghi số giây âm thanh đã gửi.
- Chạy `phat-am-thu.yml` một lần (10 lượt ngắn, khoảng 40 giây âm thanh trong 18.000 giây miễn phí).
- Một bài nói 30 giây tốn **60 giây Azure** (nhận chữ, rồi chấm phát âm). Ghi con số này vào báo cáo: gói F0 đủ khoảng 300 bài nói mỗi tháng cho cả hệ thống.

### 1.4 Lệnh `app:chi-phi-ai`

- `app:chi-phi-ai {--thang=3} {--json}`: chỉ in **số tổng**, không in người nào, không in đoạn trích (repo công khai).
  - Từ `ThongKeAi::theoThang`: mỗi tháng, mỗi loại: lượt, số người, chi phí, chi phí mỗi người.
  - Giây Azure từng tháng (`pronunciation_attempts.audio_ms` + `speaking_attempts.azure_ms`), lượt Supadata từng tháng.
  - Phân vị chi phí theo người trong tháng gần nhất: trung vị, p90, lớn nhất (chỉ số, không mã người); dưới 5 người thì in "ít hơn 5 người, không in phân vị".
  - **Bảng theo hạn mức**, tính từ `plan_entitlements` và một file chi phí một lượt (`--don-gia=<ket-qua.json của ai-thu>`; thiếu file thì dùng trung bình trong `ai_requests`, loại nào không có dữ liệu ghi "chưa có số"). Với mỗi gói (`free`, `premium_1m`), ba mức dùng trong 30 ngày:

| Mức | Cách tính |
| --- | --- |
| Trần | dùng hết hạn mức mỗi ngày của mọi quyền lợi AI: `ai_daily`, `writing_daily`, `speaking_daily`, `transcribe_daily` (mỗi lượt chép 10 phút video, `transcribe_max_minutes`) |
| Đều | 20 ngày học, mỗi ngày 30% hạn mức, làm tròn lên |
| Nhẹ | 8 ngày học, mỗi ngày 10% hạn mức, ít nhất 1 lượt |

  - `ai_daily` gồm nhiều loại: lấy chi phí trung bình của `translate`, `lookup`, `grammar`, `chat`, `word`, `ask` (trọng số bằng nhau) và ghi rõ giả định. Rút từ (`extract`) tính vào `ai_daily`; nếu code đếm khác thì tính theo code và ghi ở mục 5.
  - In thêm giây Azure của từng mức (bài nói × 60 giây, chấm phát âm × 5 giây).
- `cong-beta.yml` thêm việc `chi-phi-ai`: chạy lệnh trên web thật qua SSH (mẫu job `do-viec-hoc`), ghi `ci-results:cong-beta/chi-phi-ai/ket-qua.json`. Web thật hiện gần như không có lượt AI: bảng tháng sẽ gần rỗng, bảng theo hạn mức vẫn có số.
- Test: tháng không có lượt; dưới 5 người không in phân vị; gói trọn đời (AI = 0) ra 0; hạn mức -1 (không giới hạn) không làm tràn, ghi "không giới hạn" và bỏ khỏi tổng; kết quả không chứa email, mã người, đoạn trích.

### 1.5 Đo lại web

Chạy lại bảy việc của `cong-beta.yml` trên bản đã lên `main` của nhánh này. Ngưỡng đạt giữ nguyên như cổng beta.

- **Lighthouse:** giữ 10 trang cũ, thêm `/app/lo-trinh`, `/app/bai-tap`, `/app/nghe`, `/app/nghe/<id>`, `/app/doc`, `/app/doc/<id>`, `/app/viet`, `/app/noi`, `/app/de-luyen`, `/app/bo-the`. Mã lấy từ API của web thật; danh sách rỗng thì bỏ trang chi tiết đó và in `– <trang>: chưa có nội dung trên web thật` (không tính là hỏng; mục tự kiểm thành "đạt một phần" nếu thiếu từ 3 trang). Trang công khai (`/vi/wort/…`, `/vi/grammatik`): đo khi công tắc bật, đang tắt thì in một dòng "chưa bật".
- **Đo tải:** thêm vào nhóm API đọc `lo-trinh`, `nghe`, `doc`, `viet`, `noi`, `de-luyen`, `bo-the`; không thêm đường ghi nào, không gọi AI. Ba bậc, ngưỡng, mức API tối đa như cũ. **Cần người dùng đồng ý lại** (việc 32). Xong thì chạy `don-khach`.
- **ZAP, gitleaks, kiểm từ ngoài, do-viec-hoc:** chạy nguyên. CSP nay có `frame-src` của trình phát YouTube; cảnh báo mới thì xử lý theo luật ở `viec-cong-beta.md` 1.4 d.
- **Khôi phục:** chạy nguyên (nay 112 bảng). **Cần người dùng đồng ý lại** (việc 33). Không đồng ý thì chấm "đạt một phần" bằng các lần diễn tập.
- **Diễn tập:** một lần `dien-tap` trên nhánh này (đủ mọi migration của G5 trên bản sao dữ liệu thật): số dòng các bảng của người học không đổi.
- Chưa đạt thì theo luật sửa của `viec-cong-beta.md` 1.3 và 1.5 (do máy chủ thì ghi số, không sửa code để che).

### 1.6 Hiệu năng và dung lượng trong CI

- `HieuNangG5Test` (theo khuôn `HieuNangHocTest`, tự dọn dữ liệu): 54 module đã xuất bản, mỗi module 8 mục, một người học có 2.000 thẻ đã học, 100 bài ngữ pháp đã đọc, 50 kết quả bài đọc và nghe; thư viện 200 bài nghe, 100 bài đọc, 30 đề luyện. **Đạt:** p95 của `GET lo-trinh`, `GET lo-trinh/{id}`, `GET hom-nay`, `GET nghe`, `GET doc`, `GET de-luyen` dưới 200 ms (20 lần gọi mỗi đường). Chưa đạt: tìm truy vấn lặp theo từng module hay thiếu chỉ mục, sửa; không nhớ đệm tiến độ.
- Dung lượng: cập nhật ước tính 90 ngày của cổng beta, thêm cho mỗi người học mỗi ngày: 1 bài viết, 1 bài nói, 20 câu chép chính tả, 5 lượt AI (đo byte mỗi dòng bằng cách của `DungLuongTest`). Cộng file audio của bài nghe (trần `nghe.tong_mb` 200 MB). **Đạt:** dưới 80% của 1 GB. Không đạt là bằng chứng cho việc 17.
- Gói tải của app: bước "Mã Hỏi AI nằm trong gói tải riêng" còn đạt; ghi cỡ gói chính hiện tại vào báo cáo (cổng beta: 535 KB). Tăng quá 15% thì tìm màn G5 nào bị kéo vào gói chính và chuyển sang `lazy`.

### 1.7 Rà soát

Mỗi dòng có một dòng bằng chứng trong báo cáo G5.

- **Quyền lợi (điều kiện 3 của việc làm G5 trước G4):** `QuyenLoiG5Test`, một bảng dữ liệu cho 7 quyền lợi `custom_decks`, `dictation_links`, `subtitle_fetches`, `transcribe_daily`, `writing_daily`, `speaking_daily`, `exam_prep`: với `datGoiMo(false)` và gói Free, lượt thứ (hạn mức + 1) bị máy chủ từ chối đúng mã lỗi; bật lại công tắc thì qua. Quyền lợi nào đã có đúng test như vậy thì dẫn tên, không viết trùng. Đọc, Lộ trình không có quyền lợi riêng (`access_tier` để G4): ghi rõ trong báo cáo.
- **Bảng của người học:** `BangNguoiHocTest` đọc `information_schema`: mọi bảng có cột `user_id`, `owner_user_id` phải nằm trong `XoaTaiKhoan::BANG_XOA`, `BANG_GIU`, hoặc một danh sách "xử lý riêng" viết rõ trong test kèm lý do (thẻ riêng, bài nghe riêng…). Đã có test tương đương thì dẫn tên. Kiểm thêm `XuatDuLieu` có đủ dữ liệu G5: bộ thẻ, thẻ riêng, đường dẫn nghe và tiến độ, kết quả đọc, bài viết, lượt nói, lượt làm đề, nhánh lộ trình.
- **Nhãn AI:** thẻ do AI rút, câu hỏi nháp, điểm viết và nói đều có nhãn ("AI, chưa duyệt", "ước lượng"); dẫn tên test của tuần 4 đến 8.
- **Sổ lỗi web thật:** `app:so-loi --thu` qua `dien-tap`; lỗi `server` đang mở thì tìm nguyên nhân, sửa hoặc ghi lý do.
- **Impeccable** trên toàn bộ DOM của lần `[anh]` cuối: `docs/impeccable-g5.json`, 0 lỗi chính. **`nightly` (5 database) và `windows`** đạt trên commit code cuối.
- **Tài liệu:** `huong-dan-ai.md` thêm mục "Chi phí" (cách chạy `app:chi-phi-ai`, cách đọc); `README.md` thêm việc `chi-phi-ai`.

### 1.8 Điều khoản và Quyền riêng tư bản mới

- `phap_ly.phien_ban` thành `2026-12-08` (mọi người được hỏi đồng ý lại một lần). Dòng "Bản nháp" **ở lại** (việc 14 của người dùng chưa xong). Sửa cả bản `vi` và `en`, cùng ý. Không đổi lời đồng ý AI (`DongYAi::PHIEN_BAN` đã phủ bài viết, link video, lời thoại, lời chép bài nói).
- **Điều khoản, thêm:**
  - "Lernbuch là gì": thêm nghe, đọc, viết, nói, đề luyện, lộ trình học.
  - Mục mới "Điểm và đề luyện": điểm AI chấm bài viết, bài nói và điểm đề luyện là ước lượng để tự học; không phải điểm của một kỳ thi, không phải chứng chỉ. Đề luyện do Lernbuch soạn, không phải đề của tổ chức thi nào.
  - Mục mới "Nội dung bạn đưa lên": link video, lời thoại, thẻ tự viết, bài viết là của bạn và bạn chịu trách nhiệm về quyền dùng; chỉ bạn thấy; chúng tôi chỉ xử lý để cung cấp chức năng. Video YouTube phát bằng trình phát của YouTube, theo điều khoản của YouTube.
  - "Không được làm": thêm không đưa lên nội dung trái pháp luật hay của người khác khi không có quyền.
- **Quyền riêng tư, sửa:**
  - "Chúng tôi lưu gì": thêm kết quả đề luyện, nhánh lộ trình đã chọn. Sửa câu ghi âm: "Ghi âm khi luyện phát âm **và khi làm bài nói** chỉ gửi đi để chấm rồi bỏ, không lưu trên máy chủ; bản ghi bài nói chỉ nằm trên máy của bạn."
  - Thêm: đoạn trích câu hỏi AI trong nhật ký bị xoá sau 30 ngày (`app:ai-don`).
  - "Ai xử lý giúp": Azure thêm "và khi làm bài nói (nhận chữ, chấm phát âm)"; Gemini thêm "bài viết, lời chép bài nói, lời thoại, và địa chỉ video khi bạn nhờ AI chép lời thoại". Thêm một câu: các bên này xử lý dữ liệu ở ngoài Việt Nam (alwaysdata ở Pháp; Google, Microsoft, Supadata ở nước khác).
  - Thêm mục "Trang công khai": trang từ và bài ngữ pháp công khai không chứa dữ liệu của người học.
- Test: hai trang, hai tiếng, có các ý mới (so theo chuỗi khoá ngắn); người đã đồng ý bản `2026-12-04` nhận `legal` trong `GET /toi` và hết sau khi đồng ý bản mới; trang còn dòng bản nháp. Sửa `lang/en.json` nếu view dùng `__()`.
- Claude không phải luật sư. Ghi việc cho người dùng (việc 34): đọc bản mới; Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ 01/01/2026 và có quy định về chuyển dữ liệu ra nước ngoài, nên hỏi người có chuyên môn trước ngày mở bán (nguồn: https://thuvienphapluat.vn/van-ban/Cong-nghe-thong-tin/Luat-Bao-ve-du-lieu-ca-nhan-2025-91-2025-QH15-625628.aspx).

### 1.9 Tự kiểm G5 và báo cáo G5

`tools/tu-kiem/tu_kiem_g5.py` theo khuôn `tu_kiem_g2.py` (có `test_tu_kiem_g5.py` kiểm mọi tên test dẫn ra là có thật). 23 mục:

| # | Mục | Bằng chứng |
| --- | --- | --- |
| 1 | Nền AI: trần tháng tự tắt AI, model theo chức năng, lời đồng ý bản mới (việc lẻ 0) | test của việc lẻ 0 |
| 2 | Bộ thẻ tự tạo, thẻ tự viết (tuần 1) | test và spec tuần 1 |
| 3 | Trang công khai không lộ nội dung ngoài phần được chọn (tuần 2) | test và spec tuần 2 |
| 4 | Nghe 1: thư viện, đường dẫn riêng, chép chính tả (tuần 3) | test và spec tuần 3 |
| 5 | Nghe 2: tải subtitle, AI chép lời thoại, rút từ (tuần 4) | test tuần 4, `do-loi-thoai.md` |
| 6 | Đọc (tuần 5) | test và spec tuần 5 |
| 7 | Viết (tuần 6) | test và spec tuần 6 |
| 8 | Nói (tuần 7) | test và spec tuần 7 |
| 9 | Đề luyện, gợi ý kỹ năng yếu (tuần 8) | test và spec tuần 8 |
| 10 | Lộ trình học (tuần 9) | test và spec tuần 9 |
| 11 | Mỗi chức năng G5 có quyền lợi; tắt công tắc thì Free về đúng số | `QuyenLoiG5Test` |
| 12 | Dữ liệu riêng: người khác không đọc được; xoá tài khoản và tải dữ liệu phủ mọi bảng G5 | `DuLieuNguoiKhacTest`, `BangNguoiHocTest`, test xuất dữ liệu |
| 13 | AI thật: rút từ, chấm viết, chấm nói, soạn câu hỏi trả đúng khuôn; Azure nhận chữ | `ai-thu`, `phat-am-thu` trên `ci-results` |
| 14 | Có số chi phí một lượt và chi phí mỗi người mỗi tháng theo chức năng | `cong-beta/chi-phi-ai/ket-qua.json` |
| 15 | Tải: bậc 1 và bậc 2 đạt | `cong-beta/tai/ket-qua.json` (ngày sau 08/12) |
| 16 | Lighthouse điện thoại, 20 trang | `cong-beta/lighthouse/ket-qua.json` |
| 17 | Bảo mật: ZAP, đầu bảo mật, audit, khoá lộ, kiểm từ ngoài | `cong-beta/zap`, `kiem-ngoai`, bước CI |
| 18 | Khôi phục bản sao lưu; mọi migration G5 không đổi dữ liệu người học | `cong-beta/khoi-phuc`, log `dien-tap` |
| 19 | Hiệu năng và dung lượng | `HieuNangG5Test`, số ở 1.6 |
| 20 | Trợ năng và giao diện: axe hai nền hai cỡ, Impeccable 0 lỗi | Playwright, `impeccable-g5.json` |
| 21 | 5 loại database và Windows | `nightly`, `windows` |
| 22 | Điều khoản và Quyền riêng tư bản mới | test ở 1.8 |
| 23 | Không còn lỗi mức cao: Sổ lỗi, route | 1.7 |

- Trạng thái: `dat`, `dat_mot_phan`, `chua_dat`, `chua_chay`. Mục chờ người dùng đồng ý (15, 18) là `chua_chay`. Kết quả đo có ngày trước 08/12 không được tính cho G5.
- `docs/bao-cao-g5.md` theo khuôn `bao-cao-g2.md`: tóm tắt; bảng 23 mục; số đo (bảng, có cột "cổng beta 04/12" để so); "rà soát tìm ra và đã sửa"; "đã giao"; "chưa làm, cần bạn"; và mục **"Số cho G4"**:
  - Bảng chi phí một lượt theo chức năng (trung vị, lớn nhất).
  - Bảng chi phí một người một tháng: gói × ba mức, kèm giây Azure.
  - Ba câu kết luận bằng số, không khuyên giá: chức năng nào đắt nhất; mức Trần của Premium tốn bao nhiêu USD mỗi tháng; với 18.000 giây Azure miễn phí thì bao nhiêu người dùng mức Đều là hết.
  - Dòng đầu mục: "Chưa có người học thật; các số dưới đây tính từ chi phí đo trên mẫu và hạn mức của gói."

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 0: trả nợ cổng beta

- [x] Đợt 3 của `docs/viec-cong-beta.md` (mục 1.10 còn lại, 1.11): `tu_kiem_g3.py`, `tu-kiem-g3.json`, `bao-cao-g3.md`. Mục 13 đến 16 của G3 dùng số đo 04/12 đã có. Tích ô ở file đó.

### Đợt 1: code, không cần gì từ người dùng

- [x] 1.2: mẫu G5, chi phí trong `app:ai-thu`, `--loai`. 1.3: ca `nhan_chu`.
- [x] 1.4: `app:chi-phi-ai`, việc `chi-phi-ai` trong `cong-beta.yml`.
- [x] 1.5: trang và đường mới trong `lighthouse.mjs`, `do_tai.mjs`.
- [x] 1.6: `HieuNangG5Test`. 1.7: `QuyenLoiG5Test`, `BangNguoiHocTest`.
- [x] 1.8: hai trang pháp lý, hai tiếng.
- [x] Đủ ba lệnh kiểm, CI, `nightly`; lần đẩy cuối có `[anh]`. Chạy `ai-thu` (hai lần) và `phat-am-thu` trên nhánh. `dien-tap` trên nhánh (kèm `app:so-loi --thu`, `app:chi-phi-ai --json`). **Hỏi người dùng đưa lên `main`** (không có migration; có đổi phiên bản điều khoản, nói rõ).

### Đợt 2: đo trên web thật (sau khi đợt 1 lên web)

- [x] `kiem-ngoai`, `lighthouse`, `zap`, `do-viec-hoc`, `chi-phi-ai` (09/12; `lighthouse` chạy lại sau khi người dùng tắt đăng nhập: 18/19 trang đạt, `/app/hom-nay` P 88).
- [x] `tai` rồi `don-khach` (09/12, đạt; xoá 2.652 dòng của khách). `khoi-phuc` (09/12, đạt).
- [ ] Sửa cái chưa đạt theo luật; chạy lại phép đo đó. Có sửa code thì hỏi đưa lên `main` lần nữa.

### Đợt 3: rà soát và báo cáo

- [x] Impeccable toàn bộ, `windows`, Sổ lỗi.
- [x] 1.9: `tu_kiem_g5.py`, `tu-kiem-g5.json`, `bao-cao-g5.md`; cập nhật `lo-trinh-g5.md` (dòng cổng G5), `lo-trinh-g4.md` (số chi phí thay câu "chưa đặt số"), `viec-cua-nguoi-dung.md` (việc 32 đến 35), `huong-dan-lam-viec.md` (bảng "Có thêm từ cổng G5"), `CLAUDE.md` (việc kế tiếp là G4 tuần 1).
- [x] Báo người dùng (mục 4).

## 3. Tự kiểm của việc này và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Mẫu `extract`, `write`, `speak` đúng tham số; `app:ai-thu` ghi chi phí từng lượt và bảng theo loại; `--loai` lọc đúng, loại lạ thì mã 2 | `AiThuLenhTest` |
| 2 | `nhan_chu`: 200 và khớp từ thì đạt; HTTP lỗi, chữ rỗng, khớp dưới 70% thì chưa đạt | test của `PhatAmThu` |
| 3 | `app:chi-phi-ai`: năm ca ở 1.4; bảng theo hạn mức đúng với một bộ đơn giá cho trước | `ChiPhiAiTest` (mới) |
| 4 | `lighthouse.mjs`: danh sách rỗng thì bỏ trang chi tiết, không tính hỏng; `do_tai.mjs`: đường mới vào đúng nhóm API đọc, không vượt mức API | `tests/js/lighthouse.test.ts`, `doTai.test.ts` |
| 5 | Sáu đường của G5 p95 dưới 200 ms ở dữ liệu cỡ thật | `HieuNangG5Test` (mới) |
| 6 | Bảy quyền lợi: quá hạn mức bị từ chối khi công tắc tắt, qua khi bật | `QuyenLoiG5Test` (mới) |
| 7 | Mọi bảng có cột người học nằm trong danh sách xoá, giữ hoặc xử lý riêng; file tải dữ liệu có đủ phần G5 | `BangNguoiHocTest` (mới), `XuatDuLieuTest` |
| 8 | Pháp lý: ý mới ở hai trang hai tiếng; người cũ bị hỏi lại đúng một lần; còn dòng bản nháp | test pháp lý đang có, thêm ca |
| 9 | `tu_kiem_g5.py`: mọi tên test dẫn ra có thật; mục chờ người dùng là `chua_chay`; số đo cũ hơn 08/12 không được tính | `test_tu_kiem_g5.py` (mới) |

## 4. Xong khi

1. Mọi ô ở đợt 0 đến 3 đã tích.
2. `tu-kiem-g5.json` không còn mục `chua_dat`; mục `dat_mot_phan`, `chua_chay` ghi rõ thiếu gì và ai làm.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/cong-g5`; không quét chủ động web thật; không dữ liệu người học nào trong log; không bật công tắc nào thay người dùng.
4. Báo người dùng tối đa 10 dòng: bảng số đo (so với 04/12), số mục tự kiểm theo trạng thái, **ba con số chi phí cho G4**, cái đã sửa, việc còn chờ bạn (32 đến 35 và các việc cũ: 12, 14, 17, 20, 24, 26 đến 31).

Việc mới của người dùng, ghi vào `viec-cua-nguoi-dung.md`: **32** đồng ý đo tải lại; **33** đồng ý thử khôi phục lại; **34** đọc Điều khoản và Quyền riêng tư bản mới, hỏi người có chuyên môn về luật dữ liệu cá nhân; **35** đọc báo cáo G5, mục "Số cho G4", rồi chốt giá và hạn mức AI ở G4.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- **Impeccable** (09/12): lần chạy đầu trên DOM mới có 3 lỗi khung lồng khung ở màn G5 (bài đọc tuần 5, 7, nghe hiểu tuần 8). Đã sửa `CauHoiTracNghiem`, `CauBamDuoc`, `BaiNoi`; chạy lại 207 trang: 0 lỗi. Kết quả dùng chung cho G3 và G5 (`docs/impeccable-g5.json`, không có `impeccable-g3.json` riêng).
- **`--nhan-chu`** là cờ riêng của `app:phat-am-thu` (workflow `phat-am-thu` luôn bật), để chạy tay không tốn thêm hai lượt Azure khi không cần. Lệnh đặt cache về bộ nhớ vì CI không có database (lần chạy đầu hỏng ở đây).
- **`read_q`** có 2 mẫu (file này không nói số).
- **`ai_daily`** trong `app:chi-phi-ai` lấy trung bình sáu loại chữ; `pron_daily` không tính vào chi phí AI (chỉ giây Azure).
- **`ai-thu` với Gemini 3.1 Flash-Lite (09/12):** ba lần chạy liền đều có 1 đến 5 lượt HTTP 503 UNAVAILABLE (máy chủ Google quá tải, thử lại 2 lần vẫn lỗi). Mọi lượt có trả lời đều đúng khuôn; bài có lỗi cố ý đều được nêu lỗi; chấm lại write-1 lệch 1/40. Công cụ vẫn chấm nghiêm (lượt lỗi tính là sai khuôn); chạy lại khi Google hết quá tải. Lượt chấm lại hỏng làm lệnh văng lỗi ở lần đầu: đã sửa, có test.
- **`composer audit`** hỏng từ 05/12 (lỗ hổng mới ở ba gói passkey); cập nhật chờ người dùng đồng ý (workflow `deps`).
- **Đợt 2 (09/12):** người dùng đồng ý cả cập nhật gói, deploy, đo tải và khôi phục. Sau deploy, `/app` của web thật trả 302 và API trả 401 cho khách: đăng nhập của website đã bật, nên Lighthouse, đo tải và bước so API của khôi phục (đều dùng phiên khách xem thử) không chạy được. Không đo tải. Các ô `lighthouse`, `tai`, `khoi-phuc` để mở; chờ người dùng chọn: tắt đăng nhập lại, hay để Claude sửa ba phép đo dùng tài khoản đo riêng.
- **Công cụ tự kiểm:** log ZAP không ghi giờ nên mốc 08/12 loại nó; `PhepDo` nay lấy giờ commit của file trên `ci-results` (có test).
