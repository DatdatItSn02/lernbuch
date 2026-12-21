/** Số có dấu chấm ngăn nghìn (giá tiền đồng, cả khi giao diện tiếng Anh). */
export const giaTien = (n: number) => String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
