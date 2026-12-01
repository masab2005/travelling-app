import rawData from './mock-users.json';
import type { MockUser } from '../types/user';

// Bundled test accounts for the login flow. The JSON is validated at
// load with a hand-written guard: a bad shape throws, and the login
// screen turns that into a designed error view instead of a crash,
// per AGENTS.md.
type RawUser = {
  id: unknown;
  name: unknown;
  email: unknown;
  password: unknown;
};

function isMockUser(value: RawUser): value is MockUser {
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.length > 0 &&
    typeof value.email === 'string' &&
    value.email.length > 0 &&
    typeof value.password === 'string' &&
    value.password.length > 0
  );
}

export function parseMockUsers(data: unknown): MockUser[] {
  if (typeof data !== 'object' || data === null || !('users' in data)) {
    throw new Error('Mock users file must be an object with a users list.');
  }
  const users = (data as { users: unknown }).users;
  if (!Array.isArray(users)) {
    throw new Error('Mock users file must hold a users list.');
  }
  const parsed: MockUser[] = users.map((entry) => {
    if (typeof entry !== 'object' || entry === null) {
      throw new Error('Each mock user must be an object.');
    }
    const candidate = entry as RawUser;
    if (!isMockUser(candidate)) {
      throw new Error('Each mock user needs an id, name, email and password.');
    }
    return candidate;
  });
  if (parsed.length === 0) {
    throw new Error('Mock users file must hold at least one user.');
  }
  return parsed;
}

export function getMockUsers(): MockUser[] {
  return parseMockUsers(rawData);
}
