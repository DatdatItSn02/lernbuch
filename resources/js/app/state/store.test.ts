import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { datNgonNgu } from '../i18n';
import { SETTINGS_KEY, canPersist, defaultSettings, doiTiengNghia, initialState, loadSettings, macDinhTheoTieng, reducer, sanitizeSettings, seasonOf, useStore } from './store';

describe('cài đặt lưu trên trình duyệt', () => {
    it('chưa lưu gì thì dùng mặc định của tiếng giao diện', () => {
        expect(loadSettings()).toEqual(macDinhTheoTieng('vi'));
    });

    it('JSON hỏng thì dùng mặc định', () => {
        window.localStorage.setItem(SETTINGS_KEY, '{"theme":');
        expect(loadSettings()).toEqual(macDinhTheoTieng('vi'));
    });

    it('giữ giá trị đúng, bỏ giá trị lạ', () => {
        expect(
            sanitizeSettings({ theme: 'dark', fontSize: 'xl', season: 'winter', newPerSession: '20', langs: { vi: false, zh: 1 }, them: 'rác' }),
        ).toEqual({ ...defaultSettings, theme: 'dark', season: 'winter', langs: { vi: false, en: true, zh: true } });
    });

    it('không phải object (null, mảng chuỗi, số) thì về mặc định', () => {
        expect(sanitizeSettings(null)).toEqual(defaultSettings);
        expect(sanitizeSettings('dark')).toEqual(defaultSettings);
        expect(sanitizeSettings(42)).toEqual(defaultSettings);
        expect(sanitizeSettings({ langs: null })).toEqual(defaultSettings);
    });

    it('nhận đủ các số từ mới hợp lệ, kể cả "all"', () => {
        for (const n of [10, 20, 30, 50, 100, 'all'] as const) {
            expect(sanitizeSettings({ newPerSession: n }).newPerSession).toBe(n);
        }
        expect(sanitizeSettings({ newPerSession: 0 }).newPerSession).toBe(10);
    });

    it('canPersist báo đúng khi localStorage ghi được', () => {
        expect(canPersist()).toBe(true);
    });
});

describe('reducer', () => {
    it('cài đặt gộp phần đổi, không sửa trạng thái cũ', () => {
        const s0 = initialState();
        const s1 = reducer(s0, { type: 'settings', patch: { theme: 'dark' } });
        expect(s1.settings).toEqual({ ...defaultSettings, theme: 'dark' });
        expect(s0.settings).toEqual(defaultSettings);
        expect(reducer(s1, { type: 'settings', patch: { newPerSession: 'all' } }).settings).toEqual({ ...defaultSettings, theme: 'dark', newPerSession: 'all' });
    });

    it('việc lạ thì giữ nguyên trạng thái', () => {
        const s0 = initialState();
        expect(reducer(s0, { type: 'khac' } as never)).toBe(s0);
    });
});

describe('mùa theo tháng', () => {
    it.each([
        [0, 'winter'], [1, 'winter'], [2, 'spring'], [4, 'spring'], [5, 'summer'], [7, 'summer'],
        [8, 'autumn'], [10, 'autumn'], [11, 'winter'],
    ] as const)('tháng %i (đếm từ 0) là %s', (m, season) => {
        expect(seasonOf(new Date(2026, m, 15))).toBe(season);
    });
});

it('useStore ngoài StoreProvider thì báo lỗi rõ ràng', () => {
    expect(() => renderHook(() => useStore())).toThrow('useStore cần nằm trong StoreProvider');
});

describe('mặc định theo tiếng giao diện', () => {
    afterEach(() => datNgonNgu('vi'));

    it('máy chưa lưu: chỉ bật nghĩa bằng đúng tiếng giao diện, phần khác giữ mặc định', () => {
        expect(macDinhTheoTieng('en').langs).toEqual({ vi: false, en: true, zh: false });
        expect(macDinhTheoTieng('vi')).toEqual({ ...defaultSettings, langs: { vi: true, en: false, zh: false } });
        expect(loadSettings().langs).toEqual({ vi: true, en: false, zh: false });
        datNgonNgu('en');
        expect(loadSettings().langs).toEqual({ vi: false, en: true, zh: false });
    });

    it('cài đặt đã lưu không bị đổi, kể cả khi giao diện là tiếng Anh; dữ liệu hỏng thì về mặc định của tiếng', () => {
        datNgonNgu('en');
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ langs: { vi: true, en: true, zh: true } }));
        expect(loadSettings().langs).toEqual({ vi: true, en: true, zh: true });
        window.localStorage.setItem(SETTINGS_KEY, '{hỏng');
        expect(loadSettings().langs).toEqual({ vi: false, en: true, zh: false });
    });

    it('đổi tiếng giao diện: máy đang chỉ bật đúng tiếng cũ thì đổi theo; người học tự chọn thì để yên; chưa lưu hay bản lưu hỏng thì không lỗi', () => {
        const luu = (langs: object) => window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...defaultSettings, theme: 'dark', langs }));
        luu({ vi: false, en: true, zh: false });
        doiTiengNghia('en', 'vi');
        expect(loadSettings()).toMatchObject({ theme: 'dark', langs: { vi: true, en: false, zh: false } });
        doiTiengNghia('vi', 'en');
        expect(loadSettings().langs).toEqual({ vi: false, en: true, zh: false });

        for (const tuChon of [{ vi: true, en: true, zh: false }, { vi: false, en: false, zh: false }, { vi: true, en: false, zh: false }]) {
            luu(tuChon);
            doiTiengNghia('en', 'vi');
            expect(loadSettings().langs).toEqual(tuChon);
        }

        window.localStorage.removeItem(SETTINGS_KEY);
        doiTiengNghia('en', 'vi');
        expect(window.localStorage.getItem(SETTINGS_KEY)).toBeNull();
        window.localStorage.setItem(SETTINGS_KEY, '{hỏng');
        expect(() => doiTiengNghia('en', 'vi')).not.toThrow();
    });
});
