<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Test không cần file build của Vite.
        $this->withoutVite();

        // Bản dịch thật của khoá học không lẫn vào mẫu thử; test nào cần thì tự đặt thư mục
        config(['lernweb.ban_dich' => null]);
    }
}
