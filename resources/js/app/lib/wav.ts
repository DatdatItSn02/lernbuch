// WAV PCM 16 bit, 16.000 Hz, một kênh: dạng máy chủ nhận ở POST /ai/phat-am (app/Support/PhatAm/Wav.php). Hàm thuần, test được.

export const TAN_SO = 16000;

/** Mẫu âm thanh (−1 đến 1, ngoài khoảng thì kẹp) → file WAV: đầu 44 byte rồi dữ liệu PCM 16 bit little-endian. */
export function maHoaWav(mau: Float32Array): Uint8Array {
    const dai = mau.length * 2;
    const ra = new Uint8Array(44 + dai);
    const v = new DataView(ra.buffer);
    const chu = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));

    chu(0, 'RIFF');
    v.setUint32(4, 36 + dai, true);
    chu(8, 'WAVE');
    chu(12, 'fmt ');
    v.setUint32(16, 16, true); // cỡ khối fmt
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, 1, true); // một kênh
    v.setUint32(24, TAN_SO, true);
    v.setUint32(28, TAN_SO * 2, true); // byte mỗi giây
    v.setUint16(32, 2, true); // byte mỗi mẫu
    v.setUint16(34, 16, true);
    chu(36, 'data');
    v.setUint32(40, dai, true);

    for (let i = 0; i < mau.length; i++) {
        const s = Math.max(-1, Math.min(1, Number.isFinite(mau[i]) ? mau[i] : 0));
        v.setInt16(44 + i * 2, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
    }

    return ra;
}

/** Byte → base64 (chia đoạn để không vượt giới hạn tham số của String.fromCharCode). */
export function sangBase64(bytes: Uint8Array): string {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
}
