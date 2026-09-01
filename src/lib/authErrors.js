// Turn a Supabase auth error into something a person can act on.
//
// This file exists because of a real bug. LoginPage used to do:
//
//     if (msg.includes('invalid') || msg.includes('credentials')) ...
//     else toast('Network error. Please try again.')
//
// Supabase returns "Email not confirmed" for an account that has not clicked
// its verification link. That string contains neither keyword, so every
// unverified user was told the network was down and had no way to recover.
// Guessing from substrings is what broke it, so map the real messages here and
// keep the honest fallback last.

/**
 * @returns {{ field?: 'email'|'password', message: string, action?: 'resend' }}
 *   `field` attaches the message to an input; without it the caller shows a
 *   toast. `action: 'resend'` tells the caller to offer "resend verification".
 */
export function describeAuthError(err) {
  const raw = err?.message ?? ''
  const msg = raw.toLowerCase()
  const status = err?.status ?? err?.code

  if (msg.includes('email not confirmed') || msg.includes('not confirmed')) {
    return {
      field: 'email',
      message: 'This email has not been verified yet. Check your inbox for the verification link.',
      action: 'resend',
    }
  }
  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return { field: 'password', message: 'Incorrect email or password.' }
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return { field: 'email', message: 'An account with this email already exists.' }
  }
  if (msg.includes('password should be at least') || msg.includes('password is too short')) {
    return { field: 'password', message: raw }
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || status === 429) {
    return { message: 'Too many attempts. Please wait a minute and try again.' }
  }
  if (msg.includes('email rate limit')) {
    return { message: 'Too many emails sent to this address. Please wait a few minutes.' }
  }
  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) {
    return { message: 'Registration is currently disabled. Please contact the administrator.' }
  }
  if (msg.includes('user not found')) {
    return { field: 'email', message: 'No account found with this email.' }
  }
  // Only NOW is it fair to blame the connection: fetch failures surface as
  // "Failed to fetch" / "NetworkError" / "Load failed" depending on browser.
  if (msg.includes('failed to fetch') || msg.includes('networkerror') ||
      msg.includes('load failed') || msg.includes('network request failed')) {
    return { message: 'Cannot reach the server. Check your connection and try again.' }
  }
  // Anything unrecognised: show what actually happened rather than a guess.
  return { message: raw || 'Something went wrong. Please try again.' }
}
