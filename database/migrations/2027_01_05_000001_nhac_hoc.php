<?php

// G3 tuần 7: nhắc học mỗi ngày một lần (user_settings.reminded_day = đầu ngày của lần nhắc gần nhất, theo múi giờ người học).
// Chỉ thêm cột. schema.sql đã sửa theo.

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_settings', function (Blueprint $table) {
            $table->unsignedInteger('reminded_day')->nullable()->after('reminder_channels')->comment('đầu ngày (theo múi giờ người học) của lần nhắc gần nhất');
        });
    }

    public function down(): void
    {
        Schema::table('user_settings', fn (Blueprint $table) => $table->dropColumn('reminded_day'));
    }
};
