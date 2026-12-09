@extends('layouts.tai-khoan')

@section('tieu-de', 'Privacy policy')

@section('noi-dung')
    @include('phap-ly._dau', ['nhanPhienBan' => 'Version', 'nhanNhap' => 'Draft, not yet reviewed by a lawyer.'])
    <div class="phap-ly mt-6 space-y-4 text-body">
        <h2 class="pt-4 text-title font-bold">What we store</h2>
        <ul class="list-disc space-y-1 pl-6">
            <li>Email, name, password (stored hashed only), time zone, interface language.</li>
            <li>Date of birth, if you give it to use the AI features.</li>
            <li>Study progress: cards learned, review schedule, exercise results, notes, your decks and the cards you write, the links and transcripts you paste, dictation results, the texts you have read and your reading quiz scores, the texts you submit and their AI scoring, the transcripts and scores of your speaking attempts (recordings are not stored), your practice test attempts and scores, the learning-path track you choose, lookup history, study streak, coins, badges.</li>
            <li>What you send to the AI and its answers, including AI conversations.</li>
            <li>Sign-in history (kept 90 days), IP address and browser name of signed-in devices.</li>
            <li>Messages you send through Contact and Report a problem.</li>
            <li>Technical errors in the app (error message, page open, browser type), kept 90 days.</li>
        </ul>
        <p>Recordings for pronunciation practice and speaking tasks are only sent for scoring and then discarded; they are not stored on our server, and your speaking recordings stay on your own device. Excerpts of what you send to the AI are deleted from our log after 30 days.</p>

        <h2 class="pt-4 text-title font-bold">When you buy a plan</h2>
        <p>We store the order and receive from the bank through SePay: the amount, time, transfer reference, bank reference code and bank name. We never receive or store card numbers or banking passwords.</p>

        <h2 class="pt-4 text-title font-bold">Why</h2>
        <p>So you can study on any device, to schedule reviews, to send reminders if you turn them on, to answer when you contact us, to keep the website secure, and to see how it is used (totals only; no selling of data, no advertising).</p>

        <h2 class="pt-4 text-title font-bold">Where it is stored, who helps process it</h2>
        <ul class="list-disc space-y-1 pl-6">
            <li>alwaysdata servers in France.</li>
            <li>Google Gemini: what you put in when using the AI (including your texts, the transcripts of your speaking attempts, transcripts, and video addresses when you ask the AI to transcribe a video), and lesson content for machine translation. The consent text in the AI section states whether Lernbuch uses Google's free or paid tier; on the free tier Google may use submitted content to improve its services. The AI only opens after you agree.</li>
            <li>Microsoft Azure: recordings when pronunciation is scored and in speaking tasks (speech recognition and pronunciation scoring).</li>
            <li>YouTube (Google): when you load a video in a listening exercise, your browser connects directly to YouTube to play it and YouTube receives your IP address. We do not send YouTube your account details.</li>
            <li>Supadata: when you use Get subtitles, our server sends the YouTube video address to fetch its existing subtitles. We do not send your account details.</li>
            <li>SePay (Vietnam): when you buy a plan, SePay tells us about the bank transfer into Lernbuch's account.</li>
            <li>Google, when you sign in with Google: we only receive your name and email.</li>
        </ul>
        <p>These providers process data outside Vietnam: alwaysdata in France; Google, Microsoft and Supadata in other countries.</p>

        <h2 class="pt-4 text-title font-bold">Public pages</h2>
        <p>The word and grammar pages that are open to everyone (including search engines) contain only learning content, never any learner's data.</p>

        <h2 class="pt-4 text-title font-bold">Cookies</h2>
        <p>Only the cookies needed to keep you signed in and remember your language. No advertising or tracking cookies.</p>

        <h2 class="pt-4 text-title font-bold">Your rights</h2>
        <ul class="list-disc space-y-1 pl-6">
            <li>See and correct your profile in Settings.</li>
            <li>Download all your data: Settings → Download my data.</li>
            <li>Delete your account: Settings → Delete account. The account is locked at once and deleted permanently after {{ $choXoa }} days. Study data is deleted; we only keep consent records, order records and support messages, linked to an anonymised account.</li>
            <li>Withdraw consent to the AI features in the AI section of the app.</li>
        </ul>

        <h2 class="pt-4 text-title font-bold">Age</h2>
        <p>The AI features are only available from age 18.</p>

        <h2 class="pt-4 text-title font-bold">Contact</h2>
        <p>Questions about your data: <a href="mailto:{{ $lienHe }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">{{ $lienHe }}</a>. See also the <a href="{{ route('dieu-khoan') }}" class="font-semibold text-tim underline underline-offset-4 hover:text-tim-strong">Terms of use</a>.</p>
    </div>
@endsection
