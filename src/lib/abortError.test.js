import { describe, it, expect } from 'vitest'
import { isAbortError } from './abortError'
import { viewByKey, VIEWS } from './downloadViews'

describe('isAbortError', () => {
  it('recognises an axios cancellation', () => {
    expect(isAbortError({ code: 'ERR_CANCELED', name: 'CanceledError' })).toBe(true)
  })
  it('recognises a fetch abort', () => {
    expect(isAbortError(new DOMException('aborted', 'AbortError'))).toBe(true)
  })
  it('does NOT treat a server error as a cancellation', () => {
    // The whole point: this one must stay marked failed, not quietly pending.
    expect(isAbortError({ response: { status: 500 }, message: 'Server error' })).toBe(false)
  })
  it('survives a null error', () => {
    expect(isAbortError(null)).toBe(false)
  })
})

describe('download views', () => {
  it('offers all four views', () => {
    expect(VIEWS.map((v) => v.key)).toEqual(
      ['original', 'corrected', 'original-sim', 'corrected-sim'],
    )
  })
  it('defaults an unknown key to the corrected image', () => {
    expect(viewByKey('nonsense').key).toBe('corrected')
  })
})
