<?php

namespace App\Support\Ai\BoNoi;

use Closure;
use Illuminate\Support\Str;
use Throwable;

/**
 * AI giả cho test tự động và máy dev: trả lời theo kịch bản xếp hàng, hết hàng thì trả mẫu đúng khuôn của loại.
 * Đăng ký là singleton trong container (mỗi test, mỗi request có một bản mới): lấy bằng app(BoNoiGia::class).
 * Không bao giờ chạy ở production.
 */
final class BoNoiGia implements BoNoiAi
{
    /** @var list<string|TraLoiAi|Throwable|Closure> */
    private array $hang = [];

    /** @var list<YeuCauAi> mọi yêu cầu đã nhận, theo thứ tự */
    public array $daNhan = [];

    /**
     * Xếp thêm các lần trả lời: chuỗi (chữ AI trả), TraLoiAi, Throwable (ném ra), hoặc Closure(YeuCauAi) trả một trong ba thứ đó.
     *
     * @param  list<string|TraLoiAi|Throwable|Closure>  $kichBan
     */
    public function kich(array $kichBan): self
    {
        array_push($this->hang, ...$kichBan);

        return $this;
    }

    public function datLai(): void
    {
        $this->hang = [];
        $this->daNhan = [];
    }

    public function goi(YeuCauAi $yc): TraLoiAi
    {
        if (app()->isProduction()) {
            throw new LoiBoNoi(LoiBoNoi::CAU_HINH, 'AI giả không chạy ở production');
        }

        $this->daNhan[] = $yc;
        $buoc = array_shift($this->hang);

        if ($buoc instanceof Closure) {
            $buoc = $buoc($yc);
        }

        if ($buoc instanceof Throwable) {
            throw $buoc;
        }

        if ($buoc instanceof TraLoiAi) {
            return $buoc;
        }

        return new TraLoiAi(is_string($buoc) ? $buoc : self::mau($yc), 1500, 500);
    }

