<?php

use App\Models\DailyPhotoWord;
use App\Models\User;
use App\Support\AnhNgay\AnhNgay;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// Giao diện L, đợt 3: GET /api/v1/anh-hom-nay (ảnh chung của ngày theo múi giờ người học, từ kèm thẻ trùng chữ).

beforeEach(function () {
    $this->seed();
    (new NoiDungThuSeeder)->tao();
});

it('chưa đăng nhập: 401; kho rỗng: data null', function () {
    $this->getJson('/api/v1/anh-hom-nay')->assertUnauthorized();
    $this->actingAs(User::factory()->create())->getJson('/api/v1/anh-hom-nay')->assertOk()->assertExactJson(['data' => null]);
});

it('có ảnh: đủ khoá, mỗi từ có card (thẻ trùng chữ) hoặc null', function () {
    $anh = taoAnhNgay([], 0);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 0, 'front' => 'das Brötchen', 'meaning_vi' => 'bánh mì tròn nhỏ', 'meaning_en' => 'bread roll']);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 1, 'front' => 'der Zauberwald', 'meaning_vi' => 'khu rừng phép']);
    $user = User::factory()->create(['timezone' => 'Asia/Ho_Chi_Minh']);

    $data = $this->actingAs($user)->getJson('/api/v1/anh-hom-nay')->assertOk()->json('data');

    expect(array_keys($data))->toBe(['day', 'title', 'place', 'alt', 'src', 'width', 'height', 'focus', 'words'])
        ->and($data['day'])->toBe(AnhNgay::ngayCua(time(), 'Asia/Ho_Chi_Minh'))
        ->and($data['words'][0]['card']['id'])->toBe(theMau('das Brötchen'))
        ->and($data['words'][0]['meaning'])->toBe('bánh mì tròn nhỏ')
        ->and($data['words'][1]['card'])->toBeNull();
});

it('từ có nhãn đứng cạnh vật thì trả label (mép nhãn gần vật), tâm vật giữ nguyên; không có (hay chỉ có một số) thì label null', function () {
    $anh = taoAnhNgay([], 0);
    $tu = fn (int $thu, array $doi) => DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => $thu, 'front' => "das Wort{$thu}", 'meaning_vi' => 'từ', 'x' => 50, 'y' => 40, ...$doi]);
    $tu(0, ['label_x' => 62, 'label_y' => 41]);
    $tu(1, []);
    $tu(2, ['label_x' => 62]);

    $ds = $this->actingAs(User::factory()->create())->getJson('/api/v1/anh-hom-nay')->assertOk()->json('data.words');
    expect(array_column($ds, 'label'))->toBe([['x' => 62, 'y' => 41], null, null])
        ->and([$ds[0]['x'], $ds[0]['y']])->toBe([50, 40]);
});

it('hai múi giờ cách nhau 25 giờ nhận hai ngày khác nhau (một hoặc hai ngày)', function () {
    taoAnhNgay();
    $dau = User::factory()->create(['timezone' => 'Pacific/Kiritimati']);
    $cuoi = User::factory()->create(['timezone' => 'Pacific/Pago_Pago']);

    $a = $this->actingAs($dau)->getJson('/api/v1/anh-hom-nay')->json('data.day');
    $b = $this->actingAs($cuoi)->getJson('/api/v1/anh-hom-nay')->json('data.day');
    expect($a)->toBeGreaterThan($b)->and(in_array($a, [AnhNgay::congNgay($b, 1), AnhNgay::congNgay($b, 2)], true))->toBeTrue();
});

it('thẻ nháp trùng chữ không được nối; giao diện tiếng Anh nhận nghĩa tiếng Anh', function () {
    $anh = taoAnhNgay([], 0);
    DailyPhotoWord::query()->create(['photo_id' => $anh->id, 'sort' => 0, 'front' => 'das Brötchen', 'meaning_vi' => 'bánh mì tròn nhỏ', 'meaning_en' => 'bread roll']);
    DB::table('cards')->where('front', 'das Brötchen')->update(['status' => 'draft']);
    $data = $this->actingAs(User::factory()->create(['ui_locale' => 'en']))->getJson('/api/v1/anh-hom-nay')->json('data');
    expect($data['words'][0]['card'])->toBeNull()
        ->and($data['words'][0]['meaning'])->toBe('bread roll');
});
