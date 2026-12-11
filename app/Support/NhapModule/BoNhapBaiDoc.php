<?php

namespace App\Support\NhapModule;

use App\Models\ReadingQuestion;
use App\Models\ReadingText;
use App\Models\User;
use App\Support\Doc\BaiDoc;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;

/** Nhập bài đọc kèm câu hỏi bốn loại (việc từ, nghe, đọc D3). Khoá trùng: tiêu đề. */
final class BoNhapBaiDoc implements BoNhap
{
    public function ma(): string
    {
        return 'reading';
    }

    public function ten(): string
    {
        return 'Bài đọc';
    }

    public function toiDa(): int
    {
        return 50;
    }

    public function khuon(): array
    {
        $chu = fn (int $min, int $max, string $moTa) => ['type' => 'string', 'minLength' => $min, 'maxLength' => $max, 'description' => $moTa];

        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['kind', 'title', 'body'],
            'properties' => [
                'kind' => ['enum' => array_keys(BaiDoc::KIEU), 'description' => '"story" (truyện tự viết) hoặc "news" (tin viết lại, nên có source_url).'],
                'title' => $chu(1, BaiDoc::TEN_TOI_DA, 'Tiêu đề tiếng Đức. Không trùng bài đã có (trùng thì bỏ qua).'),
                'intro' => $chu(1, BaiDoc::DAN_TOI_DA, 'Dòng dẫn một câu, tiếng Đức (không bắt buộc).'),
                'body' => $chu(BaiDoc::THAN_TOI_THIEU, BaiDoc::THAN_TOI_DA, 'Nội dung tiếng Đức, chữ thường không HTML; mỗi đoạn cách nhau một dòng trống ("\n\n").'),
                'level' => NhapModule::khuonCap(),
                'tier' => NhapModule::khuonGoi(),
                'source_url' => ['type' => 'string', 'maxLength' => 500, 'pattern' => '^https://', 'description' => 'Link bài gốc (https://), cần cho tin viết lại.'],
                'questions' => [
                    'type' => 'array', 'maxItems' => BaiDoc::CAU_HOI_TOI_DA, 'description' => 'Câu hỏi cuối bài, tối đa '.BaiDoc::CAU_HOI_TOI_DA.'.',
                    'items' => [
                        'type' => 'object', 'additionalProperties' => false, 'required' => ['type', 'kind', 'question'],
                        'properties' => [
                            'type' => ['enum' => array_keys(ReadingQuestion::LOAI), 'description' => 'Loại: choice (chọn đáp án), tfn (đúng/sai/không có trong bài), order (sắp xếp câu), gap (điền từ).'],
                            'kind' => ['enum' => array_keys(ReadingQuestion::DANG), 'description' => '"main" (ý chính) hoặc "detail" (chi tiết).'],
                            'question' => $chu(1, 300, 'choice: câu hỏi; tfn: câu khẳng định; order: lời dẫn; gap: câu có đúng một chỗ trống ___.'),
                            'answer' => $chu(1, 200, 'choice: đáp án đúng; tfn: richtig, falsch hoặc nicht; gap: từ đúng; order: bỏ trống.'),
                            'distractors' => ['type' => 'array', 'maxItems' => 3, 'items' => $chu(1, 200, 'Lựa chọn sai.'), 'description' => 'Chỉ choice: 1 đến 3 lựa chọn sai.'],
                            'items' => ['type' => 'array', 'maxItems' => ReadingQuestion::ORDER_NHIEU, 'items' => $chu(1, 200, 'Một câu hoặc một đáp án.'),
                                'description' => 'order: 3 đến 6 câu theo ĐÚNG thứ tự (app tự xáo); gap: 0 đến 3 đáp án khác cũng nhận.'],
                            'evidence' => $chu(1, 300, 'Câu trong bài chứng minh đáp án (không bắt buộc, nên có).'),
                        ],
                    ],
                ],
            ],
        ];
    }

    public function luat(): array
    {
        return [
            'Toàn bộ bài và câu hỏi viết bằng tiếng Đức, đúng cấp độ; tự viết mới, không chép nguyên văn sách hay báo.',
            'Thân bài ít nhất '.BaiDoc::THAN_TOI_THIEU.' ký tự. Đoạn cách nhau bằng một dòng trống.',
            'Câu choice: answer và 1 đến 3 distractors, không trùng nhau, không trùng đáp án.',
            'Câu tfn: answer là richtig (đúng), falsch (sai) hoặc nicht (bài không nói tới). Không cần distractors.',
            'Câu order: items là 3 đến 6 câu ngắn theo đúng thứ tự diễn ra trong bài, không trùng nhau. Không cần answer.',
            'Câu gap: question có đúng một chỗ trống viết bằng ba gạch dưới ___; answer là từ đúng; items là đáp án khác cũng nhận (nếu có).',
            'Nên có đủ các loại câu hỏi; mỗi bài 3 đến 8 câu là vừa.',
            'Bài và câu hỏi vào ở trạng thái nháp; nhân viên duyệt rồi mới xuất bản.',
        ];
    }

    public function viDu(): array
    {
        return [
            [
                'kind' => 'story', 'title' => 'Ein Tag am See', 'level' => 'A1', 'tier' => 'free',
                'intro' => 'Familie Weber fährt an den See.',
                'body' => "Am Samstag fährt Familie Weber an den See. Das Wetter ist schön und warm.\n\n"
                    ."Zuerst schwimmen die Kinder. Dann essen alle zusammen Brot mit Käse. Der Vater liest eine Zeitung.\n\n"
                    .'Am Abend fahren sie mit dem Auto nach Hause. Alle sind müde, aber glücklich.',
                'questions' => [
                    ['type' => 'choice', 'kind' => 'main', 'question' => 'Wohin fährt Familie Weber?', 'answer' => 'an den See', 'distractors' => ['in die Stadt', 'in die Berge'],
                        'evidence' => 'Am Samstag fährt Familie Weber an den See.'],
                    ['type' => 'tfn', 'kind' => 'detail', 'question' => 'Das Wetter ist kalt.', 'answer' => 'falsch', 'evidence' => 'Das Wetter ist schön und warm.'],
                    ['type' => 'tfn', 'kind' => 'detail', 'question' => 'Die Mutter liest ein Buch.', 'answer' => 'nicht'],
                    ['type' => 'order', 'kind' => 'main', 'question' => 'Bringen Sie die Sätze in die richtige Reihenfolge.',
                        'items' => ['Die Kinder schwimmen.', 'Alle essen Brot mit Käse.', 'Sie fahren nach Hause.']],
                    ['type' => 'gap', 'kind' => 'detail', 'question' => 'Sie fahren mit dem ___ nach Hause.', 'answer' => 'Auto', 'items' => ['Wagen'],
                        'evidence' => 'Am Abend fahren sie mit dem Auto nach Hause.'],
                ],
            ],
            [
                'kind' => 'news', 'title' => 'Neue Bibliothek in der Stadt', 'level' => 'A2', 'source_url' => 'https://example.org/nachrichten/bibliothek',
                'body' => "In der Stadt gibt es seit Montag eine neue Bibliothek. Sie ist groß und hell und hat viele Bücher für Kinder und Erwachsene.\n\n"
                    .'Die Bibliothek ist von Dienstag bis Samstag geöffnet. Der Eintritt ist frei. Viele Menschen sind schon am ersten Tag gekommen.',
                'questions' => [
                    ['type' => 'choice', 'kind' => 'detail', 'question' => 'Wann ist die Bibliothek geschlossen?', 'answer' => 'am Sonntag und Montag',
                        'distractors' => ['am Samstag', 'jeden Tag']],
                ],
            ],
        ];
    }

    public function kiem(array $muc): array
    {
        $loi = [];

        if (mb_strlen(BaiDoc::chuanThan((string) $muc['body'])) < BaiDoc::THAN_TOI_THIEU) {
            $loi[] = ['duong' => 'body', 'chu' => 'Thân bài cần ít nhất '.BaiDoc::THAN_TOI_THIEU.' ký tự sau khi bỏ khoảng trắng thừa.'];
        }

        foreach ($muc['questions'] ?? [] as $j => $q) {
            foreach (ReadingQuestion::loiDang($q) as $o => $chu) {
                $loi[] = ['duong' => "questions/{$j}/{$o}", 'chu' => $chu];
            }
        }

        return $loi;
    }

    public function khoa(array $muc): string
    {
        return mb_strtolower(trim((string) $muc['title']));
    }

    public function daCo(array $muc): bool
    {
        return DB::table('reading_texts')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->where('title', trim((string) $muc['title']))->exists();
    }

    public function ghi(array $muc, User $nguoi, ?int $nguon): void
    {
        $bai = ReadingText::query()->create([
            'title' => trim((string) $muc['title']), 'kind' => $muc['kind'], 'intro' => $muc['intro'] ?? null, 'body' => $muc['body'],
            'level' => NhapModule::cap($muc['level'] ?? null), 'access_tier' => NhapModule::goi($muc['tier'] ?? null),
            'source_id' => $nguon, 'source_url' => $muc['source_url'] ?? null, 'status' => 'draft', 'sort' => 0,
        ]);

        foreach ($muc['questions'] ?? [] as $j => $q) {
            ReadingQuestion::query()->create([
                'text_id' => $bai->id, 'sort' => $j + 1, 'kind' => $q['kind'], 'type' => $q['type'], 'question' => $q['question'],
                'answer' => (string) ($q['answer'] ?? ''), 'distractors' => $q['distractors'] ?? [], 'items' => $q['items'] ?? null,
                'evidence' => $q['evidence'] ?? null, 'origin' => 'manual', 'status' => 'draft',
            ]);
        }
    }
}
