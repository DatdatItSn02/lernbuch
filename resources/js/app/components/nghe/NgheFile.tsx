// Giao diện L, đợt 27e: file âm thanh của khoá học và bài tập, dùng điều khiển của trình duyệt kèm dãy mốc tốc độ chung.
import { useEffect, useRef } from 'react';
import { useTocDo } from '../../lib/tocDo';
import { ChonTocDo } from './ChonTocDo';

export function NgheFile({ src, nhan, nen = 'sang', className = '' }: { src: string; nhan: string; nen?: 'sang' | 'toi'; className?: string }) {
    const audio = useRef<HTMLAudioElement>(null);
    const [tocDo, datTocDo] = useTocDo();
    useEffect(() => {
        const a = audio.current;
        if (!a) return;
        // defaultPlaybackRate: trình duyệt đưa tốc độ về mức này khi nạp file
        a.defaultPlaybackRate = tocDo;
        a.playbackRate = tocDo;
    }, [tocDo, src]);
    return (
        <div className={`space-y-2.5 ${className}`}>
            <audio ref={audio} controls preload="none" src={src} aria-label={nhan} className="w-full" />
            <ChonTocDo tocDo={tocDo} onDoi={datTocDo} nen={nen} />
        </div>
    );
}
