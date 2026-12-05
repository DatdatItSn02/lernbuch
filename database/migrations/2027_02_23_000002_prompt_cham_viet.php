<?php

// G5 tuần 6: lời nhắc của AI chấm bài viết (ai_prompts, kind write, version 1, đang dùng). Đã có dòng write (database mới
// nạp seed.sql) thì không thêm. Model lấy theo dòng lookup đang dùng. seed.sql đã có cùng dòng.

use App\Support\Ai\PromptBan2;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public const SHAPE = '{"criteria":[{"code":"","score":0,"comment":""}],"errors":[{"wrong":"","right":"","why":""}],"corrected":"","summary":"","tips":[""]}';

    public const MAU = 'Chấm một bài viết tiếng Đức theo đề và bảng tiêu chí, người viết ở trình độ {level}; chấm đúng mức của trình độ đó, không đòi cao hơn. Đề bài: {task} Các ý bài cần có: {points} Bảng tiêu chí, mỗi dòng "mã | tên | tối đa N | mô tả": {criteria} Với mỗi tiêu chí trả đúng một phần tử trong criteria: code là mã của tiêu chí, score là số nguyên từ 0 đến điểm tối đa của tiêu chí đó, comment một hai câu nêu lý do và chỉ chỗ cụ thể trong bài. errors: tối đa 15 lỗi quan trọng nhất; wrong chép nguyên văn chỗ sai trong bài, right là chỗ đã sửa, why ngắn gọn. corrected: cả bài sau khi sửa lỗi, giữ ý và giọng của người viết, không viết lại hay hơn mức cần. summary: hai ba câu nhận xét chung, nêu một điểm làm tốt trước. tips: tối đa ba việc nên làm khi viết lại. Bài lạc đề, không phải tiếng Đức hoặc chỉ chép lại đề thì mọi tiêu chí 0 điểm và nói rõ ở summary. Bài viết: <input>{text}</input>';

    public function up(): void
    {
        if (DB::table('ai_prompts')->where('kind', 'write')->exists() || ! DB::table('ai_prompts')->exists()) {
            return;
        }

        $tra = DB::table('ai_prompts')->where('kind', 'lookup')->where('is_active', 1)->value('model');
        DB::table('ai_prompts')->insert([
            'kind' => 'write', 'version' => 1, 'model' => is_string($tra) ? $tra : 'gemini-3.1-flash-lite',
            'system_prompt' => PromptBan2::DAU.self::SHAPE, 'user_template' => self::MAU,
            'max_tokens' => 4000, 'temperature' => 0.20, 'is_active' => 1, 'created_at' => time(),
        ]);
    }

    public function down(): void
    {
        DB::table('ai_prompts')->where('kind', 'write')->delete();
    }
};
