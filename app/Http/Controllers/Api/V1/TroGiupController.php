<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\HoTro\TroGiup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Câu hỏi thường gặp theo ngôn ngữ giao diện. */
class TroGiupController extends Controller
{
    public function faq(Request $request): JsonResponse
    {
        return response()->json(['data' => TroGiup::choApp(app()->getLocale()) ?? abort(404)]);
    }
}
