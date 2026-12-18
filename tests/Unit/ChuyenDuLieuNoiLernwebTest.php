<?php

use App\Support\NhapLernweb\ChuyenDuLieuNoi as C;

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 1.4, 3.1): chuyển câu, bảng tiêu chí, đề nói dài, bộ đề và khối; dữ liệu tự viết.

it('câu: dòng, mã nhóm; lỗi cấp lạ, thiếu nghĩa, quá dài, mã sai', function () {
    $r = ['id' => 'LW-REP-A1-001-01', 'level' => 'A1', 'topic_en' => 'Daily life', 'grammar_en_de' => 'Präsens', 'family_id' => 'LW-REP-A-001',
        'text_de' => 'Ich trinke Tee.', 'translation_en' => 'I drink tea.'];

    expect(C::cau($r, 4)['dong'])->toMatchArray(['code' => 'LW-REP-A1-001-01', 'level' => 1, 'group_key' => 'a1-daily-life', 'topic' => 'Daily life',
        'grammar' => 'Präsens', 'family' => 'LW-REP-A-001', 'text' => 'Ich trinke Tee.', 'meaning_en' => 'I drink tea.', 'sort' => 4, 'access_tier' => 2])
        ->and(C::nhom('B2', 'Work & Career'))->toBe('b2-work-career')
        ->and(C::cau([...$r, 'level' => 'D1'], 0)['loi'])->toHaveCount(1)
        ->and(C::cau([...$r, 'translation_en' => ' '], 0)['loi'][0])->toContain('thiếu')
        ->and(C::cau([...$r, 'text_de' => str_repeat('a', 301)], 0)['loi'][0])->toContain('300')
        ->and(C::cau([...$r, 'id' => 'x y'], 0)['dong'])->toBeNull();
});

it('bảng tiêu chí nói: skill speak, tiêu chí không có mức; tổng lệch max_score là lỗi', function () {
    $r = ['id' => 'LW-LONG-TEXT-A1', 'max_score' => 100, 'scale' => 'Practice scale', 'level_expectation_en' => 'Basic.', 'unassessed' => ['pronunciation'],
        'criteria' => [['id' => 'task', 'max' => 60, 'label_en' => 'Task', 'description' => 'D1'], ['id' => 'grammar', 'max' => 40, 'label_en' => 'Grammar', 'description' => 'D2']]];
    $d = C::bang($r)['dong'];

    expect($d)->toMatchArray(['code' => 'LW-LONG-TEXT-A1', 'skill' => 'speak', 'certificate' => 'Practice scale', 'max_points' => 100, 'multiplier' => 1])
        ->and(json_decode($d['criteria'], true)[0])->toBe(['code' => 'task', 'name' => 'Task', 'max' => 60, 'desc' => 'D1'])
        ->and(json_decode($d['rules'], true))->toBe(['level_expectation' => 'Basic.', 'unassessed' => ['pronunciation']])
        ->and(C::bang([...$r, 'max_score' => 90])['loi'][0])->toContain('khác max_score')
        ->and(C::bang([...$r, 'criteria' => []])['loi'])->toHaveCount(1);
});

it('đề nói dài: dòng; lỗi thiếu bảng, thiếu bài mẫu, thời lượng sai', function () {
    $t = ['id' => 'LW-SP-GOE-A1-01-LONG-01', 'parent_exam_id' => 'LW-SP-GOE-A1-01', 'level' => 'A1', 'title_de' => 'Mein Tag',
        'instructions_de' => 'Sprechen Sie.', 'cue_cards_de' => ['Morgen', ' ', 'Abend'], 'target_seconds' => [20, 45], 'min_transcript_words' => 12,
        'rubric_id' => 'LW-LONG-TEXT-A1'];
    $bang = ['LW-LONG-TEXT-A1' => true];

    expect(C::deDai($t, 'Ich stehe auf.', $bang, 3)['dong'])->toMatchArray(['code' => 'sprechen-lw-sp-goe-a1-01-long-01', 'kind' => 'long',
        'points' => '["Morgen","Abend"]', 'min_seconds' => 20, 'long_seconds' => 45, 'min_words' => 12, 'sample' => 'Ich stehe auf.', 'level' => 1,
        'sort' => 1003, 'rubric_code' => 'LW-LONG-TEXT-A1', 'set_code' => 'lw-sp-goe-a1-01', 'max_seconds' => 30])
        ->and(C::deDai($t, 'x', [], 0)['loi'][0])->toContain('không thấy bảng')
        ->and(C::deDai($t, null, $bang, 0)['loi'][0])->toContain('bài mẫu')
        ->and(C::deDai([...$t, 'target_seconds' => [45, 20]], 'x', $bang, 0)['loi'][0])->toContain('thời lượng');
});

