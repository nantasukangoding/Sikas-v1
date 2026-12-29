export const LIMIT = 1_000_000
export const MAX_FILE = 5 * 1024 * 1024
export const ROLES = ['Anggota', 'Bendahara', 'Ketua', 'Pembina']
export const STATUS = ['Draf', 'Menunggu Persetujuan', 'Disetujui, Menunggu Validasi', 'Disetujui', 'Tervalidasi', 'Tercatat', 'Ditolak']
export const DEMO_PASSWORD = 'DemoSikas2026!'
export const today = () => localDate(new Date())
const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const fail = (message) => { throw new Error(message) }
const stamp = () => new Date().toISOString()
const id = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
export const balance = (state) => state.transactions.reduce((sum, item) => sum + item.amount, 0)
export const userById = (state, userId) => state.users.find((user) => user.id === userId)
export const categoryName = (state, categoryId) => state.categories.find((item) => item.id === categoryId)?.name || 'Kategori nonaktif'
export const canRead = (actor, request) => actor && (actor.role === 'Anggota' ? request.applicantId === actor.id : request.status !== 'Draf')
export const canDecide = (actor, request) => actor && request && ((actor.role === 'Ketua' && request.status === 'Menunggu Persetujuan') || (actor.role === 'Pembina' && request.status === 'Disetujui, Menunggu Validasi'))
export const canPay = (state, request) => request && ['Disetujui', 'Tervalidasi'].includes(request.status) && !state.transactions.some((item) => item.requestId === request.id)
export const menus = (role) => ['Dasbor', role === 'Ketua' ? 'Persetujuan' : role === 'Pembina' ? 'Validasi' : 'Permintaan Dana', ...(role === 'Bendahara' ? ['Transaksi Kas'] : []), 'Laporan Kas', ...(role === 'Bendahara' ? ['Data Master'] : [])]

