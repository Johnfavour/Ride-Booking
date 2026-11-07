import { describe, expect, it } from 'vitest';
import { dashboardFor, parseRole, safeNext } from './auth';

describe('dashboardFor', () => {
  it('sends each role to its own dashboard', () => {
    expect(dashboardFor('rider')).toBe('/customer/dashboard');
    expect(dashboardFor('driver')).toBe('/driver/dashboard');
  });
});

describe('parseRole', () => {
  it('only treats "driver" as driver', () => {
    expect(parseRole('driver')).toBe('driver');
    expect(parseRole('rider')).toBe('rider');
    expect(parseRole('admin')).toBe('rider');
    expect(parseRole('DRIVER')).toBe('rider');
    expect(parseRole(null)).toBe('rider');
    expect(parseRole(undefined)).toBe('rider');
  });
});

describe('safeNext', () => {
  it('follows an address inside the person’s own area', () => {
    expect(safeNext('/customer/rides', 'rider')).toBe('/customer/rides');
    expect(safeNext('/customer/book?rebook=abc', 'rider')).toBe('/customer/book?rebook=abc');
    expect(safeNext('/driver/earnings', 'driver')).toBe('/driver/earnings');
    expect(safeNext('/customer', 'rider')).toBe('/customer');
  });

  it('never leaves for another role’s pages', () => {
    expect(safeNext('/driver/earnings', 'rider')).toBe('/customer/dashboard');
    expect(safeNext('/customer/rides', 'driver')).toBe('/driver/dashboard');
    expect(safeNext('/admin/users', 'rider')).toBe('/customer/dashboard');
  });

  it.each([
    ['another site', 'https://evil.example/customer/rides'],
    ['a protocol-relative address', '//evil.example/customer'],
    ['a backslash trick', '/\\evil.example'],
    ['a javascript address', 'javascript:alert(1)'],
    ['a relative path', 'customer/rides'],
    ['a lookalike area', '/customerx/rides'],
    ['an empty value', ''],
  ])('rejects %s', (_name, next) => {
    expect(safeNext(next, 'rider')).toBe('/customer/dashboard');
  });

  it('falls back to the dashboard when there is no address', () => {
    expect(safeNext(null, 'driver')).toBe('/driver/dashboard');
    expect(safeNext(undefined, 'rider')).toBe('/customer/dashboard');
  });
});