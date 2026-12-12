import { createSeed } from './domain.js'

let database
async function db() {
  if (database) return database
  database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('sikas-ormawa-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('data')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error('Penyimpanan browser tidak tersedia. Izinkan IndexedDB lalu coba lagi.'))
    request.onblocked = () => reject(new Error('Tutup tab SIKAS lain lalu coba lagi.'))
  })
  database.onversionchange = () => { database.close(); database = null }
  return database
}
// ponytail: single-browser prototype; move permissions and transactions to server DB before multiuser use.
async function transaction(mutator, fallback) {
  const connection = await db()
  return new Promise((resolve, reject) => {
    const tx = connection.transaction('data', mutator || fallback ? 'readwrite' : 'readonly')
    const store = tx.objectStore('data')
    const request = store.get('state')
    let state, error
    request.onsuccess = () => {
      try {
        state = request.result || fallback
        if (!state || state.version !== 1) throw new Error('Data tersimpan tidak dapat dibaca. Jangan hapus data; gunakan browser asal atau pulihkan cadangan.')
        if (mutator) mutator(state)
        if (mutator || !request.result) store.put(state, 'state')
      } catch (cause) { error = cause; tx.abort() }
    }
    tx.oncomplete = () => resolve(state)
    tx.onabort = tx.onerror = () => reject(error || new Error('Data gagal disimpan. Ruang browser mungkin penuh; data sebelumnya tetap tersimpan.'))
  })
}
export async function loadState() {
  const seed = await createSeed()
  return transaction(null, seed)
}
export const refreshState = () => transaction()
export const changeState = (mutator) => transaction(mutator)
