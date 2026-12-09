<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Một webhook đã nhận từ cổng thanh toán (payment_events, G4 tuần 3); khoá duy nhất (gateway, event_key) chống xử lý trùng.
 * Trạng thái: received, processed, ignored, failed.
 *
 * @property int $id
 * @property string $gateway
 * @property string $event_key
 * @property bool $signature_ok
 * @property array<string, mixed> $payload
 * @property string $status
 * @property string|null $error
 * @property int $received_at
 * @property int|null $processed_at
 */
class PaymentEvent extends Model
{
    public $timestamps = false;

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['signature_ok' => 'boolean', 'payload' => 'array', 'received_at' => 'integer', 'processed_at' => 'integer'];
    }
}
