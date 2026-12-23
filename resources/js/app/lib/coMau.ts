import { useSyncExternalStore } from 'react';
import { canSpeak, germanVoice } from './speech';

const theoDoi = (f: () => void) => {
    if (!canSpeak()) return () => {};
    const s = window.speechSynthesis;
    s.addEventListener?.('voiceschanged', f);
    return () => s.removeEventListener?.('voiceschanged', f);
};
const coGiong = () => canSpeak() && germanVoice() !== undefined;

/** Máy này có giọng đọc tiếng Đức không. Chrome nạp danh sách giọng trễ một nhịp nên phải theo dõi. */
export const useCoGiongDuc = (): boolean => useSyncExternalStore(theoDoi, coGiong, () => false);

/** Có bài mẫu để phát không: file âm thanh của thẻ, hay giọng tiếng Đức của máy (đợt 27f: không có mẫu thì không mời ghi âm). */
export const useCoMau = (url?: string | null): boolean => useCoGiongDuc() || !!url;
