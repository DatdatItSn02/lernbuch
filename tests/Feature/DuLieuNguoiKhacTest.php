<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Routing\Route as RouteDinhTuyen;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Cổng beta, rà soát 1.10: route api có tham số không mở được dữ liệu của người khác (403 hoặc 404).
// Mỗi route có tham số phải nằm trong bảng dưới: hoặc dẫn tên test đã kiểm việc này, hoặc là nội dung chung (kèm lý do),
// hoặc được kiểm ngay trong file này. Thêm route có tham số mà chưa ghi vào bảng thì test đầu tiên hỏng.

const ROUTE_THAM_SO = [
    'GET api/v1/chu-de/{slug}' => ['chung', 'chủ đề hệ thống theo slug; tiến độ kèm theo lấy của người đang đăng nhập'],
    'GET api/v1/the/{id}' => ['o-day', ''],
    'GET api/v1/tien-do/chang/{muc}' => ['test', 'TienDoChangTest.php', 'chưa đăng nhập 401; mức ngoài 0–5 hay mức chữ: 404'],
    'PUT api/v1/the/{id}/so-tay' => ['test', 'SoTayApiTest.php', 'người A không đọc, không sửa được sổ tay của người B; thẻ không xem được thì 404 (mục tự kiểm 8)'],
    'PUT api/v1/the/{id}/tam-ngung' => ['o-day', ''],
    'GET api/v1/hoc/tai/{slug}' => ['chung', 'gói tải về của chủ đề hệ thống; tiến độ lấy của người đang đăng nhập'],
    'GET api/v1/ngu-phap/{slug}' => ['chung', 'bài ngữ pháp hệ thống'],
    'PUT api/v1/ngu-phap/{slug}/da-doc' => ['chung', 'ghi dấu đã đọc vào dòng của chính người gọi'],
    'GET api/v1/khoa-hoc/{ma}' => ['chung', 'chương khoá học hệ thống; khối đã xong lấy của người đang đăng nhập'],
    'GET api/v1/khoa-hoc/{ma}/{phan}' => ['chung', 'phần của chương khoá học hệ thống; khối đã xong lấy của người đang đăng nhập'],
    'GET api/v1/khoa-hoc/{ma}/{phan}/the' => ['chung', 'thẻ hệ thống của chủ đề gắn với phần (không lấy thẻ riêng); mức ôn lấy của người đang đăng nhập'],
    'PUT api/v1/khoa-hoc/{ma}/{phan}/xong' => ['chung', 'ghi khối đã xong vào dòng của chính người gọi'],
    'PUT api/v1/bai-tap/cau/{id}/da-hieu' => ['chung', 'mã câu bài tập hệ thống; ghi vào dòng của chính người gọi'],
    'GET api/v1/bai-tap/tai/{slug}' => ['chung', 'gói bài tập hệ thống'],
    'DELETE api/v1/tra-tu/lich-su/{id}' => ['test', 'TraTuApiTest.php', 'xoá lịch sử: chỉ mục của mình; mục của người khác thì 404 và vẫn còn (mục tự kiểm 8)'],
    'GET api/v1/don/{id}' => ['test', 'DonApiTest.php', 'GET don/{id}: đủ khoá; pay có khi chờ, null khi đã trả, quá hạn, thiếu tài khoản; của người khác và id sai khuôn thì 404'],
    'GET api/v1/don/{id}/qr' => ['test', 'DonApiTest.php', 'GET don/{id}/qr: ảnh SVG khi chờ; đơn đã trả và đơn người khác 404'],
    'GET api/v1/lien-he/{id}' => ['test', 'LienHeTest.php', 'yêu cầu của người khác, mã không có: 404 ở cả ba đường; không thấy trong danh sách'],
    'POST api/v1/lien-he/{id}/tin' => ['test', 'LienHeTest.php', 'yêu cầu của người khác, mã không có: 404 ở cả ba đường; không thấy trong danh sách'],
    'GET api/v1/ai/tro-chuyen/{ma}' => ['test', 'AiTroChuyenTest.php', 'cuộc của người khác, mã không có, mã sai dạng: 404 ở đọc, gửi, xoá; không gọi AI, không đổi gì'],
    'POST api/v1/ai/tro-chuyen/{ma}/tin' => ['test', 'AiTroChuyenTest.php', 'cuộc của người khác, mã không có, mã sai dạng: 404 ở đọc, gửi, xoá; không gọi AI, không đổi gì'],
    'DELETE api/v1/ai/tro-chuyen/{ma}' => ['test', 'AiTroChuyenTest.php', 'cuộc của người khác, mã không có, mã sai dạng: 404 ở đọc, gửi, xoá; không gọi AI, không đổi gì'],
    'GET api/v1/ai/bai-hoc/{id}' => ['test', 'AiBaiHocTest.php', 'điểm ngoài 0 đến 100 thì 422; bài của người khác 404 ở đọc, ghi điểm, xoá'],
    'PUT api/v1/ai/bai-hoc/{id}/ket-qua' => ['test', 'AiBaiHocTest.php', 'điểm ngoài 0 đến 100 thì 422; bài của người khác 404 ở đọc, ghi điểm, xoá'],
    'DELETE api/v1/ai/bai-hoc/{id}' => ['test', 'AiBaiHocTest.php', 'điểm ngoài 0 đến 100 thì 422; bài của người khác 404 ở đọc, ghi điểm, xoá'],
    'GET api/v1/bo-cua-toi/{id}' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'PUT api/v1/bo-cua-toi/{id}' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'DELETE api/v1/bo-cua-toi/{id}' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'POST api/v1/bo-cua-toi/{id}/the' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'DELETE api/v1/bo-cua-toi/{id}/the/{the}' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'POST api/v1/bo-cua-toi/{id}/the-rieng' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'PUT api/v1/the-rieng/{id}' => ['test', 'BoTheApiTest.php', 'người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)'],
    'GET api/v1/nghe/{id}' => ['test', 'NgheApiTest.php', 'bài nghe riêng của người khác, bài nháp, đã ẩn, đã xoá: 404 ở xem, sửa, xoá, gửi kết quả; không thấy trong danh sách (mục tự kiểm 3, 5)'],
    'PUT api/v1/nghe/{id}' => ['test', 'NgheApiTest.php', 'bài nghe riêng của người khác, bài nháp, đã ẩn, đã xoá: 404 ở xem, sửa, xoá, gửi kết quả; không thấy trong danh sách (mục tự kiểm 3, 5)'],
    'DELETE api/v1/nghe/{id}' => ['test', 'NgheApiTest.php', 'bài nghe riêng của người khác, bài nháp, đã ẩn, đã xoá: 404 ở xem, sửa, xoá, gửi kết quả; không thấy trong danh sách (mục tự kiểm 3, 5)'],
    'POST api/v1/nghe/{id}/ket-qua' => ['test', 'NgheApiTest.php', 'bài nghe riêng của người khác, bài nháp, đã ẩn, đã xoá: 404 ở xem, sửa, xoá, gửi kết quả; không thấy trong danh sách (mục tự kiểm 3, 5)'],
    'GET api/v1/doc/{id}' => ['test', 'BaiDocApiTest.php', 'bài nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}'],
    'PUT api/v1/doc/{id}/da-doc' => ['test', 'BaiDocApiTest.php', 'bài nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}'],
    'POST api/v1/doc/{id}/kiem-cau' => ['test', 'BaiDocTraLoiTest.php', 'kiem-cau sai dạng 422, bài ẩn 404, quá 60 lần một phút 429'],
    'POST api/v1/doc/{id}/tra-loi' => ['test', 'BaiDocApiTest.php', 'bài nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}'],
    'GET api/v1/viet/{id}' => ['test', 'BaiVietApiTest.php', 'đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}'],
    'GET api/v1/viet/{id}/bai/{bai}' => ['test', 'BaiVietApiTest.php', 'bài nộp của người khác, của đề khác, của Viết câu: 404'],
    'POST api/v1/viet/{id}/nop' => ['test', 'BaiVietApiTest.php', 'đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả ba route có {id}'],
    'GET api/v1/noi/{id}' => ['test', 'BaiNoiApiTest.php', 'đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả bốn route có {id}'],
    'GET api/v1/noi/{id}/luot/{luot}' => ['test', 'BaiNoiApiTest.php', 'lượt nói của người khác, của đề khác, lượt đã xoá nội dung: 404'],
    'POST api/v1/noi/{id}/nop' => ['test', 'BaiNoiApiTest.php', 'đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả bốn route có {id}'],
    'POST api/v1/noi/{id}/nop/du-phong' => ['test', 'BaiNoiApiTest.php', 'đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả bốn route có {id}'],
    'POST api/v1/noi/{id}/nop/dai' => ['test', 'NoiDaiApiTest.php', 'lỗi: thiếu giây 422, sai kiểu đề 404 cả hai chiều, chế độ tắt 503, AI hỏng 502, hết lượt 429, khách 403'],
    'POST api/v1/noi/{id}/nghe-tam' => ['test', 'NgheTamTest.php', 'đề nháp, đã ẩn, đã xoá: 404, không gọi Azure; đề nói dài cũng nhận'],
    'PUT api/v1/noi/doc-theo/cau/{id}/dat' => ['test', 'DocTheoApiTest.php', 'tự đánh dấu câu đã đạt: ghi, bỏ dấu, không đổi phần trăm máy chấm; sai dạng 422, câu nháp 404, nhóm khoá 403, khách không ghi'],
    'GET api/v1/noi/doc-theo/{nhom}' => ['chung', 'nhóm câu đọc theo hệ thống; câu đã đạt lấy của người đang đăng nhập'],
    'GET api/v1/noi/bo-de/{ma}' => ['chung', 'bộ đề nói hệ thống; phần đã luyện lấy của người đang đăng nhập'],
    'PUT api/v1/noi/bo-de/{ma}/tu-cham' => ['chung', 'ghi tự chấm vào dòng của chính người gọi; bảng điểm là của hệ thống'],
    'PUT api/v1/noi/bo-de/{ma}/phan/{so}/xong' => ['chung', 'ghi phần đã luyện vào dòng của chính người gọi'],
    'POST api/v1/nghe/{id}/kiem-cau' => ['test', 'NgheHieuTest.php', 'kiem-cau: chấm một câu nghe hiểu, không ghi; sai dạng, bài riêng 422, bài nháp hay của người khác 404'],
    'POST api/v1/nghe/{id}/tra-loi' => ['test', 'NgheHieuTest.php', 'nghe hiểu: bài nháp, bài riêng của người khác 404; bài không có câu hỏi 422'],
    'GET api/v1/lo-trinh/{id}' => ['test', 'LoTrinhApiTest.php', 'module nháp, đã ẩn, đã xoá, module không còn mục nào hiện được: không có trong bản đồ và 404 ở route có {id}'],
    'GET api/v1/de-luyen/{id}' => ['test', 'DeLuyenApiTest.php', 'đề nháp, đã ẩn, đã xoá, đề không còn phần nào dùng được: không có trong danh sách và 404 ở cả hai route có {id}'],
    'POST api/v1/de-luyen/{id}/bat-dau' => ['test', 'DeLuyenApiTest.php', 'đề nháp, đã ẩn, đã xoá, đề không còn phần nào dùng được: không có trong danh sách và 404 ở cả hai route có {id}'],
    'POST api/v1/de-luyen/{id}/nop-bai' => ['test', 'LamDeNopBaiTest.php', 'lượt của người khác, lượt của đề khác, lượt không có, đề đã ẩn: 404'],
    'GET api/v1/de-luyen/luot/{luot}' => ['test', 'LamDeTest.php', 'lượt làm đề của người khác, lượt của đề đã ẩn: 404 ở cả hai route có {luot}'],
    'POST api/v1/de-luyen/luot/{luot}/nop' => ['test', 'LamDeTest.php', 'lượt làm đề của người khác, lượt của đề đã ẩn: 404 ở cả hai route có {luot}'],
    'POST api/v1/de-luyen/luot/{luot}/phan/{phan}/tu-cham' => ['test', 'LamDeTuChamTest.php', 'lượt của người khác, phần của đề khác, nội dung đã gỡ: 404; khách xem thử: 403'],
    'GET api/v1/nghe/phu-de/ai/{ma}' => ['chung', 'lời thoại AI chép theo mã video, dùng chung cho mọi người, không gắn với người gọi (G5 tuần 4)'],
    'POST api/v1/nghe/{id}/tu-vung' => ['test', 'RutTuTest.php', 'văn bản cắt ở 6.000 ký tự và báo truncated; bài dưới 3 câu 422; bài nháp và bài riêng người khác 404; khách 403'],
    'POST api/v1/nghe/{id}/tu-vung/luu' => ['test', 'RutTuTest.php', 'lưu vào bộ có sẵn; de lệch gợi ý 409; chỉ số lạ 422; bộ của người khác 404; bộ đầy và hết lượt bộ không lưu gì'],
];

