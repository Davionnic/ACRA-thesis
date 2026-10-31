import { describe, it, expect } from 'vitest'
import { PROCESS_TIMEOUT_MS, canProcessOffline, uploadState, processErrorMessage } from './connection'

describe('weak connection handling', () => {
  it('allows a bounded slow original upload without treating localhost as cloud', () => {
    expect(PROCESS_TIMEOUT_MS).toBe(1200000)
    expect(canProcessOffline('/', 'http://127.0.0.1:8012/')).toBe(true)
    expect(canProcessOffline('https://acra-thesis-acra-backend.hf.space', 'https://acra-sandy.vercel.app')).toBe(false)
    expect(canProcessOffline('https://localhost.evil.example', 'https://acra-sandy.vercel.app')).toBe(false)
  })
  it('does not invent progress when the upload total is unknown', () => {
    expect(uploadState({ loaded: 50 })).toEqual({ loaded: 50, total: null, percent: null })
    expect(uploadState({ loaded: 50, total: 200 }).percent).toBe(25)
    expect(uploadState({ loaded: 201, total: 200 }).percent).toBe(100)
  })
  it('warns against blind retry after an uncertain outcome', () => {
    expect(processErrorMessage({ code: 'ECONNABORTED' })).toContain('Check Storage before retrying')
    expect(processErrorMessage({ code: 'ERR_OFFLINE' })).toContain('Keep this tab open')
    expect(processErrorMessage({ response: { status: 400, data: { detail: 'Too large' } } })).toBe('Too large')
  })
})
