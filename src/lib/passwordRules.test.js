import { describe, it, expect } from 'vitest'
import { checkPassword, passwordError } from './passwordRules'

describe('checkPassword', () => {
  it('rejects a password that is too short even with variety', () => {
    expect(checkPassword('Ab1cdef').ok).toBe(false)   // 7 chars
    expect(checkPassword('Ab1cdefg').ok).toBe(true)   // 8 chars
  })

  it('needs lowercase, uppercase and a digit', () => {
    expect(checkPassword('alllowercase1').ok).toBe(false)  // no uppercase
    expect(checkPassword('ALLUPPERCASE1').ok).toBe(false)  // no lowercase
    expect(checkPassword('NoDigitsHere').ok).toBe(false)   // no number
  })

  // The reason this list exists: "Password1" satisfies every rule above and is
  // still one of the first guesses anyone tries.
  it('rejects common passwords that would otherwise pass every rule', () => {
    const c = checkPassword('Password1')
    expect(c.score).toBe(4)        // passes all four rules
    expect(c.common).toBe(true)
    expect(c.ok).toBe(false)       // but still refused
  })

  it('matches common passwords regardless of case or padding', () => {
    expect(checkPassword('  PASSWORD123 ').common).toBe(true)
  })
})

describe('passwordError', () => {
  it('names the specific problem rather than a generic failure', () => {
    expect(passwordError('')).toMatch(/required/i)
    expect(passwordError('Password1')).toMatch(/too common/i)
    expect(passwordError('short')).toMatch(/requirements/i)
    expect(passwordError('GoodEnough9')).toBe('')
  })
})
