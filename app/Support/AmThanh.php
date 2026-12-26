<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Normalizer;

/**
 * File đọc tiếng Đức tạo sẵn, nằm ở thư mục audio dùng chung (trên máy chủ: ~/lernbuch/shared/audio, nối vào public/audio khi
 * deploy), tên theo hash sha1(giọng|tốc độ|chữ) như cột media_assets.hash; bảng media_assets ghi file nào đã có. Hai loại:
 *  - Bộ giọng Lernbuch (Supertonic 3, workflow giong-doc, docs/viec-giong-lernbuch.md): có file cho mọi chữ tiếng Đức mà app đọc.
 *    App tự tính địa chỉ từ chữ (resources/js/app/lib/giongDoc.ts); bật bằng file đánh dấu DAU_BO_GIONG trong thư mục audio.
 *  - File Piper cũ (workflow audio, tools/audio): chỉ có từ, làm dự phòng khi chưa bật bộ giọng Lernbuch.
 * Chữ chưa có file thì app đọc bằng giọng của máy người học.
 */
final class AmThanh
{
    public const LOAI = 'audio';

    /** Nghe chậm phát ở tốc độ 0,65 trong trình duyệt, không tạo file riêng. */
    public const TOC_DO = 'normal';

    /** Tên ổ trong media_assets: thư mục audio dùng chung của máy chủ. */
    public const O_CHUNG = 'shared';

    /** Giọng Piper (de_DE-thorsten-medium) hoặc giọng của bộ Lernbuch (st3-f4). */
    public const MAU_GIONG = '/^(?:[a-z]{2}_[A-Z]{2}-[a-z0-9_]+-(?:x_low|low|medium|high)|st3-[fm][1-5])$/';

    /** Giọng chính của bộ Lernbuch, đọc từ và câu ví dụ (người dùng chọn 26/12/2026). Khớp GIONG_CHINH trong giongDoc.ts. */
    public const GIONG_CHINH = 'st3-f4';

    /** Mô hình tạo ra bộ giọng Lernbuch, ghi ở trang Nguồn và giấy phép. */
    public const NGUON_GIONG = 'https://huggingface.co/Supertone/supertonic-3';

    /** File đánh dấu ở gốc thư mục audio: có là web dùng bộ giọng Lernbuch. Workflow giong-doc đặt vào sau khi chép xong file. */
    public const DAU_BO_GIONG = 'bo-giong.json';

    /** Thư mục audio dùng chung trên máy này. */
    public static function thuMuc(): string
    {
        return rtrim((string) config('noi_dung.thu_muc_audio', public_path('audio')), '/');
    }

    /** Web đã có bộ giọng Lernbuch (AUDIO_BO_GIONG đặt true hay false thì theo đó, không xem file đánh dấu). */
    public static function coBoGiong(): bool
    {
        $dat = config('app.audio.bo_giong');

        return $dat === null || $dat === '' ? is_file(self::thuMuc().'/'.self::DAU_BO_GIONG) : filter_var($dat, FILTER_VALIDATE_BOOL);
    }

    /** Giọng đang dùng cho audio của từ: giọng chính của bộ Lernbuch, chưa bật bộ đó thì giọng Piper đặt ở AUDIO_GIONG. */
    public static function giong(): string
    {
        return self::coBoGiong() ? self::GIONG_CHINH : (string) config('app.audio.giong');
    }

    /** Tên workflow tạo file cho giọng đang dùng, để trang quản trị chỉ đúng chỗ. */
    public static function workflow(): string
    {
        return self::coBoGiong() ? 'giong-doc' : 'audio';
    }

    /**
     * Chữ để tính file của một thẻ theo giọng đang dùng. Bộ giọng Lernbuch: đúng mặt trước như app tính (đọc phần trong ngoặc thế nào
     * là việc của tools/giong/doc_chu.py). Giọng Piper cũ: chữ đã bỏ ngoặc.
     */
    public static function chuCuaThe(string $front): string
    {
        return self::coBoGiong() ? self::chuanHoa($front) : self::chuCanDoc($front);
    }

    /** Mặt trước để đọc thành tiếng: bỏ phần trong ngoặc ("die Eltern (Pl.)"), "der/die" đọc thành "der, die". */
    public static function chuCanDoc(string $front): string
    {
        $chu = (string) preg_replace('/\([^)]*\)/u', ' ', $front);
        $chu = (string) preg_replace('/\s*\/\s*/u', ', ', $chu);

        return self::chuanHoa(trim($chu, " \t\n\r\0\x0B,;"));
    }

    /** Chuẩn hoá như tools/audio/giong.py (chuan_hoa): Unicode NFC, gộp khoảng trắng. */
    public static function chuanHoa(string $chu): string
    {
        $nfc = class_exists(Normalizer::class) ? Normalizer::normalize($chu, Normalizer::FORM_C) : $chu;

        return trim((string) preg_replace('/\s+/u', ' ', $nfc === false ? $chu : $nfc));
    }

    /**
     * Chữ cần đọc mà giọng này chưa có file: mặt trước của thẻ hệ thống đã xuất bản, và (khi $caNhap) thẻ nháp của lượt
     * nhập đang chờ xuất bản (content_import_items ở trạng thái drafted), để tạo audio trước khi xuất bản. Bỏ chữ trùng.
     *
     * @return \Generator<int, string>
     */
    public static function chuThieu(string $giong, bool $caNhap = true): \Generator
    {
        $daCo = DB::table('media_assets')->where('kind', self::LOAI)->where('voice', $giong)->pluck('hash')->flip();
        $da = [];
        $q = DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('deleted_at')->whereNull('owner_user_id')
            ->where(function ($query) use ($caNhap) {
                $query->where('status', 'published');

                if ($caNhap) {
                    $query->orWhere(fn ($q) => $q->where('status', 'draft')->whereIn('id', DB::table('content_import_items')->select('target_id')->where('kind', 'card')->where('state', 'drafted')));
                }
            })
            ->orderBy('id')->select(['id', 'front']);

        foreach ($q->lazyById(2000) as $t) {
            $chu = self::chuCuaThe((string) $t->front);
            $ma = self::hash($giong, $chu);

            if ($chu === '' || isset($da[$ma]) || isset($daCo[$ma])) {
                continue;
            }

            $da[$ma] = true;

            yield $chu;
        }
    }

    public static function hash(string $giong, string $chu): string
    {
        return sha1($giong.'|'.self::TOC_DO.'|'.self::chuanHoa($chu));
    }

    public static function duongDan(string $giong, string $hash): string
    {
        return $giong.'/'.substr($hash, 0, 2).'/'.$hash.'.mp3';
    }

    public static function url(string $duongDan): string
    {
        return rtrim((string) config('app.audio.url'), '/').'/'.$duongDan;
    }

    /**
     * Địa chỉ audio của nhiều thẻ một lần (một truy vấn): id thẻ → URL, null là chưa có file.
     *
     * @param  array<int, string>  $matTruoc  id thẻ → mặt trước
     * @return array<int, string|null>
     */
    public static function diaChi(array $matTruoc): array
    {
        $giong = self::giong();
        $hashCua = array_map(fn (string $f) => self::hash($giong, self::chuCuaThe($f)), $matTruoc);
        $co = $hashCua === [] ? collect() : DB::table('media_assets')->where('kind', self::LOAI)->whereIn('hash', array_values(array_unique($hashCua)))
            ->pluck('path', 'hash');

        return array_map(fn (string $h) => isset($co[$h]) ? self::url((string) $co[$h]) : null, $hashCua);
    }
}
