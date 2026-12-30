<?php

namespace App\Support;

use App\Support\Doc\BaiDoc;
use App\Support\LuyenTap\BaiTap;
use App\Support\LuyenTap\DongTu;
use App\Support\LuyenTap\NguPhap;
use App\Support\Nghe\BaiNghe;
use App\Support\Noi\BoDeNoi;
use App\Support\Noi\DeNoi;
use App\Support\Noi\DocTheo;
use App\Support\Viet\DeViet;
use Generator;
use Illuminate\Support\Facades\DB;
use stdClass;

/**
 * Nội dung có chữ tiếng Đức mà app đọc thành tiếng, để tạo sẵn file bằng giọng Lernbuch (docs/viec-giong-lernbuch.md). Mỗi dòng là một
 * mảng có khoá k, khớp kiểu DongXuat trong resources/js/app/lib/gomGiong.ts: ở đó các hàm của chính màn hình đổi dòng này thành đúng
 * những chữ được đọc, nên ở đây chỉ xuất nội dung thô. Chỉ lấy nội dung đang xuất bản; thẻ và bài nghe riêng của người học không lấy.
 */
final class NoiDungDoc
{
    /** @return Generator<int, array<string, mixed>> */
    public static function dong(): Generator
    {
        foreach ([self::the(), self::viDu(), self::viDuAi(), self::anhNgay(), self::dongTu(), self::nguPhap(), self::khoaHoc(), self::baiNghe(), self::noi(), self::baiDoc(), self::baiViet(), self::baiTap()] as $phan) {
            foreach ($phan as $d) {
                yield $d;
            }
        }
    }

    /** @return array{k: 'cau', t: string} */
    private static function cau(string $chu): array
    {
        return ['k' => 'cau', 't' => $chu];
    }

    /** Mặt trước của thẻ hệ thống và câu mẫu của mẫu giới từ. @return Generator<int, array<string, mixed>> */
    private static function the(): Generator
    {
        $q = DB::table('cards')->where('lang', NoiDung::LANG)->where('status', 'published')->whereNull('deleted_at')->whereNull('owner_user_id')
            ->select(['id', 'front', 'extra']);

        foreach ($q->lazyById(2000) as $t) {
            yield self::cau((string) $t->front);

            foreach (self::mang($t->extra)['patterns'] ?? [] as $m) {
                if (is_array($m) && is_string($m['example'] ?? null)) {
                    yield self::cau($m['example']);
                }
            }
        }
    }

    /** @return Generator<int, array<string, mixed>> */
    private static function viDu(): Generator
    {
        $q = DB::table('card_examples')->join('cards', 'cards.id', '=', 'card_examples.card_id')
            ->where('cards.lang', NoiDung::LANG)->where('cards.status', 'published')->whereNull('cards.deleted_at')->whereNull('cards.owner_user_id')
            ->select(['card_examples.id', 'card_examples.sentence']);

        foreach ($q->lazyById(2000, 'card_examples.id', 'id') as $v) {
            yield self::cau((string) $v->sentence);
        }
    }

    /** Câu ví dụ trong lời giải thích AI đã lưu cho mọi người (mọi tiếng giao diện). @return Generator<int, array<string, mixed>> */
    private static function viDuAi(): Generator
    {
        $q = DB::table('card_ai_explanations')->join('cards', 'cards.id', '=', 'card_ai_explanations.card_id')
            ->where('cards.status', 'published')->whereNull('cards.deleted_at')->select(['card_ai_explanations.id', 'card_ai_explanations.content']);

        foreach ($q->lazyById(1000, 'card_ai_explanations.id', 'id') as $d) {
            $cau = self::mang($d->content)['examples'] ?? null;

            foreach (is_array($cau) ? $cau : [] as $v) {
                if (is_array($v) && is_string($v['de'] ?? null)) {
                    yield self::cau($v['de']);
                }
            }
        }
    }

    /** Từ trên ảnh mỗi ngày. @return Generator<int, array<string, mixed>> */
    private static function anhNgay(): Generator
    {
        $chu = DB::table('daily_photo_words')->join('daily_photos', 'daily_photos.id', '=', 'daily_photo_words.photo_id')
            ->where('daily_photos.status', 'active')->whereNull('daily_photos.deleted_at')->distinct()->orderBy('daily_photo_words.front')->pluck('daily_photo_words.front');

        foreach ($chu as $c) {
            yield self::cau((string) $c);
        }
    }

    /** Động từ: nguyên mẫu (luyện chia) và câu ví dụ ở trang Động từ. @return Generator<int, array<string, mixed>> */
    private static function dongTu(): Generator
    {
        foreach (DongTu::cacDongTu()->orderBy('id')->get(['id', 'infinitive', 'conjugation', 'extra']) as $v) {
            yield self::cau((string) $v->infinitive);

            $viDu = DongTu::themDongTu($v->extra)['example']['de'] ?? self::mang($v->conjugation)['example'] ?? null;

            if (is_string($viDu)) {
                yield self::cau($viDu);
            }
        }
    }

