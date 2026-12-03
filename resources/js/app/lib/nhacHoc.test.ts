import { afterEach, describe, expect, it } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { caiPushGia, goPushGia } from '../../test/pushGia';
import { batPush, GIO_NHAC, hoTroPush, khoaSangByte, tatPush } from './nhacHoc';

// G3 tuần 7, mục tự kiểm 14 (phần thư viện): bật, tắt thông báo trên máy này.

const KHOA = 'BAk'; // base64url của [4, 9]

afterEach(() => goPushGia());

const tuyen = () => giaApi({ 'POST /api/v1/nhac-hoc/thiet-bi': () => ({ status: 201, json: { data: {} } }), 'DELETE /api/v1/nhac-hoc/thiet-bi': () => ({ json: { data: {} } }) });

describe('nhắc học: web push của máy này', () => {
    it('khoá base64url sang byte; giờ chọn được 05:00 đến 23:30 cách 30 phút', () => {
        expect([...khoaSangByte(KHOA)]).toEqual([4, 9]);
        expect([...khoaSangByte('_-8')]).toEqual([255, 239]);
        expect(GIO_NHAC[0]).toBe('05:00');
        expect(GIO_NHAC[1]).toBe('05:30');
        expect(GIO_NHAC.at(-1)).toBe('23:30');
        expect(GIO_NHAC).toHaveLength(38);
    });

    it('trình duyệt không có push, hoặc không có service worker: khong-ho-tro, không gọi máy chủ', async () => {
        const goi = tuyen();
        expect(hoTroPush()).toBe(false);
        expect(await batPush(KHOA)).toBe('khong-ho-tro');
        caiPushGia({ coSw: false });
        expect(await batPush(KHOA)).toBe('khong-ho-tro');
        expect(goi).toHaveLength(0);
    });

    it('bị chặn quyền: bi-chan, không đăng ký', async () => {
        const g = caiPushGia({ quyen: 'denied' });
        expect(await batPush(KHOA)).toBe('bi-chan');
        expect(g.subscribe).not.toHaveBeenCalled();
    });

    it('bật: đăng ký với khoá của máy chủ rồi gửi lên; máy đã đăng ký đúng khoá thì không đăng ký lại', async () => {
        const goi = tuyen();
        const g = caiPushGia();
        expect(await batPush(KHOA)).toBe('bat');
        expect(g.subscribe).toHaveBeenCalledWith(expect.objectContaining({ userVisibleOnly: true }));
        expect([...g.subscribe.mock.calls[0][0].applicationServerKey]).toEqual([4, 9]);
        expect(goi.map((x) => [x.method, x.url, x.body])).toEqual([
            ['POST', '/api/v1/nhac-hoc/thiet-bi', { endpoint: 'https://fcm.googleapis.com/fcm/send/moi', keys: { p256dh: 'BPkhoa', auth: 'xac-thuc' } }],
        ]);
        expect(await batPush(KHOA)).toBe('bat');
        expect(g.subscribe).toHaveBeenCalledTimes(1);
    });

    it('khoá máy chủ đổi: bỏ đăng ký cũ rồi đăng ký lại', async () => {
        tuyen();
        const g = caiPushGia({ coDangKy: true, khoaCu: true });
        expect(await batPush(KHOA)).toBe('bat');
        expect(g.unsubscribe).toHaveBeenCalledWith('https://fcm.googleapis.com/fcm/send/cu');
        expect(g.subscribe).toHaveBeenCalledTimes(1);
    });

    it('máy chủ lỗi khi gửi đăng ký: loi', async () => {
        giaApi({ 'POST /api/v1/nhac-hoc/thiet-bi': () => ({ status: 422, json: { code: 'push_khong_nhan', message: '' } }) });
        caiPushGia();
        expect(await batPush(KHOA)).toBe('loi');
    });

    it('tắt: bỏ đăng ký trên máy và báo máy chủ xoá đúng endpoint; chưa đăng ký thì không gọi gì', async () => {
        const goi = tuyen();
        const g = caiPushGia({ coDangKy: true });
        await tatPush();
        expect(g.unsubscribe).toHaveBeenCalled();
        expect(goi.map((x) => [x.method, x.body])).toEqual([['DELETE', { endpoint: 'https://fcm.googleapis.com/fcm/send/cu' }]]);
        await tatPush();
        expect(goi).toHaveLength(1);
    });
});
