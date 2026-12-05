<?php

use App\Support\PhatAm\BoChamAzure;
use App\Support\PhatAm\KetQuaNhanChu;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

// G5 tuần 7, mục tự kiểm 1: nhận chữ ở Azure (REST short audio, không chấm phát âm) cho bài nói.

function boNhanThu(): BoChamAzure
{
    return new BoChamAzure('khoa-bi-mat-456', BoChamAzure::diaChi('westeurope', ''), 15);
}

it('gửi đúng địa chỉ, format=simple, không có đầu Pronunciation-Assessment, nguyên file WAV', function () {
    Http::fake(['*' => Http::response(['RecognitionStatus' => 'Success', 'DisplayText' => ' Ich heiße Anna. '])]);
    $wav = wavMau(1.0);

    $kq = boNhanThu()->nhanChu($wav);

    expect([$kq->trangThai, $kq->chu, $kq->daGui])->toBe([KetQuaNhanChu::OK, 'Ich heiße Anna.', true]);
    Http::assertSent(fn (Request $r) => $r->url() === 'https://westeurope.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=de-DE&format=simple'
        && $r->method() === 'POST'
        && $r->header('Ocp-Apim-Subscription-Key')[0] === 'khoa-bi-mat-456'
        && $r->header('Pronunciation-Assessment') === []
        && $r->body() === $wav);
});

it('đọc câu trả lời: có chữ, chữ rỗng, NoMatch, InitialSilenceTimeout, BabbleTimeout, trạng thái lạ', function (array $j, string $trangThai, ?string $lyDo) {
    $kq = BoChamAzure::docNhanChu($j);
    expect([$kq->trangThai, $kq->lyDo])->toBe([$trangThai, $lyDo]);
})->with([
    'có chữ' => [['RecognitionStatus' => 'Success', 'DisplayText' => 'Hallo.'], 'ok', null],
    'chữ rỗng' => [['RecognitionStatus' => 'Success', 'DisplayText' => '  '], 'empty', 'silence'],
    'không có chữ' => [['RecognitionStatus' => 'Success'], 'empty', 'silence'],
    'NoMatch' => [['RecognitionStatus' => 'NoMatch'], 'empty', 'silence'],
    'InitialSilenceTimeout' => [['RecognitionStatus' => 'InitialSilenceTimeout'], 'empty', 'silence'],
    'BabbleTimeout' => [['RecognitionStatus' => 'BabbleTimeout'], 'empty', 'noise'],
    'Error' => [['RecognitionStatus' => 'Error'], 'error', 'http'],
]);

it('401 đặt dấu lỗi cấu hình, không ghi khoá vào log', function () {
    Log::spy();
    Http::fake(['*' => Http::response(['error' => 'x'], 401)]);
    $kq = boNhanThu()->nhanChu(wavMau(1.0));
    expect([$kq->trangThai, $kq->lyDo])->toBe(['error', 'config'])->and(Cache::has(BoChamAzure::DAU_LOI_CAU_HINH))->toBeTrue();
    Log::shouldNotHaveReceived('warning', [Mockery::on(fn ($m) => str_contains((string) $m, 'khoa-bi-mat'))]);
    Log::shouldNotHaveReceived('warning', [Mockery::any(), Mockery::on(fn ($c) => str_contains((string) json_encode($c), 'khoa-bi-mat'))]);
});

it('hết giờ là error timeout', function () {
    Http::fake(['*' => Http::failedConnection()]);
    expect(boNhanThu()->nhanChu(wavMau(1.0))->lyDo)->toBe('timeout');
});

it('thiếu khoá không gọi mạng', function () {
    Http::fake();
    $kq = (new BoChamAzure('', BoChamAzure::diaChi('westeurope', ''), 15))->nhanChu(wavMau(1.0));
    expect([$kq->trangThai, $kq->lyDo, $kq->daGui])->toBe(['error', 'config', false]);
    Http::assertNothingSent();
});
