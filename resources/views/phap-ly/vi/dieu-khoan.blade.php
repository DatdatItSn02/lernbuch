@extends('layouts.tai-khoan')

@section('tieu-de', 'Điều khoản sử dụng')

@section('noi-dung')
    @include('phap-ly._dau', ['nhanPhienBan' => 'Phiên bản', 'nhanNhap' => 'Bản nháp, chưa có luật sư đọc.'])
    <div class="phap-ly mt-6 space-y-4 text-body">
        <h2 class="pt-4 text-title font-bold">Lernbuch là gì</h2>
        <p>Lernbuch là web học tiếng Đức: thẻ từ, ngữ pháp, bài tập, nghe, đọc, viết, nói, đề luyện, lộ trình học, và các công cụ có AI. Bạn dùng Lernbuch nghĩa là đồng ý với các điều dưới đây.</p>

        <h2 class="pt-4 text-title font-bold">Đang thử nghiệm</h2>
        <p>Lernbuch đang trong giai đoạn thử nghiệm và miễn phí. Chức năng có thể đổi, tạm dừng hoặc ngừng. Khi có thay đổi lớn, chúng tôi báo trước trên web hoặc qua email.</p>

        <h2 class="pt-4 text-title font-bold">Tài khoản của bạn</h2>
        <p>Mỗi tài khoản cho một người. Bạn tự giữ mật khẩu và chịu trách nhiệm về việc làm trên tài khoản của mình. Thấy ai dùng tài khoản của bạn thì đổi mật khẩu và báo cho chúng tôi.</p>

        <h2 class="pt-4 text-title font-bold">Không được làm</h2>
        <p>Không phá hoặc làm chậm web, không cào hay sao chép hàng loạt nội dung, không lách giới hạn của AI, không dùng AI để viết nội dung trái pháp luật hay gây hại. Không đưa lên nội dung trái pháp luật, hay nội dung của người khác khi bạn không có quyền dùng.</p>

        <h2 class="pt-4 text-title font-bold">Nội dung học</h2>
        <p>Nội dung học thuộc Lernbuch và các nguồn được ghi ở từng mục. Bạn dùng để tự học; không đăng lại hay bán lại. Tác giả và giấy phép của các nguồn mở ghi ở <a href="{{ route('cong-khai.nguon', ['tieng' => 'vi']) }}">trang Nguồn và giấy phép</a>.</p>

        <h2 class="pt-4 text-title font-bold">Nội dung bạn đưa lên</h2>
        <p>Đường dẫn video, lời thoại, thẻ bạn tự viết và bài viết là của bạn; bạn chịu trách nhiệm về quyền dùng chúng. Chỉ bạn thấy chúng. Chúng tôi chỉ xử lý chúng để chức năng chạy được. Video YouTube phát bằng trình phát của YouTube và theo điều khoản của YouTube.</p>

        <h2 class="pt-4 text-title font-bold">Điểm và đề luyện</h2>
        <p>Điểm do AI chấm bài viết, bài nói và điểm đề luyện là ước lượng để bạn tự học. Đó không phải điểm của một kỳ thi và không phải chứng chỉ. Đề luyện do Lernbuch soạn, không phải đề của tổ chức thi nào.</p>

        <h2 class="pt-4 text-title font-bold">AI có thể sai</h2>
        <p>Câu trả lời của AI và bản dịch máy có thể sai. Chúng giúp bạn học, không thay giáo viên hay tài liệu chính thức. Bản dịch máy có nhãn "chưa duyệt" cho tới khi có người đọc lại.</p>

        <h2 class="pt-4 text-title font-bold">Mua gói Premium</h2>
        @if ($nguoiBan)
            <p>Người bán: {{ implode(', ', array_filter([$nguoiBan['name'], $nguoiBan['address'], $nguoiBan['tax_id'] !== '' ? 'mã số thuế '.$nguoiBan['tax_id'] : '', $nguoiBan['phone'] !== '' ? 'điện thoại '.$nguoiBan['phone'] : ''])) }}.</p>
        @endif
        <ul class="list-disc space-y-1 pl-6">
            <li>Giá tính bằng đồng Việt Nam và là số cuối cùng bạn trả. Quyền lợi từng gói ghi ở <a href="{{ route('cong-khai.gia', ['tieng' => 'vi']) }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">trang Bảng giá</a>.</li>
            <li>Bạn trả bằng chuyển khoản ngân hàng. Gói mở khi chúng tôi nhận đủ tiền với đúng nội dung chuyển khoản. Biên nhận gửi qua email; biên nhận chưa phải hoá đơn, cần hoá đơn thì liên hệ chúng tôi.</li>
            <li>Thời hạn tính từ lúc thanh toán; mua thêm thì cộng nối tiếp. Gói không tự gia hạn và chúng tôi không tự trừ tiền. Hết hạn thì tài khoản về gói Free, tiến độ học giữ nguyên.</li>
            <li>Dùng thử: mỗi tài khoản một lần, không cần thanh toán.</li>
            <li>Mã giảm giá dùng theo điều kiện của từng mã và không đổi thành tiền.</li>
            <li>Đổi giá không ảnh hưởng gói bạn đã mua. Hạn mức của các chức năng AI có thể đổi; nếu giảm, chúng tôi báo trước.</li>
        </ul>

        <h2 class="pt-4 text-title font-bold">Hoàn tiền</h2>
        <p>Yêu cầu hoàn tiền trong {{ $hoanNgay }} ngày kể từ ngày thanh toán, qua trang Liên hệ, thì bạn được hoàn đủ bằng chuyển khoản trong 7 ngày làm việc và gói bị thu hồi. Sau {{ $hoanNgay }} ngày không hoàn tiền, trừ khi Lernbuch ngừng cung cấp dịch vụ hoặc lỗi thuộc về Lernbuch. Nếu bạn chuyển thừa, phần thừa được trả lại.</p>

        <h2 class="pt-4 text-title font-bold">Khoá và xoá tài khoản</h2>
        <p>Chúng tôi có thể khoá tài khoản vi phạm các điều trên. Bạn xoá tài khoản của mình bất cứ lúc nào trong Cài đặt; tài khoản bị xoá hẳn sau {{ $choXoa }} ngày.</p>

        <h2 class="pt-4 text-title font-bold">Liên hệ</h2>
        <p>Câu hỏi về các điều khoản này: <a href="mailto:{{ $lienHe }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ $lienHe }}</a>. Xem thêm <a href="{{ route('quyen-rieng-tu') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">Quyền riêng tư</a>.</p>
    </div>
@endsection
