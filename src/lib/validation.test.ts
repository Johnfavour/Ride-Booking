import { describe, expect, it } from 'vitest';
import { isValidPhone } from './validation';

describe('isValidPhone', () => {
  it.each([
    '+234 801 234 5678',
    '+2348012345678',
    '0801 234 5678',
    '08012345678',
    '(0801) 234-5678',
    '+44 20 7946 0958',
    '1234567',
  ])('accepts %s', (v) => expect(isValidPhone(v)).toBe(true));

  it.each([
    ['too short', '12345'],
    ['too long', '+1234567890123456'],
    ['letters', '0801abc5678'],
    ['empty', ''],
    ['a plus in the middle', '0801+2345678'],
    ['only symbols', '+ - ( )'],
  ])('rejects %s', (_name, v) => expect(isValidPhone(v)).toBe(false));
});