// Dữ liệu mẫu ở resources/js/test/ nhập `vi` của vitest; trang xem thử chạy trong trình duyệt nên thay bằng bản rỗng này.
export const vi = { fn: (f?: unknown) => f ?? (() => {}), stubGlobal() {}, spyOn() {} };