    /** @return Generator<int, array<string, mixed>> */
    private static function nguPhap(): Generator
    {
        foreach (NguPhap::cacBai()->select(['id', 'blocks'])->lazyById(100) as $b) {
            $khoi = array_values(array_filter(self::mang($b->blocks), 'is_array'));

            if ($khoi !== []) {
                yield ['k' => 'np', 'b' => $khoi];
            }
        }
    }

    /** Khối có thân của các chương đang xuất bản. @return Generator<int, array<string, mixed>> */
    private static function khoaHoc(): Generator
    {
        $khoi = DB::table('course_blocks')->whereNull('deleted_at')->whereNotNull('body')->where('body', '!=', '')
            ->whereIn('chapter_id', KhoaHocChuong::cacChuong()->reorder()->select('course_chapters.id'))->select(['id', 'kind', 'body']);

        foreach ($khoi->lazyById(500) as $k) {
            yield ['k' => 'khoi', 'l' => (string) $k->kind, 'b' => (string) $k->body];
        }

        $phan = DB::table('course_sections')->whereIn('kind', ['overview', 'pronunciation'])->whereNotNull('intro')
            ->whereIn('chapter_id', KhoaHocChuong::cacChuong()->reorder()->select('course_chapters.id'))->orderBy('id')->get(['kind', 'intro']);

        foreach ($phan as $p) {
            yield ['k' => 'mo', 'l' => (string) $p->kind, 'b' => (string) $p->intro];
        }
    }

    /** Lời thoại các bài nghe đọc bằng giọng máy (kể cả phần Nghe của đề thi). @return Generator<int, array<string, mixed>> */
    private static function baiNghe(): Generator
    {
        foreach (BaiNghe::thuVien()->where('kind', 'tts')->orderBy('id')->pluck('id')->chunk(200) as $ids) {
            foreach (BaiNghe::dongDoc($ids->map(fn ($v) => (int) $v)->values()->all()) as $dong) {
                yield ['k' => 'loi', 's' => array_map(fn (array $c) => [$c['speaker'], $c['text']], $dong)];
            }
        }
    }

    /** Câu đọc theo, bài mẫu của đề nói và của bộ đề nói. @return Generator<int, array<string, mixed>> */
    private static function noi(): Generator
    {
        foreach (DocTheo::cacCau()->orderBy('id')->pluck('text') as $c) {
            yield ['k' => 'doc', 't' => (string) $c];
        }

        foreach (DeNoi::thuVien()->whereNotNull('sample')->orderBy('id')->pluck('sample') as $m) {
            yield ['k' => 'mau', 't' => (string) $m];
        }

        /** @var stdClass $p */
        foreach (DB::table('speaking_parts')->whereNull('deleted_at')->whereNotNull('sample')->whereIn('set_id', BoDeNoi::cacBo()->select('id'))->orderBy('id')->get(['sample']) as $p) {
            $khoi = array_values(array_filter(self::mang($p->sample), 'is_array'));

            if ($khoi !== []) {
                yield ['k' => 'noi', 'b' => $khoi];
            }
        }
    }

    /** Bài đọc: các đoạn (nghe cả bài) và từ cần biết trước khi đọc. @return Generator<int, array<string, mixed>> */
    private static function baiDoc(): Generator
    {
        foreach (BaiDoc::thuVien()->reorder()->select(['id', 'body', 'glossary'])->lazyById(50) as $b) {
            yield ['k' => 'bai', 'd' => BaiDoc::doan((string) $b->body)];

            foreach (self::mang($b->glossary) as $m) {
                if (is_array($m) && is_string($m['de'] ?? null)) {
                    yield self::cau($m['de']);
                }
            }
        }
    }

    /** Bài mẫu của đề viết, câu mẫu của đề viết lại. @return Generator<int, array<string, mixed>> */
    private static function baiViet(): Generator
    {
        foreach (DeViet::thuVien()->reorder()->orderBy('id')->get(['sample', 'kind', 'items']) as $d) {
            if ($d->sample !== null) {
                yield ['k' => 'mau', 't' => (string) $d->sample];
            }

            foreach ($d->kind === 'rewrite' ? self::mang($d->items) : [] as $c) {
                if (is_array($c) && is_string($c['sample'] ?? null)) {
                    yield self::cau($c['sample']);
                }
            }
        }
    }

    /** Câu bài tập: nghe câu đúng sau khi trả lời. Trắc nghiệm chỉ lấy câu có chỗ trống. @return Generator<int, array<string, mixed>> */
    private static function baiTap(): Generator
    {
        $q = BaiTap::cacCau()->reorder()->where('exercises.kind', '!=', 'open')
            ->where(fn ($w) => $w->where('exercises.kind', '!=', 'mc')->orWhere('exercises.prompt', 'like', '%\\_\\_%'))
            ->select(['exercises.id', 'exercises.kind', 'exercises.prompt', 'exercises.answers']);

        foreach ($q->lazyById(2000, 'exercises.id', 'id') as $c) {
            $dap = self::mang($c->answers)[0] ?? null;

            if (is_string($dap)) {
                yield ['k' => 'bt', 'l' => (string) $c->kind, 'p' => (string) $c->prompt, 'a' => $dap];
            }
        }
    }

    /** @return array<mixed> */
    private static function mang(mixed $json): array
    {
        $x = is_string($json) ? json_decode($json, true) : null;

        return is_array($x) ? $x : [];
    }
}