it('khối đề: đủ trường, đúng thứ tự, nhóm lồng; khối mẫu: hội thoại, hỏi đáp, feedback object, ghi chú chỉ ở cấp phần', function () {
    $de = ['scenario_de' => 'Party', 'themes_de' => ['Essen'], 'cue_cards_de' => ['Brot'], 'additional_theme_cards' => ['Obst'],
        'partner_cards_de' => ['Fisch'], 'role_cards_de' => ['A', 'B'], 'position_cards_de' => ['pro' => 'Ja', 'contra' => 'Nein'],
        'follow_up' => [['question_de' => 'Warum?', 'note' => 'x']], 'options' => [['title_de' => 'Thema 1', 'cue_cards_de' => ['P1']]],
        'partner_option' => ['title_de' => 'Thema 2', 'follow_up' => [['question_de' => 'Wie?']]]];
    [$b, $loi] = C::khoiDe($de);

    expect($loi)->toBe([])
        ->and(array_map(fn ($x) => $x['l'], $b))->toBe(['scenario', 'themes', 'cards', 'extra', 'partner_cards', 'roles', 'positions', 'follow_up', 'option', 'partner_option'])
        ->and($b[6]['i'])->toBe(['Pro: Ja', 'Contra: Nein'])->and($b[7]['i'])->toBe(['Warum?'])
        ->and($b[8])->toBe(['k' => 'group', 'l' => 'option', 'title' => 'Thema 1', 'b' => [['k' => 'list', 'l' => 'cards', 'i' => ['P1']]]])
        ->and($b[9]['b'][0])->toBe(['k' => 'list', 'l' => 'follow_up', 'i' => ['Wie?']])
        ->and(C::dem($b))->toBe(['khoi' => 12, 'muc' => 11, 'luot' => 0, 'cap' => 0]);

    $mau = ['model_answer_de' => 'Antwort', 'model_dialogue' => [['speaker' => 'A', 'text_de' => 'Hallo'], ['speaker' => 'B', 'text_de' => 'Hi']],
        'model_dialogues' => [['card_de' => 'Brot', 'turns' => [['speaker' => 'A', 'text_de' => 'Brot?']]]],
        'additional_theme_dialogues' => [['card_de' => 'Obst', 'turns' => [['speaker' => 'Prüfer/in', 'text_de' => 'Obst?']]]],
        'partner_model_dialogues' => [['card_de' => 'Fisch', 'turns' => [['speaker' => 'B', 'text_de' => 'Fisch?']]]],
        'follow_up' => [['question_de' => 'Warum?', 'model_answer_de' => 'Darum.']], 'partner_feedback' => ['question_de' => 'Und?', 'model_answer_de' => 'Gut.'],
        'options' => [['title_de' => 'Thema 1', 'model_answer_de' => 'Rede', 'assessment_note_de' => 'bỏ']], 'model_length_note' => 'Kurz.',
        'assessment_note_de' => 'Hinweis'];
    [$m] = C::khoiMau($mau, true);

    expect(array_map(fn ($x) => $x['k'].':'.$x['l'], $m))->toBe(['text:answer', 'dialogue:dialogue', 'dialogue:dialogue', 'dialogue:extra', 'dialogue:partner_cards',
        'qa:follow_up', 'qa:feedback', 'group:option', 'text:length_note', 'text:note'])
        ->and($m[1]['turns'])->toBe([['s' => 'A', 't' => 'Hallo'], ['s' => 'B', 't' => 'Hi']])->and($m[2]['title'])->toBe('Brot')
        ->and($m[6]['i'])->toBe([['q' => 'Und?', 'a' => 'Gut.']])
        ->and($m[7]['b'])->toBe([['k' => 'text', 'l' => 'answer', 't' => 'Rede']])
        ->and(C::dem($m))->toBe(['khoi' => 11, 'muc' => 0, 'luot' => 5, 'cap' => 2])
        ->and(C::khoiMau(['model_dialogue' => [['speaker' => 'A']]], true)[1])->toHaveCount(1);
});

it('bộ đề: dòng, phần, meta; lỗi kiểu lạ, lệch bài mẫu, thiếu bài mẫu, phần không có khối đề', function () {
    $p = ['part' => 1, 'type' => 'presentation', 'title_de' => 'Präsentation', 'instructions_de' => 'Sprechen.', 'target_minutes' => 4, 'cue_cards_de' => ['A']];
    $e = ['id' => 'LW-SP-GOE-B1-01', 'level' => 'B1', 'title_de' => 'Freizeit', 'certificate' => 'Goethe-Zertifikat B1', 'format_version' => 'adult',
        'time' => ['preparation_minutes' => 15, 'exam_minutes' => 15, 'mode' => 'pair'], 'parts' => [$p]];
    $m = ['id' => 'LW-SP-GOE-B1-01', 'parts' => [[...$p, 'model_answer_de' => 'Rede']]];
    $k = C::boDe($e, $m, 2);

    expect($k['loi'])->toBe([])->and($k['dong'])->toMatchArray(['code' => 'lw-sp-goe-b1-01', 'level' => 3, 'sort' => 3002, 'certificate' => 'Goethe-Zertifikat B1'])
        ->and(json_decode($k['dong']['meta'], true))->toBe(['prep_minutes' => 15, 'exam_minutes' => 15, 'mode' => 'pair', 'format' => 'adult'])
        ->and($k['phan'][0])->toMatchArray(['part' => 1, 'type' => 'presentation', 'target_minutes' => 4, 'content' => '[{"k":"list","l":"cards","i":["A"]}]'])
        ->and(C::boDe([...$e, 'parts' => [[...$p, 'type' => 'singing']]], $m, 0)['loi'][0])->toContain('kiểu phần lạ')
        ->and(C::boDe($e, ['parts' => [[...$p, 'type' => 'discussion']]], 0)['loi'][0])->toContain('lệch')
        ->and(C::boDe($e, null, 0)['loi'][0])->toContain('bài mẫu')
        ->and(C::boDe([...$e, 'parts' => [['part' => 1, 'type' => 'presentation']]], ['parts' => [['part' => 1, 'type' => 'presentation']]], 0)['loi'][0])
        ->toContain('không có khối đề');
});