    /** Câu trả lời mẫu đúng khuôn của loại, có chứa chữ đầu vào (từ, câu, chủ đề) để test nhận ra. */
    public static function mau(YeuCauAi $yc): string
    {
        $tu = $yc->thamSo['word'] ?? 'Wort';
        $chu = $yc->thamSo['text'] ?? 'Hallo';
        $vd = [['de' => "Ich lerne das Wort {$tu}.", 'vi' => "Tôi học từ {$tu}."]];
        $kq = match ($yc->loai) {
            'word' => [
                'meaning' => "Nghĩa của {$tu} (AI giả).",
                'usage' => "Cách dùng {$tu} trong câu hằng ngày.",
                'examples' => $vd,
                'common_mistakes' => ["Người Việt hay quên mạo từ khi dùng {$tu}."],
            ],
            'translate' => [
                'translation' => "Bản dịch (AI giả): {$chu}",
                'literal' => "Dịch sát chữ: {$chu}",
                'words' => [['de' => 'Hallo', 'vi' => 'xin chào', 'note' => '']],
                'grammar' => 'Động từ đứng ở vị trí thứ hai.',
                'natural' => '',
            ],
            'lookup' => [
                'lemma' => $chu,
                'pos' => 'Nomen',
                'gender' => 'n',
                'plural' => '',
                'forms' => [['label' => 'Genitiv', 'form' => "des {$chu}s"]],
                'meanings_vi' => ["Nghĩa của {$chu} (AI giả)"],
                'examples' => [['de' => "Das ist {$chu}.", 'vi' => "Đây là {$chu}."]],
                'collocations' => [],
                'level' => 'B1',
            ],
            'lesson' => [
                'title' => 'Bài học AI giả: '.($yc->thamSo['topic'] ?? 'Chủ đề'),
                'level' => $yc->thamSo['level'] ?? 'A1',
                'text' => [['de' => 'Ich trinke Kaffee.', 'vi' => 'Tôi uống cà phê.'], ['de' => 'Das Brot ist frisch.', 'vi' => 'Bánh mì còn mới.']],
                'new_words' => [['de' => 'der Kaffee', 'vi' => 'cà phê'], ['de' => 'das Brot', 'vi' => 'bánh mì']],
                'questions' => [['q' => 'Tôi uống gì?', 'choices' => ['Tee', 'Kaffee', 'Wasser'], 'answer' => 1]],
                'exercise' => [['de' => 'Ich ____ Kaffee.', 'answer' => 'trinke']],
            ],
            'chat' => [
                'reply_de' => 'Sehr gut! Und was möchten Sie trinken?',
                'reply_vi' => 'Rất tốt! Bạn muốn uống gì? (AI giả)',
                'corrections' => [['wrong' => 'Ich heißen', 'right' => 'Ich heiße', 'why' => 'Ngôi ich chia heiße.']],
                'next_hint' => 'Ich möchte einen Kaffee, bitte.',
            ],
            'grammar' => [
                'corrected' => "Bản đã sửa (AI giả): {$chu}",
                'errors' => [['wrong' => 'gegangt', 'right' => 'gegangen', 'why' => 'gehen là động từ bất quy tắc.']],
                'natural' => '',
                'level' => 'A2',
            ],
            // Câu ví dụ lấy từ lời thoại bài mẫu "Im Café" (NoiDungThuSeeder::baiNgheMau)
            'extract' => ['items' => [
                ['de' => 'Kaffee', 'type' => 'word', 'article' => 'der', 'forms' => 'die Kaffees', 'vi' => 'cà phê',
                    'example_de' => 'Ich hätte gern einen Kaffee.', 'example_vi' => 'Tôi muốn một ly cà phê.'],
                ['de' => 'Guten Morgen', 'type' => 'phrase', 'article' => '', 'forms' => '', 'vi' => 'chào buổi sáng',
                    'example_de' => 'Guten Morgen.', 'example_vi' => 'Chào buổi sáng.'],
                ['de' => 'ich hätte gern …', 'type' => 'pattern', 'article' => '', 'forms' => '', 'vi' => 'tôi muốn … (lịch sự)',
                    'example_de' => 'Ich hätte gern einen Kaffee.', 'example_vi' => 'Tôi muốn một ly cà phê.'],
            ]],
            'sentence' => [
                'verdict' => 'gan_dung',
                'word_ok' => true,
                'corrected' => "Câu đã sửa (AI giả): {$chu}",
                'errors' => [['wrong' => 'ein Termin', 'right' => 'einen Termin', 'why' => 'Akkusativ giống đực.']],
                'explain' => "Câu có dùng {$tu}, còn một lỗi nhỏ.",
                'use' => '',
                'tip' => '',
            ],
            'answer' => ['ok' => true, 'why' => "Câu \"{$chu}\" cũng đúng (AI giả).", 'better' => ''],
            'doc' => [
                'summary' => 'Tóm tắt đoạn ngữ pháp (AI giả).',
                'points' => ['Động từ chia đứng ở vị trí thứ hai.'],
                'examples' => [['de' => 'Heute lerne ich Deutsch.', 'vi' => 'Hôm nay tôi học tiếng Đức.']],
            ],
            'ask' => ['answer' => 'Câu trả lời mẫu của AI giả.', 'examples' => $vd],
            // Dịch máy (app:dich-may): mỗi mục "EN: " + chuỗi đã bỏ dấu tiếng Việt; chữ Đức, ký hiệu, xuống dòng giữ nguyên
            'mt' => ['items' => array_map(fn (array $m) => ['i' => $m['i'] ?? 0, 'en' => 'EN: '.self::boDauViet((string) ($m['text'] ?? ''))],
                array_values(array_filter((array) json_decode($yc->thamSo['items'] ?? '[]', true), 'is_array')))],
            // Chép lời thoại video (app:do-loi-thoai): đúng ba câu của LOI_THOAI_MAU trong test
            'transcribe' => ['segments' => [['t' => '00:00', 'text' => 'Guten Morgen.'], ['t' => '00:03', 'text' => 'Ich hätte gern einen Kaffee.'], ['t' => '00:07', 'text' => 'Danke schön.']]],
            // Soạn câu hỏi bài đọc (G5 tuần 5): câu chứng minh của câu đầu là câu đầu tiên của bài
            'read_q' => ['questions' => [
                ['kind' => 'main', 'question' => 'Worum geht es im Text?', 'answer' => 'Um einen Einkauf.', 'distractors' => ['Um eine Reise.', 'Um ein Fest.'],
                    'evidence' => trim(explode('.', $chu)[0]).'.'],
                ['kind' => 'detail', 'question' => 'Wer kommt im Text vor?', 'answer' => 'Anna', 'distractors' => ['Peter', 'Maria'], 'evidence' => ''],
            ]],
            // Chấm bài viết (G5 tuần 6): bài có "deshalb" thì đủ điểm, không thì mỗi tiêu chí thiếu một điểm và một lỗi
            'write' => self::chamViet((string) ($yc->thamSo['criteria'] ?? ''), $chu),
            // Chấm bài nói (G5 tuần 7): lời chép có "weil" thì 9/9, không có lỗi; không thì 7/6 và một lỗi
            'speak' => self::chamNoi($chu),
            default => ['answer' => 'Câu trả lời mẫu của AI giả.'],
        };

        return (string) json_encode($kq, JSON_UNESCAPED_UNICODE);
    }

