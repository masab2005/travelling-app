import { describe, expect, it } from '@jest/globals';
import type { MockUser } from '../../types/user';
import { checkLogin, validateSignup } from '../auth';

const users: MockUser[] = [
  {
    id: 'demo',
    name: 'Demo traveller',
    email: 'demo@safesafar.app',
    password: 'demo1234',
  },
  {
    id: 'masab',
    name: 'Muhammad Masab',
    email: 'masab@safesafar.app',
    password: 'hunza2026',
  },
];

describe('checkLogin', () => {
  it('accepts a correct email and password', () => {
    expect(checkLogin('demo@safesafar.app', 'demo1234', users)).toEqual({
      ok: true,
      user: users[0],
    });
  });

  it('rejects a wrong password', () => {
    expect(checkLogin('demo@safesafar.app', 'wrong', users)).toEqual({
      ok: false,
    });
  });

  it('rejects an unknown email', () => {
    expect(checkLogin('nobody@safesafar.app', 'demo1234', users)).toEqual({
      ok: false,
    });
  });

  it('ignores case and surrounding spaces in the email', () => {
    expect(checkLogin('  Demo@SafeSafar.app ', 'demo1234', users).ok).toBe(true);
  });

  it('rejects an empty email or password', () => {
    expect(checkLogin('', 'demo1234', users)).toEqual({ ok: false });
    expect(checkLogin('demo@safesafar.app', '', users)).toEqual({ ok: false });
  });
});

describe('validateSignup', () => {
  it('accepts a new name, email and password', () => {
    expect(
      validateSignup('New Traveller', 'new@safesafar.app', 'secret1', users),
    ).toEqual({ ok: true });
  });

  it('reports every empty field at once', () => {
    expect(validateSignup('', '', '', users)).toEqual({
      ok: false,
      errors: {
        name: 'Enter your full name.',
        email: 'Enter your email address.',
        password: 'Enter a password.',
      },
    });
  });

  it('rejects an email that does not look like an email', () => {
    expect(
      validateSignup('New Traveller', 'not-an-email', 'secret1', users),
    ).toEqual({
      ok: false,
      errors: {
        email: 'That email does not look right. Check it and try again.',
      },
    });
  });

  it('rejects an email that already has an account', () => {
    expect(
      validateSignup('Someone Else', 'demo@safesafar.app', 'secret1', users),
    ).toEqual({
      ok: false,
      errors: {
        email: 'An account with this email already exists. Log in instead.',
      },
    });
  });

  it('treats the duplicate check as case-insensitive', () => {
    expect(
      validateSignup('Someone Else', 'Demo@SafeSafar.app', 'secret1', users),
    ).toEqual({
      ok: false,
      errors: {
        email: 'An account with this email already exists. Log in instead.',
      },
    });
  });
});
