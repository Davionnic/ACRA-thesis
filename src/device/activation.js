export function ensureOfflineWorker(signal) {
  return new Promise((resolve, reject) => {
    let finished = false
    let target
    let channel
    let probing = false
    const container = navigator.serviceWorker
    const timer = setTimeout(() => finish(new Error('The offline update is taking too long. Check your connection and try again.')), 90000)

    function finish(error) {
      if (finished) return
      finished = true
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      container.removeEventListener('controllerchange', check)
      target?.removeEventListener('statechange', check)
      channel?.port1.close()
      channel?.port2.close()
      if (error) reject(error)
      else resolve()
    }

    function abort() { finish(new DOMException('Download cancelled', 'AbortError')) }

    function check() {
      if (finished || !target) return
      if (target.state === 'redundant') {
        finish(new Error('The offline update was interrupted. Try enabling Offline mode again.'))
        return
      }
      if (target.state === 'installed') target.postMessage({ type: 'ACRA_ACTIVATE_UPDATE' })
      if (target.state !== 'activated' || container.controller !== target || probing) return
      probing = true
      channel = new MessageChannel()
      channel.port1.onmessage = event => {
        if (event.data?.supported) finish()
        else finish(new Error('Offline support could not start. Try enabling Offline mode again.'))
      }
      target.postMessage({ type: 'ACRA_DEVICE_SUPPORT' }, [channel.port2])
    }

    if (signal.aborted) { abort(); return }
    signal.addEventListener('abort', abort, { once: true })
    container.addEventListener('controllerchange', check)
    async function update() {
      const registration = await container.register('/sw.js', { updateViaCache: 'none' })
      if (finished) return
      await registration.update()
      if (finished) return
      target = registration.installing || registration.waiting || registration.active
      if (!target) throw new Error('Offline support is unavailable. Check your connection and try again.')
      target.addEventListener('statechange', check)
      check()
    }
    update().catch(error => finish(error))
  })
}
