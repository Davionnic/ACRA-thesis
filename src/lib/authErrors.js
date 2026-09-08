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
  // "Prevent use of leaked passwords" checks the password against a public
  // list of ones already exposed in real breaches. Without this case the
  // rejection floats past as a toast while the person stares at the password
  // box wondering why nothing happened.
  if (msg.includes('weak') || msg.includes('pwned') || msg.includes('leaked')) {
    return {
      field: 'password',
      message: 'This password has appeared in a known data breach. Please choose a different one.',
    }
  }
  // Order matters: the specific email-quota case has to be tested BEFORE the
  // generic rate-limit case, or it can never be reached.
  //
  // These are two different limits and the wait is very different:
  //   - per user, /recover and /resend: 60 seconds before the same address may
  //     ask again
  //   - per PROJECT, built-in email service: 2 messages per HOUR, total, across
  //     every user. Only a custom SMTP provider raises it.
  // Promising "a minute" for the second one sends people back to click again
  // and burn the little quota that is left.
  if (msg.includes('email rate limit') || msg.includes('over_email_send_rate_limit')) {
    return {
      message: 'The email service has hit its sending limit. This is a limit on ' +
               'the project, not on your account - please try again later or ' +
               'contact the administrator.',
    }
  }
  if (msg.includes('for security purposes') || msg.includes('after 60 seconds')) {
    return { message: 'Please wait 60 seconds before requesting another email.' }
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || status === 429) {
    return {
      message: 'Too many requests. Wait at least 60 seconds - if it keeps ' +
               'happening, the project has hit its hourly email limit.',
    }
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
