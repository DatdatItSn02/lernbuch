<?php

namespace App\Filament\Resources\Thes\Pages;

use App\Filament\Resources\Thes\TheResource;
use App\Models\Card;
use App\Models\CardExample;
use App\Models\Topic;
use App\Support\NhatKy;
use Filament\Resources\Pages\EditRecord;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * Sửa thẻ: cột của thẻ lưu như thường (nhật ký card.update); nghĩa (card_translations) và câu ví dụ (card_examples) lưu riêng,
 * mỗi phần đổi thì ghi một dòng nhật ký card.meanings, card.examples. Sau khi lưu tính lại chữ để tìm và số thẻ của chủ đề.
 */
class EditThe extends EditRecord
{
    protected static string $resource = TheResource::class;

    /** Tiếng có ô giải thích (card_translations.note). */
    public const TIENG_GIAI_THICH = ['vi', 'en'];

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        $the = $this->the();
        $nghia = $the->nghia();

        foreach (array_keys(Card::THU_TIENG) as $l) {
            $data['nghia_'.$l] = $nghia[$l] ?? null;
        }

        foreach (self::TIENG_GIAI_THICH as $l) {
            $data['giai_thich_'.$l] = DB::table('card_translations')->where('card_id', $the->id)->where('lang', $l)->value('note');
        }

        $x = $the->getAttribute('extra');
        $x = is_array($x) ? $x : [];
        $data['ipa'] = is_string($x['ipa'] ?? null) ? $x['ipa'] : null;
        $data['cum_tu'] = is_array($x['collocations'] ?? null) ? array_values($x['collocations']) : [];

        $data['cau_vi_du'] = $the->examples()->get()->map(fn (CardExample $c) => [
            'sentence' => $c->sentence,
            'vi' => $c->translations['vi'] ?? null,
            'en' => $c->translations['en'] ?? null,
        ])->all();

