<?php

namespace App\Support\NhapNoiDung;

use App\Jobs\ChayLuotNhap;
use App\Models\ContentImport;
use App\Models\ContentImportItem;
use App\Models\User;
use App\Support\AmThanh;
use App\Support\NhatKy;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Sáu bước của một lượt nhập file lernbuch-import: tải lên (kiểm tra và chạy thử ngay), chọn mục, duyệt, nhập (nháp),
 * audio (workflow giong-doc đọc từ mới), xuất bản; hoàn tác cả lượt. Kiểm quyền và trạng thái ở đây; việc ghi nằm trong job
 * ChayLuotNhap (GhiNhap). Mỗi bước ghi nhật ký thao tác, chỉ ghi trạng thái và số mục, không ghi nội dung.
 */
final class LuotNhap
{
    public const KIEU = 'json_v1';

    public const TRANG_THAI = [
        'invalid' => 'Có lỗi', 'checked' => 'Chờ duyệt', 'approved' => 'Đã duyệt', 'importing' => 'Đang nhập', 'imported' => 'Đã nhập (nháp)',
        'publishing' => 'Đang xuất bản', 'published' => 'Đã xuất bản', 'undoing' => 'Đang hoàn tác', 'undone' => 'Đã hoàn tác', 'failed' => 'Hỏng',
    ];

    /** Lượt còn dở: cùng nguồn thì không tải thêm lượt mới. */
    public const DANG_DO = ['checked', 'approved', 'importing', 'imported', 'publishing'];

    public const DANG_CHAY = ['importing', 'publishing', 'undoing'];

    /** Ba mục người duyệt phải đánh dấu (G3 tuần 8). */
    public const KIEM = ['ngon_ngu', 'su_pham', 'giay_phep'];

    /** Bộ kiểm đủ, dùng ở test và lệnh. */
    public const KIEM_DU = ['ngon_ngu' => true, 'su_pham' => true, 'giay_phep' => true];

    /** Giá trị hợp lệ của commercial_use. */
    public const QUYEN = ['allowed', 'licensed', 'forbidden', 'unknown'];

    /** Tải file lên: kiểm tra rồi chạy thử ngay trong yêu cầu. Còn lượt dở cùng nguồn thì từ chối, không tạo lượt. */
    public static function taiLen(User $nguoi, string $tenFile, string $chu): ContentImport
    {
        self::can($nguoi, 'content.edit');
        $bay = now()->getTimestamp();
        $chung = ['user_id' => $nguoi->id, 'file_name' => mb_substr($tenFile, 0, 255), 'kind' => self::KIEU, 'dry_run' => true,
            'file_hash' => hash('sha256', $chu), 'created_at' => $bay, 'started_at' => $bay, 'finished_at' => $bay];
        $doc = KiemTep::doc($chu);
        $kq = $doc['data'] !== null ? KiemTep::kiem($doc['data']) : ['errors' => $doc['errors'], 'warnings' => []];
        $data = $doc['data'];
        $meta = $data !== null ? [
            'source' => json_decode((string) json_encode($data->source ?? null), true),
            'generated_by' => json_decode((string) json_encode($data->generated_by ?? null), true),
            'course' => $data->course ?? null, 'warnings' => $kq['warnings'],
        ] : ['warnings' => []];

        $ct = ['items' => [], 'errors' => [], 'stats' => []];

        if ($data !== null && $kq['errors'] === []) {
            $dangDo = ContentImport::query()->where('kind', self::KIEU)->whereIn('status', self::DANG_DO)->get()
                ->first(fn (ContentImport $l) => ($l->meta['source']['code'] ?? null) === $data->source->code);

            if ($dangDo !== null) {
                throw new InvalidArgumentException("Nguồn này còn lượt nhập #{$dangDo->id} chưa xong.");
            }

            $ct = ChayThu::lap($data);
            $kq['errors'] = $ct['errors'];
        }

        if ($kq['errors'] !== []) {
            $luot = ContentImport::query()->create([...$chung, 'status' => 'invalid', 'errors' => $kq['errors'], 'meta' => $meta]);
            NhatKy::ghi('nhap.tai_len', $luot, [], ['status' => 'invalid', 'so_loi' => count($kq['errors'])]);

            return $luot;
        }

        $luot = DB::transaction(function () use ($chung, $meta, $ct, $bay) {
            $l = ContentImport::query()->create([...$chung, 'status' => 'checked', 'stats' => $ct['stats'], 'errors' => [], 'meta' => $meta,
                'source_id' => DB::table('content_sources')->where('code', $meta['source']['code'])->whereNull('deleted_at')->value('id')]);

            foreach (array_chunk($ct['items'], 200) as $lo) {
                DB::table('content_import_items')->insert(array_map(fn ($m) => [
                    'import_id' => $l->id, 'kind' => $m['kind'], 'item_key' => $m['item_key'], 'position' => max(0, (int) $m['position']),
                    'action' => $m['action'], 'selected' => 1, 'target_id' => $m['target_id'],
                    'data' => json_encode($m['data'], JSON_UNESCAPED_UNICODE), 'diff' => $m['diff'] !== null ? json_encode($m['diff'], JSON_UNESCAPED_UNICODE) : null,
                    'state' => 'pending', 'created_at' => $bay, 'updated_at' => $bay,
                ], $lo));
            }

            return $l;
        });
        NhatKy::ghi('nhap.tai_len', $luot, [], ['status' => 'checked', 'so_muc' => count($ct['items'])]);

        return $luot;
    }

