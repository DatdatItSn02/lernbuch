<?php

use App\Http\Controllers\Api\V1\AiBaiHocController;
use App\Http\Controllers\Api\V1\AiController;
use App\Http\Controllers\Api\V1\AiPhatAmController;
use App\Http\Controllers\Api\V1\AiTroChuyenController;
use App\Http\Controllers\Api\V1\BaiDocController;
use App\Http\Controllers\Api\V1\BaiNoiController;
use App\Http\Controllers\Api\V1\BaiTapController;
use App\Http\Controllers\Api\V1\BaiVietController;
use App\Http\Controllers\Api\V1\BaoLoiController;
use App\Http\Controllers\Api\V1\BoDeNoiController;
use App\Http\Controllers\Api\V1\BoTheController;
use App\Http\Controllers\Api\V1\CaiDatController;
use App\Http\Controllers\Api\V1\DeLuyenController;
use App\Http\Controllers\Api\V1\DocTheoController;
use App\Http\Controllers\Api\V1\DonController;
use App\Http\Controllers\Api\V1\DongTuController;
use App\Http\Controllers\Api\V1\GoiController;
use App\Http\Controllers\Api\V1\HocController;
use App\Http\Controllers\Api\V1\KhoaHocController;
use App\Http\Controllers\Api\V1\LienHeController;
use App\Http\Controllers\Api\V1\LoiMayController;
use App\Http\Controllers\Api\V1\LoTrinhController;
use App\Http\Controllers\Api\V1\NgheController;
use App\Http\Controllers\Api\V1\NguPhapController;
use App\Http\Controllers\Api\V1\NhacHocController;
use App\Http\Controllers\Api\V1\NoiDungController;
use App\Http\Controllers\Api\V1\PhienController;
use App\Http\Controllers\Api\V1\SoTayController;
use App\Http\Controllers\Api\V1\ThanhTichController;
use App\Http\Controllers\Api\V1\TienDoController;
use App\Http\Controllers\Api\V1\ToiController;
use App\Http\Controllers\Api\V1\TraTuController;
use App\Http\Controllers\Api\V1\TroGiupController;
use App\Http\Controllers\WebhookSePayController;
use App\Support\ThanhToan\DonHang;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