        return $data;
    }

    /** @param  array<string, mixed>  $data */
    protected function handleRecordUpdate(Model $record, array $data): Model
    {
        assert($record instanceof Card);
        $nghia = [];

        foreach (array_keys(Card::THU_TIENG) as $l) {
            $nghia[$l] = trim((string) ($data['nghia_'.$l] ?? ''));
            unset($data['nghia_'.$l]);
        }

        // Ô khoá (thiếu nghĩa cùng tiếng) không gửi lên: không đụng tới lời giải thích của tiếng đó
        $giai = [];

        foreach (self::TIENG_GIAI_THICH as $l) {
            if (array_key_exists('giai_thich_'.$l, $data)) {
                $giai[$l] = trim((string) $data['giai_thich_'.$l]);
            }
            unset($data['giai_thich_'.$l]);
        }

        /** @var array<int|string, array<string, mixed>> $cauNhap */
        $cauNhap = is_array($data['cau_vi_du'] ?? null) ? $data['cau_vi_du'] : [];
        unset($data['cau_vi_du']);
        $cau = array_values(array_map(fn (array $c) => [
            'sentence' => trim((string) ($c['sentence'] ?? '')),
            'vi' => trim((string) ($c['vi'] ?? '')),
            'en' => trim((string) ($c['en'] ?? '')),
        ], $cauNhap));

        // Đức–Anh đợt 1: IPA và cụm từ ghi vào extra, giữ nguyên các khoá khác
        $extra = $record->getAttribute('extra');
        $extra = is_array($extra) ? $extra : [];
        $ipa = trim((string) ($data['ipa'] ?? ''));
        $cumTu = array_values(array_filter(array_map(fn ($v) => trim((string) $v), is_array($data['cum_tu'] ?? null) ? $data['cum_tu'] : []), fn (string $v) => $v !== ''));
        unset($data['ipa'], $data['cum_tu'], $data['mau_gioi_tu']);
        $extra = array_filter([...$extra, 'ipa' => $ipa !== '' ? $ipa : null, 'collocations' => $cumTu !== [] ? $cumTu : null], fn ($v) => $v !== null);

        DB::transaction(function () use ($record, $data, $nghia, $giai, $cau, $extra): void {
            $chuDeTruoc = $record->topic_id;
            $record->setAttribute('extra', $extra !== [] ? $extra : null);
            $record->update($data);
            $this->luuNghia($record, $nghia);
            $this->luuGiaiThich($record, $giai);
            $this->luuCau($record, $cau);
            $record->tinhChuTim();
            Topic::demLaiThe($chuDeTruoc);

            if ($record->topic_id !== $chuDeTruoc) {
                Topic::demLaiThe($record->topic_id);
            }
        });

        return $record;
    }

    /** @param  array<string, string>  $nghia  thứ tiếng → nghĩa (rỗng là xoá) */
    private function luuNghia(Card $the, array $nghia): void
    {
        $truoc = $the->nghia();
        $sau = array_filter($nghia, fn (string $v) => $v !== '');
        ksort($truoc);
        ksort($sau);

        if ($truoc === $sau) {
            return;
        }

        $bay = now()->getTimestamp();
        $nguoi = NhatKy::nguoiLam()?->id;

        foreach ($nghia as $l => $chu) {
            if ($chu === '') {
                DB::table('card_translations')->where('card_id', $the->id)->where('lang', $l)->delete();

                continue;
            }

            DB::table('card_translations')->upsert(
                [['card_id' => $the->id, 'lang' => $l, 'meaning' => $chu, 'updated_at' => $bay, 'updated_by' => $nguoi]],
                ['card_id', 'lang'],
                ['meaning', 'updated_at', 'updated_by'],
            );
        }

        NhatKy::ghi('card.meanings', $the, $truoc, $sau);
    }

    /** @param  array<string, string>  $giai  thứ tiếng → lời giải thích (rỗng là xoá) */
    private function luuGiaiThich(Card $the, array $giai): void
    {
        $truoc = [];
        $sau = [];

        foreach ($giai as $l => $chu) {
            $cu = DB::table('card_translations')->where('card_id', $the->id)->where('lang', $l)->first(['note']);

            if ($cu === null || (string) ($cu->note ?? '') === $chu) {
                continue;
            }

            DB::table('card_translations')->where('card_id', $the->id)->where('lang', $l)
                ->update(['note' => $chu === '' ? null : $chu, 'updated_at' => now()->getTimestamp(), 'updated_by' => NhatKy::nguoiLam()?->id]);
            $truoc[$l] = $cu->note;
            $sau[$l] = $chu === '' ? null : $chu;
        }

        if ($sau !== []) {
            NhatKy::ghi('card.explain', $the, $truoc, $sau);
        }
    }

    /** @param  list<array{sentence: string, vi: string, en: string}>  $cau */
    private function luuCau(Card $the, array $cau): void
    {
        $cu = $the->examples()->get();
        $truoc = $cu->map(fn (CardExample $c) => [
            'sentence' => $c->sentence,
            'vi' => (string) ($c->translations['vi'] ?? ''),
            'en' => (string) ($c->translations['en'] ?? ''),
        ])->all();

        if ($truoc === $cau) {
            return;
        }

        // Câu giữ nguyên chữ thì giữ các bản dịch khác (vd tiếng Trung), nguồn và cờ câu viết tay của câu cũ
        $cuTheoCau = $cu->keyBy('sentence');
        $bay = now()->getTimestamp();
        $nguoi = NhatKy::nguoiLam()?->id;
        $dong = [];

        foreach ($cau as $i => $c) {
            $goc = $cuTheoCau->get($c['sentence']);
            $dich = array_filter([...($goc->translations ?? []), 'vi' => $c['vi'], 'en' => $c['en']], fn ($v) => $v !== '');
            $dong[] = [
                'card_id' => $the->id,
                'sort' => $i,
                'sentence' => $c['sentence'],
                'translations' => $dich === [] ? null : json_encode($dich, JSON_UNESCAPED_UNICODE),
                'is_manual' => $goc !== null && $goc->getAttribute('is_manual') ? 1 : 0,
                'source_id' => $goc?->getAttribute('source_id'),
                'created_at' => $bay,
                'updated_at' => $bay,
                'updated_by' => $nguoi,
            ];
        }

        DB::table('card_examples')->where('card_id', $the->id)->delete();

        if ($dong !== []) {
            DB::table('card_examples')->insert($dong);
        }

        NhatKy::ghi('card.examples', $the, ['examples' => $truoc], ['examples' => $cau]);
    }

    private function the(): Card
    {
        $the = $this->getRecord();
        assert($the instanceof Card);

        return $the;
    }
}
