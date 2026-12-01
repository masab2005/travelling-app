import type { MockUser } from '../types/user';

// Plain comparison against the bundled test accounts. There is no
// hashing here on purpose: these are test logins only, and the real
// backend with proper password storage comes later.
export type LoginResult = { ok: true; user: MockUser } | { ok: false };

export function checkLogin(
  email: string,
  password: string,
  users: MockUser[],
): LoginResult {
  const typedEmail = email.trim().toLowerCase();
  const user = users.find(
    (candidate) => candidate.email.toLowerCase() === typedEmail,
  );
  if (user !== undefined && user.password === password) {
    return { ok: true, user };
  }
  return { ok: false };
}

// Signup validation: plain, minimal rules. Every field filled, the
// email shaped like an email, and the email not already in use. Each
// problem is reported under its own field, so the form can show one
// plain error line per field. Errors are reason plus fix, per
// DESIGN.md: no "Oops", no jargon.
export type SignupErrors = {
  name?: string;
  email?: string;
  password?: string;
};

export type SignupValidation =
  | { ok: true }
  | { ok: false; errors: SignupErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignup(
  name: string,
  email: string,
  password: string,
  users: MockUser[],
): SignupValidation {
  const errors: SignupErrors = {};
  if (name.trim().length === 0) {
    errors.name = 'Enter your full name.';
  }
  const typedEmail = email.trim().toLowerCase();
  if (typedEmail.length === 0) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(typedEmail)) {
    errors.email = 'That email does not look right. Check it and try again.';
  } else if (
    users.some(
      (candidate) => candidate.email.toLowerCase() === typedEmail,
    )
  ) {
    errors.email = 'An account with this email already exists. Log in instead.';
  }
  if (password.length === 0) {
    errors.password = 'Enter a password.';
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true };
}
