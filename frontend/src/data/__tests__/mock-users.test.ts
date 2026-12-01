import { describe, expect, it } from '@jest/globals';
import { getMockUsers, parseMockUsers } from '../mock-users';

describe('mock users', () => {
  it('loads the bundled test accounts', () => {
    const users = getMockUsers();
    expect(users.map((user) => user.email)).toContain('demo@safesafar.app');
  });

  it('rejects a file without a users list', () => {
    expect(() => parseMockUsers({})).toThrow();
  });

  it('rejects a user missing a password', () => {
    expect(() =>
      parseMockUsers({
        users: [{ id: 'x', name: 'X', email: 'x@safesafar.app' }],
      }),
    ).toThrow();
  });

  it('rejects an empty users list', () => {
    expect(() => parseMockUsers({ users: [] })).toThrow();
  });
});
