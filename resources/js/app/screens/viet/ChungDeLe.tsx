import type { ReactNode } from "react";
import { DeBai, KhungLam } from "../../components/KhungLam";
import { bia } from "../../lib/bia";
import type { DeVietChiTiet, LanNop } from "../../lib/viet";
import { so, t } from "../../i18n";

export const LE = "px-5 md:px-8";
export const NUT_CHINH =
    "inline-flex min-h-11 items-center justify-center rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60";
export const NUT_VIEN =
    "inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60";

/** Khung chung của đề biểu mẫu và viết lại câu (Đức–Anh đợt 5): về danh sách, tên đề, đề bài, lần nộp gần nhất. */
export function KhungDeLe({
    de,
    phu,
    children,
}: {
    de: DeVietChiTiet;
    phu: string;
    children: ReactNode;
}) {
    const lan: LanNop | undefined = de.submissions[0];
    return (
        <KhungLam
            anh={bia("lt-viet")}
            ve={{ to: "/viet", nhan: t("baiViet.veDanhSach") }}
            ten={de.title}
            nhan={[
                de.level,
                phu,
                lan &&
                    t("baiViet.daNop", {
                        n: de.submissions.length,
                        x: so(lan.score),
                        m: so(lan.max),
                    }),
            ]}
            de={
                <DeBai
                    de={de.prompt}
                    y={[]}
                    nhanY=""
                    them={
                        de.note && (
                            <p className="mt-3 text-label text-on-box-2">{de.note}</p>
                        )
                    }
                />
            }
        >
            {children}
        </KhungLam>
    );
}