// API cho app học. Cần đăng nhập (cookie phiên của app cùng tên miền, hoặc token của app di động sau này)
// và email đã xác minh; tài khoản bị khoá thì bị đăng xuất. Người dùng ra ngoài bằng mã ULID (public_id), không lộ id số.
Route::prefix('v1')->middleware(['khach-xem-thu', 'auth:sanctum', 'con-hoat-dong', 'da-xac-minh', 'ngon-ngu'])->group(function () {
    Route::get('toi', [ToiController::class, 'show']);
    Route::put('toi/ho-so', [ToiController::class, 'capNhatHoSo']);
    // AI: khai ngày sinh (một lần), đồng ý hay rút đồng ý gửi nội dung cho nhà cung cấp AI
    Route::put('toi/ngay-sinh', [ToiController::class, 'ngaySinh']);
    Route::put('toi/dong-y-ai', [ToiController::class, 'dongYAi']);
    // G3 tuần 8: đồng ý điều khoản, tải dữ liệu, xin xoá tài khoản
    Route::put('toi/dong-y-dieu-khoan', [ToiController::class, 'dongYDieuKhoan']);
    Route::get('toi/du-lieu', [ToiController::class, 'taiDuLieu'])->middleware('throttle:3,60,xuat');
    Route::post('toi/xoa-tai-khoan', [ToiController::class, 'xoa'])->middleware('throttle:5,1,xoa-tk');

    Route::get('toi/cai-dat', [CaiDatController::class, 'show']);
    Route::put('toi/cai-dat', [CaiDatController::class, 'update']);

    Route::get('toi/phien', [PhienController::class, 'index']);
    // Cần mật khẩu: chặn đoán mật khẩu bằng giới hạn riêng, chặt hơn giới hạn chung của API.
    Route::post('toi/phien/dang-xuat-may-khac', [PhienController::class, 'dangXuatMayKhac'])->middleware('throttle:6,1,dx-may');

    // Nội dung học (chỉ đọc)
    Route::get('bo-the', [NoiDungController::class, 'boThe']);
    Route::get('chu-de', [NoiDungController::class, 'chuDe']);
    Route::get('chu-de/{slug}', [NoiDungController::class, 'moChuDe'])->where('slug', '[a-z0-9-]{1,160}')->middleware('goi:topic');
    Route::get('the/{id}', [NoiDungController::class, 'the'])->whereNumber('id');

    // Sổ tay: sao và ghi chú riêng, luôn của người đang đăng nhập
    Route::get('so-tay', [SoTayController::class, 'index']);
    Route::put('the/{id}/so-tay', [SoTayController::class, 'update'])->whereNumber('id');
    Route::put('the/{id}/tam-ngung', [HocController::class, 'tamNgung'])->whereNumber('id');
    // G5 tuần 1: bộ thẻ của tôi, thẻ tự viết (GET bo-the là loại thẻ, nên đường của bộ là bo-cua-toi)
    Route::get('bo-cua-toi', [BoTheController::class, 'index']);
    Route::post('bo-cua-toi', [BoTheController::class, 'store'])->middleware('throttle:60,1,bo');
    Route::get('bo-cua-toi/{id}', [BoTheController::class, 'show'])->whereNumber('id');
    Route::put('bo-cua-toi/{id}', [BoTheController::class, 'update'])->whereNumber('id')->middleware('throttle:60,1,bo');
    Route::delete('bo-cua-toi/{id}', [BoTheController::class, 'destroy'])->whereNumber('id')->middleware('throttle:60,1,bo');
    Route::post('bo-cua-toi/{id}/the', [BoTheController::class, 'themThe'])->whereNumber('id')->middleware('throttle:60,1,bo');
    Route::delete('bo-cua-toi/{id}/the/{the}', [BoTheController::class, 'boThe'])->whereNumber(['id', 'the'])->middleware('throttle:60,1,bo');
    Route::post('bo-cua-toi/{id}/the-rieng', [BoTheController::class, 'vietThe'])->whereNumber('id')->middleware('throttle:60,1,bo');
    Route::put('the-rieng/{id}', [BoTheController::class, 'suaThe'])->whereNumber('id')->middleware('throttle:60,1,bo');

    // G5 tuần 3: nghe chép chính tả (thư viện, đường dẫn riêng, kết quả từng câu)
    Route::get('nghe', [NgheController::class, 'index']);
    Route::post('nghe', [NgheController::class, 'store'])->middleware('throttle:60,1,nghe');
    Route::post('nghe/phu-de', [NgheController::class, 'phuDe'])->middleware('throttle:10,1,phu-de');
    Route::post('nghe/phu-de/ai', [NgheController::class, 'aiChep'])->middleware('throttle:10,1,phu-de-ai');
    Route::get('nghe/phu-de/ai/{ma}', [NgheController::class, 'aiChepXem'])->middleware('throttle:30,1,phu-de-ai-xem');
    Route::get('nghe/{id}', [NgheController::class, 'show'])->whereNumber('id')->middleware('goi:listen');
    Route::put('nghe/{id}', [NgheController::class, 'update'])->whereNumber('id')->middleware('throttle:60,1,nghe');
    Route::delete('nghe/{id}', [NgheController::class, 'destroy'])->whereNumber('id')->middleware('throttle:60,1,nghe');
    Route::post('nghe/{id}/ket-qua', [NgheController::class, 'ketQua'])->whereNumber('id')->middleware(['throttle:120,1,nghe-kq', 'goi:listen']);
    Route::post('nghe/{id}/tra-loi', [NgheController::class, 'traLoi'])->whereNumber('id')->middleware(['throttle:60,1,nghe-hoi', 'goi:listen']);
    Route::post('nghe/{id}/kiem-cau', [NgheController::class, 'kiemCau'])->whereNumber('id')->middleware(['throttle:60,1,nghe-kiem', 'goi:listen']);
    Route::post('nghe/{id}/tu-vung', [NgheController::class, 'tuVung'])->whereNumber('id')->middleware(['throttle:10,1,rut-tu', 'goi:listen']);
    Route::post('nghe/{id}/tu-vung/luu', [NgheController::class, 'luuTuVung'])->whereNumber('id')->middleware(['throttle:10,1,rut-tu', 'goi:listen']);

    // G5 tuần 5: bài đọc (thư viện, đã đọc, câu hỏi đọc hiểu do máy chủ chấm)
    Route::get('doc', [BaiDocController::class, 'index']);
    Route::get('doc/{id}', [BaiDocController::class, 'show'])->whereNumber('id')->middleware('goi:read');
    Route::put('doc/{id}/da-doc', [BaiDocController::class, 'daDoc'])->whereNumber('id')->middleware(['throttle:60,1,doc', 'goi:read']);
    Route::post('doc/{id}/kiem-cau', [BaiDocController::class, 'kiemCau'])->whereNumber('id')->middleware(['throttle:60,1,doc-kiem', 'goi:read']);
    Route::post('doc/{id}/tra-loi', [BaiDocController::class, 'traLoi'])->whereNumber('id')->middleware(['throttle:60,1,doc', 'goi:read']);
    // G5 tuần 6: bài viết theo đề, AI chấm
    Route::get('viet', [BaiVietController::class, 'index']);
    Route::get('viet/{id}', [BaiVietController::class, 'show'])->whereNumber('id')->middleware('goi:write');
    Route::get('viet/{id}/bai/{bai}', [BaiVietController::class, 'bai'])->whereNumber('id')->whereNumber('bai')->middleware('goi:write');
    Route::post('viet/{id}/nop', [BaiVietController::class, 'nop'])->whereNumber('id')->middleware(['throttle:10,1,viet', 'goi:write']);
    // G5 tuần 7: bài nói theo đề, Azure và AI chấm
    Route::get('noi', [BaiNoiController::class, 'index']);
    Route::get('noi/{id}', [BaiNoiController::class, 'show'])->whereNumber('id')->middleware('goi:speak');
    Route::get('noi/{id}/luot/{luot}', [BaiNoiController::class, 'luot'])->whereNumber('id')->whereNumber('luot')->middleware('goi:speak');
    Route::post('noi/{id}/nop', [BaiNoiController::class, 'nop'])->whereNumber('id')->middleware(['throttle:10,1,noi', 'goi:speak']);
    Route::post('noi/{id}/nop/du-phong', [BaiNoiController::class, 'nopDuPhong'])->whereNumber('id')->middleware(['throttle:10,1,noi', 'goi:speak']);
    // Đức–Anh đợt 6: bài nói dài, câu đọc theo, bộ đề nói
    Route::post('noi/{id}/nop/dai', [BaiNoiController::class, 'nopDai'])->whereNumber('id')->middleware(['throttle:10,1,noi', 'goi:speak']);
    Route::post('noi/{id}/nghe-tam', [BaiNoiController::class, 'ngheTam'])->whereNumber('id')->middleware(['throttle:noi-nghe-tam', 'goi:speak']);
    Route::get('noi/doc-theo', [DocTheoController::class, 'index']);
    Route::get('noi/doc-theo/{nhom}', [DocTheoController::class, 'show'])->where('nhom', '[a-z0-9-]{3,40}');
    Route::put('noi/doc-theo/cau/{id}/dat', [DocTheoController::class, 'dat'])->whereNumber('id')->middleware('throttle:120,1,doc-theo');
    Route::get('noi/bo-de', [BoDeNoiController::class, 'index']);
    Route::get('noi/bo-de/{ma}', [BoDeNoiController::class, 'show'])->where('ma', '[a-z0-9-]{3,24}');
    Route::put('noi/bo-de/{ma}/tu-cham', [BoDeNoiController::class, 'tuCham'])->where('ma', '[a-z0-9-]{3,24}')->middleware('throttle:120,1,bo-de-noi');
    Route::put('noi/bo-de/{ma}/phan/{so}/xong', [BoDeNoiController::class, 'xong'])->where(['ma' => '[a-z0-9-]{3,24}', 'so' => '[1-9]'])->middleware('throttle:120,1,bo-de-noi');
    // G5 tuần 9: lộ trình học
    Route::get('goi', [GoiController::class, 'show']);
    Route::post('goi/dung-thu', [GoiController::class, 'dungThu'])->middleware('throttle:5,1,dung-thu');
    // G4 tuần 3: đơn mua gói bằng chuyển khoản
    Route::post('don', [DonController::class, 'store'])->middleware('throttle:10,1,don');
    Route::get('don/{id}', [DonController::class, 'show'])->where('id', DonHang::MAU_ID);
    Route::get('don/{id}/qr', [DonController::class, 'qr'])->where('id', DonHang::MAU_ID);
    Route::get('lo-trinh', [LoTrinhController::class, 'index']);
    Route::put('lo-trinh/nhanh', [LoTrinhController::class, 'doiNhanh'])->middleware('throttle:30,1,lo-trinh');
    Route::get('lo-trinh/{id}', [LoTrinhController::class, 'show'])->whereNumber('id')->middleware('goi:module');
    // G5 tuần 8: đề luyện nhiều kỹ năng, có giờ và điểm
    Route::get('de-luyen', [DeLuyenController::class, 'index']);
    Route::get('de-luyen/{id}', [DeLuyenController::class, 'show'])->whereNumber('id')->middleware('goi:exam');
    Route::post('de-luyen/{id}/bat-dau', [DeLuyenController::class, 'batDau'])->whereNumber('id')->middleware(['throttle:10,1,de-luyen', 'goi:exam']);
    Route::post('de-luyen/{id}/nop-bai', [DeLuyenController::class, 'nopBai'])->whereNumber('id')->middleware(['throttle:de-luyen-nop', 'goi:exam']);
    Route::get('de-luyen/luot/{luot}', [DeLuyenController::class, 'luot'])->whereNumber('luot');
    Route::post('de-luyen/luot/{luot}/nop', [DeLuyenController::class, 'nop'])->whereNumber('luot')->middleware('throttle:10,1,de-luyen');
    Route::post('de-luyen/luot/{luot}/phan/{phan}/tu-cham', [DeLuyenController::class, 'tuCham'])->whereNumber(['luot', 'phan'])->middleware('throttle:30,1,de-luyen-tu-cham');
    // G3 tuần 7: thành tích (xu, chuỗi, huy hiệu), nhắc học
    Route::get('thanh-tich', [ThanhTichController::class, 'show']);
    Route::post('thanh-tich/dong-bang', [ThanhTichController::class, 'muaDongBang'])->middleware('throttle:10,1,dong-bang');
    Route::get('nhac-hoc', [NhacHocController::class, 'show']);
    Route::put('nhac-hoc', [NhacHocController::class, 'update']);
    Route::get('nhac-hoc/noi-dung', [NhacHocController::class, 'noiDung']);
    Route::post('nhac-hoc/thiet-bi', [NhacHocController::class, 'dangKy'])->middleware('throttle:20,1,nhac-tb');
    Route::delete('nhac-hoc/thiet-bi', [NhacHocController::class, 'huyDangKy']);

    // Học: Hôm nay, phiên học, lượt chấm gửi theo lô (hàng chờ trên máy gửi lại khi có mạng)
    Route::get('hom-nay', [HocController::class, 'homNay']);
    Route::get('anh-hom-nay', [HocController::class, 'anhHomNay']);
    // Giao diện L, đợt 5c: trang Tiến độ theo chặng leo núi
    Route::get('tien-do', [TienDoController::class, 'tongQuan']);
    Route::get('tien-do/chang/{muc}', [TienDoController::class, 'chang'])->whereNumber('muc');
    Route::post('hoc/phien', [HocController::class, 'taoPhien']);
    Route::get('hoc/con-lai', [HocController::class, 'conLai']);
    // Tải một chủ đề để học khi mất mạng (app lưu trên máy)
    Route::get('hoc/tai/{slug}', [HocController::class, 'taiChuDe'])->where('slug', '[a-z0-9-]{1,160}');
    Route::post('hoc/luot-cham', [HocController::class, 'luotCham']);

    // Luyện tập: ngữ pháp, bài tập (kết quả máy chủ chấm lại, chống gửi trùng theo mã), Điền câu, động từ
    Route::get('ngu-phap', [NguPhapController::class, 'index']);
    Route::get('ngu-phap/{slug}', [NguPhapController::class, 'show'])->where('slug', '[A-Za-z0-9-]{1,160}')->middleware('goi:grammar');
    Route::put('ngu-phap/{slug}/da-doc', [NguPhapController::class, 'daDoc'])->where('slug', '[A-Za-z0-9-]{1,160}')->middleware('goi:grammar');
    // Đức–Anh đợt 3: khoá học theo chương
    Route::get('khoa-hoc', [KhoaHocController::class, 'index']);
    // Lộ trình học đợt 4: bài kiểm tra xếp trình độ
    Route::get('khoa-hoc/xep-trinh-do', [KhoaHocController::class, 'xepTrinhDo'])->middleware('throttle:60,1,khoa-hoc-xep');
    Route::get('khoa-hoc/{ma}', [KhoaHocController::class, 'show'])->where('ma', 'K[0-9]{2,3}');
    Route::get('khoa-hoc/{ma}/{phan}', [KhoaHocController::class, 'phan'])->where(['ma' => 'K[0-9]{2,3}', 'phan' => 'S[0-9]{2}']);
    // Lộ trình học đợt 3b: thẻ từ vựng của bài cho trình học từng bước
    Route::get('khoa-hoc/{ma}/{phan}/the', [KhoaHocController::class, 'the'])->where(['ma' => 'K[0-9]{2,3}', 'phan' => 'S[0-9]{2}']);
    Route::put('khoa-hoc/{ma}/{phan}/xong', [KhoaHocController::class, 'xong'])->where(['ma' => 'K[0-9]{2,3}', 'phan' => 'S[0-9]{2}'])->middleware('throttle:120,1,khoa-hoc');
    Route::put('khoa-hoc/trinh-do', [KhoaHocController::class, 'trinhDo'])->middleware('throttle:30,1,khoa-hoc-trinh-do');
    Route::get('bai-tap', [BaiTapController::class, 'index']);
    Route::get('so-tay/cau-sai', [BaiTapController::class, 'cauSai']);
    Route::put('bai-tap/cau/{id}/da-hieu', [BaiTapController::class, 'daHieu'])->whereNumber('id');
    Route::get('bai-tap/phien', [BaiTapController::class, 'phien']);
    // G3 tuần 9: cả một bộ bài để dùng khi mất mạng
    Route::get('bai-tap/tai/{slug}', [BaiTapController::class, 'tai'])->where('slug', '[A-Za-z0-9.\-]{1,160}')->middleware('throttle:60,1,bt-tai');
    Route::post('bai-tap/ket-qua', [BaiTapController::class, 'ketQua']);
    Route::get('bai-tap/dien-cau', [BaiTapController::class, 'dienCau']);
    Route::get('bai-tap/viet-cau', [BaiTapController::class, 'vietCau']);
    Route::get('dong-tu', [DongTuController::class, 'index']);
    Route::get('dong-tu/luyen', [DongTuController::class, 'luyen']);

    // Tra từ
    Route::get('tra-tu', [TraTuController::class, 'tim']);
    Route::get('tra-chu', [TraTuController::class, 'traChu']);
    Route::get('tra-chu/co-nghia', [TraTuController::class, 'coNghia']);
    Route::get('tra-tu/lich-su', [TraTuController::class, 'lichSu']);
    Route::post('tra-tu/lich-su', [TraTuController::class, 'ghiLichSu']);
    Route::delete('tra-tu/lich-su', [TraTuController::class, 'xoaHetLichSu']);
    Route::delete('tra-tu/lich-su/{id}', [TraTuController::class, 'xoaLichSu'])->whereNumber('id');

    // AI: mọi lượt đi qua tám chặng (App\Support\Ai\HoiAi); khoá AI chỉ nằm trên máy chủ
    Route::post('ai/giai-thich-tu', [AiController::class, 'giaiThichTu']);
    Route::post('ai/dich', [AiController::class, 'dich']);
    Route::post('ai/sua-ngu-phap', [AiController::class, 'suaNguPhap']);
    Route::post('ai/tra-tu', [AiController::class, 'traTu']);
    Route::post('ai/ngu-phap/giai-thich', [AiController::class, 'giaiThichNguPhap']);
    Route::post('ai/ngu-phap/hoi', [AiController::class, 'hoiNguPhap']);
    Route::post('ai/kiem-dap-an', [AiController::class, 'kiemDapAn']);
    Route::post('ai/viet-cau', [AiController::class, 'vietCau']);
    Route::post('ai/phat-am', [AiPhatAmController::class, 'cham']);
    Route::post('ai/phat-am/du-phong', [AiPhatAmController::class, 'duPhong']);
    Route::post('bao-loi', [BaoLoiController::class, 'gui']);
    // G3 tuần 9: app báo lỗi của nó vào Sổ lỗi
    Route::post('loi-may', [LoiMayController::class, 'gui'])->middleware('throttle:10,1,loi-may');
    Route::get('lien-he', [LienHeController::class, 'index']);
    Route::post('lien-he', [LienHeController::class, 'gui']);
    Route::get('lien-he/{id}', [LienHeController::class, 'show'])->whereNumber('id');
    Route::post('lien-he/{id}/tin', [LienHeController::class, 'guiThem'])->whereNumber('id');
    Route::get('tro-giup/faq', [TroGiupController::class, 'faq']);
    Route::get('ai/tro-chuyen', [AiTroChuyenController::class, 'index']);
    Route::post('ai/tro-chuyen', [AiTroChuyenController::class, 'store']);
    Route::get('ai/tro-chuyen/{ma}', [AiTroChuyenController::class, 'show'])->where('ma', '[0-9A-HJKMNP-TV-Z]{26}');
    Route::post('ai/tro-chuyen/{ma}/tin', [AiTroChuyenController::class, 'gui'])->where('ma', '[0-9A-HJKMNP-TV-Z]{26}');
    Route::delete('ai/tro-chuyen/{ma}', [AiTroChuyenController::class, 'destroy'])->where('ma', '[0-9A-HJKMNP-TV-Z]{26}');
    Route::get('ai/bai-hoc', [AiBaiHocController::class, 'index']);
    Route::post('ai/bai-hoc', [AiBaiHocController::class, 'store']);
    Route::get('ai/bai-hoc/{id}', [AiBaiHocController::class, 'show'])->whereNumber('id');
    Route::put('ai/bai-hoc/{id}/ket-qua', [AiBaiHocController::class, 'ketQua'])->whereNumber('id');
    Route::delete('ai/bai-hoc/{id}', [AiBaiHocController::class, 'destroy'])->whereNumber('id');
});

// G4 tuần 3: webhook tiền vào của SePay. Không đăng nhập, không phiên (SePay gọi từ máy chủ của họ); xác thực bằng chữ ký
// HMAC-SHA256 trong SePay::nhan. Giới hạn tần suất api mặc định của nhóm vẫn áp.
Route::post('webhook/sepay', WebhookSePayController::class)->withoutMiddleware(EnsureFrontendRequestsAreStateful::class);
