import type { AnhNgay } from '../app/lib/anhNgay';
import type { TheTomTat } from '../app/lib/noiDung';
import { CAC_THE } from './noiDungGia';

/** Ảnh của ngày giả (giao diện L, đợt 4): 3 từ, hai từ có thẻ (das Brötchen, das Brot), một từ không có thẻ. */
export function anhMau(doi: Partial<AnhNgay> = {}): AnhNgay {
    const theCua = (id: number): TheTomTat => {
        const x = CAC_THE.find((c) => c.id === id)!;
        return { id: x.id, collection: x.collection, front: x.front, article: x.article, word: x.word, gender: x.gender, pos: x.pos, forms: x.forms,
            level: x.level, image: x.image, meanings: x.meanings, audio: x.audio, starred: x.starred };
    };
    return {
        day: 20261127,
        title: 'Tiệm bánh buổi sáng',
        place: 'München',
        alt: 'Quầy bánh mì trong một tiệm bánh',
        src: { '480': '/anh-ngay/p1-480.jpg', '960': '/anh-ngay/p1-960.jpg', '1920': '/anh-ngay/p1-1920.jpg' },
        width: 1920,
        height: 1280,
        focus: { x: 50, y: 50 },
        words: [
            { front: 'das Brötchen', meaning: 'bánh mì nhỏ', x: 30, y: 40, main: false, card: theCua(1) },
            { front: 'das Brot', meaning: 'bánh mì', x: 60, y: 50, main: true, card: theCua(2) },
            { front: 'der Ofen', meaning: 'cái lò', x: 80, y: 20, main: false, card: null },
        ],
        ...doi,
    };
}
