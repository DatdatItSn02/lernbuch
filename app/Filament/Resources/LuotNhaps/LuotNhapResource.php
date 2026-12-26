<?php

namespace App\Filament\Resources\LuotNhaps;

use App\Filament\Resources\LuotNhaps\Pages\CreateLuotNhap;
use App\Filament\Resources\LuotNhaps\Pages\ListLuotNhaps;
use App\Filament\Resources\LuotNhaps\Pages\ViewLuotNhap;
use App\Filament\Resources\NhatKyAis\NhatKyAiResource;
use App\Models\ContentImport;
use App\Models\ContentImportItem;
use App\Support\AmThanh;
use App\Support\NhapNoiDung\ChayThu;
use App\Support\NhapNoiDung\LuotNhap;
use BackedEnum;
use Filament\Actions\ViewAction;
use Filament\Infolists\Components\TextEntry;
use Filament\Resources\Resource;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\HtmlString;
use UnitEnum;

/** Nhập nội dung từ file lernbuch-import (cần content.edit): tải lên, chọn mục, duyệt, nhập, xuất bản, hoàn tác. */
class LuotNhapResource extends Resource
{
    protected static ?string $model = ContentImport::class;

    protected static ?string $slug = 'nhap-noi-dung';

    protected static ?string $modelLabel = 'lượt nhập';

    protected static ?string $pluralModelLabel = 'Nhập nội dung';

    protected static ?string $navigationLabel = 'Nhập nội dung';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedArrowUpTray;

    protected static string|UnitEnum|null $navigationGroup = 'Nội dung';

    protected static ?int $navigationSort = 50;

    /** Mỗi loại hiện tối đa chừng này mục ở trang xem. */
    public const TOI_DA_MUC = 200;

    /**
     * Tiêu đề cột (không đệm trên, cao hơn ô số liệu, chữ nằm đáy) và dòng của danh sách mục (không đệm dọc, có chiều cao
     * tối thiểu): mọi ô cùng một đệm thì bộ dò Impeccable báo khoảng cách đơn điệu.
     */
    private const DAU_COT = 'text-align:right;padding:0 .75rem .5rem;height:2.75rem;vertical-align:bottom';

    private const DONG_MUC = 'padding:0;min-height:2.5rem;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid rgba(0,0,0,.08)';

    public static function canAccess(): bool
    {
        return auth()->user()?->can('content.edit') ?? false;
    }

    public static function canCreate(): bool
    {
        return self::canAccess();
    }

    public static function canEdit(Model $record): bool
    {
        return false;
    }

    public static function canDelete(Model $record): bool
    {
        return false;
    }

    public static function canDeleteAny(): bool
    {
        return false;
    }

    public static function getEloquentQuery(): Builder
    {
        return parent::getEloquentQuery()->where('kind', LuotNhap::KIEU);
    }

    public static function soTaoSua(ContentImport $l): string
    {
        $s = collect($l->stats ?? []);

        return $s->sum(fn ($x) => (int) ($x['create'] ?? 0)).' mới · '.$s->sum(fn ($x) => (int) ($x['update'] ?? 0)).' sửa';
    }

