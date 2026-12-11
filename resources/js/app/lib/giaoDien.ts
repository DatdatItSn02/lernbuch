/** Giao diện L đang bật không (máy chủ đặt <html data-skin="l">, xem App\Support\GiaoDien). */
export const laGiaoDienL = (): boolean => document.documentElement.dataset.skin === 'l';
