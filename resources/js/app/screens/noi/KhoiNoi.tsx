import type { Khoi } from "../../lib/noi";
import { t, type Khoa } from "../../i18n";

/** Nhãn của khối (do máy chủ đặt khi nhập) → chữ giao diện; nhãn lạ thì không hiện nhãn. */
const NHAN: Record<string, Khoa> = {
    scenario: "boDeNoi.nhan.scenario",
    themes: "boDeNoi.nhan.themes",
    cards: "boDeNoi.nhan.cards",
    extra: "boDeNoi.nhan.extra",
    partner_cards: "boDeNoi.nhan.partner_cards",
    roles: "boDeNoi.nhan.roles",
    positions: "boDeNoi.nhan.positions",
    follow_up: "boDeNoi.nhan.follow_up",
    option: "boDeNoi.nhan.option",
    partner_option: "boDeNoi.nhan.partner_option",
    answer: "boDeNoi.nhan.answer",
    dialogue: "boDeNoi.nhan.dialogue",
    feedback: "boDeNoi.nhan.feedback",
    length_note: "boDeNoi.nhan.length_note",
    note: "boDeNoi.nhan.note",
};

function Nhan({ l, title }: { l: string; title?: string }) {
    const ten = NHAN[l] ? t(NHAN[l]) : null;
    if (!ten && !title) return null;
    return (
        <p className="text-label font-semibold text-ink-2">
            {ten}
            {ten && title ? ": " : null}
            {title && <span lang="de">{title}</span>}
        </p>
    );
}

/** Vẽ dãy khối của một phần bộ đề nói (đề hoặc bài mẫu), đệ quy với nhóm. Nội dung tiếng Đức có lang="de". */
export function KhoiNoi({ ds }: { ds: Khoi[] }) {
    return (
        <div className="space-y-4">
            {ds.map((k, i) => (
                <div key={`${k.k}-${k.l}-${i}`}>
                    {k.k === "text" && (
                        <>
                            <Nhan l={k.l} />
                            <p
                                lang="de"
                                className="mt-1 max-w-prose whitespace-pre-line"
                            >
                                {k.t}
                            </p>
                        </>
                    )}
                    {k.k === "list" && (
                        <>
                            <Nhan l={k.l} />
                            <ul
                                lang="de"
                                className="mt-1 list-disc space-y-1 pl-6"
                            >
                                {k.i.map((x, j) => (
                                    <li key={j}>{x}</li>
                                ))}
                            </ul>
                        </>
                    )}
                    {k.k === "qa" && (
                        <>
                            <Nhan l={k.l} />
                            <dl lang="de" className="mt-1 space-y-2">
                                {k.i.map((x, j) => (
                                    <div key={j}>
                                        <dt className="font-semibold">{x.q}</dt>
                                        <dd className="max-w-prose">{x.a}</dd>
                                    </div>
                                ))}
                            </dl>
                        </>
                    )}
                    {k.k === "dialogue" && (
                        <>
                            <Nhan l={k.l} title={k.title} />
                            <ul lang="de" className="mt-1 space-y-1">
                                {k.turns.map((x, j) => (
                                    <li key={j} className="max-w-prose">
                                        <span className="font-bold">
                                            {x.s}:
                                        </span>{" "}
                                        {x.t}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                    {k.k === "group" && (
                        <div className="border-l-2 border-line-strong pl-4">
                            <Nhan l={k.l} title={k.title} />
                            <div className="mt-2">
                                <KhoiNoi ds={k.b} />
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}
