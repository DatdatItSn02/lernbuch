# Lộ trình G5: Bốn kỹ năng và lộ trình học (bản rút gọn trong repo)

Viết 04/12/2026 theo ý người dùng "làm G5 trước G4". Cùng ngày người dùng dời tuần 10, 11 sang G6, cho làm tuần 1, chốt quyết định 7 (phần công khai), cho soạn tuần 2 và tuần 3, và đồng ý ba thay đổi sau khi xem danh sách chức năng của mình (cuối file); 7 quyết định còn lại vẫn chờ. Bản đầy đủ cho người dùng đọc: tài liệu "Kế hoạch G5: Bốn kỹ năng và lộ trình học" (https://claude.ai/artifact/FVms9Dp7gVBV5qRGAAfiUV). File này để biết việc nào thuộc tuần nào; Opus chỉ cần file việc của tuần đang làm. Fable soạn file việc từng tuần khi tới lượt; hiện có tuần 1, 2, 3, 5 và việc lẻ 0.

Thứ tự mới: G3 (cổng beta) → G5 → G4 → G6. G5 bắt đầu sau khi cổng beta đạt và beta đã mở. Suốt G5 công tắc "mở đủ chức năng" (`plans.open_access`) vẫn bật.

Ba điều kiện để làm trước G4: (1) kéo nền AI của G4 tuần 4 lên việc lẻ 0; (2) việc cần thanh toán ở lại sau G4; (3) mỗi chức năng mới có sẵn một quyền lợi (`entitlements`, đọc qua `QuyenLoi::so`) để G4 chỉ đặt số, không sửa code G5.

| Tuần | Việc | Tình trạng | File việc |
| --- | --- | --- | --- |
| việc lẻ 0 | Nền AI: giá theo model (có giá âm thanh), model theo chức năng, trần chi phí tháng, thống kê theo tháng và chức năng, công tắc bậc trả tiền kèm lời đồng ý AI bản `2026-12` (bài viết, link video, lời thoại, lời chép bài nói), bộ nối Gemini nhận link YouTube, lệnh và workflow đo Gemini chép lời thoại trên các bài YouTube của thư viện. Không migration. Quyền lợi của từng chức năng: tuần nào có chức năng thì tuần đó thêm | xong, trên `main` 05/12 (`ec03948`); phép đo chờ bài YouTube trong thư viện | `viec-g5-le-0.md` |
| 1 | Bộ thẻ tự tạo và thẻ tự viết (`decks`, `deck_cards`, `cards.owner_user_id` đã có; quyền lợi `custom_decks`): tạo, sửa, xoá, học bằng 7 chế độ và FSRS, tải về máy, tải dữ liệu. Bộ đi đường của chủ đề bằng slug giả `bo-<id>` | xong, trên `main` 04/12 (`6891bcb`) | `viec-g5-tuan-1.md` |
| 2 | Trang công khai cho tìm kiếm: trang từ, trang bài ngữ pháp và mục lục, sitemap, robots, trang chủ theo tiếng; không phiên, đầu nhớ đệm và 304 (không nhớ đệm HTML ở máy chủ); công tắc trong quản trị, mặc định tắt; không lộ nội dung ngoài phần được chọn công khai | xong, trên `main` 04/12 (`ce8d27c`) | `viec-g5-tuan-2.md` |
| 3 | Nghe 1, chưa có AI: thư viện bài nghe do quản trị đưa lên (file audio hoặc link YouTube, kèm lời thoại); Đường dẫn của tôi (người học dán link YouTube và lời thoại); chép chính tả từng câu, tô từ sai, câu chưa đạt để luyện lại; trình phát nhúng qua `postMessage`; CSP mở thêm đúng `frame-src` của trình phát; quyền lợi `dictation_links` | xong, trên `main` 05/12 (`506aa99`) | `viec-g5-tuan-3.md` |
| 4 | Nghe 2 (cần việc lẻ 0 trước): Gemini tự chép lời thoại video thành câu có mốc, lưu theo mã video, đổ vào `listening_segments` của tuần 3; AI rút từ và cụm từ lời thoại thành bộ thẻ riêng, nhãn "AI, chưa duyệt"; nguồn audio ngoài YouTube nếu gói Free chịu được. **Người dùng chốt 05/12:** ở ô link YouTube (Đường dẫn của tôi và trang quản trị Bài nghe) có nút "Tải subtitle": bấm là phụ đề có sẵn của video, đã ghép thành câu trọn kèm mốc, tự điền vào ô, sửa được trước khi lưu; cạnh nút có hướng dẫn tự lấy subtitle từ YouTube để dán tay. Nguồn thứ nhất là Supadata gói miễn phí (100 lượt mỗi tháng, chỉ lấy phụ đề có sẵn); không có phụ đề, hết lượt hoặc lỗi thì chỉ sang hướng dẫn, Gemini chép từ video là đường dự phòng. Không tự tải thẳng từ YouTube (API `captions.download` chỉ cho video do chính mình quản lý, cào trang thì trái điều khoản và dễ hỏng). Thuật toán ghép câu, lệnh gọi Supadata và các điểm cần quyết: `docs/tach-cau-phu-de.md` | A, B, C, D xong 05/12 (`viec-g5-tuan-4.md`; số đo ở `do-loi-thoai.md`, đề nghị bật cho danh sách thử); công tắc AI chép đang tắt, người dùng quyết. Audio ngoài YouTube ghi nợ | |
| 5 | Đọc: bài đọc quản trị đưa lên (truyện, và tin tự viết lại kèm link bài gốc, dùng chung một khung; xuất bản phải có nguồn được phép dùng), bấm chữ để tra và đánh sao từ bảng tra, đánh dấu đã đọc, câu hỏi trắc nghiệm máy chủ chấm; AI soạn câu hỏi nháp, duyệt xong mới hiện. Ba bảng mới, không quyền lợi mới (`access_tier` để G4) | **đã lên `main` 05/12** | `viec-g5-tuan-5.md` |
| 6 | Viết: đề và bảng tiêu chí do quản trị tải lên, AI chấm từng tiêu chí, sửa và nộp lại, so trước sau (`writing_submissions` đã có). Bảng tiêu chí nằm trong đề; quyền lợi mới `writing_daily` | **đã lên `main` 05/12** | `viec-g5-tuan-6.md` |
| 7 | Nói: ghi âm theo đề, lời chép, điểm tổng và 4 điểm thành phần; phát âm và trôi chảy từ Azure, từ vựng và ngữ pháp do Gemini chấm trên lời chép; ba phiên bản câu trả lời (đơn giản, trung tính, nâng cao); ghi âm chỉ ở máy người học. Tối đa 30 giây một lượt (giới hạn của Azure REST), hai lượt gọi Azure (nhận chữ, rồi chấm phát âm trên lời chép); quyền lợi mới `speaking_daily` | **đã lên `main` 05/12** | `viec-g5-tuan-7.md` |
| 8 | Đề luyện theo dạng đề A1–B1 (quyền lợi `exam_prep`), bài tổng hợp nhiều kỹ năng, Hôm nay gợi ý kỹ năng yếu 7 ngày. Đề ghép từ nội dung đã có (bài đọc, bài nghe có câu hỏi nghe hiểu, đề viết, đề nói), có giờ và mức đạt; làm từng phần ở các màn đã có; không thêm quyền lợi, không thêm lời nhắc AI | **xong trên nhánh `work/g5-tuan8`**, chờ đưa lên `main` | `viec-g5-tuan-8.md` |
| 9 | Lộ trình học: module, 5 nhánh, gắn nội dung, phần trăm hoàn thành, trình độ từng kỹ năng; chỉ hiện module đã duyệt và có nội dung | | |
| việc lẻ | cổng G5: chi phí AI thật mỗi người mỗi tháng theo chức năng, đo lại tải, Lighthouse, ZAP, điều khoản và quyền riêng tư bản mới, tự kiểm G5, báo cáo G5 | | |

G6 (sau G4), dời từ G5 ngày 04/12 theo ý người dùng: dịch ảnh; xếp hạng tuần (`leaderboard_weeks` đã có), ẩn tên được; thứ tiếng giao diện thứ ba; tiếng mẹ đẻ, biến thể tiếng Đức; nhãn vùng, IPA, tần suất.

Để sau G4: lớp học cho trung tâm (6 bảng đã có), MoMo, ZaloPay, PayPal, app trên store, giới thiệu bạn bè, khoá ngôn ngữ khác. Sau G5 như đã chốt 29/11: Thư viện, Trung tâm thi, Cộng đồng.

Đổi ở G4 khi G5 làm trước: tuần 4 của G4 chỉ còn hạn mức AI theo gói; tuần 1 của G4 đặt thêm quyền lợi cho các chức năng G5.

Đã kiểm 04/12/2026 (kiểm lại khi soạn tuần 4 và tuần 7):

- Gemini nhận thẳng link YouTube công khai; tính năng ở bản xem trước, bậc miễn phí 8 giờ video mỗi ngày, khoảng 100 đến 300 token mỗi giây video. Nguồn: https://ai.google.dev/gemini-api/docs/video-understanding
- Bậc miễn phí: Google dùng nội dung để cải thiện sản phẩm; bậc trả tiền thì không, cần nạp trước ít nhất 5 USD. Gemini 3.1 Flash-Lite: 0,25 USD mỗi triệu token vào (chữ, ảnh, video), 0,50 USD âm thanh, 1,50 USD mỗi triệu token ra. Nguồn: https://ai.google.dev/gemini-api/docs/pricing, https://ai.google.dev/gemini-api/docs/billing
- Azure chấm phát âm: điểm ngữ điệu chỉ có cho en-US; phần chấm nội dung đã gỡ khỏi SDK từ bản 1.46; file dài hơn 30 giây phải dùng chế độ liên tục (hiện `CaiDatPhatAm::GIAY_TOI_DA` là 30). Nguồn: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment

Quyết định 1 và 2, mặc định Fable chọn 05/12 khi soạn việc lẻ 0 (người dùng đổi được trong Cài đặt AI): bậc trả tiền là một công tắc, đang tắt; trần chi phí AI tháng 30 USD.

Quyết định chờ người dùng (đề xuất mặc định trong tài liệu G5): giới hạn chép chính tả (sau phép đo của việc lẻ 0); Azure miễn phí hay trả tiền; ai duyệt khung 54 module; lớp học sau G4 hay bản chưa bán trong G5; thứ tự các tuần.

Đã chốt 04/12 (quyết định 7): mọi từ có trang công khai (từ, nghĩa, một câu ví dụ); bài ngữ pháp A1 hiện đủ, cấp khác chỉ phần mở đầu; từng bài đổi được trong quản trị (`grammar_lessons.is_public`). `access_tier` vẫn để G4 quyết.

Đã chốt 04/12 sau khi người dùng đưa danh sách chức năng của mình (Nghe, Đọc, Nói, Viết, Thi thử, Từ vựng, Lộ trình) và một bản đánh giá bên ngoài: (1) chép chính tả do quản trị đưa lên vào tuần 3; (2) ba phiên bản câu trả lời vào tuần 7; (3) báo dùng chung khung bài đọc của tuần 5. Tuần 3 làm trước việc lẻ 0 nên chưa có AI; phần Gemini tự chép lời thoại sang tuần 4. Chưa nhận vào kế hoạch: tách Shadowing và Guided Speaking, cấu hình riêng từng kỳ thi, kho từ theo giáo trình, từ chuyên ngành, C1. Điểm cần đo trong beta: mọi chế độ học đều tính vào lịch FSRS, chế độ nhận diện có thể làm lịch giãn quá nhanh.

Đã kiểm 04/12/2026 cho tuần 3: trình phát nhúng của YouTube nhận lệnh qua `postMessage` khi có `enablejsapi=1` (`listening`, `command` với `seekTo`, `playVideo`, `pauseVideo`; tin về `onReady`, `infoDelivery`), không cần nạp script của YouTube. Nguồn: https://developers.google.com/youtube/iframe_api_reference, https://medium.com/@mihauco/youtube-iframe-api-without-youtube-iframe-api-f0ac5fcf7c74

Đã kiểm 05/12/2026 cho việc lẻ 0: `generateContent` vẫn được hỗ trợ đầy đủ (Interactions API là đường mới, không bắt buộc); link YouTube đi qua `fileData.fileUri`, bản xem trước, chỉ video công khai, bậc miễn phí 8 giờ video mỗi ngày, khoảng 100 token mỗi giây video; bậc trả tiền: Google không dùng nội dung để cải thiện sản phẩm, chỉ lưu có hạn để phát hiện vi phạm. Nguồn ghi ở `viec-g5-le-0.md` mục 0.

Đã kiểm lại 05/12/2026 cho tuần 7: Azure REST "short audio" nhận tối đa 60 giây; có chấm phát âm thì tối đa 30 giây và `ReferenceText` là bắt buộc; chấm lời nói tự do (không câu mẫu) chỉ có tài liệu cho SDK. Nguồn: https://learn.microsoft.com/en-in/azure/ai-services/speech-service/rest-speech-to-text-short, https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment

Đã kiểm 05/12/2026 cho nút tự lấy lời thoại (tuần 4): YouTube Data API `captions.download` cần quyền sửa phụ đề của video, nên không tải được phụ đề của video người khác. Nguồn: https://developers.google.com/youtube/v3/docs/captions/download
