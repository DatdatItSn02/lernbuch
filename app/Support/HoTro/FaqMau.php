<?php

namespace App\Support\HoTro;

/**
 * Mười hai câu hỏi thường gặp soạn sẵn (G2 tuần 3) để quản trị sửa lại. Migration 2026_11_30_000001 nạp vào pages với slug
 * faq.vi khi chưa có; đã có thì không ghi đè bản quản trị đã sửa.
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
        ['q' => 'Vì sao máy tôi không đọc được câu ví dụ thành tiếng?', 'a' => 'Từ được đọc bằng file âm thanh có sẵn. Câu ví dụ dùng giọng tiếng Đức của trình duyệt; máy chưa có giọng này thì thêm giọng Deutsch trong cài đặt giọng nói của máy, hoặc mở bằng Chrome hay Edge.'],
        ['q' => 'AI trong Lernbuch làm được gì, ai dùng được?', 'a' => 'AI giải thích từ, dịch, sửa ngữ pháp, trò chuyện, soạn bài học và chấm phát âm. Phần này đang thử nghiệm với một số tài khoản, chỉ dành cho người từ 18 tuổi đã đồng ý gửi nội dung cho AI, và mỗi ngày có số lượt giới hạn.'],
        ['q' => 'AI có nhận thông tin cá nhân của tôi không?', 'a' => 'Lernbuch chỉ gửi câu bạn gõ và ngữ cảnh của bài học, không gửi tên hay email. Đừng gõ thông tin riêng tư vào ô AI. Bạn rút đồng ý trong Cài đặt bất cứ lúc nào.'],
        ['q' => 'Ghi âm khi chấm phát âm có bị lưu không?', 'a' => 'Không. Bản ghi âm được gửi đi chấm rồi bỏ ngay; Lernbuch chỉ lưu điểm.'],
        ['q' => 'Tôi thấy nội dung sai thì làm gì?', 'a' => 'Bấm nút Báo lỗi (hình lá cờ) ngay trên thẻ, câu ví dụ, bài ngữ pháp, câu bài tập hoặc động từ.'],
        ['q' => 'Tôi cần hỗ trợ, hoặc muốn xoá tài khoản và dữ liệu?', 'a' => 'Gửi yêu cầu ở trang Liên hệ. Câu trả lời hiện ở đó và được gửi về email của bạn.'],
    ];
}
