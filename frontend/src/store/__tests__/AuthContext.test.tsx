import { useEffect } from 'react';
import { act, render } from '@testing-library/react-native';
import { describe, expect, it } from '@jest/globals';
import type { MockUser } from '../../types/user';
import { AuthProvider, useAuth } from '../AuthContext';

// The signed-in user is what the Home greeting reads, so signIn is
// tested here, not only through the login form.
describe('AuthContext signIn', () => {
  const holder: {
    signIn?: (userId: string) => void;
    currentUser?: MockUser | null;
  } = {};

  const Probe = () => {
    const value = useAuth();
    useEffect(() => {
      holder.signIn = value.signIn;
      holder.currentUser = value.currentUser;
    });
    return null;
  };

  it('starts with nobody signed in', async () => {
    await render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(holder.currentUser).toBeNull();
  });

  it('sets the signed-in user by id', async () => {
    await render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      holder.signIn?.('masab');
    });
    expect(holder.currentUser?.name).toBe('Muhammad Masab');
    expect(holder.currentUser?.id).toBe('masab');
  });

  it('leaves the signed-in user alone for an unknown id', async () => {
    await render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {
      holder.signIn?.('masab');
    });
    await act(async () => {
      holder.signIn?.('no-such-user');
    });
    expect(holder.currentUser?.id).toBe('masab');
  });
});
