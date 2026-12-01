import { describe, expect, it } from '@jest/globals';
import { firstNameOf, initialsOf } from '../user';

describe('firstNameOf', () => {
  it('takes the first word of a full name', () => {
    expect(firstNameOf('Muhammad Masab')).toBe('Muhammad');
  });

  it('keeps a single-word name as it is', () => {
    expect(firstNameOf('Ali')).toBe('Ali');
  });

  it('falls back to there for a blank name', () => {
    expect(firstNameOf('   ')).toBe('there');
  });
});

describe('initialsOf', () => {
  it('takes the first letters of the first two words', () => {
    expect(initialsOf('Muhammad Masab')).toBe('MM');
  });

  it('takes one initial for a single-word name', () => {
    expect(initialsOf('Ali')).toBe('A');
  });

  it('gives nothing for a blank name', () => {
    expect(initialsOf('   ')).toBe('');
  });
});
