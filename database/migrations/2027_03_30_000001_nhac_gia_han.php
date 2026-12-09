<?php

// G4 tuần 4: nhắc gia hạn gói. Thêm subscriptions.reminded_stage (0 chưa nhắc, 1 đã nhắc trước 7 ngày, 2 đã nhắc trước 1 ngày).
// Không đổi dữ liệu. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->unsignedTinyInteger('reminded_stage')->default(0)->after('canceled_at')->comment('0 chưa nhắc, 1 đã nhắc trước 7 ngày, 2 đã nhắc trước 1 ngày');
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', fn (Blueprint $table) => $table->dropColumn('reminded_stage'));
    }
};
