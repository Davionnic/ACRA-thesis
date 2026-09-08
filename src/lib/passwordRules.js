// Password rules, in one place so the sign-up form and the reset form cannot
// drift apart and accept different passwords.
//
// Length does more for safety than symbol soup: "correct horse battery staple"
// beats "P@ss1!". So the only hard requirement is 8+ characters plus some
// variety, and the rest is shown as guidance rather than enforced.
export const RULES = [
  { id: 'len',   label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'lower', label: 'A lowercase letter',    test: (p) => /[a-z]/.test(p) },
  { id: 'upper', label: 'An uppercase letter',   test: (p) => /[A-Z]/.test(p) },
  { id: 'digit', label: 'A number',              test: (p) => /\d/.test(p) },
]

// Rejected outright however well they score against the rules above: these are
// the first guesses in any real attack, and "Password1" passes every rule.
const COMMON = new Set([
  'password', 'password1', 'password123', '12345678', '123456789',
  'qwerty123', 'letmein1', 'welcome1', 'admin123', 'iloveyou',
  'abc12345', 'passw0rd', 'football1', 'baseball1', 'qwertyui',
])

export function checkPassword(pw) {
  const passed = RULES.filter((r) => r.test(pw)).map((r) => r.id)
  const common = COMMON.has(pw.toLowerCase().trim())
  return {
    results: RULES.map((r) => ({ ...r, ok: r.test(pw) })),
    common,
    // Every rule must pass and it must not be a well-known password.
    ok: passed.length === RULES.length && !common,
    score: passed.length,
  }
}

// One message for the form to show on submit.
export function passwordError(pw) {
  if (!pw) return 'Password is required'
  const { ok, common } = checkPassword(pw)
  if (common) return 'That password is too common — pick something less guessable'
  if (!ok) return 'Password does not meet all the requirements below'
  return ''
}
