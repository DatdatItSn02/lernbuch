<?php

use App\Models\User;
use Database\Seeders\NoiDungThuSeeder;
use Illuminate\Support\Facades\DB;

// G5 tuần 1, mục tự kiểm 6: phiên học và gói tải của bộ thẻ (slug giả bo-<id>).

beforeEach(function () {
    $this->seed();
    $this->m = (new NoiDungThuSeeder)->tao();
    $this->travelTo(lucHoc('2026-11-27 09:00:00'));
});

it('phiên của bộ: ôn và từ mới chỉ trong bộ, từ mới theo thứ tự thêm; chủ đề đang học không đổi; topic là bộ; con-lai đúng', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this, 'Bộ học');
    $thuTu = [$this->m->the['zählen'], $this->m->the['das Mehl'], $this->m->the['das Brot']];
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => $thuTu])->assertOk();
    $rieng = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'die Brezel', 'meaning' => 'bánh xoắn'])->assertCreated()->json('data.id');
    // Một thẻ của bộ đã học, đến hạn; một thẻ ngoài bộ đến hạn (không được vào phiên của bộ)
    DB::table('card_progress')->insert([
        ['user_id' => $u->id, 'card_id' => $this->m->the['das Brot'], 'box' => 1, 'reps' => 1, 'lapses' => 0, 'due_at' => lucHoc('2026-11-27 00:00:00')->getTimestamp()],
        ['user_id' => $u->id, 'card_id' => $this->m->the['zahlen'], 'box' => 1, 'reps' => 1, 'lapses' => 0, 'due_at' => lucHoc('2026-11-27 00:00:00')->getTimestamp()],
    ]);

    $r = $this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-'.$bo])->assertCreated();
    $the = $r->json('data.cards');
    expect($r->json('data.topic'))->toBe(['slug' => 'bo-'.$bo, 'name' => 'Bộ học'])
        ->and($r->json('data.new_topic'))->toBeNull()
        ->and($r->json('data.counts'))->toBe(['review' => 1, 'new' => 3])
        ->and(collect($the)->where('box', 0)->pluck('id')->all())->toBe([$this->m->the['zählen'], $this->m->the['das Mehl'], $rieng])
        ->and(collect($the)->pluck('id')->all())->not->toContain($this->m->the['zahlen'])
        ->and(collect($the)->firstWhere('id', $rieng))->toMatchArray(['own' => true, 'topic' => null])
        ->and(DB::table('study_sessions')->find($r->json('data.id'))->topic_id)->toBeNull()
        ->and(DB::table('user_courses')->where('user_id', $u->id)->value('current_topic_id'))->toBeNull();

    $this->getJson('/api/v1/hoc/con-lai?chu_de=bo-'.$bo)->assertOk()->assertJsonPath('data', ['review' => 1, 'new' => 3]);
    $this->getJson('/api/v1/hoc/con-lai?chu_de=bo-'.$bo.'&on=1')->assertJsonPath('data.new', 0);
});

it('thẻ tạm ngưng không vào; Quiz có đáp án nhiễu cho thẻ tự viết; Đặt câu chỉ lấy thẻ có câu ví dụ', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this);
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => [$this->m->the['das Brot'], $this->m->the['das Mehl'], $this->m->the['backen']]])->assertOk();
    $rieng = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'die Brezel', 'meaning' => 'bánh xoắn'])->json('data.id');
    $this->putJson('/api/v1/the/'.$this->m->the['backen'].'/tam-ngung', ['suspended' => true])->assertOk();

    $quiz = collect($this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-'.$bo, 'mode' => 'quiz'])->assertCreated()->json('data.cards'))->keyBy('id');
    expect($quiz->keys()->all())->not->toContain($this->m->the['backen'])
        ->and(count($quiz[$rieng]['options']))->toBeGreaterThanOrEqual(3);

    $cau = $this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-'.$bo, 'mode' => 'sentence'])->assertCreated()->json('data.cards');
    expect(array_column($cau, 'id'))->toBe([$this->m->the['das Brot']]);
});

it('bộ của người khác, bo-0, bo-999999, bo-012 → 404 hoặc 422; gói tải đủ thẻ theo thứ tự, collection deck', function () {
    $this->actingAs(User::factory()->create());
    $bo = taoBo($this);
    $this->postJson("/api/v1/bo-cua-toi/{$bo}/the", ['card_ids' => [$this->m->the['das Mehl'], $this->m->the['das Brot']]])->assertOk();

    $goi = $this->getJson('/api/v1/hoc/tai/bo-'.$bo)->assertOk();
    expect($goi->json('data.topic'))->toMatchArray(['slug' => 'bo-'.$bo, 'collection' => 'deck'])
        ->and(array_column($goi->json('data.cards'), 'id'))->toBe([$this->m->the['das Mehl'], $this->m->the['das Brot']]);

    $this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-999999'])->assertNotFound();
    // bo-0, bo-012 không khớp mẫu của bộ: tìm như chủ đề, không có thì 404
    $this->postJson('/api/v1/hoc/phien', ['topic' => 'bo-0'])->assertNotFound();
    $this->getJson('/api/v1/hoc/tai/bo-012')->assertNotFound();

    $this->actingAs(User::factory()->create());
    $this->getJson('/api/v1/hoc/tai/bo-'.$bo)->assertNotFound();
    $this->getJson('/api/v1/hoc/con-lai?chu_de=bo-'.$bo)->assertNotFound();
});

it('phiên chung: thẻ tự viết đến hạn vào lượt ôn, nhưng từ mới không lấy từ bộ', function () {
    $this->actingAs($u = User::factory()->create());
    $bo = taoBo($this);
    $hoc = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'die Brezel', 'meaning' => 'bánh xoắn'])->json('data.id');
    $moi = (int) $this->postJson("/api/v1/bo-cua-toi/{$bo}/the-rieng", ['front' => 'die Semmel', 'meaning' => 'bánh mì nhỏ'])->json('data.id');
    DB::table('card_progress')->insert(['user_id' => $u->id, 'card_id' => $hoc, 'box' => 1, 'reps' => 1, 'lapses' => 0, 'due_at' => lucHoc('2026-11-27 00:00:00')->getTimestamp()]);

    $ids = array_column($this->postJson('/api/v1/hoc/phien')->assertCreated()->json('data.cards'), 'id');
    expect($ids)->toContain($hoc)->and($ids)->not->toContain($moi);
});
