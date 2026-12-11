<?php

namespace App\Support\NhapModule;

use App\Models\PathItem;
use App\Models\PathModule;
use App\Models\User;
use App\Support\LoTrinh\LoTrinh;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;

/**
 * Nhập module lộ trình (việc từ, nghe, đọc D3). Mục trỏ tới nội dung đã có: ngữ pháp theo slug, chủ đề nhỏ theo "@mã", loại còn lại theo tên.
 * Khoá trùng: mã module.
 */
final class BoNhapLoTrinh implements BoNhap
{
    public function ma(): string
    {
        return 'path';
    }

    public function ten(): string
    {
        return 'Lộ trình';
    }

    public function toiDa(): int
    {
        return 100;
    }

    public function khuon(): array
    {
        $chu = fn (int $min, int $max, string $moTa) => ['type' => 'string', 'minLength' => $min, 'maxLength' => $max, 'description' => $moTa];

        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['code', 'level', 'title_en', 'tracks'],
            'properties' => [
                'code' => ['type' => 'string', 'maxLength' => LoTrinh::MA_TOI_DA, 'pattern' => '^[A-Za-z0-9-]+$',
                    'description' => 'Mã module, chữ không dấu, số và dấu gạch, tối đa '.LoTrinh::MA_TOI_DA.' ký tự (vd A1-M05). Trùng mã đã có thì bỏ qua.'],
                'level' => NhapModule::khuonCap(true),
                'tier' => NhapModule::khuonGoi(),
                'title_en' => $chu(1, 160, 'Tên tiếng Anh.'),
                'title_vi' => $chu(1, 160, 'Tên tiếng Việt (không bắt buộc, nên có).'),
                'summary_en' => $chu(1, 500, 'Mô tả tiếng Anh (không bắt buộc).'),
                'summary_vi' => $chu(1, 500, 'Mô tả tiếng Việt (không bắt buộc).'),
                'tracks' => ['type' => 'array', 'minItems' => 1, 'maxItems' => count(LoTrinh::NHANH), 'items' => ['enum' => array_keys(LoTrinh::NHANH), 'description' => 'Một nhánh.'],
                    'description' => 'Nhánh: '.implode(', ', array_map(fn (string $k, string $v) => "{$k} ({$v})", array_keys(LoTrinh::NHANH), LoTrinh::NHANH)).'.'],
                'items' => [
                    'type' => 'array', 'maxItems' => LoTrinh::MUC_TOI_DA, 'description' => 'Các mục theo thứ tự học, tối đa '.LoTrinh::MUC_TOI_DA.'.',
                    'items' => [
                        'type' => 'object', 'additionalProperties' => false, 'required' => ['kind', 'ref'],
                        'properties' => [
                            'kind' => ['enum' => array_keys(LoTrinh::LOAI), 'description' => 'Loại: grammar, topic, read, listen, write, speak, exam.'],
                            'ref' => $chu(1, 160, 'grammar: slug bài ngữ pháp (key trong file nhập cũ); topic: "@mã" của chủ đề nhỏ (cột Mã ở trang Chủ đề); loại khác: tên CHÍNH XÁC của bài hoặc đề.'),
                        ],
                    ],
                ],
            ],
        ];
    }

    public function luat(): array
    {
        return [
            'Thứ tự nhập: chủ đề, thẻ, ngữ pháp, bài tập, động từ → bài đọc, bài nghe, đề viết, đề nói → đề luyện → lộ trình. Mọi ref phải là nội dung đã có.',
            'Không bịa slug, mã hay tên: chỉ dùng những gì người dùng đưa (danh sách đang có trên web).',
            'tracks không trùng nhau; một nội dung chỉ xuất hiện một lần trong một module.',
            'Module vào ở trạng thái nháp.',
        ];
    }

    public function viDu(): array
    {
        return [
            [
                'code' => 'A1-M05', 'level' => 'A1', 'tier' => 'free', 'title_en' => 'Shopping and food', 'title_vi' => 'Mua sắm và đồ ăn',
                'summary_vi' => 'Từ vựng bánh mì, bài đọc ở siêu thị và một đề luyện ngắn.', 'tracks' => ['general', 'daily'],
                'items' => [
                    ['kind' => 'topic', 'ref' => '@t-banh.v'], ['kind' => 'grammar', 'ref' => 'g-A1-22'],
                    ['kind' => 'read', 'ref' => 'Im Supermarkt'], ['kind' => 'exam', 'ref' => 'Übungstest A1'],
                ],
            ],
            ['code' => 'A2-M02', 'level' => 'A2', 'title_en' => 'Work and jobs', 'tracks' => ['work']],
        ];
    }

    public function kiem(array $muc): array
    {
        $loi = [];

        if (count(array_unique($muc['tracks'])) !== count($muc['tracks'])) {
            $loi[] = ['duong' => 'tracks', 'chu' => 'Nhánh bị trùng.'];
        }

        $thay = [];

        foreach ($muc['items'] ?? [] as $j => $m) {
            $ids = NhapModule::timRef($m['kind'], $m['ref']);
            $bao = NhapModule::loiRef($m['ref'], $ids);

            if ($bao !== null) {
                $loi[] = ['duong' => "items/{$j}/ref", 'chu' => $bao];

                continue;
            }

            $k = $m['kind'].':'.$ids[0];

            if (isset($thay[$k])) {
                $loi[] = ['duong' => "items/{$j}/ref", 'chu' => "Trùng với items/{$thay[$k]}."];
            }

            $thay[$k] = $j;
        }

        return $loi;
    }

    public function khoa(array $muc): string
    {
        return mb_strtolower((string) $muc['code']);
    }

    public function daCo(array $muc): bool
    {
        return DB::table('path_modules')->where('lang', NoiDung::LANG)->where('code', $muc['code'])->exists();
    }

    public function ghi(array $muc, User $nguoi, ?int $nguon): void
    {
        $m = PathModule::query()->create([
            'code' => $muc['code'], 'level' => NhapModule::cap($muc['level'], true), 'access_tier' => NhapModule::goi($muc['tier'] ?? null),
            'title_en' => $muc['title_en'], 'title_vi' => $muc['title_vi'] ?? null, 'summary_en' => $muc['summary_en'] ?? null,
            'summary_vi' => $muc['summary_vi'] ?? null, 'tracks' => array_values($muc['tracks']), 'status' => 'draft', 'sort' => 0,
        ]);

        foreach ($muc['items'] ?? [] as $j => $x) {
            PathItem::query()->create(['module_id' => $m->id, 'sort' => $j + 1, 'kind' => $x['kind'], 'content_id' => NhapModule::timRef($x['kind'], $x['ref'])[0]]);
        }
    }
}
