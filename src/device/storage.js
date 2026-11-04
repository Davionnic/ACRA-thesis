const DATABASE = 'acra-device-results'
const STORE = 'results'
export const RETENTION_MS = 24 * 60 * 60 * 1000

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error('Device storage is unavailable. Allow site storage and try again.'))
  })
}

async function transact(mode, action) {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request?.result)
      transaction.onerror = () => reject(new Error('Could not save device results. Free some storage and try again.'))
      transaction.onabort = () => reject(new Error('Device storage was interrupted. Try again.'))
    })
  } finally { database.close() }
}

export async function saveResult(record) {
  const now = Date.now()
  const saved = { ...record, id: crypto.randomUUID(), createdAt: now, expiresAt: now + RETENTION_MS }
  await transact('readwrite', store => store.put(saved))
  return saved
}

export async function listResults() {
  await transact('readwrite', store => {
    const request = store.openCursor()
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      if (cursor.value.expiresAt <= Date.now()) cursor.delete()
      cursor.continue()
    }
  })
  const rows = await transact('readonly', store => store.getAll())
  return rows.filter(row => row.expiresAt > Date.now()).sort((a, b) => b.createdAt - a.createdAt)
}

export const deleteResult = id => transact('readwrite', store => store.delete(id))
export const clearResults = () => transact('readwrite', store => store.clear())
