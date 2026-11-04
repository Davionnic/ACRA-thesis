import { afterEach, describe, expect, it, vi } from 'vitest'
import { ensureOfflineWorker } from './activation'

function setup(state = 'installing') {
  const target = new EventTarget()
  target.state = state
  target.postMessage = vi.fn((message, ports) => {
    if (message.type === 'ACRA_DEVICE_SUPPORT') ports[0].postMessage({ supported: true })
  })
  const container = new EventTarget()
  container.controller = { old: true }
  const registration = { installing: target, update: vi.fn(async () => {}) }
  container.register = vi.fn(async () => registration)
  vi.stubGlobal('navigator', { serviceWorker: container })
  function activate() {
    target.state = 'activated'
    target.dispatchEvent(new Event('statechange'))
    container.controller = target
    container.dispatchEvent(new Event('controllerchange'))
  }
  return { target, container, registration, activate }
}

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('offline worker activation', () => {
  it('waits for the updated worker and control handoff without reloading', async () => {
    const { target, container, registration, activate } = setup()
    const result = ensureOfflineWorker(new AbortController().signal)
    await vi.waitFor(() => expect(registration.update).toHaveBeenCalledOnce())
    expect(target.postMessage).not.toHaveBeenCalled()
    activate()
    await result
    expect(container.register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' })
    expect(target.postMessage).toHaveBeenCalledWith({ type: 'ACRA_DEVICE_SUPPORT' }, expect.any(Array))
  })
  it('requests activation for an already installed waiting worker', async () => {
    const { target, registration, activate } = setup('installed')
    const result = ensureOfflineWorker(new AbortController().signal)
    await vi.waitFor(() => expect(registration.update).toHaveBeenCalledOnce())
    expect(target.postMessage).toHaveBeenCalledWith({ type: 'ACRA_ACTIVATE_UPDATE' })
    activate()
    await result
  })
  it('allows cancellation while registration is still waiting on the network', async () => {
    const { container } = setup()
    container.register.mockImplementation(() => new Promise(() => {}))
    const controller = new AbortController()
    const result = ensureOfflineWorker(controller.signal)
    controller.abort()
    await expect(result).rejects.toMatchObject({ name: 'AbortError' })
  })
  it('reports a failed installation as retryable', async () => {
    const { target, registration } = setup()
    const result = ensureOfflineWorker(new AbortController().signal)
    const rejected = expect(result).rejects.toThrow('Try enabling Offline mode again')
    await vi.waitFor(() => expect(registration.update).toHaveBeenCalledOnce())
    target.state = 'redundant'
    target.dispatchEvent(new Event('statechange'))
    await rejected
  })
  it('bounds a stalled update instead of requiring tabs to close', async () => {
    vi.useFakeTimers()
    setup()
    const result = ensureOfflineWorker(new AbortController().signal)
    const rejected = expect(result).rejects.toThrow('Check your connection and try again')
    await vi.advanceTimersByTimeAsync(90000)
    await rejected
  })
})
