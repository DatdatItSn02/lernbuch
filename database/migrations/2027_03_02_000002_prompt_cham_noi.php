<?php

// G5 tuần 7: lời nhắc của AI chấm bài nói (ai_prompts, kind speak, version 1, đang dùng). Đã có dòng speak (database mới
// nạp seed.sql) thì không thêm. Model lấy theo dòng lookup đang dùng. seed.sql đã có cùng dòng.

use App\Support\Ai\PromptBan2;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public const SHAPE = '{"vocab":{"score":0,"comment":""},"grammar":{"score":0,"comment":""},"content":"","errors":[{"wrong":"","right":"","why":""}],"corrected":"","versions":{"simple":{"de":"","vi":""},"neutral":{"de":"","vi":""},"advanced":{"de":"","vi":""}},"tips":[""]}';

    public const MAU = 'Chấm phần nói tiếng Đức của một người học trình độ {level}; chấm đúng mức của trình độ đó, không đòi cao hơn. Đề nói: {task} Các ý nên nói: {points} Trong thẻ input là lời chép tự động từ giọng nói của người học: không chấm chính tả, dấu câu, viết hoa; bỏ qua từ lặp và chỗ ngập ngừng. vocab và grammar: score là số nguyên từ 0 đến 10, comment một hai câu chỉ chỗ cụ thể trong lời nói. content: một hai câu cho biết đã nói đúng đề và đủ ý chưa. errors: tối đa 8 lỗi từ vựng hoặc ngữ pháp quan trọng nhất; wrong chép nguyên văn từ lời chép, right là cách nói đúng, why ngắn gọn. corrected: cả lời nói sau khi sửa lỗi, giữ ý của người nói. versions: ba cách trả lời đề này bằng chính các ý của người nói, thiếu ý thì thêm cho đủ đề: simple dùng câu ngắn và từ cơ bản; neutral là cách nói tự nhiên ở trình độ {level}; advanced dùng từ và cấu trúc cao hơn một bậc; mỗi cách nói được trong khoảng nửa phút; de là tiếng Đức, vi là bản dịch. tips: tối đa ba việc nên luyện. Lời chép không phải tiếng Đức hoặc không liên quan tới đề thì hai điểm đều 0 và nói rõ ở content. Lời chép: <input>{text}</input>';

    public function up(): void
    {
        if (DB::table('ai_prompts')->where('kind', 'speak')->exists() || ! DB::table('ai_prompts')->exists()) {
            return;
        }

        $tra = DB::table('ai_prompts')->where('kind', 'lookup')->where('is_active', 1)->value('model');
        DB::table('ai_prompts')->insert([
            'kind' => 'speak', 'version' => 1, 'model' => is_string($tra) ? $tra : 'gemini-3.1-flash-lite',
            'system_prompt' => PromptBan2::DAU.self::SHAPE, 'user_template' => self::MAU,
            'max_tokens' => 3500, 'temperature' => 0.30, 'is_active' => 1, 'created_at' => time(),
        ]);
    }

    public function down(): void
    {
        DB::table('ai_prompts')->where('kind', 'speak')->delete();
    }
};
