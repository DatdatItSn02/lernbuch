<?php

namespace App\Support\NhapModule;

use App\Filament\Resources\BaiDocs\RelationManagers\CauHoiRelationManager;
use App\Models\ListeningClip;
use App\Models\ListeningQuestion;
use App\Models\User;
use App\Support\Doc\BaiDoc;
use App\Support\Nghe\BaiNghe;
use App\Support\Nghe\LoiThoai;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Nhập bài nghe của thư viện (việc từ, nghe, đọc D3): chỉ bài YouTube; bài dùng file âm thanh tạo tay ở trang quản trị.
 * Khoá trùng: tiêu đề của bài thư viện.
 */
final class BoNhapBaiNghe implements BoNhap
{
    public function ma(): string
    {
        return 'listening';
    }

    public function ten(): string
    {
        return 'Bài nghe';
    }

    public function toiDa(): int
    {
        return 50;
    }

    public function khuon(): array
    {
        $chu = fn (int $min, int $max, string $moTa) => ['type' => 'string', 'minLength' => $min, 'maxLength' => $max, 'description' => $moTa];

        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['title', 'video_id', 'transcript'],
            'properties' => [
                'title' => $chu(1, BaiNghe::TEN_TOI_DA, 'Tên bài. Không trùng bài thư viện đã có (trùng thì bỏ qua).'),
                'video_id' => ['type' => 'string', 'pattern' => '^[A-Za-z0-9_-]{11}$', 'description' => 'Mã video YouTube, 11 ký tự (phần sau "v=" trong link).'],
                'level' => NhapModule::khuonCap(),
                'tier' => NhapModule::khuonGoi(),
                'transcript' => $chu(1, LoiThoai::LOI_THOAI_TOI_DA, 'Lời thoại tiếng Đức, cùng dạng ô Lời thoại ở trang quản trị: chữ thường, hoặc có mốc "0:05 Câu…" mỗi dòng, hoặc dạng phụ đề "00:00:01,000 --> 00:00:03,500".'),
                'questions' => [
                    'type' => 'array', 'maxItems' => BaiDoc::CAU_HOI_TOI_DA, 'description' => 'Câu hỏi nghe hiểu, chỉ dạng chọn đáp án, tối đa '.BaiDoc::CAU_HOI_TOI_DA.'.',
                    'items' => [
                        'type' => 'object', 'additionalProperties' => false, 'required' => ['kind', 'question', 'answer', 'distractors'],
                        'properties' => [
                            'kind' => ['enum' => array_keys(ListeningQuestion::DANG), 'description' => '"main" (ý chính) hoặc "detail" (chi tiết).'],
                            'question' => $chu(1, 300, 'Câu hỏi tiếng Đức.'),
                            'answer' => $chu(1, 200, 'Đáp án đúng.'),
                            'distractors' => ['type' => 'array', 'minItems' => 1, 'maxItems' => 3, 'items' => $chu(1, 200, 'Lựa chọn sai.'), 'description' => '1 đến 3 lựa chọn sai.'],
                            'evidence' => $chu(1, 300, 'Câu trong lời thoại chứng minh đáp án (không bắt buộc).'),
                        ],
                    ],
                ],
            ],
        ];
    }

    public function luat(): array
    {
        return [
            'Chỉ nhập bài YouTube. Không đoán mã video: người dùng phải đưa link hoặc mã video thật.',
            'Lời thoại chép đúng lời nói trong video, không tự viết thêm. Có mốc thời gian thì người học nghe được từng câu.',
            'Câu hỏi chỉ dạng chọn đáp án: answer và 1 đến 3 distractors, không trùng nhau, không trùng đáp án.',
            'Bài và câu hỏi vào ở trạng thái nháp; muốn xuất bản phải gắn nguồn có giấy phép.',
        ];
    }

    public function viDu(): array
    {
        return [
            [
                'title' => 'Beim Bäcker', 'video_id' => 'aBcDeFgHiJk', 'level' => 'A1', 'tier' => 'free',
                'transcript' => "0:01 Guten Morgen! Ich hätte gern zwei Brötchen.\n0:05 Gern. Sonst noch etwas?\n0:08 Nein, danke. Was kostet das?\n0:11 Das macht ein Euro zwanzig.",
                'questions' => [
                    ['kind' => 'detail', 'question' => 'Wie viele Brötchen kauft die Frau?', 'answer' => 'zwei', 'distractors' => ['eins', 'drei'],
                        'evidence' => 'Ich hätte gern zwei Brötchen.'],
                ],
            ],
            [
                'title' => 'Auf dem Bahnsteig', 'video_id' => 'Zy9_x-8WvU7', 'level' => 'A2',
                'transcript' => "Entschuldigung, wann fährt der Zug nach Hamburg?\nUm halb zehn, von Gleis drei.",
            ],
        ];
    }

    public function kiem(array $muc): array
    {
        $loi = [];

        try {
            if (LoiThoai::doc((string) $muc['transcript'])['cau'] === []) {
                $loi[] = ['duong' => 'transcript', 'chu' => 'Lời thoại không có câu nào.'];
            }
        } catch (ValidationException $e) {
            $loi[] = ['duong' => 'transcript', 'chu' => (string) collect($e->errors())->flatten()->first()];
        }

        foreach ($muc['questions'] ?? [] as $j => $q) {
            $sai = CauHoiRelationManager::kiemLuaChonSai(trim((string) $q['answer']), $q['distractors']);

            if ($sai !== null) {
                $loi[] = ['duong' => "questions/{$j}/distractors", 'chu' => $sai];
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
        return DB::table('listening_clips')->whereNull('owner_user_id')->whereNull('deleted_at')->where('lang', NoiDung::LANG)
            ->where('title', trim((string) $muc['title']))->exists();
    }

    public function ghi(array $muc, User $nguoi, ?int $nguon): void
    {
        $bai = ListeningClip::query()->create([
            'title' => trim((string) $muc['title']), 'kind' => 'youtube', 'video_id' => $muc['video_id'], 'audio_path' => null,
            'level' => NhapModule::cap($muc['level'] ?? null), 'access_tier' => NhapModule::goi($muc['tier'] ?? null),
            'source_id' => $nguon, 'status' => 'draft', 'sort' => 0,
        ]);

        BaiNghe::ghiLoiThoai($bai->id, (string) $muc['transcript']);

        foreach ($muc['questions'] ?? [] as $j => $q) {
            ListeningQuestion::query()->create([
                'clip_id' => $bai->id, 'sort' => $j + 1, 'kind' => $q['kind'], 'question' => $q['question'], 'answer' => $q['answer'],
                'distractors' => $q['distractors'], 'evidence' => $q['evidence'] ?? null, 'origin' => 'manual', 'status' => 'draft',
            ]);
        }
    }
}
