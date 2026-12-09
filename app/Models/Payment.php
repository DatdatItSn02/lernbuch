<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Một giao dịch tiền vào (payments, G4 tuần 3), ghi đúng một lần cho mỗi (gateway, gateway_txn_id). order_id null là tiền
 * chưa khớp đơn (status unmatched, lý do trong payer_info.reason), để khớp tay ở tuần 4.
 *
 * @property int $id
 * @property int|null $order_id
 * @property string $gateway
 * @property string $gateway_txn_id
 * @property int $amount
 * @property string $status
 * @property string|null $transfer_content
 * @property array<string, mixed>|null $payer_info
 * @property array<string, mixed>|null $raw
 * @property int|null $paid_at
 */
class Payment extends Model
{
    protected $dateFormat = 'U';

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['order_id' => 'integer', 'amount' => 'integer', 'payer_info' => 'array', 'raw' => 'array', 'paid_at' => 'integer', 'created_at' => 'integer', 'updated_at' => 'integer'];
    }
}
