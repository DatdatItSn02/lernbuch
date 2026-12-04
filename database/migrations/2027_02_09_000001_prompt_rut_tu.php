<?php

// G5 tuần 4, phần D: lời nhắc của AI rút từ bài nghe (ai_prompts, kind extract, version 1, đang dùng). Đã có dòng extract
// (database mới nạp seed.sql) thì không thêm. Model lấy theo dòng lookup đang dùng. seed.sql đã có cùng dòng.

use App\Support\Ai\PromptBan2;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public const SHAPE = '{"items":[{"de":"","type":"word|separable|verb_prep|phrase|pattern","article":"der|die|das|","forms":"","vi":"","example_de":"","example_vi":""}]}';

    public const MAU = 'Từ lời thoại của một bài nghe, chọn tối đa 25 mục đáng học nhất với trình độ {level}: từ mới (type word; danh từ ghi article và số nhiều ở forms; động từ ghi ngôi thứ ba hiện tại, Präteritum, Perfekt ở forms), động từ tách (separable), động từ đi với giới từ (verb_prep; de ghi cả giới từ và cách, ví dụ "warten auf + Akk"), cụm cố định (phrase), câu mẫu (pattern). de là dạng nguyên mẫu, không kèm article. Bỏ tên riêng, con số và từ quá dễ so với trình độ. vi là nghĩa đúng trong ngữ cảnh của bài. example_de là một câu lấy nguyên văn từ lời thoại, example_vi là bản dịch câu đó. Không lặp mục. Lời thoại: <input>{text}</input>';

    public function up(): void
    {
        if (DB::table('ai_prompts')->where('kind', 'extract')->exists() || ! DB::table('ai_prompts')->exists()) {
            return;
        }

        $tra = DB::table('ai_prompts')->where('kind', 'lookup')->where('is_active', 1)->value('model');
        DB::table('ai_prompts')->insert([
            'kind' => 'extract', 'version' => 1, 'model' => is_string($tra) ? $tra : 'gemini-3.1-flash-lite',
            'system_prompt' => PromptBan2::DAU.self::SHAPE, 'user_template' => self::MAU,
            'max_tokens' => 3000, 'temperature' => 0.20, 'is_active' => 1, 'created_at' => time(),
        ]);
    }

    public function down(): void
    {
        DB::table('ai_prompts')->where('kind', 'extract')->delete();
    }
};