    /**
     * Bước duyệt: giữ những mục được chọn (chỉ thẻ, bài ngữ pháp, câu bài tập, động từ đổi được), bỏ chọn phần còn lại.
     *
     * @param  list<int>  $chon  id của content_import_items
     */
    public static function chonMuc(ContentImport $luot, User $nguoi, array $chon): void
    {
        self::can($nguoi, 'content.review');
        self::phaiLa($luot, ['checked']);
        $q = fn () => ContentImportItem::query()->where('import_id', $luot->id)->whereIn('kind', GhiNhap::CHON_DUOC)->whereIn('action', ['create', 'update']);
        $q()->update(['selected' => 0]);
        $q()->whereIn('id', $chon)->update(['selected' => 1]);
    }

    /** @return list<array{id: int, nhan: string}> mục chọn được, để hiện trong hộp chọn */
    public static function mucChonDuoc(ContentImport $luot): array
    {
        return ContentImportItem::query()->where('import_id', $luot->id)->whereIn('kind', GhiNhap::CHON_DUOC)->whereIn('action', ['create', 'update'])
            ->orderBy('kind')->orderBy('position')->get()
            ->map(fn (ContentImportItem $m) => ['id' => $m->id, 'nhan' => self::tenLoai($m->kind).': '.self::tenMuc($m).($m->action === 'update' ? ' (sửa)' : ' (mới)')])->all();
    }

    public static function soMucNhan(ContentImport $luot): int
    {
        return ContentImportItem::query()->where('import_id', $luot->id)->whereIn('kind', GhiNhap::CHON_DUOC)->whereIn('action', ['create', 'update'])->where('selected', 1)->count();
    }

    /**
     * Quyền dùng của nguồn lượt này: theo Sổ giấy phép (content_sources) khi nguồn đã có, không thì theo khai báo trong file
     * (source.license; nguồn mới chỉ được tạo ở bước Nhập). Thiếu hay lạ thì unknown.
     *
     * @return array{ten: string, license: string|null, commercial_use: string}
     */
    public static function quyenNguon(ContentImport $luot): array
    {
        $nguon = $luot->source_id !== null ? DB::table('content_sources')->where('id', $luot->source_id)->first(['name', 'license', 'commercial_use']) : null;

        if ($nguon !== null) {
            return ['ten' => (string) $nguon->name, 'license' => $nguon->license !== null ? (string) $nguon->license : null, 'commercial_use' => (string) $nguon->commercial_use];
        }

        $s = $luot->meta['source'] ?? [];
        $quyen = is_array($s) && in_array($s['license'] ?? null, self::QUYEN, true) ? (string) $s['license'] : 'unknown';

        return [
            'ten' => is_array($s) ? (string) ($s['title'] ?? $s['code'] ?? '') : '',
            'license' => is_array($s) && isset($s['license_note']) ? (string) $s['license_note'] : null,
            'commercial_use' => $quyen,
        ];
    }

