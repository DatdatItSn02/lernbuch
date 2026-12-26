import { useSyncExternalStore } from 'react';
import { coBoGiong } from './giongDoc';
import { canSpeak, germanVoice } from './speech';

const theoDoi = (f: () => void) => {
    if (!canSpeak()) return () => {};
    const s = window.speechSynthesis;
    s.addEventListener?.('voiceschanged', f);
    return () => s.removeEventListener?.('voiceschanged', f);
};
const coGiong = () => coBoGiong() || (canSpeak() && germanVoice() !== undefined);

/** Có giọng đọc tiếng Đức không: bộ giọng của web, hay giọng của máy (Chrome nạp danh sách trễ một nhịp nên phải theo dõi). */
export const useCoGiongDuc = (): boolean => useSyncExternalStore(theoDoi, coGiong, () => false);

/** Có bài mẫu để phát không: file âm thanh của thẻ, bộ giọng của web hay giọng của máy (đợt 27f: không có mẫu thì không mời ghi âm). */
export const useCoMau = (url?: string | null): boolean => useCoGiongDuc() || !!url;
