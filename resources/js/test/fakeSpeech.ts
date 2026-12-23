import { vi } from 'vitest';

/** Giọng đọc giả cho test: cancel() huỷ câu đang đọc như trình duyệt thật (lỗi "interrupted"). */
export class FakeUtterance {
    text: string;
    lang = '';
    voice: unknown = null;
    rate = 1;
    onend: (() => void) | null = null;
    onboundary: ((e: { name: string; charIndex: number }) => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    constructor(text: string) {
        this.text = text;
    }
}

export function fakeSpeech(dsGiong: { lang: string; name: string; localService?: boolean }[] = [{ lang: 'de-DE', name: 'Anna' }]) {
    // Giọng thật có localService: true là giọng cài trên máy, false là giọng qua mạng (vd giọng Google của Chrome)
    let voices = dsGiong.map((v) => ({ localService: true, ...v }));
    const nghe = new Set<() => void>();
    const spoken: FakeUtterance[] = [];
    let current: FakeUtterance | null = null;
    const end = (fn: (u: FakeUtterance) => void) => {
        const u = current;
        current = null;
        if (u) fn(u);
    };
    const synth = {
        spoken,
        get speaking() {
            return current !== null;
        },
        getVoices: () => voices,
        addEventListener: (ten: string, f: () => void) => void (ten === 'voiceschanged' && nghe.add(f)),
        removeEventListener: (_ten: string, f: () => void) => void nghe.delete(f),
        /** Trình duyệt nạp xong (hay đổi) danh sách giọng: Chrome báo trễ một nhịp sau khi mở trang. */
        doiGiong: (ds: { lang: string; name: string; localService?: boolean }[]) => {
            voices = ds.map((v) => ({ localService: true, ...v }));
            nghe.forEach((f) => f());
        },
        speak: (u: FakeUtterance) => {
            spoken.push(u);
            current = u;
        },
        cancel: () => end((u) => u.onerror?.({ error: 'interrupted' })),
        /** Câu đang đọc đọc xong. */
        finish: () => end((u) => u.onend?.()),
        /** Trình duyệt báo đọc tới chữ bắt đầu ở ký tự k. */
        boundary: (k: number) => current?.onboundary?.({ name: 'word', charIndex: k }),
        /** Câu đang đọc gặp lỗi thật của trình duyệt. */
        fail: (error: string) => end((u) => u.onerror?.({ error })),
    };
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    return synth;
}
