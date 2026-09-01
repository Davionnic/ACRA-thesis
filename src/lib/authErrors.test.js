import { describe, it, expect } from 'vitest'
import { describeAuthError } from './authErrors'

describe('describeAuthError', () => {
  // The regression this file exists for. Sign-in on an unverified account used
  // to report "Network error. Please try again." because the old code only
  // recognised messages containing "invalid" or "credentials". Users were told
  // their connection was broken and had no way to recover the account.
  it('recognises an unverified email and offers a way out', () => {
    const r = describeAuthError({ message: 'Email not confirmed', status: 400 })
    expect(r.field).toBe('email')
    expect(r.action).toBe('resend')
    expect(r.message).toMatch(/verified/i)
  })

  it('attaches bad credentials to the password field', () => {
    const r = describeAuthError({ message: 'Invalid login credentials', status: 400 })
    expect(r.field).toBe('password')
    expect(r.message).toMatch(/incorrect/i)
  })

  it('attaches a duplicate signup to the email field', () => {
    const r = describeAuthError({ message: 'User already registered', status: 422 })
    expect(r.field).toBe('email')
    expect(r.message).toMatch(/already exists/i)
  })

  it('reports rate limiting without pinning it to an input', () => {
    const r = describeAuthError({ message: 'Request rate limit reached', status: 429 })
    expect(r.field).toBeUndefined()
    expect(r.message).toMatch(/too many/i)
  })

  it('blames the connection only for a genuine fetch failure', () => {
    expect(describeAuthError({ message: 'Failed to fetch' }).message).toMatch(/connection/i)
  })

  it('surfaces an unknown error instead of inventing a cause', () => {
    const msg = 'Some brand new supabase error'
    expect(describeAuthError({ message: msg }).message).toBe(msg)
  })

  it('still says something useful when the error is empty', () => {
    expect(describeAuthError({}).message.length).toBeGreaterThan(0)
  })

  // Belt and braces: no auth error other than a real transport failure may
  // mention the network, or the original bug is back in a new disguise.
  it.each([
    'Email not confirmed',
    'Invalid login credentials',
    'User already registered',
    'Request rate limit reached',
  ])('does not blame the network for "%s"', (message) => {
    expect(describeAuthError({ message }).message).not.toMatch(/network|connection/i)
  })
})
