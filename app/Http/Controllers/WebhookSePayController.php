<?php

namespace App\Http\Controllers;

use App\Support\ThanhToan\SePay;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** Nhận webhook tiền vào của SePay (G4 tuần 3): không đăng nhập, xác thực bằng chữ ký HMAC; việc nằm ở SePay::nhan. */
class WebhookSePayController extends Controller
{
    public function __invoke(Request $request): Response
    {
        [$ma, $than] = SePay::nhan($request->getContent(), $request->header('X-SePay-Signature'), $request->header('X-SePay-Timestamp'));

        return response($than, $ma, ['Content-Type' => 'application/json']);
    }
}
