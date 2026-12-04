<?php

use App\Http\Middleware\KhachXemThu;
use App\Models\User;
use Illuminate\Support\Facades\DB;

// G5 tuần 3, mục tự kiểm 3 và 4: đường dẫn riêng (tạo, xem, sửa, xoá), quyền của người khác, khách xem thử, hạn mức theo gói.

beforeEach(function () {
    $this->seed();
    $this->a = User::factory()->create();
});

function taoDuongDan($t, string $ten = 'Mein Video'): int
{
    return (int) $t->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'title' => $ten, 'transcript' => LOI_THOAI_MAU])
        ->assertCreated()->json('data.id');
}

it('tạo, xem, sửa, xoá đường dẫn riêng; xem chỉ mình mình có lời thoại để sửa', function () {
    $this->actingAs($this->a);
    $r = $this->postJson('/api/v1/nghe', ['url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3s', 'transcript' => LOI_THOAI_MAU])->assertCreated()
        ->assertJsonPath('data.title', 'Video dQw4w9WgXcQ')->assertJsonPath('data.video_id', 'dQw4w9WgXcQ')->assertJsonPath('data.kind', 'youtube')
        ->assertJsonPath('data.own', true)->assertJsonPath('data.timed', true)->assertJsonCount(3, 'data.segments')
        ->assertJsonPath('data.segments.1.text', 'Ich hätte gern einen Kaffee.')->assertJsonPath('data.segments.1.start_ms', 3000)
        ->assertJsonPath('data.transcript', LOI_THOAI_MAU);
    $id = (int) $r->json('data.id');

    $this->getJson('/api/v1/nghe')->assertOk()->assertJsonPath('data.mine.0.id', $id)->assertJsonPath('meta.can_create', true);
    $this->putJson("/api/v1/nghe/{$id}", ['title' => 'Kaffee'])->assertOk()->assertJsonPath('data.title', 'Kaffee');
    $this->deleteJson("/api/v1/nghe/{$id}")->assertNoContent();
    $this->getJson("/api/v1/nghe/{$id}")->assertNotFound();
    expect(DB::table('listening_segments')->where('clip_id', $id)->count())->toBe(0)
        ->and(DB::table('listening_clips')->where('id', $id)->value('deleted_at'))->not->toBeNull();
});

it('bài nghe riêng của người khác, bài nháp, đã ẩn, đã xoá: 404 ở xem, sửa, xoá, gửi kết quả; không thấy trong danh sách (mục tự kiểm 3, 5)', function () {
    $this->actingAs($this->a);
    $cuaA = taoDuongDan($this);
    $cau = (int) DB::table('listening_segments')->where('clip_id', $cuaA)->value('id');
    $nhap = taoBaiNghe(['status' => 'draft', 'title' => 'Nháp']);
    $an = taoBaiNghe(['status' => 'archived', 'title' => 'Ẩn']);
    $xoa = taoBaiNghe(['deleted_at' => time(), 'title' => 'Đã xoá']);
    $thuVien = taoBaiNghe();

    $b = User::factory()->create();
    $this->actingAs($b);

    foreach ([$cuaA, $nhap, $an, $xoa, 999999] as $id) {
        $this->getJson("/api/v1/nghe/{$id}")->assertNotFound();
        $this->putJson("/api/v1/nghe/{$id}", ['title' => 'x'])->assertNotFound();
        $this->deleteJson("/api/v1/nghe/{$id}")->assertNotFound();
        $this->postJson("/api/v1/nghe/{$id}/ket-qua", ['results' => [['segment_id' => $cau, 'passed' => true, 'score' => 100]]])->assertNotFound();
    }

    // Bài thư viện: xem, gửi kết quả được; sửa, xoá thì 404
    $this->getJson("/api/v1/nghe/{$thuVien}")->assertOk()->assertJsonPath('data.transcript', null)->assertJsonPath('data.own', false);
    $this->putJson("/api/v1/nghe/{$thuVien}", ['title' => 'x'])->assertNotFound();
    $this->deleteJson("/api/v1/nghe/{$thuVien}")->assertNotFound();

    $ds = $this->getJson('/api/v1/nghe')->assertOk()->json('data');
    expect(array_column($ds['library'], 'id'))->toBe([$thuVien])->and($ds['mine'])->toBe([]);
    expect(DB::table('listening_clips')->where('id', $cuaA)->value('title'))->toBe('Mein Video')
        ->and(DB::table('listening_progress')->where('user_id', $b->id)->count())->toBe(0);
});

