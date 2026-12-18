<?php

namespace App\Models;

use App\Filament\Resources\BaiDocs\RelationManagers\CauHoiRelationManager;
use App\Support\GhiNhatKy;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Câu hỏi đọc hiểu trắc nghiệm (reading_questions, G5 tuần 5). Câu chuyển sang xuất bản thì ghi người duyệt và lúc duyệt;
 * rời xuất bản thì giữ nguyên hai cột đó.
 *
 * @property int $id
 * @property int $text_id
 * @property string $kind
 * @property string $type
 * @property string $question
 * @property string $answer
 * @property list<string> $distractors
 * @property list<string>|null $items
 * @property string|null $evidence
 * @property string $origin
 * @property string $status
 * @property int|null $reviewed_at
 * @property int|null $reviewed_by
 */
class ReadingQuestion extends Model
{
    use GhiNhatKy, SoftDeletes;

    /** Đức–Anh đợt 4: vocab là câu trắc nghiệm từ của bài (chỉ có ở bài nhập). */
    public const DANG = ['main' => 'Ý chính', 'detail' => 'Chi tiết', 'vocab' => 'Từ vựng'];

    /** Dạng tạo được bằng tay (quản trị, file nhập JSON). */
    public const DANG_TAY = ['main', 'detail'];

    public const GOC = ['manual' => 'Tự viết', 'ai' => 'AI'];

    /** Loại câu hỏi (việc từ, nghe, đọc B1). */
    public const LOAI = ['choice' => 'Chọn đáp án', 'tfn' => 'Đúng / Sai / Không có trong bài', 'order' => 'Sắp xếp câu', 'gap' => 'Điền từ',
        // Đức–Anh đợt 4: chỉ có ở bài nhập bằng app:nhap-lernweb doc; dữ liệu riêng ở cột extra
        'match' => 'Ghép', 'open' => 'Câu hỏi mở'];

    /** Loại tạo được bằng tay (quản trị, file nhập JSON). */
    public const LOAI_TAY = ['choice', 'tfn', 'order', 'gap'];

    public const GHEP_IT = 2;

    public const GHEP_NHIEU = 6;

    /** Ba đáp án của câu Đúng / Sai / Không có trong bài, đúng thứ tự hiện cho người học. */
    public const TFN = ['richtig', 'falsch', 'nicht'];

    /** Chỗ trống trong câu Điền từ. */
    public const CHO_TRONG = '___';

    public const ORDER_IT = 3;

    public const ORDER_NHIEU = 8;

    public const GAP_KHAC_TOI_DA = 5;

    protected $dateFormat = 'U';

    protected $fillable = ['text_id', 'sort', 'kind', 'type', 'question', 'answer', 'distractors', 'items', 'evidence', 'extra', 'origin', 'status'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['distractors' => 'array', 'items' => 'array', 'extra' => 'array', 'sort' => 'integer', 'text_id' => 'integer', 'reviewed_at' => 'integer', 'reviewed_by' => 'integer'];
    }

