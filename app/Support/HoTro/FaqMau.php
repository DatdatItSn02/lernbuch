<?php

namespace App\Support\HoTro;

/**
 * Mười hai câu hỏi thường gặp soạn sẵn (G2 tuần 3; bản tiếng Anh G3 tuần 2) để quản trị sửa lại. Migration nạp vào pages
 * với slug faq.vi, faq.en khi chưa có; đã có thì không ghi đè bản quản trị đã sửa.
 */
final class FaqMau
{
    /** @var list<array{q: string, a: string}> */
    public const CAU = [
        ['q' => 'Lernbuch là gì, dành cho ai?', 'a' => 'Lernbuch là web học tiếng Đức từ A1 đến B2: từ vựng theo chủ đề, ngữ pháp, bài tập và bảng chia động từ. Bạn học được trên điện thoại hoặc máy tính.'],
        ['q' => 'Học có mất tiền không?', 'a' => 'Trong giai đoạn thử, mọi chức năng đang mở miễn phí. Khi có gói trả tiền, Lernbuch sẽ báo trước.'],
        ['q' => 'Ôn tập hoạt động thế nào?', 'a' => 'Mỗi lần bạn chấm một thẻ (Quên, Khó, Tốt, Dễ), Lernbuch hẹn ngày ôn lại thẻ đó: nhớ tốt thì hẹn xa hơn, quên thì ôn lại sớm. Trang Hôm nay cho biết hôm nay có bao nhiêu thẻ đến hạn.'],
        ['q' => 'Mục tiêu ngày, chuỗi ngày và xu là gì?', 'a' => 'Mục tiêu ngày là số thẻ bạn muốn học mỗi ngày, đổi được trong Cài đặt. Chuỗi ngày đếm số ngày bạn học liên tiếp. Xu được cộng khi bạn trả lời đúng. Cả ba chỉ để tạo động lực, không khoá chức năng nào.'],
        ['q' => 'Có học được khi mất mạng không?', 'a' => 'Có. Mở một chủ đề rồi bấm "Tải để học khi không có mạng". Khi có mạng lại, kết quả học tự được gửi lên.'],
        ['q' => 'Cài Lernbuch lên màn hình điện thoại thế nào?', 'a' => 'Trên Android, mở bằng Chrome, vào menu rồi chọn "Thêm vào màn hình chính". Trên iPhone, mở bằng Safari, bấm nút Chia sẻ rồi chọn "Thêm vào Màn hình chính".'],
        ['q' => 'Vì sao máy tôi không đọc được từ và câu ví dụ thành tiếng?', 'a' => 'Từ và câu ví dụ được đọc bằng giọng tiếng Đức của trình duyệt. Máy chưa có giọng này thì từ phát file âm thanh có sẵn, câu ví dụ im lặng; thêm giọng Deutsch trong cài đặt giọng nói của máy, hoặc mở bằng Chrome hay Edge.'],
        ['q' => 'AI trong Lernbuch làm được gì, ai dùng được?', 'a' => 'AI giải thích từ, dịch, sửa ngữ pháp, trò chuyện, soạn bài học và chấm phát âm. Phần này đang thử nghiệm với một số tài khoản, chỉ dành cho người từ 18 tuổi đã đồng ý gửi nội dung cho AI, và mỗi ngày có số lượt giới hạn.'],
        ['q' => 'AI có nhận thông tin cá nhân của tôi không?', 'a' => 'Lernbuch chỉ gửi câu bạn gõ và ngữ cảnh của bài học, không gửi tên hay email. Đừng gõ thông tin riêng tư vào ô AI. Bạn rút đồng ý trong Cài đặt bất cứ lúc nào.'],
        ['q' => 'Ghi âm khi chấm phát âm có bị lưu không?', 'a' => 'Không. Bản ghi âm được gửi đi chấm rồi bỏ ngay; Lernbuch chỉ lưu điểm.'],
        ['q' => 'Tôi thấy nội dung sai thì làm gì?', 'a' => 'Bấm nút Báo lỗi (hình lá cờ) ngay trên thẻ, câu ví dụ, bài ngữ pháp, câu bài tập hoặc động từ.'],
        ['q' => 'Tôi cần hỗ trợ, hoặc muốn xoá tài khoản và dữ liệu?', 'a' => 'Gửi yêu cầu ở trang Liên hệ. Câu trả lời hiện ở đó và được gửi về email của bạn.'],
    ];

    /** @var list<array{q: string, a: string}> */
    public const CAU_EN = [
        ['q' => 'What is Lernbuch, and who is it for?', 'a' => 'Lernbuch is a website for learning German from A1 to B2: vocabulary by topic, grammar, exercises and verb tables. You can learn on your phone or your computer.'],
        ['q' => 'Does it cost anything?', 'a' => 'During the trial period every feature is free. If paid plans are added, Lernbuch will tell you in advance.'],
        ['q' => 'How do reviews work?', 'a' => 'Each time you rate a card (Again, Hard, Good, Easy), Lernbuch schedules when to review it: cards you know well come back later, cards you forgot come back soon. The Today page shows how many cards are due today.'],
        ['q' => 'What are the daily goal, the streak and coins?', 'a' => 'The daily goal is the number of cards you want to learn each day; you can change it in Settings. The streak counts the days in a row you have studied. You earn coins for correct answers. All three are just for motivation and never lock any feature.'],
        ['q' => 'Can I learn offline?', 'a' => 'Yes. Open a topic and choose "Download to learn offline". When you are back online, your results are sent automatically.'],
        ['q' => 'How do I add Lernbuch to my phone\'s home screen?', 'a' => 'On Android, open it in Chrome, open the menu and choose "Add to Home screen". On iPhone, open it in Safari, tap the Share button and choose "Add to Home Screen".'],
        ['q' => 'Why can\'t my device read words and examples aloud?', 'a' => 'Words and example sentences are read with your browser\'s German voice. If your device has no German voice, words play a recorded file and sentences stay silent; add a Deutsch voice in your device\'s speech settings, or open Lernbuch in Chrome or Edge.'],
        ['q' => 'What can the AI in Lernbuch do, and who can use it?', 'a' => 'The AI explains words, translates, corrects grammar, chats, writes lessons and scores pronunciation. It is being tested with some accounts, is only for people aged 18 and over who have agreed to send their text to the AI, and has a daily limit.'],
        ['q' => 'Does the AI get my personal information?', 'a' => 'Lernbuch only sends what you type and the lesson context, never your name or email. Do not type private information into the AI box. You can withdraw your consent in Settings at any time.'],
        ['q' => 'Are my pronunciation recordings saved?', 'a' => 'No. The recording is sent for scoring and then deleted right away; Lernbuch only keeps the score.'],
        ['q' => 'What should I do if I find a mistake?', 'a' => 'Use the Report a problem button (the flag icon) on the card, example sentence, grammar lesson, exercise question or verb.'],
        ['q' => 'I need help, or I want my account and data deleted.', 'a' => 'Send a request from the Contact page. The answer appears there and is also emailed to you.'],
    ];
}
