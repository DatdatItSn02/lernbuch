<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

// Đức–Anh đợt 1 (docs/viec-de-en-dot-1.md, A2): đáp án nhiễu của Quiz so theo nghĩa chính, không theo nghĩa tiếng Việt.

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->ids = DB::table('cards')->where('topic_id', $this->m->chuDe['t-so.v'])->whereNull('owner_user_id')->pluck('id')->all();
});

/** Phiên Quiz của chủ đề Số đếm, trả thẻ theo id. */
function quizSoDem(string $tieng): Collection
{
    test()->actingAs(User::factory()->create(['ui_locale' => $tieng]));

    return collect(test()->postJson('/api/v1/hoc/phien', ['mode' => 'quiz', 'topic' => 'so-dem-tu-vung'])->assertCreated()->json('data.cards'))->keyBy('id');
}

/** Nghĩa đem so của một mục: tiếng giao diện, rồi en, rồi vi. */
function nghiaSo(array $nghia, string $tieng): string
{
    return (string) ($nghia[$tieng] ?? $nghia['en'] ?? $nghia['vi'] ?? '');
}

it('chủ đề chỉ có nghĩa en: mỗi thẻ có đáp án nhiễu, nghĩa khác nhau và khác nghĩa đúng, ở giao diện vi và en', function (string $tieng) {
    DB::table('card_translations')->whereIn('card_id', $this->ids)->whereIn('lang', ['vi', 'zh'])->delete();
    $cards = quizSoDem($tieng);

    expect($cards)->not->toBeEmpty();
    foreach ($cards as $c) {
        $dung = nghiaSo($c['meanings'], $tieng);
        $nhieu = collect($c['options'])->map(fn (array $o) => nghiaSo((array) $o['meanings'], $tieng));
        expect($dung)->not->toBe('')
            ->and($nhieu->count())->toBeGreaterThanOrEqual(min(3, count($this->ids) - 1))
            ->and($nhieu->filter(fn (string $n) => $n === '')->all())->toBe([])
            ->and($nhieu->map(fn (string $n) => mb_strtolower($n))->contains(mb_strtolower($dung)))->toBeFalse();
    }
})->with(['vi', 'en']);

it('chủ đề lẫn thẻ có nghĩa vi và thẻ chỉ có nghĩa en: không đáp án nhiễu nào trùng nghĩa đúng, không có mục rỗng', function () {
    DB::table('card_translations')->whereIn('card_id', array_slice($this->ids, 0, intdiv(count($this->ids), 2)))->where('lang', 'vi')->delete();
    $cards = quizSoDem('vi');

    foreach ($cards as $c) {
        $dung = nghiaSo($c['meanings'], 'vi');
        $nhieu = collect($c['options'])->map(fn (array $o) => nghiaSo((array) $o['meanings'], 'vi'));
        expect($nhieu)->not->toBeEmpty()->and($nhieu->contains(''))->toBeFalse()->and($nhieu->contains($dung))->toBeFalse();
    }
});

it('thẻ khác cùng nghĩa (không phân biệt hoa thường) không thành đáp án nhiễu', function () {
    DB::table('card_translations')->whereIn('card_id', $this->ids)->whereIn('lang', ['vi', 'zh'])->delete();
    [$a, $b] = $this->ids;
    DB::table('card_translations')->where('card_id', $a)->update(['meaning' => 'Number']);
    DB::table('card_translations')->where('card_id', $b)->update(['meaning' => 'number']);
    $c = quizSoDem('en')->get($a);

    expect($c)->not->toBeNull()->and(collect($c['options'])->pluck('id')->all())->not->toContain($b);
});