it('khách xem thử: xem thư viện được, phần của tôi rỗng; tạo, gửi kết quả 403', function () {
    config(['app.xem_thu' => true]);
    $thuVien = taoBaiNghe();
    $cau = (int) DB::table('listening_segments')->where('clip_id', $thuVien)->value('id');
    $this->actingAs(KhachXemThu::khach());

    $this->getJson('/api/v1/nghe')->assertOk()->assertJsonPath('data.mine', [])->assertJsonPath('meta.can_create', false);
    $this->getJson("/api/v1/nghe/{$thuVien}")->assertOk();
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    $this->postJson("/api/v1/nghe/{$thuVien}/ket-qua", ['results' => [['segment_id' => $cau, 'passed' => true, 'score' => 100]]])->assertForbidden();
    expect(DB::table('listening_clips')->whereNotNull('owner_user_id')->count())->toBe(0);
});

it('link lạ, lời thoại trống hay quá dài, tên 121 ký tự: 422 đúng ô, không tạo gì', function () {
    $this->actingAs($this->a);

    $this->postJson('/api/v1/nghe', ['url' => 'https://vimeo.com/1', 'transcript' => LOI_THOAI_MAU])->assertUnprocessable()->assertJsonValidationErrors(['url']);
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => '[Musik]'])->assertUnprocessable()->assertJsonValidationErrors(['transcript']);
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => str_repeat('a', 30001)])->assertUnprocessable()->assertJsonValidationErrors(['transcript']);
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertUnprocessable()->assertJsonValidationErrors(['transcript']);
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'title' => str_repeat('a', 121), 'transcript' => LOI_THOAI_MAU])
        ->assertUnprocessable()->assertJsonValidationErrors(['title']);

    expect(DB::table('listening_clips')->count())->toBe(0);
});

it('sửa lời thoại xoá tiến độ của bài; sửa tên mà giữ nguyên lời thoại thì tiến độ còn', function () {
    $this->actingAs($this->a);
    $id = taoDuongDan($this);
    $cau = DB::table('listening_segments')->where('clip_id', $id)->orderBy('sort')->pluck('id')->all();
    $this->postJson("/api/v1/nghe/{$id}/ket-qua", ['results' => [['segment_id' => $cau[0], 'passed' => true, 'score' => 100]]])->assertOk();

    $this->putJson("/api/v1/nghe/{$id}", ['title' => 'Neu', 'transcript' => LOI_THOAI_MAU])->assertOk();
    expect(DB::table('listening_progress')->where('clip_id', $id)->count())->toBe(1)
        ->and(DB::table('listening_segments')->where('clip_id', $id)->pluck('id')->all())->toBe($cau);

    $this->putJson("/api/v1/nghe/{$id}", ['transcript' => LOI_THOAI_MAU."\n0:10 Tschüss."])->assertOk()->assertJsonCount(4, 'data.segments');
    expect(DB::table('listening_progress')->where('clip_id', $id)->count())->toBe(0);

    // Lời thoại sai thì không đổi gì, kể cả tên gửi cùng lúc
    $this->putJson("/api/v1/nghe/{$id}", ['title' => 'Khác', 'transcript' => ''])->assertUnprocessable();
    expect(DB::table('listening_clips')->where('id', $id)->value('title'))->toBe('Neu');
});

