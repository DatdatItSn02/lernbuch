@extends('layouts.tai-khoan')

@section('tieu-de', 'Terms of use')

@section('noi-dung')
    @include('phap-ly._dau', ['nhanPhienBan' => 'Version', 'nhanNhap' => 'Draft, not yet reviewed by a lawyer.'])
    <div class="phap-ly mt-6 space-y-4 text-body">
        <h2 class="pt-4 text-title font-bold">What Lernbuch is</h2>
        <p>Lernbuch is a website for learning German: flashcards, grammar, exercises and a few AI tools. By using Lernbuch you agree to the terms below.</p>

        <h2 class="pt-4 text-title font-bold">A trial service</h2>
        <p>Lernbuch is in a free trial phase. Features may change, pause or stop. We announce major changes in advance on the website or by email.</p>

        <h2 class="pt-4 text-title font-bold">Your account</h2>
        <p>One account per person. You keep your password safe and are responsible for what happens in your account. If someone else uses it, change your password and tell us.</p>

        <h2 class="pt-4 text-title font-bold">What you must not do</h2>
        <p>Do not disrupt or slow down the website, do not scrape or copy content in bulk, do not get around the AI limits, and do not use the AI to produce illegal or harmful content.</p>

        <h2 class="pt-4 text-title font-bold">Learning content</h2>
        <p>The learning content belongs to Lernbuch and to the sources named on each item. Use it for your own study; do not republish or resell it.</p>

        <h2 class="pt-4 text-title font-bold">AI can be wrong</h2>
        <p>AI answers and machine translations can be wrong. They help you learn; they do not replace a teacher or official material. Machine translations are marked "not yet reviewed" until a person has checked them.</p>

        <h2 class="pt-4 text-title font-bold">Suspending and deleting accounts</h2>
        <p>We may suspend accounts that break these terms. You can delete your own account at any time in Settings; it is deleted permanently after {{ $choXoa }} days.</p>

        <h2 class="pt-4 text-title font-bold">Contact</h2>
        <p>Questions about these terms: <a href="mailto:{{ $lienHe }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ $lienHe }}</a>. See also the <a href="{{ route('quyen-rieng-tu') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">Privacy policy</a>.</p>
    </div>
@endsection
