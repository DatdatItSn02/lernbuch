<?php

use App\Models\User;
use App\Support\Ai\TuChoiAi;
use App\Support\Nghe\PhuDe\KetQuaPhuDe;
use App\Support\Nghe\PhuDe\NguonPhuDeGia;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

// G5 tuần 4, mục tự kiểm 4: lấy phụ đề (nguồn giả). Lưu theo mã video, không gọi lại; hạn của "không có"; lượt ngày, lượt tháng;
// Supadata báo hết lượt hoặc khoá hỏng; quá dài; ngôn ngữ khác; không có nguồn.

beforeEach(function () {
    $this->seed();
    datGoiMo(false);
    $this->u = User::factory()->create();
});

function phuDeGia(): NguonPhuDeGia
{
    return app(NguonPhuDeGia::class);
}

/** Mã lỗi khi gọi TaiPhuDe::lay, hoặc 'ok'. */
function maPhuDe(User $u, string $video, bool $tinhLuot = true): string
{
    try {
        TaiPhuDe::lay($u, $video, $tinhLuot);
    } catch (TuChoiAi $e) {
        return $e->ma;
    }

    return 'ok';
}

const SAU_CAU_MAU = "0:00 Hallo und herzlich willkommen zu unserem Podcast.\n0:03.1 Heute sprechen wir über das Frühstück.\n0:06 Was isst du am Morgen?\n"
    ."0:08.2 Ich esse meistens Brot mit Käse und trinke einen Kaffee.\n0:12.6 Das klingt wirklich gut.\n0:13.8 Ich trinke lieber Tee mit Zitrone.";

it('lần đầu gọi nguồn, ghi dòng, trả sáu câu mẫu; lần hai lấy bản đã lưu, không gọi nguồn, không tính lượt', function () {
    $kq = TaiPhuDe::lay($this->u, 'aaaaaaaaaaa');

    expect($kq)->toBe(['transcript' => SAU_CAU_MAU, 'lang' => 'de', 'wanted' => 'de', 'sentences' => 6, 'cached' => false, 'source' => 'subtitle'])
        ->and(phuDeGia()->daNhan)->toBe([['video' => 'aaaaaaaaaaa', 'lang' => 'de']]);
    $dong = DB::table('video_subtitles')->first();
    expect([$dong->status, $dong->got_lang, (int) $dong->cue_count, (int) $dong->credits, (int) $dong->created_by, $dong->expires_at])
        ->toBe(['ok', 'de', 8, 1, $this->u->id, null]);

    $khac = User::factory()->create();
    for ($i = 0; $i < 3; $i++) {
        expect(TaiPhuDe::lay($khac, 'aaaaaaaaaaa')['cached'])->toBeTrue();
    }
    expect(phuDeGia()->soLanGoi())->toBe(1)->and(TaiPhuDe::lay($khac, 'bbbbbbbbbbb')['cached'])->toBeFalse();
});

it('không có phụ đề: giữ 7 ngày không gọi lại, quá hạn thì gọi lại; không xem được: giữ 1 ngày', function () {
    expect(maPhuDe($this->u, NguonPhuDeGia::MA_KHONG_CO))->toBe('phu_de_khong_co')
        ->and(maPhuDe($this->u, NguonPhuDeGia::MA_KHONG_CO))->toBe('phu_de_khong_co')
        ->and(phuDeGia()->soLanGoi())->toBe(1);
    $this->travel(7 * 1440 + 1)->minutes();
    expect(maPhuDe($this->u, NguonPhuDeGia::MA_KHONG_CO, false))->toBe('phu_de_khong_co')->and(phuDeGia()->soLanGoi())->toBe(2);

    phuDeGia()->kich(KetQuaPhuDe::loi('video'));
    expect(maPhuDe($this->u, 'vvvvvvvvvvv', false))->toBe('phu_de_video')->and(maPhuDe($this->u, 'vvvvvvvvvvv', false))->toBe('phu_de_video')
        ->and(phuDeGia()->soLanGoi())->toBe(3);
    $this->travel(1441)->minutes();
    expect(maPhuDe($this->u, 'vvvvvvvvvvv', false))->toBe('ok')->and(phuDeGia()->soLanGoi())->toBe(4);
});