it('hạn mức: gói mở tạo được tới 50, bài thứ 51 báo nghe_du_so; gói free bài thứ 4 báo kèm limit 3; xoá một bài thì tạo lại được', function () {
    $this->actingAs($this->a);
    datGoiMo(false);

    for ($i = 1; $i <= 3; $i++) {
        taoDuongDan($this, "Video {$i}");
    }
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])
        ->assertUnprocessable()->assertJsonPath('code', 'nghe_du_so')->assertJsonPath('limit', 3)
        ->assertJsonPath('message', __('api.nghe_du_so', ['limit' => 3]));
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.limit', 3)->assertJsonPath('meta.can_create', false);

    $dau = (int) DB::table('listening_clips')->where('owner_user_id', $this->a->id)->value('id');
    $this->deleteJson("/api/v1/nghe/{$dau}")->assertNoContent();
    taoDuongDan($this, 'Lại');

    datGoiMo(true);
    $bay = time();
    DB::table('listening_clips')->insert(array_map(fn ($i) => ['lang' => 'de', 'owner_user_id' => $this->a->id, 'kind' => 'youtube', 'video_id' => 'aaaaaaaaaaa',
        'title' => "Đệm {$i}", 'status' => 'published', 'created_at' => $bay, 'updated_at' => $bay], range(1, 47)));
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.limit', 50);
    $this->postJson('/api/v1/nghe', ['url' => 'https://youtu.be/dQw4w9WgXcQ', 'transcript' => LOI_THOAI_MAU])
        ->assertUnprocessable()->assertJsonPath('code', 'nghe_du_so')->assertJsonPath('limit', 50);
});

it('G5 tuần 4: POST nghe/phu-de trả lời thoại đã tách câu; link lạ 422 ở url; meta.subtitles theo nguồn', function () {
    $this->actingAs($this->a);

    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertOk()
        ->assertJsonPath('data.sentences', 6)->assertJsonPath('data.lang', 'de')->assertJsonPath('data.wanted', 'de')
        ->assertJsonPath('data.cached', false)->assertJsonPath('data.source', 'subtitle')
        ->assertJsonPath('data.transcript', fn (string $t) => str_starts_with($t, "0:00 Hallo und herzlich willkommen zu unserem Podcast.\n0:03.1 Heute"));
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://vimeo.com/123'])->assertUnprocessable()->assertJsonValidationErrors(['url' => __('api.nghe_link_la')]);
    $this->postJson('/api/v1/nghe/phu-de', [])->assertUnprocessable()->assertJsonValidationErrors(['url']);
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/nosub000000'])->assertUnprocessable()
        ->assertJsonPath('code', 'phu_de_khong_co')->assertJsonPath('message', __('api.phu_de_khong_co'));
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.subtitles', true);

    config(['nghe.phu_de.bo' => null, 'nghe.phu_de.khoa' => '']);
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.subtitles', false);
    // Video đã lấy rồi vẫn trả bản đã lưu; video mới thì báo chức năng tắt
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertOk();
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/eeeeeeeeeee'])->assertStatus(503)->assertJsonPath('code', 'phu_de_tat');
});

it('G5 tuần 4: phụ đề — khách xem thử 403 và meta.subtitles sai; chưa đăng nhập 401; quá 10 lần một phút 429', function () {
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertUnauthorized();

    config(['app.xem_thu' => true]);
    $this->actingAs(KhachXemThu::khach());
    $this->getJson('/api/v1/nghe')->assertJsonPath('meta.subtitles', false);
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertForbidden()->assertJsonPath('code', 'khach_khong_gui');
    expect(DB::table('video_subtitles')->count())->toBe(0);

    $this->actingAs($this->a);
    for ($i = 0; $i < 10; $i++) {
        $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertOk();
    }
    $this->postJson('/api/v1/nghe/phu-de', ['url' => 'https://youtu.be/dQw4w9WgXcQ'])->assertStatus(429);
});
