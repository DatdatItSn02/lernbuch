import type { TheHoc } from '../../lib/hoc';
import { useTaiKhoan } from '../../state/taiKhoan';
import { GiaiThichTrongPhien } from './GiaiThichAi';

/** Bật tuỳ chọn tự giải thích, vừa trả lời sai, và còn lượt AI theo hồ sơ: tự gọi AI. */
export function nenTuGiaiThich(toi: ReturnType<typeof useTaiKhoan>['toi'], sai: boolean): boolean {
    const ai = toi?.ai;
    if (!sai || !toi?.settings.ai_auto_explain || ai?.state !== 'ready') return false;
    return ai.limit < 0 || ai.used < ai.limit;
}

/**
 * Giải thích từ ngay trong phiên học (mặt sau thẻ, sau khi trả lời). Hiện khi AI dùng được cho tài khoản, hoặc khi thẻ đã có lời giải thích
 * lưu sẵn cho mọi người (khi đó hiện luôn, không phải bấm: 02/01/2027). Thẻ tự viết không có.
 */
export function NutGiaiThichTu({ the, sai = false }: { the: Pick<TheHoc, 'id' | 'own' | 'ai_explained'>; sai?: boolean }) {
    const { toi } = useTaiKhoan();
    if (the.own || (toi?.ai.state !== 'ready' && !the.ai_explained)) return null;
    return <GiaiThichTrongPhien cardId={the.id} tuDong={nenTuGiaiThich(toi, sai)} coSan={the.ai_explained === true} />;
}