it('hết lượt ngày (gói miễn phí 2): lần thứ ba 429 kèm limit và reset_at; người khác vẫn tải được; quản trị không bị tính', function () {
    expect(maPhuDe($this->u, 'aaaaaaaaaaa'))->toBe('ok')->and(maPhuDe($this->u, 'bbbbbbbbbbb'))->toBe('ok');

    try {
        TaiPhuDe::lay($this->u, 'ccccccccccc');
        $this->fail('phải từ chối');
    } catch (TuChoiAi $e) {
        expect([$e->ma, $e->trangThai, $e->them['limit']])->toBe(['phu_de_het_luot', 429, 2])->and($e->them['reset_at'])->toBeGreaterThan(time());
    }

    expect(maPhuDe($this->u, 'aaaaaaaaaaa'))->toBe('ok')
        ->and(maPhuDe(User::factory()->create(), 'ccccccccccc'))->toBe('ok')
        ->and(maPhuDe($this->u, 'ddddddddddd', false))->toBe('ok');
});

it('hết lượt tháng: 503, không gọi nguồn; bản đã lưu vẫn dùng được', function () {
    TaiPhuDe::lay($this->u, 'aaaaaaaaaaa', false);
    config(['nghe.phu_de.luot_thang' => 1]);

    try {
        TaiPhuDe::lay($this->u, 'bbbbbbbbbbb', false);
        $this->fail('phải từ chối');
    } catch (TuChoiAi $e) {
        expect([$e->ma, $e->trangThai])->toBe(['phu_de_het_thang', 503])->and($e->them['reset_at'])->toBeGreaterThan(time());
    }

    expect(phuDeGia()->soLanGoi())->toBe(1)->and(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('ok');
});

it('Supadata báo hết lượt: nghỉ 60 giây, lần sau không gọi; khoá hỏng: bật cờ cảnh báo, lượt được kế tiếp thì xoá cờ', function () {
    phuDeGia()->kich(KetQuaPhuDe::loi('limit'));
    expect(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('phu_de_loi')
        ->and(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('phu_de_loi')
        ->and(phuDeGia()->soLanGoi())->toBe(1)->and(DB::table('video_subtitles')->count())->toBe(0);
    $this->travel(61)->seconds();

    phuDeGia()->kich(KetQuaPhuDe::loi('config'), KetQuaPhuDe::loi('error'));
    expect(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('phu_de_loi')->and(Cache::get(TaiPhuDe::DAU_LOI_CAU_HINH))->toBeArray()
        ->and(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('phu_de_loi')
        ->and(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('ok')->and(Cache::get(TaiPhuDe::DAU_LOI_CAU_HINH))->toBeNull();
});

it('quá dài (hơn 600 câu, hoặc hơn 3000 mảnh): phu_de_dai, lần sau không gọi lại', function () {
    $nhieu = array_map(fn (int $i) => ['start_ms' => $i * 2000, 'end_ms' => $i * 2000 + 1900, 'text' => "Satz Nummer {$i} ist hier zu Ende."], range(0, 600));
    phuDeGia()->kich(KetQuaPhuDe::ok('de', $nhieu), KetQuaPhuDe::ok('de', array_fill(0, 3001, ['start_ms' => 0, 'end_ms' => 1, 'text' => 'a'])));

    expect(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('phu_de_dai')
        ->and(maPhuDe($this->u, 'aaaaaaaaaaa', false))->toBe('phu_de_dai')
        ->and(DB::table('video_subtitles')->where('video_id', 'aaaaaaaaaaa')->value('status'))->toBe('long')
        ->and(maPhuDe($this->u, 'bbbbbbbbbbb', false))->toBe('phu_de_dai')
        ->and(phuDeGia()->soLanGoi())->toBe(2);
});

it('ngôn ngữ khác: trả lang khác wanted; mã ngôn ngữ chuẩn hoá', function () {
    phuDeGia()->kich(KetQuaPhuDe::ok('en-US', [['start_ms' => 0, 'end_ms' => 2000, 'text' => 'Hello and welcome to the show.']]));

    expect(TaiPhuDe::lay($this->u, 'aaaaaaaaaaa'))->toMatchArray(['lang' => 'en', 'wanted' => 'de', 'sentences' => 1])
        ->and(TaiPhuDe::maNgonNgu('DE'))->toBe('de')->and(TaiPhuDe::maNgonNgu('x1'))->toBe('de')->and(TaiPhuDe::maNgonNgu(null))->toBe('de');
});

it('không có nguồn: 503 phu_de_tat, bat() sai', function () {
    config(['nghe.phu_de.bo' => null, 'nghe.phu_de.khoa' => '']);

    expect(TaiPhuDe::bat())->toBeFalse()->and(maPhuDe($this->u, 'aaaaaaaaaaa'))->toBe('phu_de_tat');
});
