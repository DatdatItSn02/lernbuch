<?php

namespace App\Support\NhapModule;

use App\Filament\Resources\NguPhaps\NguPhapResource;
use App\Models\User;
use App\Support\LoTrinh\LoTrinh;
use App\Support\NhapNoiDung\KhuonTep;
use App\Support\NhatKy;
use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Nhập một file JSON "lernbuch-module" vào một module (việc từ, nghe, đọc D2): kiểm hết rồi mới ghi; có lỗi thì không ghi gì;
 * mục mới luôn là nháp; mục đã có (theo khoá) bỏ qua và đếm riêng. Cùng giới hạn 2 MB như đường nhập lernbuch-import.
 */
final class NhapModule
{
    public const DINH_DANG = 'lernbuch-module';

    public const PHIEN_BAN = 1;

    public const TOI_DA_BYTE = 2 * 1024 * 1024;

    /** Sáu bộ nhập theo mã. */
    public const BO = [
        'reading' => BoNhapBaiDoc::class, 'listening' => BoNhapBaiNghe::class, 'writing' => BoNhapDeViet::class,
        'speaking' => BoNhapDeNoi::class, 'exam' => BoNhapDeLuyen::class, 'path' => BoNhapLoTrinh::class,
    ];

    public static function bo(string $ma): BoNhap
    {
        $lop = self::BO[$ma] ?? throw new \InvalidArgumentException("Không có bộ nhập {$ma}");

        return new $lop;
    }

    /**
     * Khuôn cả file (khung bọc + khuôn một mục).
     *
     * @return array<string, mixed>
     */
    public static function khuonFile(BoNhap $bo): array
    {
        return [
            'type' => 'object', 'additionalProperties' => false, 'required' => ['format', 'version', 'module', 'items'],
            'properties' => [
                'format' => ['const' => self::DINH_DANG, 'description' => 'Luôn là "'.self::DINH_DANG.'".'],
                'version' => ['const' => self::PHIEN_BAN, 'description' => 'Luôn là '.self::PHIEN_BAN.'.'],
                'module' => ['type' => 'string', 'description' => 'Luôn là "'.$bo->ma().'" (module '.$bo->ten().').'],
                'source' => ['type' => 'string', 'pattern' => '^[a-z0-9-]{3,40}$',
                    'description' => 'Mã nguồn đã có ở Quản trị → Nguồn (không bắt buộc). Có thì mọi mục gắn nguồn này; không có thì phải gắn nguồn tay trước khi xuất bản.'],
                'items' => ['type' => 'array', 'minItems' => 1, 'maxItems' => $bo->toiDa(), 'items' => $bo->khuon(),
                    'description' => 'Các mục, 1 đến '.$bo->toiDa().'.'],
            ],
        ];
    }

    /**
     * Kiểm rồi (nếu không chiKiem) ghi.
     *
     * @return array{loi: list<array{duong: string, chu: string}>, tao: int, trung: int}
     */
    public static function chay(BoNhap $bo, string $chu, User $nguoi, bool $chiKiem, string $tenFile = ''): array
    {
        $loi = fn (string $duong, string $c) => ['loi' => [['duong' => $duong, 'chu' => $c]], 'tao' => 0, 'trung' => 0];

        if (strlen($chu) > self::TOI_DA_BYTE) {
            return $loi('(gốc)', 'File quá 2 MB: chia nhỏ rồi nhập từng phần.');
        }

        $doc = json_decode($chu, false);

        if (json_last_error() !== JSON_ERROR_NONE) {
            return $loi('(gốc)', 'Không phải JSON hợp lệ: '.json_last_error_msg().'.');
        }

        if (! $doc instanceof stdClass) {
            return $loi('(gốc)', 'Gốc của file phải là một đối tượng { … }.');
        }

        if (isset($doc->module) && is_string($doc->module) && $doc->module !== $bo->ma()) {
            $khac = isset(self::BO[$doc->module]) ? self::bo($doc->module)->ten() : $doc->module;

            return $loi('module', "File này của module \"{$khac}\", không phải {$bo->ten()}: nhập ở đúng trang.");
        }

        /** @var stdClass $khuon */
        $khuon = json_decode((string) json_encode(self::khuonFile($bo)), false);
        $ds = array_map(fn (array $l) => ['duong' => $l['path'], 'chu' => $l['message']], KhuonTep::kiem($doc, $khuon, $khuon));

        if ($ds !== []) {
            return ['loi' => $ds, 'tao' => 0, 'trung' => 0];
        }

        /** @var array{source?: string, items: list<array<string, mixed>>} $mang */
        $mang = json_decode($chu, true);
        $nguon = null;

        if (isset($mang['source'])) {
            $nguon = DB::table('content_sources')->where('code', $mang['source'])->value('id');

            if ($nguon === null) {
                $ds[] = ['duong' => 'source', 'chu' => "Chưa có nguồn mã \"{$mang['source']}\": tạo ở Quản trị → Nguồn trước, hoặc bỏ trường này."];
            }
        }

        $thay = [];

        foreach ($mang['items'] as $i => $muc) {
            foreach ($bo->kiem($muc) as $l) {
                $ds[] = ['duong' => "items/{$i}".($l['duong'] !== '' ? '/'.$l['duong'] : ''), 'chu' => $l['chu']];
            }

            $k = $bo->khoa($muc);

            if (isset($thay[$k])) {
                $ds[] = ['duong' => "items/{$i}", 'chu' => "Trùng với items/{$thay[$k]} trong cùng file."];
            } else {
                $thay[$k] = $i;
            }
        }

        if ($ds !== []) {
            return ['loi' => $ds, 'tao' => 0, 'trung' => 0];
        }

        $trung = count(array_filter($mang['items'], fn (array $m) => $bo->daCo($m)));

        if ($chiKiem) {
            return ['loi' => [], 'tao' => count($mang['items']) - $trung, 'trung' => $trung];
        }

        $tao = 0;
        $trung = 0;

        DB::transaction(function () use ($bo, $mang, $nguoi, $nguon, &$tao, &$trung): void {
            foreach ($mang['items'] as $muc) {
                if ($bo->daCo($muc)) {
                    $trung++;

                    continue;
                }

                $bo->ghi($muc, $nguoi, $nguon !== null ? (int) $nguon : null);
                $tao++;
            }
        });

        NhatKy::ghi('nhap_module.'.$bo->ma(), null, [], ['tao' => $tao, 'trung' => $trung, 'file' => mb_substr($tenFile, 0, 200)]);

        return ['loi' => [], 'tao' => $tao, 'trung' => $trung];
    }

