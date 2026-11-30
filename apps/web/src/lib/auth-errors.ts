/**
 * Human-readable messages for Better Auth failures.
 *
 * Better Auth returns machine codes such as `ACCOUNT_NOT_LINKED` and OAuth
 * callbacks redirect back with `?error=...`. Neither explains what the user
 * should do next, so map them to plain language with a next step.
 */

const MESSAGES: Record<string, string> = {
  ACCOUNT_NOT_LINKED:
    'That email already has an account with a different sign-in method. Sign in with your email and password, or use a different email with Google.',
  ACCOUNT_NOT_LINKED_LINKING_NOT_ALLOWED:
    'That Google account is already linked to a different Lerno account. Sign in with the method you used before.',
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check both and try again.",
  INVALID_PASSWORD: 'That password is incorrect. Try again or reset it.',
  USER_NOT_FOUND: 'No account was found for that email. Create one to get started.',
  USER_ALREADY_EXISTS: 'An account with that email already exists. Sign in instead.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'An account with that email already exists. Sign in instead, or use a different email.',
  USERNAME_IS_ALREADY_TAKEN: 'That username is taken. Try another one.',
  EMAIL_IS_INVALID: 'Enter a valid email address.',
  PASSWORD_TOO_SHORT: 'Use a password with at least 8 characters.',
  FAILED_TO_CREATE_USER: 'We could not create that account. Check your details and try again.',
  OAUTH_ACCOUNT_NOT_LINKED:
    'That Google email belongs to an existing Lerno account. Sign in with email and password instead.',
  PROVIDER_NOT_FOUND: 'Google sign-in is not available right now. Try email and password.',
  EMAIL_NOT_FOUND:
    'Google did not share an email address. Use a different Google account or sign up with email.',
  STATE_NOT_FOUND: 'That sign-in link expired. Start again.',
  NO_CODE: 'Google did not complete the sign-in. Try again.',
  INVALID_CALLBACK_URL: 'That sign-in link is invalid. Start again.',
  TOO_MANY_REQUESTS: 'Too many attempts. Wait a moment and try again.',
  NETWORK_ERROR: 'You appear to be offline. Reconnect and try again.',
};

/** Turn a Better Auth code or message into a sentence the user can act on. */
export function friendlyAuthError(
  raw: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return fallback;

  const code = value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const mapped = MESSAGES[code] ?? MESSAGES[value.toUpperCase()];
  if (mapped) return mapped;

  const cleaned = value
    .replace(/^(error|api error):\s*/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;

  const sentence = cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

/** Read the error Better Auth appends to the callback URL after OAuth fails. */
export function authErrorFromUrlParams(params: URLSearchParams): string {
  const code = params.get('error');
  return code ? friendlyAuthError(code) : '';
}
