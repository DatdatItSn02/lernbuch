<?php

namespace App\Support\NhapModule;

use App\Models\User;
use App\Models\WritingTask;
use App\Support\NoiDung;
use App\Support\Viet\DeViet;
use Illuminate\Support\Facades\DB;

/** Nhập đề viết (việc từ, nghe, đọc D3). Khoá trùng: tiêu đề. */
final class BoNhapDeViet implements BoNhap
{
    public function ma(): string
    {
        return 'writing';
    }

    public function ten(): string
    {
        return 'Đề viết';
    }

    public function toiDa(): int
    {
        return 100;
    }

    public function khuon(): array
    {
        $chu = fn (int $min, int $max, string $moTa) => ['type' => 'string', 'minLength' => $min, 'maxLength' => $max, 'description' => $moTa];
        $khongGach = fn (array $k) => $k + ['pattern' => '^[^|\n]*$'];

        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['title', 'prompt'],
            'properties' => [
                'title' => $chu(1, DeViet::TEN_TOI_DA, 'Tiêu đề đề viết. Không trùng đề đã có (trùng thì bỏ qua).'),
                'prompt' => $chu(1, DeViet::DE_TOI_DA, 'Đề bài tiếng Đức.'),
                'prompt_note' => $chu(1, DeViet::GHI_CHU_TOI_DA, 'Giải thích đề bằng tiếng Việt (không bắt buộc).'),
                'points' => ['type' => 'array', 'maxItems' => DeViet::Y_TOI_DA, 'items' => $khongGach($chu(1, DeViet::Y_KY_TU, 'Một ý cần có, tiếng Đức.')),
                    'description' => 'Các ý bài viết cần có, tối đa '.DeViet::Y_TOI_DA.'.'],
                'min_words' => ['type' => 'integer', 'minimum' => DeViet::SO_TU_MIN, 'maximum' => DeViet::SO_TU_MAX, 'description' => 'Số từ gợi ý, mặc định 30.'],
                'criteria' => [
                    'type' => 'array', 'minItems' => 1, 'maxItems' => DeViet::TIEU_CHI_TOI_DA,
                    'description' => 'Bảng tiêu chí chấm (không bắt buộc; bỏ trống thì dùng bảng mặc định bốn tiêu chí).',
                    'items' => [
                        'type' => 'object', 'additionalProperties' => false, 'required' => ['code', 'name', 'max'],
                        'properties' => [
                            'code' => ['type' => 'string', 'pattern' => '^[a-z][a-z0-9_]{1,19}$', 'description' => 'Mã viết thường không dấu, 2 đến 20 ký tự (a-z, 0-9, _).'],
                            'name' => $khongGach($chu(1, 60, 'Tên tiêu chí, tiếng Việt.')),
                            'max' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 10, 'description' => 'Điểm tối đa, 1 đến 10.'],
                            'desc' => $khongGach($chu(1, 300, 'Mô tả tiêu chí (không bắt buộc).')),
                        ],
                    ],
                ],
                'sample' => $chu(1, DeViet::MAU_TOI_DA, 'Bài mẫu tiếng Đức (không bắt buộc).'),
                'level' => NhapModule::khuonCap(),
                'tier' => NhapModule::khuonGoi(),
            ],
        ];
    }

    public function luat(): array
    {
        return [
            'Đề bài và bài mẫu bằng tiếng Đức, đúng cấp độ; giải thích (prompt_note) và tên tiêu chí bằng tiếng Việt.',
            'Ý cần có, tên và mô tả tiêu chí không chứa dấu | và không xuống dòng.',
            'Mã tiêu chí không trùng nhau trong một đề.',
            'Đề vào ở trạng thái nháp.',
        ];
    }

    public function viDu(): array
    {
        return [
            [
                'title' => 'E-Mail an einen Freund: Einladung', 'level' => 'A1', 'tier' => 'free', 'min_words' => 30,
                'prompt' => 'Sie haben am Samstag Geburtstag. Schreiben Sie Ihrem Freund Tom eine E-Mail und laden Sie ihn ein.',
                'prompt_note' => 'Viết email mời bạn Tom đến dự sinh nhật vào thứ Bảy.',
                'points' => ['Wann ist die Party?', 'Wo ist die Party?', 'Was soll Tom mitbringen?'],
                'sample' => "Lieber Tom,\nam Samstag habe ich Geburtstag. Die Party ist um 19 Uhr bei mir zu Hause. Kannst du bitte Musik mitbringen?\nViele Grüße\nAnna",
            ],
            [
                'title' => 'Beschwerde an den Vermieter', 'level' => 'B1', 'min_words' => 80,
                'prompt' => 'Die Heizung in Ihrer Wohnung funktioniert seit einer Woche nicht. Schreiben Sie an Ihren Vermieter.',
                'criteria' => [
                    ['code' => 'task', 'name' => 'Đúng yêu cầu đề', 'max' => 5, 'desc' => 'Nêu vấn đề, thời gian và yêu cầu sửa.'],
                    ['code' => 'register', 'name' => 'Văn phong trang trọng', 'max' => 5],
                ],
            ],
        ];
    }

    public function kiem(array $muc): array
    {
        if (! isset($muc['criteria'])) {
            return [];
        }

        $ma = array_column($muc['criteria'], 'code');

        return count(array_unique($ma)) !== count($ma) ? [['duong' => 'criteria', 'chu' => 'Mã tiêu chí bị trùng.']] : [];
    }

    public function khoa(array $muc): string
    {
        return mb_strtolower(trim((string) $muc['title']));
    }

    public function daCo(array $muc): bool
    {
        return DB::table('writing_tasks')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->where('title', trim((string) $muc['title']))->exists();
    }

    public function ghi(array $muc, User $nguoi, ?int $nguon): void
    {
        $tieuChi = isset($muc['criteria'])
            ? array_map(fn (array $c) => ['code' => $c['code'], 'name' => trim($c['name']), 'max' => (int) $c['max'], 'desc' => trim($c['desc'] ?? '')], $muc['criteria'])
            : DeViet::docTieuChi(DeViet::TIEU_CHI_MAC_DINH)[0];

        WritingTask::query()->create([
            'title' => trim((string) $muc['title']), 'prompt' => $muc['prompt'], 'prompt_note' => $muc['prompt_note'] ?? null,
            'points' => $muc['points'] ?? null, 'min_words' => $muc['min_words'] ?? 30, 'criteria' => $tieuChi, 'sample' => $muc['sample'] ?? null,
            'level' => NhapModule::cap($muc['level'] ?? null), 'access_tier' => NhapModule::goi($muc['tier'] ?? null),
            'source_id' => $nguon, 'status' => 'draft', 'sort' => 0,
        ]);
    }
}