    /** @return array<string, mixed> */
    private static function chamNoi(string $chep): array
    {
        $du = mb_stripos($chep, 'weil') !== false;

        return [
            'vocab' => ['score' => $du ? 9 : 7, 'comment' => 'Nhận xét từ vựng (AI giả).'],
            'grammar' => ['score' => $du ? 9 : 6, 'comment' => 'Nhận xét ngữ pháp (AI giả).'],
            'content' => 'Đúng đề (AI giả).',
            'errors' => $du ? [] : [['wrong' => 'und ich komme', 'right' => 'und komme', 'why' => 'Lỗi mẫu của AI giả.']],
            'corrected' => $chep,
            'versions' => [
                'simple' => ['de' => 'Ich heiße Anna.', 'vi' => 'Tôi tên là Anna.'],
                'neutral' => ['de' => 'Ich heiße Anna und komme aus Vietnam.', 'vi' => 'Tôi tên là Anna và đến từ Việt Nam.'],
                'advanced' => ['de' => 'Mein Name ist Anna und ich stamme aus Vietnam.', 'vi' => 'Tên tôi là Anna, tôi là người Việt Nam.'],
            ],
            'tips' => ['Dùng weil để nêu lý do.'],
        ];
    }

    /** @return array<string, mixed> */
    private static function chamViet(string $tieuChi, string $bai): array
    {
        $du = mb_stripos($bai, 'deshalb') !== false;
        preg_match_all('/^([a-z][a-z0-9_]*) \| .*? \| tối đa (\d+)/mu', $tieuChi, $m, PREG_SET_ORDER);
        $m = $m === [] ? [['', 'task', '5']] : $m;

        return [
            'criteria' => array_map(fn (array $c) => ['code' => $c[1], 'score' => $du ? (int) $c[2] : max(0, (int) $c[2] - 1),
                'comment' => "Nhận xét (AI giả) cho {$c[1]}."], $m),
            'errors' => $du ? [] : [['wrong' => 'ich habe gegangen', 'right' => 'ich bin gegangen', 'why' => 'gehen đi với sein.']],
            'corrected' => $bai,
            'summary' => 'Nhận xét chung của AI giả.',
            'tips' => ['Thêm từ nối như deshalb.'],
        ];
    }

    /** Bỏ dấu của các chữ chỉ tiếng Việt dùng (giữ ä ö ü ß và mọi ký hiệu): bản dịch giả qua được bộ kiểm của DichMay. */
    private static function boDauViet(string $chu): string
    {
        return (string) preg_replace_callback('/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹãõĩũìòùàáèéìíòóùúý]/iu',
            fn (array $m) => Str::ascii($m[0]), $chu);
    }
}