function actorFor(state, userId, roles = ROLES) {
  const actor = userById(state, userId)
  if (!actor?.active || !roles.includes(actor.role)) fail('Akses tidak tersedia untuk akun ini.')
  return actor
}
function text(value, label, max = 160, required = true) {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) fail(`${label} wajib diisi, maksimal ${max} karakter.`)
  return value.trim()
}
export function validAmount(value) {
  const amount = typeof value === 'number' ? value : Number(value)
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 1_000_000_000_000) fail('Nominal harus rupiah bulat, lebih dari 0, maksimal Rp1 triliun.')
  return amount
}
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '2000-01-01' || value > '2100-12-31') fail('Tanggal tidak valid (tahun 2000 sampai 2100).')
  const date = new Date(`${value}T12:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) fail('Tanggal tidak valid (tahun 2000 sampai 2100).')
  return value
}
function evidence(file) {
  if (!(file?.blob instanceof Blob) || !file.name || file.blob.size === 0 || file.blob.size > MAX_FILE || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.blob.type)) fail('Lampiran PDF, JPG, atau PNG maksimal 5 MB wajib disertakan.')
  return { name: file.name, blob: file.blob }
}
export async function readFile(file) {
  if (!file) return null
  const types = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' }
  const type = types[file.name.split('.').pop().toLowerCase()]
  if (!type || file.size === 0 || file.size > MAX_FILE || (file.type && file.type !== type)) fail('Pilih PDF, JPG, atau PNG yang tidak kosong, maksimal 5 MB.')
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const valid = type === 'application/pdf' ? [37, 80, 68, 70, 45].every((v, i) => bytes[i] === v) : type === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v) : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  if (!valid) fail('Isi berkas tidak cocok dengan format PDF/JPG/PNG.')
  return { name: file.name.slice(0, 200), blob: new Blob([file], { type }) }
}

export async function hashPassword(password, salt = crypto.randomUUID()) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100_000 }, key, 256)
  return { salt, hash: Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('') }
}
export async function authenticate(state, email, password) {
  const user = state.users.find((item) => item.email === String(email).trim().toLowerCase() && item.active)
  const result = await hashPassword(password, user?.password.salt || 'invalid-user')
  if (!user || result.hash !== user.password.hash) fail('Email atau kata sandi tidak sesuai, atau akun tidak aktif.')
  return user.id
}

function notify(state, recipients, request, message) {
  for (const user of state.users.filter((item) => item.active && (recipients.includes(item.role) || recipients.includes(item.id)))) {
    state.notifications.unshift({ id: id('NTF'), userId: user.id, requestId: request?.id || null, message, at: stamp(), read: false })
  }
}
function history(request, actor, status, note) {
  request.status = status
  request.updatedAt = stamp()
  request.history.push({ status, note, actorId: actor.id, actorName: actor.name, at: request.updatedAt })
}
export function saveRequest(state, userId, input, draft = false) {
  const actor = actorFor(state, userId, ['Anggota'])
  let request = input.id ? state.requests.find((item) => item.id === input.id) : null
  if (input.id && (!request || request.applicantId !== actor.id || !['Draf', 'Ditolak'].includes(request.status))) fail('Permintaan ini tidak dapat diubah.')
  const title = text(input.title, 'Judul kegiatan', 160, !draft)
  const description = text(input.description, 'Uraian kebutuhan', 2000, !draft)
  const amount = input.amount === '' && draft ? 0 : validAmount(input.amount)
  const date = !input.date && draft ? '' : validDate(input.date)
  const attachment = input.attachment ? evidence(input.attachment) : null
  if (!draft) evidence(attachment)
  if (!request) {
    request = { id: id('REQ'), applicantId: actor.id, createdAt: stamp(), history: [] }
    state.requests.unshift(request)
  }
  Object.assign(request, { title, description, amount, date, attachment })
  history(request, actor, draft ? 'Draf' : 'Menunggu Persetujuan', draft ? 'Draf disimpan.' : 'Permintaan dikirim untuk ditinjau Ketua.')
  if (!draft) notify(state, ['Ketua'], request, `${request.id}: ${title} menunggu persetujuan.`)
  return request.id
}
export function decideRequest(state, userId, requestId, approve, note) {
  const actor = actorFor(state, userId, ['Ketua', 'Pembina'])
  const request = state.requests.find((item) => item.id === requestId)
  if (!canDecide(actor, request)) fail('Status sudah berubah atau keputusan bukan wewenang Anda.')
  note = text(note, 'Catatan keputusan', 2000, !approve)
  const status = !approve ? 'Ditolak' : actor.role === 'Pembina' ? 'Tervalidasi' : request.amount > LIMIT ? 'Disetujui, Menunggu Validasi' : 'Disetujui'
  history(request, actor, status, note || (actor.role === 'Pembina' ? 'Permintaan divalidasi Pembina.' : 'Permintaan disetujui Ketua.'))
  notify(state, [request.applicantId, ...(approve ? ['Bendahara'] : []), ...(status === 'Disetujui, Menunggu Validasi' ? ['Pembina'] : [])], request, `${request.id}: ${status}.${note ? ` Catatan: ${note}` : ''}`)
}
export function recordTransaction(state, userId, input) {
  const actor = actorFor(state, userId, ['Bendahara'])
  if (!['Pemasukan', 'Pengeluaran'].includes(input.type)) fail('Jenis transaksi tidak valid.')
  const title = text(input.title, 'Keterangan transaksi', 200)
  const date = validDate(input.date)
  if (date > today()) fail('Tanggal transaksi tidak boleh di masa depan.')
  const amount = validAmount(input.amount)
  const category = state.categories.find((item) => item.id === input.categoryId && item.active && item.type === input.type)
  if (!category) fail('Pilih kategori aktif sesuai jenis transaksi.')
  const attachment = evidence(input.attachment)
  let request = null
  if (input.type === 'Pengeluaran') {
    request = state.requests.find((item) => item.id === input.requestId)
    if (!canPay(state, request)) fail('Pilih permintaan Disetujui/Tervalidasi yang belum dicairkan.')
    if (amount !== request.amount) fail('Nominal pencairan harus sama dengan nominal permintaan.')
    if (request.amount > LIMIT && request.status !== 'Tervalidasi') fail('Pencairan di atas plafon wajib divalidasi Pembina.')
    if (amount > balance(state)) fail('Saldo tidak cukup. Tunda pencairan atau catat pemasukan dahulu.')
  }
  const transaction = { id: id('TRX'), title, date, amount: amount * (input.type === 'Pengeluaran' ? -1 : 1), type: input.type, categoryId: category.id, requestId: request?.id || null, attachment, actorId: actor.id, actorName: actor.name, createdAt: stamp() }
  state.transactions.unshift(transaction)
  if (request) {
    history(request, actor, 'Tercatat', `Pencairan dicatat pada ${transaction.id}.`)
    notify(state, [request.applicantId], request, `${request.id}: pencairan sudah tercatat.`)
  }
  return transaction.id
}
export function saveCategory(state, userId, input) {
  actorFor(state, userId, ['Bendahara'])
  const name = text(input.name, 'Nama kategori', 80)
  if (!['Pemasukan', 'Pengeluaran'].includes(input.type)) fail('Jenis kategori tidak valid.')
  const existing = input.id && state.categories.find((item) => item.id === input.id)
  if (input.id && !existing) fail('Kategori tidak ditemukan.')
  if (state.categories.some((item) => item.id !== input.id && item.type === input.type && item.name.toLowerCase() === name.toLowerCase())) fail('Kategori dengan nama dan jenis ini sudah ada.')
  if (existing && existing.type !== input.type && state.transactions.some((item) => item.categoryId === existing.id)) fail('Jenis kategori yang sudah dipakai transaksi tidak dapat diubah.')
  if (existing) Object.assign(existing, { name, type: input.type })
  else state.categories.push({ id: id('CAT'), name, type: input.type, active: true })
}
export function saveMember(state, userId, input) {
  actorFor(state, userId, ['Bendahara'])
  const name = text(input.name, 'Nama anggota', 100)
  const email = text(input.email, 'Email', 160).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Format email tidak valid.')
  const existing = input.id && state.users.find((item) => item.id === input.id)
  if (input.id && (!existing || existing.role !== 'Anggota')) fail('Hanya data Anggota yang dapat diubah.')
  if (state.users.some((item) => item.id !== input.id && item.email === email)) fail('Email sudah digunakan.')
  if (existing) Object.assign(existing, { name, email })
  else {
    if (!input.password?.salt || !input.password?.hash) fail('Kata sandi akun wajib diisi.')
    state.users.push({ id: id('USR'), name, email, password: input.password, role: 'Anggota', active: true })
  }
}
export function toggleMaster(state, userId, kind, itemId) {
  actorFor(state, userId, ['Bendahara'])
  const item = (kind === 'Kategori' ? state.categories : state.users).find((row) => row.id === itemId)
  if (!item || (kind !== 'Kategori' && item.role !== 'Anggota')) fail('Data tidak dapat diubah.')
  item.active = !item.active
}
export function readNotifications(state, userId, notificationId = null) {
  actorFor(state, userId)
  state.notifications.forEach((item) => { if (item.userId === userId && (!notificationId || item.id === notificationId)) item.read = true })
}
export function report(state, start, end) {
  validDate(start); validDate(end)
  if (start > end) fail('Tanggal awal harus sebelum atau sama dengan tanggal akhir.')
  const rows = state.transactions.filter((item) => item.date >= start && item.date <= end).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
  const opening = state.transactions.filter((item) => item.date < start).reduce((sum, item) => sum + item.amount, 0)
  const income = rows.reduce((sum, item) => sum + Math.max(0, item.amount), 0)
  const expense = rows.reduce((sum, item) => sum + Math.max(0, -item.amount), 0)
  let running = opening
  const daily = new Map([[start, opening]])
  rows.forEach((item) => { running += item.amount; daily.set(item.date, running) })
  daily.set(end, running)
  return { rows, opening, income, expense, closing: opening + income - expense, daily: [...daily].sort(([a], [b]) => a.localeCompare(b)) }
}
export function requestHistory(state, actor, start, end) {
  validDate(start); validDate(end)
  if (start > end) fail('Tanggal awal harus sebelum atau sama dengan tanggal akhir.')
  return state.requests.filter((item) => canRead(actor, item) && item.createdAt.slice(0, 10) >= start && item.createdAt.slice(0, 10) <= end).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}
export function csvReport(state, start, end, actor = null) {
  const data = report(state, start, end)
  const cell = (value) => `"${String(value ?? '').replace(/^[\s]*[=+@-]/, "'$&").replaceAll('"', '""')}"`
  const rows = [ ['SIKAS Ormawa - DATA SIMULASI'], ['Periode', start, end], ['Saldo awal', data.opening], ['Pemasukan', data.income], ['Pengeluaran', data.expense], ['Saldo akhir', data.closing], [], ['ID', 'Tanggal', 'Keterangan', 'Jenis', 'Kategori', 'Nominal (IDR)', 'Permintaan', 'Pencatat', 'Waktu pencatatan'], ...data.rows.map((item) => [item.id, item.date, item.title, item.type, categoryName(state, item.categoryId), item.amount, item.requestId, item.actorName, item.createdAt]) ]
  if (actor) rows.push([], ['Riwayat permintaan dana'], ['ID', 'Tanggal ajuan', 'Kegiatan', 'Pengaju', 'Status', 'Nominal (IDR)', 'Keputusan terakhir', 'Catatan'], ...requestHistory(state, actor, start, end).map((item) => [item.id, item.createdAt.slice(0, 10), item.title, userById(state, item.applicantId)?.name || '', item.status, item.amount, item.history.at(-1)?.actorName || '', item.history.at(-1)?.note || '']))
  return '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n')
}

function examplePdf(label) {
  const content = `BT /F1 12 Tf 40 760 Td (DATA SIMULASI SIKAS - ${label}) Tj ET`
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${content.length} >>\nstream\n${content}\nendstream`]
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((value, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${value}\nendobj\n` })
  const xref = pdf.length
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return { name: `contoh-${label}.pdf`, blob: new Blob([pdf], { type: 'application/pdf' }) }
}
export async function createSeed() {
  const password = await hashPassword(DEMO_PASSWORD)
  const users = ROLES.map((role, index) => ({ id: `USR-${index + 1}`, name: `${role} Demo`, email: `${role.toLowerCase()}@sikas.demo`, role, active: true, password: { ...password } }))
  users.push({ id: 'USR-5', name: 'Anggota Kedua Demo', email: 'anggota2@sikas.demo', role: 'Anggota', active: true, password: { ...password } })
  const daysAgo = (days) => { const date = new Date(); date.setDate(date.getDate() - days); return localDate(date) }
  const time = (days) => `${daysAgo(days)}T08:00:00.000Z`
  const state = { version: 1, users, categories: [{ id: 'CAT-1', name: 'Saldo awal demo', type: 'Pemasukan', active: true }, { id: 'CAT-2', name: 'Sponsorship', type: 'Pemasukan', active: true }, { id: 'CAT-3', name: 'Iuran Kas', type: 'Pemasukan', active: true }, { id: 'CAT-4', name: 'Kegiatan', type: 'Pengeluaran', active: true }], requests: [], transactions: [], notifications: [] }
  const samples = [ ['Pelatihan anggota baru', 750000, 'Menunggu Persetujuan', 'USR-1'], ['TechFest organisasi', 2500000, 'Disetujui, Menunggu Validasi', 'USR-1'], ['Workshop desain', 900000, 'Disetujui', 'USR-1'], ['Pengabdian masyarakat', 2800000, 'Tercatat', 'USR-5'], ['Diskusi keilmuan', 850000, 'Tercatat', 'USR-1'], ['Lomba internal', 700000, 'Ditolak', 'USR-1'], ['Rencana kaderisasi', 300000, 'Draf', 'USR-1'] ]
  samples.forEach(([title, amount, status, applicantId], index) => {
    const createdAt = time(12 + index)
    const events = [{ status: 'Menunggu Persetujuan', note: 'Contoh pengajuan untuk demonstrasi.', actorId: applicantId, actorName: userById(state, applicantId).name, at: createdAt }]
    if (status !== 'Menunggu Persetujuan' && status !== 'Draf') events.push({ status: status === 'Tercatat' ? amount > LIMIT ? 'Disetujui, Menunggu Validasi' : 'Disetujui' : status, note: status === 'Ditolak' ? 'Lengkapi rincian kebutuhan sebelum mengajukan ulang.' : 'Contoh keputusan Ketua.', actorId: 'USR-3', actorName: 'Ketua Demo', at: time(10 + index) })
    if (status === 'Tercatat' && amount > LIMIT) events.push({ status: 'Tervalidasi', note: 'Contoh validasi Pembina.', actorId: 'USR-4', actorName: 'Pembina Demo', at: time(9 + index) })
    if (status === 'Tercatat') events.push({ status, note: 'Contoh pencairan tercatat.', actorId: 'USR-2', actorName: 'Bendahara Demo', at: time(8 + index) })
    if (status === 'Draf') events.splice(0, events.length, { status: 'Draf', note: 'Contoh draf, belum diajukan.', actorId: applicantId, actorName: userById(state, applicantId).name, at: createdAt })
    state.requests.push({ id: `REQ-${1001 + index}`, title, description: `Data simulasi: kebutuhan operasional ${title.toLowerCase()}. Rincian biaya tersedia pada lampiran contoh.`, amount, date: daysAgo(-7), status, applicantId, attachment: examplePdf(`RAB-${1001 + index}`), createdAt, updatedAt: events.at(-1).at, history: events })
  })
  state.transactions = [
    { id: 'TRX-1001', title: 'Saldo awal organisasi (simulasi)', date: daysAgo(45), amount: 20000000, type: 'Pemasukan', categoryId: 'CAT-1', requestId: null },
    { id: 'TRX-1002', title: 'Dana sponsorship (simulasi)', date: daysAgo(20), amount: 8500000, type: 'Pemasukan', categoryId: 'CAT-2', requestId: null },
    ...state.requests.filter((request) => request.status === 'Tercatat').map((request, i) => ({ id: `TRX-${1003 + i}`, title: request.title, date: request.history.at(-1).at.slice(0, 10), amount: -request.amount, type: 'Pengeluaran', categoryId: 'CAT-4', requestId: request.id })),
  ].map((item) => ({ ...item, attachment: examplePdf(item.id), actorId: 'USR-2', actorName: 'Bendahara Demo', createdAt: `${item.date}T08:00:00.000Z` }))
  notify(state, ['Ketua'], state.requests[0], 'REQ-1001: pengajuan contoh menunggu persetujuan Anda.')
  notify(state, ['Pembina'], state.requests[1], 'REQ-1002: pengajuan contoh membutuhkan validasi Anda.')
  notify(state, ['Bendahara', 'USR-1'], state.requests[2], 'REQ-1003: pengajuan contoh sudah disetujui dan belum dicairkan.')
  return state
}
