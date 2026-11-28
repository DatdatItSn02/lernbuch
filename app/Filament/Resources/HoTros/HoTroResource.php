<?php

namespace App\Filament\Resources\HoTros;

use App\Filament\Resources\HoTros\Pages\ListHoTros;
use App\Filament\Resources\HoTros\Pages\ViewHoTro;
use App\Filament\Resources\NhatKyAis\NhatKyAiResource;
use App\Models\SupportMessage;
use App\Models\SupportTicket;
use App\Support\HoTro\LienHe;
use BackedEnum;
use Filament\Actions\ViewAction;
use Filament\Infolists\Components\TextEntry;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\HtmlString;
use UnitEnum;

/** Yêu cầu hỗ trợ từ trang Liên hệ (cần tickets.handle): đọc luồng tin, trả lời (gửi kèm email), xong, đóng, mở lại. */
class HoTroResource extends Resource
{
    protected static ?string $model = SupportTicket::class;

    protected static ?string $slug = 'ho-tro';

    protected static ?string $modelLabel = 'yêu cầu hỗ trợ';

    protected static ?string $pluralModelLabel = 'Yêu cầu hỗ trợ';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedChatBubbleLeftRight;

    protected static string|UnitEnum|null $navigationGroup = 'Người dùng';

    protected static ?int $navigationSort = 20;

    public static function canAccess(): bool
    {
        return auth()->user()?->can('tickets.handle') ?? false;
    }

    public static function canCreate(): bool
    {
        return false;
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
        return parent::getEloquentQuery()->whereNull('deleted_at');
    }

    /** Luồng tin, cũ trước; chữ đã thoát HTML, giữ xuống dòng. */
    public static function luongTin(SupportTicket $t): HtmlString
    {
        $html = '';

        foreach ($t->tin()->get() as $m) {
            /** @var SupportMessage $m */
            $ai = $m->is_staff ? 'Lernbuch (nhân viên)' : 'Người học';
            $html .= '<div style="padding:.5rem 0;border-bottom:1px solid rgba(0,0,0,.1)"><p style="font-weight:600">'.e($ai).' · '.e(NhatKyAiResource::luc($m->created_at))
                .'</p><p style="white-space:pre-wrap">'.e($m->body).'</p></div>';
        }

        return new HtmlString($html);
    }

    public static function infolist(Schema $schema): Schema
    {
        return $schema->columns(3)->components([
            TextEntry::make('subject')->label('Chủ đề')->columnSpan(2),
            TextEntry::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => LienHe::TRANG_THAI[$state] ?? $state),
            TextEntry::make('email')->label('Email người gửi')->placeholder('Không'),
            TextEntry::make('category')->label('Loại')->formatStateUsing(fn (?string $state) => LienHe::LOAI[(string) $state] ?? (string) $state)->placeholder('Không'),
            TextEntry::make('created_at')->label('Lúc gửi (giờ Việt Nam)')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state)),
            TextEntry::make('luong')->label('Các tin')->state(fn (SupportTicket $record) => self::luongTin($record))->html()->columnSpanFull(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('created_at')->label('Lúc gửi')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->sortable(),
                TextColumn::make('subject')->label('Chủ đề')->limit(60)->searchable(),
                TextColumn::make('category')->label('Loại')->formatStateUsing(fn (?string $state) => LienHe::LOAI[(string) $state] ?? (string) $state)->placeholder('Không'),
                TextColumn::make('email')->label('Email người gửi')->placeholder('Không'),
                TextColumn::make('status')->label('Trạng thái')->formatStateUsing(fn (string $state) => LienHe::TRANG_THAI[$state] ?? $state),
                TextColumn::make('last_reply_at')->label('Trả lời lần cuối')->formatStateUsing(fn ($state) => NhatKyAiResource::luc($state))->placeholder('Không'),
            ])
            ->filters([
                SelectFilter::make('status')->label('Trạng thái')->options(LienHe::TRANG_THAI)->multiple()->default(['open', 'pending']),
                SelectFilter::make('category')->label('Loại')->options(LienHe::LOAI),
            ])
            ->defaultSort('id', 'desc')
            ->recordActions([ViewAction::make()]);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListHoTros::route('/'),
            'view' => ViewHoTro::route('/{record}'),
        ];
    }
}
