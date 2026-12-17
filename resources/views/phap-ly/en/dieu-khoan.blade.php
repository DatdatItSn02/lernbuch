@extends('layouts.tai-khoan')

@section('tieu-de', 'Terms of use')

@section('noi-dung')
    @include('phap-ly._dau', ['nhanPhienBan' => 'Version', 'nhanNhap' => 'Draft, not yet reviewed by a lawyer.'])
    <div class="phap-ly mt-6 space-y-4 text-body">
        <h2 class="pt-4 text-title font-bold">What Lernbuch is</h2>
        <p>Lernbuch is a website for learning German: flashcards, grammar, exercises, listening, reading, writing, speaking, practice tests, a learning path, and AI tools. By using Lernbuch you agree to the terms below.</p>

        <h2 class="pt-4 text-title font-bold">A trial service</h2>
        <p>Lernbuch is in a free trial phase. Features may change, pause or stop. We announce major changes in advance on the website or by email.</p>

        <h2 class="pt-4 text-title font-bold">Your account</h2>
        <p>One account per person. You keep your password safe and are responsible for what happens in your account. If someone else uses it, change your password and tell us.</p>

        <h2 class="pt-4 text-title font-bold">What you must not do</h2>
        <p>Do not disrupt or slow down the website, do not scrape or copy content in bulk, do not get around the AI limits, and do not use the AI to produce illegal or harmful content. Do not upload illegal content, or content that belongs to someone else when you do not have the right to use it.</p>

        <h2 class="pt-4 text-title font-bold">Learning content</h2>
        <p>The learning content belongs to Lernbuch and to the sources named on each item. Use it for your own study; do not republish or resell it. Authors and licences of open sources are listed on the <a href="{{ route('cong-khai.nguon', ['tieng' => 'en']) }}">Sources and licences page</a>.</p>

        <h2 class="pt-4 text-title font-bold">Content you add</h2>
        <p>Video links, transcripts, the cards you write and your texts are yours, and you are responsible for having the right to use them. Only you can see them. We only process them so that the features work. YouTube videos play in YouTube's own player, under YouTube's terms.</p>

        <h2 class="pt-4 text-title font-bold">Scores and practice tests</h2>
        <p>Scores that the AI gives your writing and speaking, and practice test scores, are estimates for your own study. They are not the score of any exam and not a certificate. Practice tests are written by Lernbuch, not by any exam provider.</p>

        <h2 class="pt-4 text-title font-bold">AI can be wrong</h2>
        <p>AI answers and machine translations can be wrong. They help you learn; they do not replace a teacher or official material. Machine translations are marked "not yet reviewed" until a person has checked them.</p>

        <h2 class="pt-4 text-title font-bold">Buying Premium</h2>
        @if ($nguoiBan)
            <p>Seller: {{ implode(', ', array_filter([$nguoiBan['name'], $nguoiBan['address'], $nguoiBan['tax_id'] !== '' ? 'tax ID '.$nguoiBan['tax_id'] : '', $nguoiBan['phone'] !== '' ? 'phone '.$nguoiBan['phone'] : ''])) }}.</p>
        @endif
        <ul class="list-disc space-y-1 pl-6">
            <li>Prices are in Vietnamese dong and are the final amount you pay. What each plan includes is listed on the <a href="{{ route('cong-khai.gia', ['tieng' => 'en']) }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">pricing page</a>.</li>
            <li>You pay by bank transfer. The plan opens once we receive the full amount with the exact transfer reference. A receipt is sent by email; a receipt is not a tax invoice, so contact us if you need one.</li>
            <li>The period starts when you pay; buying more adds to the end. Plans do not renew and we never charge you automatically. When a plan ends, the account returns to Free and your progress is kept.</li>
            <li>Trial: once per account, no payment needed.</li>
            <li>Coupons follow the conditions of each code and cannot be exchanged for cash.</li>
            <li>Price changes do not affect plans you have already bought. Limits on the AI features may change; we give notice before lowering them.</li>
        </ul>

        <h2 class="pt-4 text-title font-bold">Refunds</h2>
        <p>Ask for a refund through the Contact page within {{ $hoanNgay }} days of paying and you get the full amount back by bank transfer within 7 working days; the plan is then withdrawn. After {{ $hoanNgay }} days there are no refunds, unless Lernbuch stops providing the service or the fault is ours. If you transfer too much, we return the difference.</p>

        <h2 class="pt-4 text-title font-bold">Suspending and deleting accounts</h2>
        <p>We may suspend accounts that break these terms. You can delete your own account at any time in Settings; it is deleted permanently after {{ $choXoa }} days.</p>

        <h2 class="pt-4 text-title font-bold">Contact</h2>
        <p>Questions about these terms: <a href="mailto:{{ $lienHe }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ $lienHe }}</a>. See also the <a href="{{ route('quyen-rieng-tu') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">Privacy policy</a>.</p>
    </div>
@endsection