    public static function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with(['user:id,email', 'source:id,name']))
            ->columns([
                TextColumn::make('created_at')->label('Lúc tải')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->sortable(),
                TextColumn::make('file_name')->label('File')->limit(50),
                TextColumn::make('nguon')->label('Nguồn')->state(fn (ContentImport $record) => $record->source->name ?? ($record->meta['source']['title'] ?? 'Không')),
                TextColumn::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => LuotNhap::TRANG_THAI[$state] ?? $state),
                TextColumn::make('so_muc')->label('Số mục')->state(fn (ContentImport $record) => self::soTaoSua($record)),
                TextColumn::make('user.email')->label('Người tải')->placeholder('Không'),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([ViewAction::make()]);
    }

    public static function infolist(Schema $schema): Schema
    {
        return $schema->components([
            Section::make('Lượt nhập')->columns(3)->schema([
                TextEntry::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => LuotNhap::TRANG_THAI[$state] ?? $state),
                TextEntry::make('file_name')->label('File'),
                TextEntry::make('created_at')->label('Lúc tải (giờ Việt Nam)')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state)),
                TextEntry::make('nguon')->label('Nguồn')->state(fn (ContentImport $record) => (string) ($record->meta['source']['title'] ?? 'Không')),
                TextEntry::make('quyen')->label('Quyền dùng')->state(fn (ContentImport $record) => (string) ($record->meta['source']['license'] ?? 'Không')),
                TextEntry::make('user.email')->label('Người tải')->placeholder('Không'),
                TextEntry::make('dang_chay')->hiddenLabel()->columnSpanFull()
                    ->visible(fn (ContentImport $record) => in_array($record->status, LuotNhap::DANG_CHAY, true))
                    ->state('Đang chạy, tải lại trang sau một phút.'),
                TextEntry::make('hoan_tac')->label('Kết quả hoàn tác')->columnSpanFull()
                    ->visible(fn (ContentImport $record) => isset($record->meta['hoan_tac']))
                    ->state(fn (ContentImport $record) => self::chuHoanTac($record->meta['hoan_tac'] ?? [])),
            ]),
            Section::make('Số liệu')->schema([
                TextEntry::make('so_lieu')->hiddenLabel()->state(fn (ContentImport $record) => self::bangSoLieu($record))->html(),
                TextEntry::make('audio')->label('Audio của từ mới')
                    ->visible(fn (ContentImport $record) => in_array($record->status, ['imported', 'published', 'failed'], true))
                    ->state(fn (ContentImport $record) => self::chuAudio($record)),
            ]),
            Section::make('Lỗi và lưu ý')
                ->visible(fn (ContentImport $record) => ($record->errors ?? []) !== [] || ($record->meta['warnings'] ?? []) !== [])
                ->schema([TextEntry::make('loi')->hiddenLabel()->state(fn (ContentImport $record) => self::dsLoi($record))->html()]),
            Section::make('Các mục')
                ->visible(fn (ContentImport $record) => $record->status !== 'invalid')
                ->schema([TextEntry::make('muc')->hiddenLabel()->state(fn (ContentImport $record) => self::dsMuc($record))->html()]),
        ]);
    }

    /** @param array<string, int> $kq */
    public static function chuHoanTac(array $kq): string
    {
        return 'Đã xoá '.($kq['xoa'] ?? 0).' · đã ẩn '.($kq['an'] ?? 0).' · đã trả về bản trước '.($kq['tra_ve'] ?? 0)
            .(($kq['giu'] ?? 0) > 0 ? ' · giữ lại '.$kq['giu'].' (đã bị đổi trạng thái bằng tay)' : '');
    }

    public static function chuAudio(ContentImport $l): string
    {
        $a = LuotNhap::audio($l);
        $tong = $a['co'] + count($a['thieu']);
        $thieu = array_slice($a['thieu'], 0, 20);

        return "Đã có file: {$a['co']}/{$tong} từ mới".($thieu !== [] ? '. Còn thiếu: '.implode(', ', $thieu).(count($a['thieu']) > 20 ? '…' : '').'. Chạy workflow '.AmThanh::workflow().' để tạo.' : '.');
    }

    public static function bangSoLieu(ContentImport $l): HtmlString
    {
        $html = '<div tabindex="0" role="region" aria-label="Bảng số liệu" style="overflow-x:auto"><table style="border-collapse:collapse;min-width:100%">'
            .'<caption style="text-align:left;padding-bottom:.75rem">Số mục theo loại</caption><thead><tr>'
            .'<th scope="col" style="text-align:left;padding:0 .75rem .5rem 0;height:2.75rem;vertical-align:bottom">Loại</th>'
            .'<th scope="col" style="'.self::DAU_COT.'">Tạo mới</th><th scope="col" style="'.self::DAU_COT.'">Sửa</th>'
            .'<th scope="col" style="'.self::DAU_COT.'">Giữ nguyên</th></tr></thead><tbody>';

        foreach (ChayThu::LOAI as $loai) {
            $s = $l->stats[$loai] ?? ['create' => 0, 'update' => 0, 'same' => 0];
            $html .= '<tr style="border-top:1px solid rgba(0,0,0,.1)"><th scope="row" style="text-align:left;font-weight:400;padding:0 .75rem 0 0;height:2.25rem">'.e(LuotNhap::tenLoai($loai)).'</th>';

            foreach (['create', 'update', 'same'] as $k) {
                $html .= '<td style="text-align:right;padding:0 .75rem;height:2.25rem;font-variant-numeric:tabular-nums">'.(int) ($s[$k] ?? 0).'</td>';
            }

            $html .= '</tr>';
        }

        return new HtmlString($html.'</tbody></table></div>');
    }

    public static function dsLoi(ContentImport $l): HtmlString
    {
        $html = '<ul style="list-style:none;padding:0">';

        foreach ([['Lỗi', $l->errors ?? []], ['Lưu ý', $l->meta['warnings'] ?? []]] as [$nhan, $ds]) {
            foreach ($ds as $x) {
                $html .= '<li style="padding:.25rem 0"><strong>'.e($nhan).'</strong> ['.e((string) ($x['code'] ?? '')).'] '.e((string) ($x['path'] ?? '')).': '.e((string) ($x['message'] ?? '')).'</li>';
            }
        }

        return new HtmlString($html.'</ul>');
    }

    /** Các mục theo loại; mục sửa hiện từng trường cũ → mới; chữ đã thoát HTML. */
    public static function dsMuc(ContentImport $l): HtmlString
    {
        $html = '';
        $viec = ['create' => 'mới', 'update' => 'sửa', 'same' => 'giữ nguyên'];
        $chu = fn (mixed $v) => e(is_scalar($v) || $v === null ? (string) ($v ?? '(trống)') : (string) json_encode($v, JSON_UNESCAPED_UNICODE));

        foreach (ChayThu::LOAI as $loai) {
            $q = ContentImportItem::query()->where('import_id', $l->id)->where('kind', $loai);
            $tong = $q->count();

            if ($tong === 0) {
                continue;
            }

            $html .= '<h3 style="font-weight:600;margin-top:1rem">'.e(LuotNhap::tenLoai($loai)).' ('.$tong.')</h3><ul style="list-style:none;padding:0">';

            foreach ($q->orderBy('position')->orderBy('id')->limit(self::TOI_DA_MUC)->get() as $m) {
                /** @var ContentImportItem $m */
                $html .= '<li style="'.self::DONG_MUC.'">'.e(LuotNhap::tenMuc($m)).' · '.e($viec[$m->action] ?? $m->action)
                    .(! $m->selected ? ' · <strong>không nhận</strong>' : '');

                foreach ($m->diff ?? [] as $d) {
                    $html .= '<div style="padding-left:1rem;font-size:.875rem">'.e((string) $d['field']).': '.$chu($d['old']).' → '.$chu($d['new']).'</div>';
                }

                $html .= '</li>';
            }

            $html .= '</ul>'.($tong > self::TOI_DA_MUC ? '<p>… và '.($tong - self::TOI_DA_MUC).' mục nữa</p>' : '');
        }

        return new HtmlString($html !== '' ? $html : '<p>Không có mục nào.</p>');
    }

    public static function getPages(): array
    {
        return [
            'index' => ListLuotNhaps::route('/'),
            'create' => CreateLuotNhap::route('/create'),
            'view' => ViewLuotNhap::route('/{record}'),
        ];
    }
}