    /**
     * Lỗi theo dạng câu hỏi (ô => lời báo); rỗng là hợp lệ. Dùng ở form quản trị, bộ nhập JSON và test.
     *
     * @param  array<string, mixed>  $d  type, question, answer, distractors, items, extra (match, open)
     * @return array<string, string>
     */
    public static function loiDang(array $d): array
    {
        $loai = is_string($d['type'] ?? null) && $d['type'] !== '' ? $d['type'] : 'choice';
        $hoi = trim(is_string($d['question'] ?? null) ? $d['question'] : '');
        $dapAn = trim(is_string($d['answer'] ?? null) ? $d['answer'] : '');
        $sach = fn (mixed $ds): array => is_array($ds) ? array_values(array_filter(array_map(fn ($v) => is_scalar($v) ? trim((string) $v) : '', $ds), fn (string $v) => $v !== '')) : [];
        $muc = $sach($d['items'] ?? null);
        $loi = [];

        if (! array_key_exists($loai, self::LOAI)) {
            return ['type' => 'Loại câu hỏi không hợp lệ.'];
        }

        if ($hoi === '') {
            $loi['question'] = 'Cần có câu hỏi.';
        } elseif (mb_strlen($hoi) > 300) {
            $loi['question'] = 'Câu hỏi tối đa 300 ký tự.';
        }

        switch ($loai) {
            case 'choice':
                if ($dapAn === '' || mb_strlen($dapAn) > 200) {
                    $loi['answer'] = 'Đáp án đúng cần 1 đến 200 ký tự.';
                }
                $sai = CauHoiRelationManager::kiemLuaChonSai($dapAn, is_array($d['distractors'] ?? null) ? $d['distractors'] : []);
                if ($sai !== null) {
                    $loi['distractors'] = $sai;
                }
                break;
            case 'tfn':
                if (! in_array($dapAn, self::TFN, true)) {
                    $loi['answer'] = 'Đáp án phải là richtig, falsch hoặc nicht.';
                }
                break;
            case 'order':
                if (count($muc) < self::ORDER_IT || count($muc) > self::ORDER_NHIEU) {
                    $loi['items'] = 'Cần 3 đến 8 câu để sắp xếp.';
                } elseif (count(array_unique(array_map('mb_strtolower', $muc))) !== count($muc)) {
                    $loi['items'] = 'Các câu không được trùng nhau.';
                } elseif (array_filter($muc, fn (string $v) => mb_strlen($v) > 200) !== []) {
                    $loi['items'] = 'Mỗi câu tối đa 200 ký tự.';
                }
                break;
            case 'gap':
                if (substr_count($hoi, self::CHO_TRONG) !== 1) {
                    $loi['question'] = 'Câu cần đúng một chỗ trống ___ (ba gạch dưới).';
                }
                if ($dapAn === '' || mb_strlen($dapAn) > 200) {
                    $loi['answer'] = 'Từ đúng cần 1 đến 200 ký tự.';
                }
                if (count($muc) > self::GAP_KHAC_TOI_DA) {
                    $loi['items'] = 'Tối đa 5 đáp án khác.';
                } elseif (array_filter($muc, fn (string $v) => mb_strlen($v) > 200) !== []) {
                    $loi['items'] = 'Mỗi đáp án khác tối đa 200 ký tự.';
                }
                break;
            case 'match':
                $cap = is_array($d['extra']['pairs'] ?? null) ? array_values($d['extra']['pairs']) : [];
                $trai = $phai = [];
                foreach ($cap as $c) {
                    $trai[] = is_array($c) && is_string($c[0] ?? null) ? trim($c[0]) : '';
                    $phai[] = is_array($c) && is_string($c[1] ?? null) ? trim($c[1]) : '';
                }
                if (count($cap) < self::GHEP_IT || count($cap) > self::GHEP_NHIEU) {
                    $loi['extra'] = 'Cần 2 đến 6 cặp ghép.';
                } elseif (array_filter([...$trai, ...$phai], fn (string $v) => $v === '' || mb_strlen($v) > 200) !== []) {
                    $loi['extra'] = 'Mỗi vế ghép cần 1 đến 200 ký tự.';
                } elseif (count(array_unique(array_map('mb_strtolower', $trai))) !== count($trai) || count(array_unique(array_map('mb_strtolower', $phai))) !== count($phai)) {
                    $loi['extra'] = 'Các vế ghép không được trùng nhau.';
                }
                break;
            case 'open':
                $mau = trim(is_string($d['extra']['sample_de'] ?? null) ? $d['extra']['sample_de'] : '');
                $tc = is_array($d['extra']['criteria'] ?? null) ? $d['extra']['criteria'] : [];
                if ($mau === '' || mb_strlen($mau) > 600) {
                    $loi['extra'] = 'Bài mẫu cần 1 đến 600 ký tự.';
                } elseif (count($tc) > 5 || array_filter($tc, fn ($v) => ! is_string($v) || mb_strlen($v) > 200) !== []) {
                    $loi['extra'] = 'Tối đa 5 tiêu chí, mỗi tiêu chí tới 200 ký tự.';
                }
                break;
        }

        return $loi;
    }

    /** @return BelongsTo<ReadingText, $this> */
    public function bai(): BelongsTo
    {
        return $this->belongsTo(ReadingText::class, 'text_id');
    }

    protected static function booted(): void
    {
        static::saving(function (ReadingQuestion $q): void {
            $q->question = trim((string) $q->question);
            $q->answer = trim((string) $q->answer);
            $q->evidence = filled($q->evidence) ? trim((string) $q->evidence) : null;
            $q->distractors = array_values(array_filter(array_map(fn ($v) => trim((string) $v), (array) $q->distractors), fn (string $v) => $v !== ''));
            $q->type = filled($q->type) ? (string) $q->type : 'choice';

            // Dạng không dùng lựa chọn sai thì để []; order không có đáp án chữ; choice, tfn không có items
            if ($q->type !== 'choice') {
                $q->distractors = [];
            }
            if (in_array($q->type, ['order', 'match', 'open'], true)) {
                $q->answer = '';
            }
            $muc = array_values(array_filter(array_map(fn ($v) => trim((string) $v), (array) ($q->items ?? [])), fn (string $v) => $v !== ''));
            $q->items = in_array($q->type, ['order', 'gap'], true) && $muc !== [] ? $muc : null;

            if ($q->status === 'published' && ($q->isDirty('status') || ! $q->exists)) {
                $q->reviewed_at = now()->getTimestamp();
                $q->reviewed_by = auth()->id() !== null ? (int) auth()->id() : $q->reviewed_by;
            }
        });
    }
}
