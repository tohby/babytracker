/// <reference types="jest" />
import { formatDuration } from '@/lib/format';

// The real '@/i18n' loads ESM Intl polyfills Jest can't run; use a plain i18next with the real en strings.
/* eslint-disable @typescript-eslint/no-require-imports -- jest.mock factories can't use imports */
jest.mock('@/i18n', () => {
  const i18next = require('i18next');
  const instance = i18next.createInstance();
  instance.init({ lng: 'en', defaultNS: 'common', resources: { en: { common: require('@/i18n/locales/en/common.json') } }, initImmediate: false });
  return { __esModule: true, default: instance, getDeviceLocale: () => ({ formatLocale: 'en-GB' }) };
});

const M = 60_000;
const H = 60 * M;
const D = 24 * H;

describe('formatDuration', () => {
  it('keeps hours and minutes under a day', () => {
    expect(formatDuration(2 * H + 10 * M)).toBe('2h 10m');
    expect(formatDuration(23 * H + 59 * M)).toBe('23h 59m');
    expect(formatDuration(5 * M, 'long')).toBe('5 minutes');
  });

  it('switches to days from 24 hours', () => {
    expect(formatDuration(D)).toBe('1d');
    expect(formatDuration(D + 5 * H + 30 * M)).toBe('1d 5h');
    expect(formatDuration(2 * D + H, 'short')).toBe('2 days 1 hr');
    expect(formatDuration(D + H, 'long')).toBe('1 day 1 hour');
  });

  it('uses weeks from 7 days (203h is "1w 1d")', () => {
    expect(formatDuration(203 * H)).toBe('1w 1d');
    expect(formatDuration(14 * D)).toBe('2w');
    expect(formatDuration(15 * D, 'long')).toBe('2 weeks 1 day');
  });

  it('uses months from 30 days', () => {
    expect(formatDuration(30 * D)).toBe('1mo');
    expect(formatDuration(45 * D)).toBe('1mo 2w');
    expect(formatDuration(65 * D, 'long')).toBe('2 months');
  });
});