    /** Nguồn chưa rõ quyền: người duyệt phải xác nhận chỉ lấy dữ kiện, không chép nguyên văn. */
    public static function canChiDuKien(ContentImport $luot): bool
    {
        return self::quyenNguon($luot)['commercial_use'] === 'unknown';
    }

    /**
     * Duyệt theo cổng (G3 tuần 8): người duyệt đánh dấu đủ ba mục kiểm (ngôn ngữ, sư phạm, giấy phép);
     * nguồn cấm dùng thì không duyệt được; nguồn chưa rõ quyền thì phải xác nhận chi_du_kien.
     *
     * @param  array<string, mixed>  $kiem  ngon_ngu, su_pham, giay_phep, chi_du_kien
     */
    public static function duyet(ContentImport $luot, User $nguoi, array $kiem): void
    {
        self::can($nguoi, 'content.review');
        self::phaiLa($luot, ['checked']);

        if (self::soMucNhan($luot) === 0) {
            throw new InvalidArgumentException('Không còn mục nào để nhận: lượt này không thêm, không sửa gì.');
        }

        foreach (self::KIEM as $muc) {
            if (($kiem[$muc] ?? false) !== true) {
                throw new InvalidArgumentException('Chưa đánh dấu đủ ba mục kiểm.');
            }
        }

        $quyen = self::quyenNguon($luot)['commercial_use'];

        if ($quyen === 'forbidden') {
            throw new InvalidArgumentException('Nguồn này không được phép dùng: sửa Sổ giấy phép hoặc đổi nguồn.');
        }

        $daKiem = array_fill_keys(self::KIEM, true);

        if ($quyen === 'unknown') {
            if (($kiem['chi_du_kien'] ?? false) !== true) {
                throw new InvalidArgumentException('Nguồn chưa rõ quyền: xác nhận chỉ lấy dữ kiện, không chép nguyên văn.');
            }
            $daKiem['chi_du_kien'] = true;
        }

        $bay = now()->getTimestamp();
        $luot->update([
            'status' => 'approved', 'reviewed_by' => $nguoi->id, 'reviewed_at' => $bay,
            'meta' => [...($luot->meta ?? []), 'duyet' => [...$daKiem, 'nguoi' => $nguoi->id, 'luc' => $bay]],
        ]);
        NhatKy::ghi('nhap.duyet', $luot, ['status' => 'checked'], ['status' => 'approved', 'so_muc' => self::soMucNhan($luot), 'kiem' => $daKiem]);
    }

    public static function nhap(ContentImport $luot, User $nguoi): void
    {
        self::can($nguoi, 'content.review');
        self::phaiLa($luot, ['approved', 'failed'], 'nhap');
        self::chay($luot, $nguoi, 'nhap', 'importing', 'nhap.nhap');
    }

    public static function xuatBan(ContentImport $luot, User $nguoi): void
    {
        self::can($nguoi, 'content.publish');
        self::phaiLa($luot, ['imported', 'failed'], 'xuat_ban');
        self::chay($luot, $nguoi, 'xuat_ban', 'publishing', 'nhap.xuat_ban');
    }

    public static function hoanTac(ContentImport $luot, User $nguoi): void
    {
        self::can($nguoi, $luot->published_at !== null ? 'content.publish' : 'content.review');
        self::phaiLa($luot, ['checked', 'approved', 'imported', 'published', 'failed']);
        self::chay($luot, $nguoi, 'hoan_tac', 'undoing', 'nhap.hoan_tac');
    }

