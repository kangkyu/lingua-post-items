import { describe, it, expect, afterEach } from 'vitest';
import { isAdmin } from '../lib/admins.js';

describe('isAdmin', () => {
  const original = process.env.ADMIN_USER_IDS;
  afterEach(() => { process.env.ADMIN_USER_IDS = original; });

  it('is true only for the ids listed', () => {
    process.env.ADMIN_USER_IDS = '3, 7';
    expect(isAdmin({ id: 3 })).toBe(true);
    expect(isAdmin({ id: 7 })).toBe(true);
    expect(isAdmin({ id: 4 })).toBe(false);
  });

  it('is false for everyone when none are listed', () => {
    delete process.env.ADMIN_USER_IDS;
    expect(isAdmin({ id: 1 })).toBe(false);
    process.env.ADMIN_USER_IDS = '';
    expect(isAdmin({ id: 0 })).toBe(false);
  });

  it('is false with no user', () => {
    process.env.ADMIN_USER_IDS = '1';
    expect(isAdmin(null)).toBe(false);
  });

  it('ignores anything that is not an id', () => {
    process.env.ADMIN_USER_IDS = 'abc,,1.5,-2,0';
    expect(isAdmin({ id: 0 })).toBe(false);
    expect(isAdmin({ id: -2 })).toBe(false);
  });
});
