import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { getMockUsers } from '../data/mock-users';
import type { MockUser } from '../types/user';

// The shared account list for the login and signup screens. The two
// screens are separate routes, so the list cannot travel as props: it
// lives in one Context at the root, per AGENTS.md. It starts from the
// bundled mock-users.json (validated at load); accounts created by
// signup are added in memory only and last while the app runs, since
// there is no backend yet. The signed-in user is kept here too, so the
// Home screen can greet them by name: the login and signup routes call
// signIn with the user id their form hands back, and Home reads
// currentUser. Nobody is signed in before login, so it starts null.
export type AccountsState = { ok: true; users: MockUser[] } | { ok: false };

type AuthContextValue = {
  accounts: AccountsState;
  addAccount: (name: string, email: string, password: string) => MockUser;
  currentUser: MockUser | null;
  sessionStatus: 'loading' | 'ready';
  updateAccount: (
    userId: string,
    name: string,
    email: string,
  ) => 'updated' | 'email-taken' | 'not-found' | 'unavailable';
  signOut: () => void;
  deleteAccount: (userId: string) => void;
  signIn: (userId: string) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const SESSION_STORAGE_KEY = 'safesafar.mock-session.v1';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<AccountsState>(() => {
    try {
      return { ok: true, users: getMockUsers() };
    } catch {
      return { ok: false };
    }
  });
  const [currentUser, setCurrentUser] = useState<MockUser | null>(null);
  const [sessionStatus, setSessionStatus] = useState<'loading' | 'ready'>(
    'loading',
  );
  const sessionActionRef = useRef(false);

  // The list changes when signup adds an account, but signIn is
  // called later, from the form's delayed callback, so it cannot
  // close over the list from one render: it reads the latest list
  // from this ref instead. Without it, a brand-new account could
  // never sign in, because the id is not in the old list yet.
  const accountsRef = useRef<AccountsState>(accounts);
  useEffect(() => {
    accountsRef.current = accounts;
  }, [accounts]);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(SESSION_STORAGE_KEY)
      .then((userId) => {
        if (!active) {
          return;
        }
        if (!sessionActionRef.current && userId !== null) {
          const current = accountsRef.current;
          const user = current.ok
            ? current.users.find((entry) => entry.id === userId)
            : undefined;
          if (user !== undefined) {
            setCurrentUser(user);
          } else {
            void AsyncStorage.removeItem(SESSION_STORAGE_KEY).catch((error) =>
              console.error('Failed to clear an invalid mock session.', error),
            );
          }
        }
        setSessionStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        console.error('Failed to restore the mock session.', error);
        setSessionStatus('ready');
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = (userId: string) => {
    const current = accountsRef.current;
    if (!current.ok) {
      return;
    }
    const user = current.users.find((entry) => entry.id === userId);
    if (user !== undefined) {
      sessionActionRef.current = true;
      setSessionStatus('ready');
      setCurrentUser(user);
      void AsyncStorage.setItem(SESSION_STORAGE_KEY, user.id).catch((error) =>
        console.error('Failed to persist the mock session.', error),
      );
    }
  };

  const addAccount = (
    name: string,
    email: string,
    password: string,
  ): MockUser => {
    const user: MockUser = {
      id: `user-${Math.random().toString(36).slice(2, 10)}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    };
    setAccounts((current) => {
      if (!current.ok) {
        return current;
      }
      return { ok: true, users: [...current.users, user] };
    });
    return user;
  };

  const updateAccount: AuthContextValue['updateAccount'] = (
    userId,
    name,
    email,
  ) => {
    const current = accountsRef.current;
    if (!current.ok) {
      return 'unavailable';
    }

    const user = current.users.find((entry) => entry.id === userId);
    if (user === undefined) {
      return 'not-found';
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (
      current.users.some(
        (entry) =>
          entry.id !== userId &&
          entry.email.toLowerCase() === normalizedEmail,
      )
    ) {
      return 'email-taken';
    }

    const updatedUser: MockUser = {
      ...user,
      name: name.trim(),
      email: normalizedEmail,
    };
    const nextAccounts: AccountsState = {
      ok: true,
      users: current.users.map((entry) =>
        entry.id === userId ? updatedUser : entry,
      ),
    };
    accountsRef.current = nextAccounts;
    setAccounts(nextAccounts);
    setCurrentUser((currentUser) =>
      currentUser?.id === userId ? updatedUser : currentUser,
    );
    return 'updated';
  };

  const signOut = () => {
    sessionActionRef.current = true;
    setCurrentUser(null);
    setSessionStatus('ready');
    void AsyncStorage.removeItem(SESSION_STORAGE_KEY).catch((error) =>
      console.error('Failed to clear the mock session.', error),
    );
  };

  const deleteAccount = (userId: string) => {
    const current = accountsRef.current;
    if (!current.ok) {
      return;
    }

    const nextAccounts: AccountsState = {
      ok: true,
      users: current.users.filter((user) => user.id !== userId),
    };
    accountsRef.current = nextAccounts;
    setAccounts(nextAccounts);
    if (currentUser?.id === userId) {
      sessionActionRef.current = true;
      setSessionStatus('ready');
      void AsyncStorage.removeItem(SESSION_STORAGE_KEY).catch((error) =>
        console.error('Failed to clear the mock session.', error),
      );
    }
    setCurrentUser((current) => (current?.id === userId ? null : current));
  };

  return (
    <AuthContext.Provider
      value={{
        accounts,
        addAccount,
        currentUser,
        sessionStatus,
        updateAccount,
        signOut,
        deleteAccount,
        signIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (value === null) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return value;
}
