@extends('layouts.tai-khoan')

@section('tieu-de', 'Quyền riêng tư')

@section('noi-dung')
    @include('phap-ly._dau', ['nhanPhienBan' => 'Phiên bản', 'nhanNhap' => 'Bản nháp, chưa có luật sư đọc.'])
    <div class="phap-ly mt-6 space-y-4 text-body">
        <h2 class="pt-4 text-title font-bold">Chúng tôi lưu gì</h2>
        <ul class="list-disc space-y-1 pl-6">
            <li>Email, tên, mật khẩu (chỉ lưu dạng đã băm), múi giờ, tiếng giao diện.</li>
            <li>Ngày sinh, nếu bạn khai để dùng AI.</li>
            <li>Tiến độ học: thẻ đã học, lịch ôn, kết quả bài tập, ghi chú, bộ thẻ và thẻ bạn tự viết, đường dẫn và lời thoại bạn dán, kết quả chép chính tả, bài bạn đã đọc và điểm câu hỏi đọc hiểu, bài viết bạn nộp và kết quả AI chấm, lời chép và điểm các lượt nói của bạn (không lưu ghi âm), các lượt làm đề luyện và điểm, nhánh lộ trình học bạn chọn, lịch sử tra từ, chuỗi ngày học, xu, huy hiệu.</li>
            <li>Câu bạn gửi cho AI và câu trả lời, các cuộc trò chuyện với AI.</li>
            <li>Lịch sử đăng nhập (giữ 90 ngày), địa chỉ IP và tên trình duyệt của các máy đang đăng nhập.</li>
            <li>Tin bạn gửi qua Liên hệ và Báo lỗi.</li>
            <li>Lỗi kỹ thuật của app (thông điệp lỗi, trang đang mở, loại trình duyệt), giữ 90 ngày.</li>
        </ul>
        <p>Ghi âm khi luyện phát âm và khi làm bài nói chỉ gửi đi để chấm rồi bỏ, không lưu trên máy chủ; bản ghi bài nói chỉ nằm trên máy của bạn. Đoạn trích câu bạn gửi cho AI trong nhật ký của chúng tôi bị xoá sau 30 ngày.</p>

        <h2 class="pt-4 text-title font-bold">Khi bạn mua gói</h2>
        <p>Chúng tôi lưu đơn hàng và nhận từ ngân hàng qua SePay: số tiền, giờ, nội dung chuyển khoản, mã tham chiếu và tên ngân hàng. Chúng tôi không nhận và không lưu số thẻ hay mật khẩu ngân hàng.</p>

        <h2 class="pt-4 text-title font-bold">Dùng để làm gì</h2>
        <p>Để bạn học được trên mọi máy, lập lịch ôn, nhắc học nếu bạn bật, trả lời khi bạn liên hệ, giữ web an toàn và biết web được dùng thế nào (chỉ đếm tổng, không bán dữ liệu, không quảng cáo).</p>

        <h2 class="pt-4 text-title font-bold">Lưu ở đâu, ai xử lý giúp</h2>
        <ul class="list-disc space-y-1 pl-6">
            <li>Máy chủ của alwaysdata ở Pháp.</li>
            <li>Google Gemini: những gì bạn đưa vào khi dùng AI (kể cả bài viết, lời chép bài nói, lời thoại, và địa chỉ video khi bạn nhờ AI chép lời thoại) và nội dung bài học khi dịch máy. Lời đồng ý trong phần AI ghi rõ Lernbuch đang dùng bậc miễn phí hay bậc trả tiền của Google; ở bậc miễn phí, Google có thể dùng nội dung gửi lên để cải thiện dịch vụ. AI chỉ mở khi bạn đồng ý.</li>
            <li>Microsoft Azure: ghi âm khi chấm phát âm có điểm và khi làm bài nói (nhận chữ, chấm phát âm).</li>
            <li>YouTube (Google): khi bạn bấm tải video trong bài nghe, trình duyệt của bạn nối thẳng tới YouTube để phát video và YouTube nhận địa chỉ IP của bạn. Chúng tôi không gửi cho YouTube thông tin tài khoản của bạn.</li>
            <li>Supadata: khi bạn bấm Tải subtitle, máy chủ của chúng tôi gửi địa chỉ video YouTube để lấy phụ đề có sẵn. Chúng tôi không gửi thông tin tài khoản của bạn.</li>
            <li>SePay (Việt Nam): khi bạn mua gói, SePay báo cho chúng tôi giao dịch chuyển khoản vào tài khoản của Lernbuch.</li>
            <li>Google, khi bạn đăng nhập bằng Google: chúng tôi chỉ nhận tên và email.</li>
        </ul>
        <p>Các bên này xử lý dữ liệu ở ngoài Việt Nam: alwaysdata ở Pháp; Google, Microsoft, Supadata ở các nước khác.</p>

        <h2 class="pt-4 text-title font-bold">Trang công khai</h2>
        <p>Trang từ và bài ngữ pháp mở cho mọi người (kể cả công cụ tìm kiếm) chỉ có nội dung học, không có dữ liệu của người học nào.</p>

        <h2 class="pt-4 text-title font-bold">Cookie</h2>
        <p>Chỉ có cookie cần để đăng nhập và nhớ tiếng giao diện. Không có cookie quảng cáo hay theo dõi.</p>

        <h2 class="pt-4 text-title font-bold">Quyền của bạn</h2>
        <ul class="list-disc space-y-1 pl-6">
            <li>Xem và sửa hồ sơ trong Cài đặt.</li>
            <li>Tải toàn bộ dữ liệu của bạn: Cài đặt → Tải dữ liệu của tôi.</li>
            <li>Xoá tài khoản: Cài đặt → Xoá tài khoản. Tài khoản khoá ngay và xoá hẳn sau {{ $choXoa }} ngày. Dữ liệu học bị xoá; chỉ giữ lại bằng chứng đồng ý, sổ sách đơn hàng và tin hỗ trợ, gắn với một tài khoản đã ẩn danh.</li>
            <li>Rút đồng ý dùng AI trong phần AI của app.</li>
        </ul>

        <h2 class="pt-4 text-title font-bold">Tuổi</h2>
        <p>Chức năng AI chỉ mở cho người từ 18 tuổi.</p>

        <h2 class="pt-4 text-title font-bold">Liên hệ</h2>
        <p>Câu hỏi về dữ liệu của bạn: <a href="mailto:{{ $lienHe }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ $lienHe }}</a>. Xem thêm <a href="{{ route('dieu-khoan') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">Điều khoản sử dụng</a>.</p>
    </div>
@endsection
