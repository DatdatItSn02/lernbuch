import type { BangGoi, Goi, QuyenLoiGoi } from '../app/lib/goi';
import type { Toi } from '../app/state/taiKhoan';
import { toiMau } from './fakeApi';

/** Quyền lợi mẫu của hai gói (giống số trong seeder). */
export const QL_FREE: QuyenLoiGoi = {
    levels: [1],
    sample_topics: 3,
    modes: ['flashcard', 'quiz', 'typing', 'match'],
    offline: false,
    custom_decks: 3,
    dictation_links: 2,
    exam_prep: 1,
    ai_daily: 5,
    pron_daily: 10,
    writing_daily: 1,
    speaking_daily: 1,
    transcribe_daily: 0,
    subtitle_fetches: 3,
};

export const QL_PREMIUM: QuyenLoiGoi = {
    levels: [1, 2, 3, 4],
    sample_topics: -1,
    modes: ['flashcard', 'quiz', 'listening', 'typing', 'match', 'mixed', 'sentence'],
    offline: true,
    custom_decks: -1,
    dictation_links: -1,
    exam_prep: -1,
    ai_daily: 50,
    pron_daily: 100,
    writing_daily: 5,
    speaking_daily: 5,
    transcribe_daily: 3,
    subtitle_fetches: 30,
};

export const GOI_FREE: Goi = { code: 'free', name: 'Free', tier: 1, ends_at: null, open_access: false, entitlements: QL_FREE };
export const GOI_PREMIUM: Goi = { code: 'premium_1m', name: 'Premium 1 tháng', tier: 2, ends_at: 1798736400, open_access: false, entitlements: QL_PREMIUM };
export const GOI_BETA: Goi = { code: 'premium_12m', name: 'Premium 12 tháng', tier: 2, ends_at: null, open_access: true, entitlements: QL_PREMIUM };

export const toiFree = (doi: Partial<Toi> = {}) => toiMau({ plan: GOI_FREE, ...doi });
export const toiPremium = (doi: Partial<Toi> = {}) => toiMau({ plan: GOI_PREMIUM, ...doi });
export const toiBeta = (doi: Partial<Toi> = {}) => toiMau({ plan: GOI_BETA, ...doi });

export function bangGoi(doi: Partial<BangGoi> = {}): BangGoi {
    return {
        plan: GOI_FREE,
        compare: { free: { name: 'Free', entitlements: QL_FREE }, premium: { name: 'Premium', entitlements: QL_PREMIUM } },
        offers: [],
        ...doi,
    };
}