    /** Các nút hiện ở trạng thái nào (trang quản trị dùng để ẩn nút). */
    public static function duocBam(ContentImport $luot, string $buoc): bool
    {
        $hong = $luot->status === 'failed' ? ($luot->meta['buoc_hong'] ?? null) : null;

        return match ($buoc) {
            'chon', 'duyet' => $luot->status === 'checked',
            'nhap' => $luot->status === 'approved' || $hong === 'nhap',
            'xuat_ban' => $luot->status === 'imported' || $hong === 'xuat_ban',
            'hoan_tac' => in_array($luot->status, ['checked', 'approved', 'imported', 'published', 'failed'], true),
            default => false,
        };
    }

    /**
     * Từ mới của lượt (thẻ tạo hoặc sửa) đã có file audio của giọng đang dùng chưa.
     *
     * @return array{co: int, thieu: list<string>}
     */
    public static function audio(ContentImport $luot): array
    {
        $ids = ContentImportItem::query()->where('import_id', $luot->id)->where('kind', 'card')->whereNotNull('target_id')
            ->whereIn('state', ['drafted', 'applied', 'pending'])->pluck('target_id')->all();
        $giong = AmThanh::giong();
        $chu = [];

        foreach (DB::table('cards')->whereIn('id', $ids)->orderBy('id')->pluck('front') as $front) {
            $c = AmThanh::chuCuaThe((string) $front);

            if ($c !== '') {
                $chu[AmThanh::hash($giong, $c)] = $c;
            }
        }

        $co = DB::table('media_assets')->where('kind', AmThanh::LOAI)->where('voice', $giong)->whereIn('hash', array_keys($chu))->pluck('hash')->flip();

        return ['co' => count(array_intersect_key($chu, $co->all())), 'thieu' => array_values(array_diff_key($chu, $co->all()))];
    }

    public static function tenLoai(string $loai): string
    {
        return ['topic' => 'Chủ đề', 'card' => 'Thẻ', 'chapter' => 'Chương', 'grammar' => 'Bài ngữ pháp', 'set' => 'Bộ bài tập', 'exercise' => 'Câu bài tập', 'verb' => 'Động từ'][$loai] ?? $loai;
    }

    /** Chữ ngắn để nhận ra một mục: mặt trước thẻ, tên bài, đề câu, động từ, tên chủ đề. */
    public static function tenMuc(ContentImportItem $m): string
    {
        $d = $m->data['dong'] ?? [];
        $chu = match ($m->kind) {
            'card' => $d['front'] ?? null,
            'grammar', 'set' => $d['title'] ?? null,
            'exercise' => ($d['prompt'] ?? '') !== '' ? $d['prompt'] : implode(' ', $d['answers'] ?? []),
            'verb' => $d['infinitive'] ?? null,
            'topic', 'chapter' => $d['name_vi'] ?? null,
            default => null,
        };

        return mb_strimwidth((string) ($chu ?? $m->item_key), 0, 80, '…');
    }

    private static function chay(ContentImport $luot, User $nguoi, string $buoc, string $trangThai, string $viec): void
    {
        $truoc = $luot->status;
        $luot->update(['status' => $trangThai, 'started_at' => now()->getTimestamp()]);
        NhatKy::ghi($viec, $luot, ['status' => $truoc], ['status' => $trangThai]);
        ChayLuotNhap::dispatch($luot->id, $buoc, $nguoi->id);
    }

    private static function can(User $nguoi, string $quyen): void
    {
        if (! $nguoi->can($quyen)) {
            throw new AuthorizationException("Cần quyền {$quyen}.");
        }
    }

    /** @param list<string> $trangThai */
    private static function phaiLa(ContentImport $luot, array $trangThai, ?string $buocHong = null): void
    {
        $ok = in_array($luot->status, $trangThai, true)
            && ($luot->status !== 'failed' || $buocHong === null || ($luot->meta['buoc_hong'] ?? null) === $buocHong);

        if (! $ok) {
            throw new InvalidArgumentException('Lượt nhập đang '.mb_strtolower(self::TRANG_THAI[$luot->status] ?? $luot->status).': không làm được bước này.');
        }
    }
}