    /** Số cấp trong database của chữ cấp trong file; lộ trình dùng bảng cấp riêng (có A0, tới C2). */
    public static function cap(?string $chu, bool $loTrinh = false): ?int
    {
        $so = $chu === null ? false : array_search($chu, $loTrinh ? LoTrinh::CAP : NguPhapResource::CAP, true);

        return $so === false ? null : (int) $so;
    }

    /**
     * Khuôn của ô cấp: cùng các cấp mà form của trang cho chọn.
     *
     * @return array<string, mixed>
     */
    public static function khuonCap(bool $loTrinh = false): array
    {
        $ds = array_values($loTrinh ? LoTrinh::CAP : NguPhapResource::CAP);

        return ['enum' => $ds, 'description' => 'Cấp độ: '.implode(', ', $ds).'.'];
    }

    /**
     * Khuôn của ô gói.
     *
     * @return array<string, mixed>
     */
    public static function khuonGoi(): array
    {
        return ['enum' => ['free', 'premium'], 'description' => 'Gói: "free" (ai cũng học được) hoặc "premium" (mặc định).'];
    }

    /** Số access_tier của chữ gói (mặc định premium). */
    public static function goi(mixed $chu): int
    {
        return $chu === 'free' ? 1 : 2;
    }

    /**
     * Tìm nội dung theo ref của file: ngữ pháp theo slug (key của bài trong file nhập cũ), chủ đề nhỏ theo mã "@mã" (như ô topic
     * của file nhập cũ), loại còn lại theo tên.
     * Nháp cũng được, đã xoá thì không. Trả tối đa hai id để biết "không thấy" hay "thấy hơn một".
     *
     * @return list<int>
     */
    public static function timRef(string $kind, string $ref): array
    {
        $q = match ($kind) {
            'grammar' => DB::table('grammar_lessons')->where('slug', $ref),
            'topic' => DB::table('topics')->where('depth', 3)->where('code', ltrim($ref, '@')),
            'read' => DB::table('reading_texts')->where('title', $ref),
            'listen' => DB::table('listening_clips')->whereNull('owner_user_id')->where('title', $ref),
            'write' => DB::table('writing_tasks')->where('title', $ref),
            'speak' => DB::table('speaking_tasks')->where('title', $ref),
            'exam' => DB::table('exam_sets')->where('title', $ref),
            default => null,
        };

        return $q === null ? [] : $q->where('lang', NoiDung::LANG)->whereNull('deleted_at')->orderBy('id')->limit(2)->pluck('id')->map(fn ($v) => (int) $v)->all();
    }

    /**
     * Lời báo khi ref không khớp đúng một dòng; null khi khớp.
     *
     * @param  list<int>  $ids
     */
    public static function loiRef(string $ref, array $ids): ?string
    {
        return match (count($ids)) {
            0 => "Không tìm thấy \"{$ref}\": nhập nội dung đó trước, hoặc sửa lại cho đúng.",
            1 => null,
            default => "Có hơn một nội dung tên \"{$ref}\": đổi tên cho khác nhau rồi nhập lại.",
        };
    }
}