it('mọi route api có tham số đều có trong bảng, và bảng không có route đã bỏ', function () {
    $co = [];

    foreach (Route::getRoutes()->getRoutes() as $r) {
        /** @var RouteDinhTuyen $r */
        if (str_starts_with($r->uri(), 'api/') && str_contains($r->uri(), '{')) {
            $co[] = $r->methods()[0].' '.$r->uri();
        }
    }

    sort($co);
    $bang = array_keys(ROUTE_THAM_SO);
    sort($bang);
    expect($co)->toBe($bang);
});

it('test được dẫn tên có thật, đúng tên', function () {
    foreach (ROUTE_THAM_SO as $route => $dong) {
        if ($dong[0] === 'test') {
            $noi = (string) file_get_contents(base_path('tests/Feature/'.$dong[1]));
            expect(str_contains($noi, "it('".$dong[2]."'"))->toBeTrue("{$route}: không thấy test \"{$dong[2]}\" trong {$dong[1]}");
        } else {
            expect($dong[0])->toBeIn(['chung', 'o-day']);
        }
    }
});

it('thẻ riêng của người A: người B đọc, tạm ngưng đều 404, không ghi gì; chính A thì được', function () {
    $this->seed();
    $a = User::factory()->create();
    $m = (new NoiDungThuSeeder)->tao(chuTheRieng: $a->id);
    $rieng = $m->the['der Hefezopf'];

    $this->actingAs($a)->getJson("/api/v1/the/{$rieng}")->assertOk();

    $b = User::factory()->create();
    $this->actingAs($b)->getJson("/api/v1/the/{$rieng}")->assertNotFound();
    $this->putJson("/api/v1/the/{$rieng}/tam-ngung", ['suspended' => true])->assertNotFound();
    expect(DB::table('card_progress')->where('card_id', $rieng)->count())->toBe(0);

    $this->actingAs($a)->putJson("/api/v1/the/{$rieng}/tam-ngung", ['suspended' => true])->assertOk()->assertJsonPath('data.suspended', true);
    expect(DB::table('card_progress')->where('card_id', $rieng)->where('user_id', $a->id)->count())->toBe(1)
        ->and(DB::table('card_progress')->where('card_id', $rieng)->where('user_id', $b->id)->count())->toBe(0);
});
