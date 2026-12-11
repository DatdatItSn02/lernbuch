<?php

namespace App\Support\NhapModule;

use App\Models\SpeakingTask;
use App\Models\User;
use App\Support\Noi\DeNoi;
use App\Support\NoiDung;
use App\Support\Viet\DeViet;
use Illuminate\Support\Facades\DB;

/** Nhập đề nói (việc từ, nghe, đọc D3). Khoá trùng: tiêu đề. */
final class BoNhapDeNoi implements BoNhap
{
    public function ma(): string
    {
        return 'speaking';
    }

    public function ten(): string
    {
        return 'Đề nói';
    }

    public function toiDa(): int
    {
        return 100;
    }

    public function khuon(): array
    {
        $chu = fn (int $min, int $max, string $moTa) => ['type' => 'string', 'minLength' => $min, 'maxLength' => $max, 'description' => $moTa];

        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['title', 'prompt'],
            'properties' => [
                'title' => $chu(1, DeNoi::TEN_TOI_DA, 'Tiêu đề đề nói. Không trùng đề đã có (trùng thì bỏ qua).'),
                'prompt' => $chu(1, DeNoi::DE_TOI_DA, 'Đề bài tiếng Đức.'),
                'prompt_note' => $chu(1, DeNoi::GHI_CHU_TOI_DA, 'Giải thích đề bằng tiếng Việt (không bắt buộc).'),
                'points' => ['type' => 'array', 'maxItems' => DeViet::Y_TOI_DA, 'items' => $chu(1, DeViet::Y_KY_TU, 'Một ý nên nói, tiếng Đức, một dòng.') + ['pattern' => '^[^\n]*$'],
                    'description' => 'Các ý nên nói, tối đa '.DeViet::Y_TOI_DA.'.'],
                'max_seconds' => ['type' => 'integer', 'minimum' => DeNoi::GIAY_MIN, 'maximum' => DeNoi::GIAY_MAX,
                    'description' => 'Số giây ghi âm tối đa, '.DeNoi::GIAY_MIN.' đến '.DeNoi::GIAY_MAX.' (mặc định '.DeNoi::GIAY_MAX.').'],
                'level' => NhapModule::khuonCap(),
                'tier' => NhapModule::khuonGoi(),
            ],
        ];
    }

    public function luat(): array
    {
        return [
            'Đề bài và các ý bằng tiếng Đức, đúng cấp độ; giải thích (prompt_note) bằng tiếng Việt.',
            'Đề vào ở trạng thái nháp.',
        ];
    }

    public function viDu(): array
    {
        return [
            [
                'title' => 'Meine Familie vorstellen', 'level' => 'A1', 'tier' => 'free', 'max_seconds' => DeNoi::GIAY_MAX,
                'prompt' => 'Stellen Sie Ihre Familie vor: Wer gehört dazu? Wo wohnen sie? Was machen sie gern?',
                'prompt_note' => 'Giới thiệu gia đình: gồm những ai, sống ở đâu, thích làm gì.',
                'points' => ['Eltern', 'Geschwister', 'Hobbys'],
            ],
            [
                'title' => 'Über den Urlaub sprechen', 'level' => 'A2',
                'prompt' => 'Erzählen Sie von Ihrem letzten Urlaub. Wo waren Sie? Was haben Sie gemacht?',
            ],
        ];
    }

    public function kiem(array $muc): array
    {
        return [];
    }

    public function khoa(array $muc): string
    {
        return mb_strtolower(trim((string) $muc['title']));
    }

    public function daCo(array $muc): bool
    {
        return DB::table('speaking_tasks')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->where('title', trim((string) $muc['title']))->exists();
    }

    public function ghi(array $muc, User $nguoi, ?int $nguon): void
    {
        SpeakingTask::query()->create([
            'title' => trim((string) $muc['title']), 'prompt' => $muc['prompt'], 'prompt_note' => $muc['prompt_note'] ?? null,
            'points' => $muc['points'] ?? null, 'max_seconds' => $muc['max_seconds'] ?? DeNoi::GIAY_MAX,
            'level' => NhapModule::cap($muc['level'] ?? null), 'access_tier' => NhapModule::goi($muc['tier'] ?? null),
            'source_id' => $nguon, 'status' => 'draft', 'sort' => 0,
        ]);
    }
}
