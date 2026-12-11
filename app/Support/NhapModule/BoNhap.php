<?php

namespace App\Support\NhapModule;

use App\Models\User;

/**
 * Bộ nhập JSON của một module nội dung (việc từ, nghe, đọc D2). Mỗi mục chỉ tạo mới ở trạng thái nháp; mục đã có (theo khoá)
 * thì bỏ qua. Khuôn, luật và ví dụ cũng là nguồn của file hướng dẫn cho AI (HuongDanAi::choModule), nên không lệch với code.
 */
interface BoNhap
{
    /** Mã module trong file: reading, listening, writing, speaking, exam, path. */
    public function ma(): string;

    /** Tên tiếng Việt (tiêu đề file hướng dẫn, thông báo). */
    public function ten(): string;

    /** Số mục tối đa một file. */
    public function toiDa(): int;

    /**
     * JSON Schema rút gọn cho một mục (kiểm bằng KhuonTep::kiem); mỗi trường có description.
     *
     * @return array<string, mixed>
     */
    public function khuon(): array;

    /**
     * Luật ngoài khuôn, bằng chữ, đưa vào file hướng dẫn.
     *
     * @return list<string>
     */
    public function luat(): array;

    /**
     * Hai mục hợp lệ làm ví dụ (kiểm và nhập được trên database có nội dung mẫu).
     *
     * @return list<array<string, mixed>>
     */
    public function viDu(): array;

    /**
     * Lỗi ngoài khuôn của một mục đã qua khuôn.
     *
     * @param  array<string, mixed>  $muc
     * @return list<array{duong: string, chu: string}> đường dẫn trong mục (vd questions/1/answer)
     */
    public function kiem(array $muc): array;

    /**
     * Khoá trùng của mục (so trong file và với dòng đã có).
     *
     * @param  array<string, mixed>  $muc
     */
    public function khoa(array $muc): string;

    /** @param  array<string, mixed>  $muc */
    public function daCo(array $muc): bool;

    /** @param  array<string, mixed>  $muc */
    public function ghi(array $muc, User $nguoi, ?int $nguon): void;
}
