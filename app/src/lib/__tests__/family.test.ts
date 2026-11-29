import { formatInviteCode, inviteCodeFromPath, normalizeInviteCode, pendingInvite } from '@/lib/family';
import { redirectSystemPath } from '@/app/+native-intent';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}), removeItem: jest.fn(async () => {}) }));
jest.mock('@/lib/auth/tokens', () => ({ authedRequest: jest.fn() }));

beforeEach(() => pendingInvite.clear());

test('normalises typed codes the way the API does', () => {
  expect(normalizeInviteCode(' k7px4-mq29t ')).toBe('K7PX4MQ29T');
  expect(formatInviteCode('k7px4mq29t')).toBe('K7PX4-MQ29T');
});

test.each([
  ['nappa://invite/K7PX4MQ29T', 'K7PX4MQ29T'],
  ['https://babytracker.madebyidia.com/invite/k7px4-mq29t', 'K7PX4MQ29T'],
  ['/invite/K7PX4MQ29T?utm=x', 'K7PX4MQ29T'],
  ['invite/K7PX4MQ29T/', 'K7PX4MQ29T'],
  ['/invite/SHORT', null],
  ['/today', null],
  ['/family/invite', null],
])('reads the code from %s', (path, code) => {
  expect(inviteCodeFromPath(path)).toBe(code);
});

test('invite links are parked until sign-in; other links pass through', () => {
  expect(redirectSystemPath({ path: '/today', initial: true })).toBe('/today');
  expect(pendingInvite.get()).toBeNull();

  expect(redirectSystemPath({ path: 'nappa://invite/K7PX4MQ29T', initial: true })).toBe('/');
  expect(pendingInvite.get()).toBe('K7PX4MQ29T');

  expect(redirectSystemPath({ path: 'nappa://invite/ABCDE23456', initial: false })).toBeNull();
  expect(pendingInvite.get()).toBe('ABCDE23456');
});
