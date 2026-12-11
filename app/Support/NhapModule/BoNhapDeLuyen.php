<?php

namespace App\Support\NhapModule;

use App\Models\ExamPart;
use App\Models\ExamSet;
use App\Models\User;
use App\Support\De\DeLuyen;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;

/** Nhập đề luyện (việc từ, nghe, đọc D3): các phần trỏ tới bài đọc, bài nghe, đề viết, đề nói đã có, theo tên. Khoá trùng: tiêu đề. */
final class BoNhapDeLuyen implements BoNhap
{
    public function ma(): string
    {
        return 'exam';
    }

    public function ten(): string
    {
        return 'Đề luyện';
    }

    public function toiDa(): int
    {
        return 50;
    }

    public function khuon(): array
    {
        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['title', 'parts'],
            'properties' => [
                'title' => ['type' => 'string', 'minLength' => 1, 'maxLength' => DeLuyen::TEN_TOI_DA, 'description' => 'Tiêu đề đề luyện. Không trùng đề đã có (trùng thì bỏ qua).'],
                'intro' => ['type' => 'string', 'minLength' => 1, 'maxLength' => DeLuyen::GIOI_THIEU_TOI_DA, 'description' => 'Giới thiệu tiếng Việt (không bắt buộc).'],
                'level' => NhapModule::khuonCap(),
                'tier' => NhapModule::khuonGoi(),
                'minutes' => ['type' => 'integer', 'minimum' => DeLuyen::PHUT_MIN, 'maximum' => DeLuyen::PHUT_MAX,
                    'description' => 'Thời gian làm, '.DeLuyen::PHUT_MIN.' đến '.DeLuyen::PHUT_MAX.' phút (mặc định 60).'],
                'pass_percent' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 100, 'description' => 'Mức đạt, phần trăm (mặc định 60).'],
                'parts' => [
                    'type' => 'array', 'minItems' => 1, 'maxItems' => DeLuyen::PHAN_TOI_DA, 'description' => 'Các phần của đề, theo thứ tự làm, 1 đến '.DeLuyen::PHAN_TOI_DA.'.',
                    'items' => [
                        'type' => 'object', 'additionalProperties' => false, 'required' => ['skill', 'ref'],
                        'properties' => [
                            'skill' => ['enum' => array_keys(DeLuyen::KY_NANG), 'description' => 'Kỹ năng: read (bài đọc), listen (bài nghe), write (đề viết), speak (đề nói).'],
                            'ref' => ['type' => 'string', 'minLength' => 1, 'maxLength' => 160, 'description' => 'Tên CHÍNH XÁC của bài hoặc đề đã có trên web (nháp cũng được).'],
                            'points' => ['type' => 'integer', 'minimum' => DeLuyen::DIEM_MIN, 'maximum' => DeLuyen::DIEM_MAX, 'description' => 'Điểm tối đa của phần (mặc định 25).'],
                            'title' => ['type' => 'string', 'minLength' => 1, 'maxLength' => 160, 'description' => 'Tên phần (không bắt buộc), vd "Teil 1: Lesen".'],
                        ],
                    ],
                ],
            ],
        ];
    }

    public function luat(): array
    {
        return [
            'Thứ tự nhập: bài đọc, bài nghe, đề viết, đề nói trước; đề luyện sau. ref phải trùng đúng tên một nội dung đã có.',
            'Không bịa tên: chỉ dùng các tên người dùng đưa (danh sách bài, đề đang có trên web).',
            'Một nội dung chỉ xuất hiện một lần trong một đề.',
            'Đề vào ở trạng thái nháp.',
        ];
    }

    public function viDu(): array
    {
        return [
            [
                'title' => 'Modelltest A1: Lesen und Hören', 'intro' => 'Đề luyện đọc và nghe cấp A1.', 'level' => 'A1', 'tier' => 'free', 'minutes' => 30, 'pass_percent' => 60,
                'parts' => [
                    ['skill' => 'read', 'ref' => 'Im Supermarkt', 'points' => 50, 'title' => 'Teil 1: Lesen'],
                    ['skill' => 'listen', 'ref' => 'Im Café', 'points' => 50, 'title' => 'Teil 2: Hören'],
                ],
            ],
            [
                'title' => 'Modelltest A1: Schreiben und Sprechen', 'level' => 'A1',
                'parts' => [['skill' => 'write', 'ref' => 'E-Mail: Einladung zum Geburtstag'], ['skill' => 'speak', 'ref' => 'Sich vorstellen']],
            ],
        ];
    }

    public function kiem(array $muc): array
    {
        $loi = [];
        $thay = [];

        foreach ($muc['parts'] as $j => $p) {
            $ids = NhapModule::timRef($p['skill'], $p['ref']);
            $bao = NhapModule::loiRef($p['ref'], $ids);

            if ($bao !== null) {
                $loi[] = ['duong' => "parts/{$j}/ref", 'chu' => $bao];

                continue;
            }

            $k = $p['skill'].':'.$ids[0];

            if (isset($thay[$k])) {
                $loi[] = ['duong' => "parts/{$j}/ref", 'chu' => "Trùng với parts/{$thay[$k]}."];
            }

            $thay[$k] = $j;
        }

        return $loi;
    }

    public function khoa(array $muc): string
    {
        return mb_strtolower(trim((string) $muc['title']));
    }

    public function daCo(array $muc): bool
    {
        return DB::table('exam_sets')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->where('title', trim((string) $muc['title']))->exists();
    }

    public function ghi(array $muc, User $nguoi, ?int $nguon): void
    {
        $de = ExamSet::query()->create([
            'title' => trim((string) $muc['title']), 'intro' => $muc['intro'] ?? null, 'level' => NhapModule::cap($muc['level'] ?? null),
            'access_tier' => NhapModule::goi($muc['tier'] ?? null), 'minutes' => $muc['minutes'] ?? 60, 'pass_percent' => $muc['pass_percent'] ?? 60,
            'status' => 'draft', 'sort' => 0,
        ]);

        foreach ($muc['parts'] as $j => $p) {
            ExamPart::query()->create([
                'set_id' => $de->id, 'sort' => $j + 1, 'skill' => $p['skill'], 'content_id' => NhapModule::timRef($p['skill'], $p['ref'])[0],
                'points' => $p['points'] ?? 25, 'title' => $p['title'] ?? null,
            ]);
        }
    }
}
