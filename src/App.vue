<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { LIMIT, STATUS, ROLES, DEMO_PASSWORD, today, balance, userById, categoryName, canRead, canDecide, canPay, menus, readFile, hashPassword, authenticate, saveRequest, decideRequest, recordTransaction, saveCategory, saveMember, toggleMaster, readNotifications, report, csvReport, requestHistory } from './domain.js'
import { loadState, refreshState, changeState } from './storage.js'

const state = ref(null)
const loading = ref(true)
const busy = ref(false)
const fatal = ref('')
const error = ref('')
const toast = ref('')
const userId = ref(null)
const view = ref('Dasbor')
const selectedId = ref(null)
const selectedTransactionId = ref(null)
const mobileDetail = ref(false)
const search = ref('')
const statusFilter = ref('Semua')
const applicantFilter = ref('')
const startFilter = ref('')
const endFilter = ref('')
const transactionFilter = ref('Semua')
const masterTab = ref('Kategori')
const notificationsOpen = ref(false)
const profileOpen = ref(false)
const login = ref({ email: '', password: '' })
const passwordVisible = ref(false)
const monthStart = `${today().slice(0, 7)}-01`
const reportStart = ref(monthStart)
const reportEnd = ref(today())
const modal = ref(null)
const dialog = ref(null)
const form = ref({})
const fieldErrors = ref({})
const uploading = ref(false)
let focusReturn, toastTimer, sessionTimer, channel
const SESSION_MS = 8 * 60 * 60 * 1000

const actor = computed(() => state.value && userById(state.value, userId.value))
const availableMenus = computed(() => menus(actor.value?.role))
const allowed = computed(() => actor.value?.active && availableMenus.value.includes(view.value))
const requestView = computed(() => ['Permintaan Dana', 'Persetujuan', 'Validasi'].includes(view.value))
const visibleRequests = computed(() => state.value?.requests.filter((request) => canRead(actor.value, request)) || [])
const filteredRequests = computed(() => visibleRequests.value.filter((request) => {
  const name = userById(state.value, request.applicantId)?.name || ''
  return (statusFilter.value === 'Semua' || (statusFilter.value === 'Siap Dicairkan' ? canPay(state.value, request) : request.status === statusFilter.value)) && (!applicantFilter.value || request.applicantId === applicantFilter.value) && (!startFilter.value || request.createdAt.slice(0, 10) >= startFilter.value) && (!endFilter.value || request.createdAt.slice(0, 10) <= endFilter.value) && `${request.id} ${request.title} ${name}`.toLowerCase().includes(search.value.trim().toLowerCase())
}))
const selectedRequest = computed(() => filteredRequests.value.find((item) => item.id === selectedId.value) || filteredRequests.value[0] || null)
const filteredTransactions = computed(() => (state.value?.transactions || []).filter((item) => (transactionFilter.value === 'Semua' || item.type === transactionFilter.value) && (!startFilter.value || item.date >= startFilter.value) && (!endFilter.value || item.date <= endFilter.value) && `${item.id} ${item.title} ${categoryName(state.value, item.categoryId)}`.toLowerCase().includes(search.value.toLowerCase().trim())))
const selectedTransaction = computed(() => filteredTransactions.value.find((item) => item.id === selectedTransactionId.value) || filteredTransactions.value[0])
const notifications = computed(() => state.value?.notifications.filter((item) => item.userId === userId.value) || [])
const unread = computed(() => notifications.value.filter((item) => !item.read).length)
const cash = computed(() => state.value ? balance(state.value) : 0)
const actionRequests = computed(() => visibleRequests.value.filter((item) => actor.value?.role === 'Anggota' ? ['Draf', 'Ditolak'].includes(item.status) : actor.value?.role === 'Bendahara' ? canPay(state.value, item) : canDecide(actor.value, item)))
const upcomingRequests = computed(() => visibleRequests.value.filter((item) => item.date >= today() && !['Draf', 'Ditolak', 'Tercatat'].includes(item.status)).sort((a, b) => a.date.localeCompare(b.date)))
const weekDays = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(); date.setDate(date.getDate() - (date.getDay() + 6) % 7 + index)
  return { label: date.toLocaleDateString('id-ID', { weekday: 'short' }), day: date.getDate(), current: date.toDateString() === new Date().toDateString() }
})
const navIcons = {
  Dasbor: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'Permintaan Dana': 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
  Persetujuan: 'M6 3h12v18H6zM9 12l2 2 4-5',
  Validasi: 'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6',
  'Transaksi Kas': 'M4 7h16M16 3l4 4-4 4M20 17H4M8 13l-4 4 4 4',
  'Laporan Kas': 'M5 3h10l4 4v14H5zM14 3v5h5M9 17v-4M12 17v-7M15 17v-5',
  'Data Master': 'M4 4h16v5H4zM4 15h16v5H4zM8 6v1M8 17v1',
}
const payable = computed(() => state.value?.requests.filter((request) => canPay(state.value, request)) || [])
const reportError = computed(() => {
  try { if (state.value) report(state.value, reportStart.value, reportEnd.value); return '' } catch (cause) { return cause.message }
})
const reportData = computed(() => state.value && !reportError.value ? report(state.value, reportStart.value, reportEnd.value) : null)
const reportRequests = computed(() => state.value && !reportError.value ? requestHistory(state.value, actor.value, reportStart.value, reportEnd.value) : [])
const monthData = computed(() => state.value ? report(state.value, monthStart, today()) : null)
const priorityTitle = computed(() => ({ Anggota: 'Perlu Dilengkapi', Bendahara: 'Siap Dicairkan', Ketua: 'Menunggu Persetujuan', Pembina: 'Menunggu Validasi' }[actor.value?.role]))
const monthlyBars = computed(() => {
  if (!state.value) return []
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - 5 + index)
    const prefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const rows = state.value.transactions.filter((item) => item.date.startsWith(prefix))
    return { label: date.toLocaleDateString('id-ID', { month: 'short' }), income: rows.reduce((sum, item) => sum + Math.max(0, item.amount), 0), expense: rows.reduce((sum, item) => sum + Math.max(0, -item.amount), 0) }
  })
})
const maxBar = computed(() => Math.max(1, ...monthlyBars.value.flatMap((item) => [item.income, item.expense])))
const linePoints = computed(() => {
  const rows = reportData.value?.daily || []
  const values = rows.map(([, amount]) => amount)
  const low = Math.min(...values), high = Math.max(...values)
  return rows.map(([date, amount], index) => `${20 + (rows.length === 1 ? 0 : index / (rows.length - 1)) * 860},${120 - (high === low ? .5 : (amount - low) / (high - low)) * 100}`).join(' ')
})
const categories = computed(() => state.value?.categories.filter((item) => item.active && item.type === form.value.type) || [])
const masterRows = computed(() => (masterTab.value === 'Kategori' ? state.value?.categories : state.value?.users.filter((item) => item.role === 'Anggota')) || [])
const activeFilters = computed(() => [statusFilter.value !== 'Semua', applicantFilter.value, startFilter.value, endFilter.value, search.value, transactionFilter.value !== 'Semua'].filter(Boolean).length)
const pageDescription = computed(() => ({ Dasbor: 'Posisi kas dan pekerjaan yang perlu ditindaklanjuti.', 'Permintaan Dana': 'Pengajuan kegiatan, lampiran, dan jejak keputusan dalam satu tempat.', Persetujuan: 'Tinjau pengajuan anggota. Penolakan wajib disertai catatan.', Validasi: `Validasi pengajuan di atas ${money(LIMIT)} setelah persetujuan Ketua.`, 'Transaksi Kas': 'Mutasi kas dengan bukti digital dan pencatat yang tersimpan.', 'Laporan Kas': 'Saldo dihitung dari mutasi pada periode pilihan; riwayat permintaan dana ditampilkan sesuai hak akses.', 'Data Master': 'Kelola kategori dan anggota tanpa menghapus riwayat.' }[view.value]))
const money = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value)
const dateText = (value, time = false) => value ? new Date(value.length === 10 ? `${value}T12:00:00` : value).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) }) : 'Belum ditentukan'
const initials = (name) => name.split(' ').slice(0, 2).map((word) => word[0]).join('')
const nameOf = (id) => userById(state.value, id)?.name || 'Pengguna nonaktif'
const statusClass = (status) => ['draft', 'waiting', 'validation', 'approved', 'validated', 'recorded', 'rejected'][STATUS.indexOf(status)]
const notify = (message) => { toast.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.value = '' }, 4000) }

async function initialize() {
  loading.value = true; fatal.value = ''
  try {
    state.value = await loadState()
    const saved = JSON.parse(sessionStorage.getItem('sikas-session') || 'null')
    if (saved?.expires > Date.now() && userById(state.value, saved.userId)?.active) { userId.value = saved.userId; scheduleExpiry(saved.expires) }
  } catch (cause) { fatal.value = cause.message }
  finally { loading.value = false }
}
function scheduleExpiry(expires) { clearTimeout(sessionTimer); sessionTimer = setTimeout(() => { logout(); error.value = 'Sesi demo berakhir. Silakan masuk kembali.' }, Math.max(0, expires - Date.now())) }
async function signIn() {
  busy.value = true; error.value = ''
  try {
    state.value = await refreshState()
    const id = await authenticate(state.value, login.value.email, login.value.password)
    const expires = Date.now() + SESSION_MS
    sessionStorage.setItem('sikas-session', JSON.stringify({ userId: id, expires }))
    userId.value = id; login.value.password = ''; view.value = 'Dasbor'; scheduleExpiry(expires)
  } catch (cause) { error.value = cause.message }
  finally { busy.value = false }
}
function logout() {
  userId.value = null; sessionStorage.removeItem('sikas-session'); clearTimeout(sessionTimer)
  closeModal(); notificationsOpen.value = false; profileOpen.value = false; error.value = ''; clearFilters()
}
async function mutate(operation, message) {
  if (busy.value) return false
  busy.value = true; error.value = ''
  try {
    state.value = await changeState((data) => operation(data, userId.value))
    channel?.postMessage('changed')
    if (message) notify(message)
    return true
  } catch (cause) { error.value = cause.message; return false }
  finally { busy.value = false }
}
function clearFilters() { search.value = ''; statusFilter.value = 'Semua'; applicantFilter.value = ''; startFilter.value = ''; endFilter.value = ''; transactionFilter.value = 'Semua' }
function navigate(destination, requestId = null) {
  if (!availableMenus.value.includes(destination)) { error.value = 'Akses tidak tersedia untuk peran Anda.'; return }
  view.value = destination; clearFilters(); mobileDetail.value = false; error.value = ''; notificationsOpen.value = false; profileOpen.value = false
  if (destination === 'Persetujuan') statusFilter.value = 'Menunggu Persetujuan'
  if (destination === 'Validasi') statusFilter.value = 'Disetujui, Menunggu Validasi'
  if (requestId) { statusFilter.value = 'Semua'; selectedId.value = requestId; mobileDetail.value = true }
}
function openRequest(id) { navigate(availableMenus.value[1], id) }
function openPriority() {
  navigate(availableMenus.value[1])
  if (actor.value.role === 'Bendahara') statusFilter.value = 'Siap Dicairkan'
}
async function openNotification(item) {
  if (!await mutate((data, actorId) => readNotifications(data, actorId, item.id))) return
  const request = state.value.requests.find((row) => row.id === item.requestId)
  if (request && canRead(actor.value, request)) openRequest(request.id)
  else notificationsOpen.value = false
}
async function openModal(kind, item = null) {
  error.value = ''; fieldErrors.value = {}; focusReturn = document.activeElement
  if (kind === 'request') form.value = { id: item?.id || '', title: item?.title || '', description: item?.description || '', amount: item?.amount || '', date: item?.date || '', attachment: item?.attachment || null }
  if (kind === 'transaction') form.value = { type: item ? 'Pengeluaran' : 'Pemasukan', requestId: item?.id || '', title: item?.title || '', amount: item?.amount || '', date: today(), categoryId: '', attachment: null }
  if (kind === 'decision') form.value = { requestId: selectedRequest.value.id, approve: item, note: '' }
  if (kind === 'category') form.value = { id: item?.id || '', name: item?.name || '', type: item?.type || 'Pemasukan' }
  if (kind === 'member') form.value = { id: item?.id || '', name: item?.name || '', email: item?.email || '', passwordText: '' }
  if (kind === 'toggle') form.value = { id: item.id, name: item.name, active: item.active, kind: masterTab.value }
  modal.value = kind
  await nextTick(); dialog.value.showModal(); dialog.value.querySelector('input, textarea, select, button')?.focus()
}
function closeModal() {
  if (busy.value) return
  dialog.value?.close(); modal.value = null; fieldErrors.value = {}; error.value = ''; focusReturn?.focus()
}
function selectPayable() {
  const request = payable.value.find((item) => item.id === form.value.requestId)
  form.value.amount = request?.amount || ''; form.value.title = request?.title || ''
}
function setTransactionType(type) { Object.assign(form.value, { type, categoryId: '', requestId: '', amount: '', title: '' }) }
async function upload(event) {
  uploading.value = true
  try { form.value.attachment = await readFile(event.target.files[0]); fieldErrors.value.attachment = '' }
  catch (cause) { fieldErrors.value.attachment = cause.message; event.target.value = ''; form.value.attachment = null }
  finally { uploading.value = false }
}
function validateRequest() {
  const errors = {}
  if (!form.value.title.trim()) errors.title = 'Isi nama kegiatan.'
  if (!form.value.description.trim()) errors.description = 'Jelaskan kebutuhan dana.'
  if (!Number.isSafeInteger(Number(form.value.amount)) || Number(form.value.amount) <= 0) errors.amount = 'Isi nominal rupiah bulat lebih dari 0.'
  if (!form.value.date) errors.date = 'Pilih tanggal dibutuhkan.'
  if (!form.value.attachment) errors.attachment = 'Unggah lampiran RAB (PDF/JPG/PNG, maksimal 5 MB).'
  return errors
}
async function submitRequest(draft = false) {
  if (uploading.value) return
  fieldErrors.value = draft ? {} : validateRequest()
  const incomplete = !draft && Object.keys(fieldErrors.value).length > 0
  let requestId
  const ok = await mutate((data, actorId) => { requestId = saveRequest(data, actorId, form.value, draft || incomplete) }, incomplete ? '' : draft ? 'Draf tersimpan.' : 'Permintaan dikirim ke Ketua.')
  if (!ok) return
  form.value.id = requestId
  selectedId.value = requestId
  if (incomplete) { error.value = 'Data belum lengkap. Permintaan disimpan sebagai Draf; lengkapi kolom bertanda.'; return }
  closeModal(); navigate('Permintaan Dana', requestId)
}
async function submitModal() {
  if (uploading.value) return
  if (modal.value === 'request') return submitRequest()
  if (modal.value === 'transaction') {
    if (await mutate((data, actorId) => recordTransaction(data, actorId, form.value), 'Transaksi tercatat. Saldo dan laporan diperbarui.')) closeModal()
  } else if (modal.value === 'decision') {
    if (await mutate((data, actorId) => decideRequest(data, actorId, form.value.requestId, form.value.approve, form.value.note), 'Keputusan tersimpan dan notifikasi dikirim.')) closeModal()
  } else if (modal.value === 'category') {
    if (await mutate((data, actorId) => saveCategory(data, actorId, form.value), 'Kategori tersimpan.')) closeModal()
  } else if (modal.value === 'member') {
    let password
    if (!form.value.id) {
      if (form.value.passwordText.length < 8) { error.value = 'Kata sandi akun baru minimal 8 karakter.'; return }
      busy.value = true
      try { password = await hashPassword(form.value.passwordText) } catch { error.value = 'Gagal membuat akun. Coba lagi.'; return } finally { busy.value = false }
    }
    if (await mutate((data, actorId) => saveMember(data, actorId, { ...form.value, password }), 'Data anggota tersimpan.')) closeModal()
  } else if (modal.value === 'toggle') {
    if (await mutate((data, actorId) => toggleMaster(data, actorId, form.value.kind, form.value.id), 'Status data diperbarui. Riwayat tetap tersimpan.')) closeModal()
  }
}
function download(blob, name) {
  const url = URL.createObjectURL(blob), link = document.createElement('a')
  link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function exportReport() {
  try { download(new Blob([csvReport(state.value, reportStart.value, reportEnd.value, actor.value)], { type: 'text/csv;charset=utf-8' }), `laporan-kas-${reportStart.value}-${reportEnd.value}.csv`); notify('CSV diunduh. Bisa dibuka di Excel.') } catch (cause) { error.value = cause.message }
}
function downloadAttachment(attachment) { if (attachment) download(attachment.blob, attachment.name) }
function printReport() { window.print() }
async function sync() {
  if (document.visibilityState === 'hidden' || !state.value || busy.value) return
  try { state.value = await refreshState(); if (userId.value && !actor.value?.active) { logout(); error.value = 'Akun sudah dinonaktifkan.' } }
  catch (cause) { error.value = cause.message }
}
watch(actor, (value) => { if (userId.value && !value?.active) logout() })
onMounted(() => {
  initialize(); document.addEventListener('visibilitychange', sync)
  if ('BroadcastChannel' in window) { channel = new BroadcastChannel('sikas-updates'); channel.onmessage = sync }
})
onUnmounted(() => { clearTimeout(toastTimer); clearTimeout(sessionTimer); channel?.close(); document.removeEventListener('visibilitychange', sync) })
</script>

<template>
  <div v-if="loading" class="loading-screen" role="status" aria-live="polite"><div class="loading-bar"></div><h1>Memuat SIKAS</h1><p>Membuka data lokal dan lampiran demo…</p></div>
  <main v-else-if="fatal" class="login-layout"><section class="login-card"><h1>Data belum bisa dibuka</h1><p role="alert" class="error-banner">{{ fatal }}</p><button class="button primary" @click="initialize">Coba lagi</button></section></main>
  <main v-else-if="!actor" class="login-layout">
    <section class="login-intro"><img src="/assets/SIKAS ORMAWA Logo Mark.png" alt="SIKAS Ormawa" class="brand-logo" /><h1>Kas transparan.<br>Keputusan tercatat.</h1><p>Pengajuan, persetujuan, dan laporan keuangan organisasi dalam satu alur.</p><div class="demo-notice"><strong>Prototipe browser · Data simulasi</strong><p>Data hanya tersimpan di browser ini. Akun demo bukan autentikasi aman. Jangan gunakan sandi pribadi atau dokumen sensitif.</p></div></section>
    <section class="login-card"><h2>Masuk ke SIKAS</h2><p>Pilih akun demo atau masukkan akun lokal Anda.</p>
      <form @submit.prevent="signIn"><label>Email<input v-model="login.email" type="email" autocomplete="username" required maxlength="160" /></label><label>Kata sandi<div class="password-field"><input v-model="login.password" :type="passwordVisible ? 'text' : 'password'" autocomplete="current-password" required maxlength="128" /><button type="button" :aria-pressed="passwordVisible" @click="passwordVisible = !passwordVisible">{{ passwordVisible ? 'Sembunyikan' : 'Tampilkan' }}</button></div></label><p v-if="error" class="error-banner" role="alert">{{ error }}</p><button class="button primary" type="submit" :disabled="busy">{{ busy ? 'Memeriksa akun…' : 'Masuk' }}</button></form>
      <div class="demo-accounts"><h3>Akun demonstrasi</h3><p>Sandi seluruh akun: <code>{{ DEMO_PASSWORD }}</code></p><div class="demo-role-grid"><button v-for="role in ROLES" :key="role" class="button secondary" @click="login.email = `${role.toLowerCase()}@sikas.demo`; login.password = DEMO_PASSWORD; error = ''">{{ role }}</button></div><small>Pilihan mengisi formulir, bukan langsung masuk.</small></div>
    </section>
  </main>
  <div v-else class="app-background">
    <a class="skip-link" href="#main-content">Lewati navigasi</a>
    <div class="app-shell" @keydown.esc="profileOpen = false; notificationsOpen = false">
      <aside class="sidebar" aria-label="Ruang kerja SIKAS">
        <div class="sidebar-sticky">
        <button class="brand" aria-label="Buka Dasbor" @click="navigate('Dasbor')"><img class="brand-logo" src="/assets/SIKAS ORMAWA Logo Mark.png" alt="SIKAS Ormawa" /></button>
        <div class="sidebar-rail">
          <nav class="main-nav" aria-label="Navigasi utama"><button v-for="menu in availableMenus" :key="menu" :class="{ active: view === menu }" :aria-label="menu" :aria-current="view === menu ? 'page' : undefined" @click="navigate(menu)"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="navIcons[menu]" /></svg><span class="nav-label" aria-hidden="true">{{ menu }}</span></button></nav>
          <button class="sidebar-profile" aria-label="Buka profil" :aria-expanded="profileOpen" @click="profileOpen = !profileOpen; notificationsOpen = false"><span class="avatar">{{ initials(actor.name) }}</span><span class="nav-label" aria-hidden="true">{{ actor.name }} · {{ actor.role }}</span></button>
        </div>
        </div>
      </aside>
      <header class="topbar">
        <div class="topbar-title"><strong>{{ view }}</strong><span>SIKAS Ormawa</span></div>
        <div class="top-actions">
          <span class="topbar-date">{{ new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }}</span>
          <button class="button secondary header-report" @click="navigate('Laporan Kas')">Lihat Laporan</button>
          <button class="icon-button notification-button" aria-label="Buka notifikasi" :aria-expanded="notificationsOpen" @click="notificationsOpen = !notificationsOpen; profileOpen = false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg><i v-if="unread"></i></button>
          <button class="profile-button" :aria-expanded="profileOpen" @click="profileOpen = !profileOpen; notificationsOpen = false"><span class="avatar">{{ initials(actor.name) }}</span><span>{{ actor.role }}</span></button>
        </div>
        <section v-if="profileOpen" class="notification-popover profile-popover" aria-label="Profil pengguna" @keydown.esc="profileOpen = false"><strong>{{ actor.name }}</strong><p>{{ actor.email }}</p><p>Sesi lokal maksimal 8 jam.</p><button class="button secondary" @click="logout">Keluar</button></section>
        <section v-if="notificationsOpen" class="notification-popover" aria-label="Notifikasi" @keydown.esc="notificationsOpen = false"><div class="section-heading"><h2>Notifikasi <span>{{ unread }}</span></h2><button :disabled="!unread || busy" @click="mutate((data, id) => readNotifications(data, id), 'Semua notifikasi ditandai dibaca.')">Baca semua</button></div><div class="notification-scroll"><button v-for="item in notifications" :key="item.id" class="notification-item" :class="{ unread: !item.read }" @click="openNotification(item)"><span>{{ !item.read ? 'Belum dibaca · ' : '' }}{{ item.message }}</span><small>{{ dateText(item.at, true) }}</small></button><p v-if="!notifications.length">Belum ada notifikasi.</p></div><button @click="notificationsOpen = false">Tutup notifikasi</button></section>
      </header>
      <div class="prototype-banner"><span><strong>Demo lokal</strong> Data simulasi</span><span>Plafon validasi {{ money(LIMIT) }}</span></div>
      <main id="main-content" tabindex="-1">
        <section v-if="view !== 'Dasbor'" class="page-heading"><div class="heading-copy"><div><h1>{{ view }}</h1><p>{{ pageDescription }}</p></div></div><div class="heading-actions"><button v-if="actor.role === 'Anggota' && requestView" class="button primary" @click="openModal('request')">Buat Permintaan</button><button v-if="view === 'Transaksi Kas'" class="button primary" @click="openModal('transaction')">Catat Transaksi</button><template v-if="view === 'Laporan Kas'"><button class="button secondary" :disabled="!!reportError" @click="exportReport">Unduh CSV</button><button class="button primary" :disabled="!!reportError" @click="printReport">Cetak / Simpan PDF</button></template><button v-if="view === 'Data Master'" class="button primary" @click="openModal(masterTab === 'Kategori' ? 'category' : 'member')">Tambah {{ masterTab }}</button></div></section>
        <div v-if="error && !modal" class="error-banner" role="alert">{{ error }}<button class="text-button" @click="error = ''">Tutup</button></div>
        <section v-if="!allowed" class="report-card"><h2>Akses tidak tersedia</h2><button class="button primary" @click="navigate('Dasbor')">Kembali ke Dasbor</button></section>

        <template v-else-if="view === 'Dasbor'">
          <section class="dashboard-welcome" aria-label="Dasbor Keuangan">
            <div class="welcome-copy"><h1>Halo, {{ actor.name }}.<br>Kelola kas hari ini.</h1><p>{{ actor.role }} · {{ actionRequests.length }} pengajuan perlu tindak lanjut.</p></div>
            <div class="quick-actions">
              <button class="quick-action" @click="actor.role === 'Anggota' ? openModal('request') : openPriority()"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="navIcons[availableMenus[1]]" /></svg><strong>{{ actor.role === 'Anggota' ? 'Ajukan dana' : actor.role === 'Ketua' ? 'Tinjau pengajuan' : actor.role === 'Pembina' ? 'Validasi dana' : 'Siap dicairkan' }}</strong></button>
              <button class="quick-action" @click="actor.role === 'Bendahara' ? openModal('transaction') : navigate(availableMenus[1])"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="navIcons[actor.role === 'Bendahara' ? 'Transaksi Kas' : 'Permintaan Dana']" /></svg><strong>{{ actor.role === 'Bendahara' ? 'Catat transaksi' : 'Pantau permintaan' }}</strong></button>
              <button class="quick-action" @click="navigate('Laporan Kas')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5" /></svg><strong>Laporan kas</strong></button>
            </div>
          </section>
          <section class="metric-grid" aria-label="Ringkasan kas">
            <article class="metric-card balance-metric"><div class="metric-head">Saldo Kas</div><strong>{{ money(cash) }}</strong><button class="text-button" @click="navigate('Laporan Kas')">Lihat mutasi kas</button></article>
            <article class="metric-card priority-metric"><div class="metric-head">{{ actor.role === 'Anggota' ? 'Pengajuan Saya' : priorityTitle }}</div><strong>{{ actor.role === 'Anggota' ? visibleRequests.length : actionRequests.length }} <em>pengajuan</em></strong><button class="text-button" @click="openPriority()">{{ actor.role === 'Anggota' ? 'Lihat status' : 'Tinjau sekarang' }}</button></article>
            <article class="metric-card"><div class="metric-head">Pemasukan Bulan Ini</div><strong class="positive">{{ money(monthData.income) }}</strong></article>
            <article class="metric-card"><div class="metric-head">Pengeluaran Bulan Ini</div><strong class="negative">{{ money(monthData.expense) }}</strong></article>
          </section>
          <section class="dashboard-overview">
            <section class="report-card action-panel"><div class="section-heading"><h2>{{ priorityTitle }}</h2><span>{{ actionRequests.length }} pengajuan</span></div><button v-for="request in actionRequests.slice(0, 2)" :key="request.id" class="action-request" @click="openRequest(request.id)"><span :class="['status-chip', statusClass(request.status)]">{{ request.status }}</span><strong>{{ request.title || 'Draf tanpa judul' }}</strong><b>{{ money(request.amount) }}</b></button><p v-if="!actionRequests.length" class="empty-light">Belum ada pengajuan untuk ditindaklanjuti.</p><button class="text-button" @click="openPriority()">Lihat semua</button></section>
            <section class="report-card dashboard-notifications"><div class="section-heading"><h2>Notifikasi</h2><span>{{ unread }} belum dibaca</span></div><button v-for="item in notifications.slice(0, 2)" :key="item.id" class="notification-item" :class="{ unread: !item.read }" @click="openNotification(item)"><span>{{ item.message }}</span><small>{{ dateText(item.at) }}{{ !item.read ? ' · Belum dibaca' : '' }}</small></button><p v-if="!notifications.length" class="empty-light">Belum ada notifikasi.</p><button class="text-button" @click="notificationsOpen = true; profileOpen = false">Lihat semua notifikasi</button></section>
            <section class="report-card agenda-panel"><div class="section-heading"><h2>Tanggal Kebutuhan</h2></div><div class="week-strip" aria-label="Minggu berjalan"><div v-for="day in weekDays" :key="day.label" :class="{ current: day.current }"><span>{{ day.label }}</span><strong>{{ day.day }}</strong></div></div><p class="agenda-caption">Tanggal pengajuan, bukan jadwal pencairan.</p><button v-for="request in upcomingRequests.slice(0, 2)" :key="request.id" class="agenda-item" @click="openRequest(request.id)"><span>{{ dateText(request.date) }}</span><strong>{{ request.title }}</strong></button><p v-if="!upcomingRequests.length" class="empty-light">Belum ada kebutuhan mendatang.</p><button class="text-button" @click="navigate(availableMenus[1])">Lihat semua</button></section>
          </section>
          <section class="dark-panel recent-requests"><div class="panel-header"><h2>{{ actor.role === 'Anggota' ? 'Pengajuan Saya' : 'Pengajuan Terbaru' }}</h2><button class="text-button" @click="navigate(availableMenus[1])">Lihat semua</button></div><div class="request-items"><button v-for="request in [...visibleRequests].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 2)" :key="request.id" class="request-item" @click="openRequest(request.id)"><span class="initials">{{ initials(nameOf(request.applicantId)) }}</span><span class="request-summary"><strong>{{ request.title || 'Draf tanpa judul' }}</strong><small>{{ request.id }}</small></span><span class="request-total"><span :class="['status-chip', statusClass(request.status)]">{{ request.status }}</span><strong>{{ money(request.amount) }}</strong></span></button></div><p v-if="!visibleRequests.length" class="empty-state">Belum ada pengajuan dana.</p></section>
          <section class="report-card cash-chart"><div class="section-heading"><div><h2>Arus Kas Enam Bulan</h2><p>Nilai dari seluruh mutasi demo. Saldo awal termasuk pemasukan.</p></div><span><b class="legend-income"></b> Pemasukan <b class="legend-expense"></b> Pengeluaran</span></div><div class="monthly-chart" role="img" :aria-label="monthlyBars.map(item => `${item.label}: pemasukan ${money(item.income)}, pengeluaran ${money(item.expense)}`).join('; ')"><div v-for="item in monthlyBars" :key="item.label" class="month-column"><div class="month-bars"><div :style="{ height: `${item.income / maxBar * 110}px` }" :title="money(item.income)"></div><div class="expense-bar" :style="{ height: `${item.expense / maxBar * 110}px` }" :title="money(item.expense)"></div></div><span>{{ item.label }}</span></div></div></section>
        </template>

        <template v-else-if="requestView">
          <section class="filter-row"><div class="filter-left"><span class="active-filter-label">Filter aktif <b>{{ activeFilters }}</b></span><label class="sr-only" for="applicant">Pengaju</label><select id="applicant" v-if="actor.role !== 'Anggota'" v-model="applicantFilter"><option value="">Semua pengaju</option><option v-for="user in state.users.filter(item => item.role === 'Anggota')" :key="user.id" :value="user.id">{{ user.name }}</option></select><label class="sr-only" for="status">Status permintaan</label><select id="status" v-model="statusFilter"><option>Semua</option><option v-if="actor.role === 'Bendahara'">Siap Dicairkan</option><option v-for="status in STATUS" :key="status">{{ status }}</option></select></div><label class="search-field"><span class="sr-only">Cari permintaan</span><input v-model="search" type="search" placeholder="Cari ID, kegiatan, atau pengaju" /></label></section>
          <div class="period-filter"><label>Diajukan mulai<input v-model="startFilter" type="date" /></label><label>Sampai<input v-model="endFilter" type="date" /></label><button class="text-button" @click="clearFilters">Hapus filter</button><span v-if="startFilter && endFilter && startFilter > endFilter" class="negative">Rentang tanggal terbalik.</span></div>
          <section class="workspace-grid request-workspace" :class="{ 'mobile-detail-open': mobileDetail }"><div class="dark-panel request-list"><div class="panel-header"><div><h2>Daftar Permintaan</h2><p>{{ filteredRequests.length }} dari {{ visibleRequests.length }} pengajuan</p></div></div><div class="request-items"><button v-for="request in filteredRequests" :key="request.id" class="request-item" :class="{ selected: selectedRequest?.id === request.id }" :aria-pressed="selectedRequest?.id === request.id" @click="selectedId = request.id; mobileDetail = true"><span class="initials">{{ initials(nameOf(request.applicantId)) }}</span><span class="request-summary"><strong>{{ request.title || 'Draf tanpa judul' }}</strong><small>{{ request.id }} · {{ dateText(request.createdAt) }}</small></span><span class="request-total"><span :class="['status-chip', statusClass(request.status)]">{{ request.status }}</span><strong>{{ money(request.amount) }}</strong></span></button></div><div v-if="!filteredRequests.length" class="empty-state"><strong>Tidak ada permintaan</strong><span>Ubah filter atau buat pengajuan baru.</span><button class="button white" @click="clearFilters">Hapus filter</button></div></div>
            <section v-if="selectedRequest" class="detail-panel request-detail" aria-label="Rincian permintaan"><button class="button white mobile-back" @click="mobileDetail = false">Kembali ke daftar</button><div class="detail-top"><div><h2>{{ selectedRequest.id }}</h2><p>{{ selectedRequest.title || 'Draf tanpa judul' }}</p></div><span :class="['status-chip', statusClass(selectedRequest.status)]">{{ selectedRequest.status }}</span></div><div class="applicant"><span class="initials light-initials">{{ initials(nameOf(selectedRequest.applicantId)) }}</span><div><strong>{{ nameOf(selectedRequest.applicantId) }}</strong><small>Dibutuhkan {{ dateText(selectedRequest.date) }}</small></div></div><p class="request-description">{{ selectedRequest.description || 'Uraian belum diisi.' }}</p><div class="request-amount"><span>Nominal diajukan</span><strong>{{ money(selectedRequest.amount) }}</strong><small>{{ selectedRequest.amount > LIMIT ? 'Wajib validasi Pembina setelah persetujuan Ketua.' : 'Cukup persetujuan Ketua sebelum pencairan.' }}</small></div><button v-if="selectedRequest.attachment" class="attachment-button" @click="downloadAttachment(selectedRequest.attachment)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" /></svg><span>Unduh RAB · {{ selectedRequest.attachment.name }}</span></button><p v-else class="detail-hint">Belum ada lampiran RAB.</p><section class="history-section"><h3>Riwayat Pengajuan</h3><ol><li v-for="(event, index) in selectedRequest.history" :key="index"><strong>{{ event.status }}</strong><small>{{ event.actorName }} · {{ dateText(event.at, true) }}</small><p>{{ event.note }}</p></li></ol></section><div v-if="canPay(state, selectedRequest) && selectedRequest.amount > cash" class="detail-warning">Saldo belum cukup untuk mencairkan permintaan ini.</div><div class="detail-bottom"><div><small>Saldo kas saat ini</small><strong>{{ money(cash) }}</strong></div><div class="detail-actions"><template v-if="canDecide(actor, selectedRequest)"><button class="button danger" @click="openModal('decision', false)">Tolak</button><button class="button white" @click="openModal('decision', true)">{{ actor.role === 'Pembina' ? 'Validasi' : 'Setujui' }}</button></template><button v-if="actor.role === 'Bendahara' && canPay(state, selectedRequest)" class="button white" @click="openModal('transaction', selectedRequest)">Catat Pencairan</button><button v-if="actor.role === 'Anggota' && selectedRequest.applicantId === actor.id && ['Draf', 'Ditolak'].includes(selectedRequest.status)" class="button white" @click="openModal('request', selectedRequest)">Edit dan Kirim</button></div></div></section><section v-else class="report-card empty-light"><h2>Belum ada rincian</h2><p>Pilih permintaan dari daftar.</p></section>
          </section>
        </template>

        <template v-else-if="view === 'Transaksi Kas'">
          <section class="transaction-summary"><div><span>Saldo buku kas</span><strong>{{ money(cash) }}</strong></div><div><span>Pengajuan siap dicairkan</span><strong>{{ payable.length }} pengajuan</strong></div><div><span>Total siap dicairkan</span><strong>{{ money(payable.reduce((sum, item) => sum + item.amount, 0)) }}</strong></div></section><section class="filter-row"><div class="type-switch"><button v-for="type in ['Semua', 'Pemasukan', 'Pengeluaran']" :key="type" :class="{ selected: transactionFilter === type }" @click="transactionFilter = type">{{ type }}</button></div><label class="search-field"><span class="sr-only">Cari transaksi</span><input v-model="search" type="search" placeholder="Cari ID atau keterangan" /></label></section><div class="period-filter"><label>Mulai<input v-model="startFilter" type="date" /></label><label>Sampai<input v-model="endFilter" type="date" /></label><button class="text-button" @click="clearFilters">Hapus filter</button></div><section class="workspace-grid"><div class="dark-panel"><div class="panel-header"><h2>Mutasi Kas</h2><span>{{ filteredTransactions.length }} transaksi</span></div><div class="request-items"><button v-for="item in filteredTransactions" :key="item.id" class="request-item transaction-item" :class="{ selected: selectedTransaction?.id === item.id }" @click="selectedTransactionId = item.id"><span class="request-summary"><strong>{{ item.title }}</strong><small>{{ item.id }} · {{ dateText(item.date) }}</small></span><span class="request-total"><span :class="['status-chip', item.amount > 0 ? 'recorded' : 'rejected']">{{ item.type }}</span><strong>{{ money(item.amount) }}</strong></span></button></div><p v-if="!filteredTransactions.length" class="empty-state">Tidak ada transaksi yang cocok.</p></div><section v-if="selectedTransaction" class="detail-panel"><div class="detail-top"><div><h2>{{ selectedTransaction.id }}</h2><p>{{ selectedTransaction.type }}</p></div></div><h3 class="transaction-title">{{ selectedTransaction.title }}</h3><div class="request-amount"><strong>{{ money(Math.abs(selectedTransaction.amount)) }}</strong><span>{{ dateText(selectedTransaction.date) }} · {{ categoryName(state, selectedTransaction.categoryId) }}</span></div><button class="attachment-button" @click="downloadAttachment(selectedTransaction.attachment)">Unduh bukti · {{ selectedTransaction.attachment.name }}</button><button v-if="selectedTransaction.requestId" class="button white" @click="openRequest(selectedTransaction.requestId)">Lihat {{ selectedTransaction.requestId }}</button><div class="audit-info"><h3>Jejak Audit</h3><p>Pencatat: {{ selectedTransaction.actorName }}</p><p>Waktu: {{ dateText(selectedTransaction.createdAt, true) }}</p><small>Transaksi tersimpan tidak dapat diedit melalui aplikasi.</small></div></section><section v-else class="report-card empty-light">Pilih periode lain untuk melihat transaksi.</section></section>
        </template>

        <template v-else-if="view === 'Laporan Kas'">
          <div class="period-filter report-period"><label>Tanggal awal<input v-model="reportStart" type="date" required /></label><label>Tanggal akhir<input v-model="reportEnd" type="date" required /></label><button class="text-button" @click="reportStart = monthStart; reportEnd = today()">Bulan berjalan</button></div><p v-if="reportError" class="error-banner" role="alert">{{ reportError }}</p><template v-if="reportData"><p class="print-period">Data simulasi · {{ dateText(reportStart) }} sampai {{ dateText(reportEnd) }}</p><section class="report-grid"><article><span>Saldo Awal</span><strong>{{ money(reportData.opening) }}</strong></article><article><span>Total Pemasukan</span><strong class="positive">{{ money(reportData.income) }}</strong></article><article><span>Total Pengeluaran</span><strong class="negative">{{ money(reportData.expense) }}</strong></article><article><span>Saldo Akhir</span><strong>{{ money(reportData.closing) }}</strong></article></section><section v-if="reportData.rows.length" class="report-card balance-chart"><h2>Perubahan Saldo</h2><p>Saldo setelah mutasi pada setiap tanggal transaksi.</p><svg viewBox="0 0 900 140" role="img" :aria-label="`Saldo awal ${money(reportData.opening)}, saldo akhir ${money(reportData.closing)}`"><polyline :points="linePoints" fill="none" stroke="currentColor" stroke-width="3" /><circle v-for="point in linePoints.split(' ')" :key="point" :cx="point.split(',')[0]" :cy="point.split(',')[1]" r="4" fill="currentColor" /></svg><div class="chart-endpoints"><span>{{ dateText(reportStart) }} · {{ money(reportData.opening) }}</span><span>{{ dateText(reportEnd) }} · {{ money(reportData.closing) }}</span></div></section><section class="report-card"><div class="report-heading"><div><h2>Rincian Mutasi Kas</h2><p>{{ reportData.rows.length }} transaksi · nominal dalam rupiah</p></div></div><div v-if="reportData.rows.length" class="table-wrap"><table><thead><tr><th>Tanggal / ID</th><th>Keterangan</th><th>Kategori</th><th>Permintaan</th><th>Nominal</th></tr></thead><tbody><tr v-for="item in reportData.rows" :key="item.id"><td>{{ dateText(item.date) }}<small>{{ item.id }}</small></td><td>{{ item.title }}<small>{{ item.type }} · {{ item.actorName }}</small></td><td>{{ categoryName(state, item.categoryId) }}</td><td><button v-if="item.requestId && state.requests.some(request => request.id === item.requestId && canRead(actor, request))" class="text-button" @click="openRequest(item.requestId)">{{ item.requestId }}</button><span v-else>{{ item.requestId || 'Tidak terkait' }}</span></td><td :class="item.amount > 0 ? 'positive' : 'negative'">{{ money(item.amount) }}</td></tr></tbody></table></div><div v-else class="empty-light"><h3>Belum ada transaksi pada periode ini</h3><p>Pilih periode lain. Saldo awal tetap dibawa dari mutasi sebelumnya.</p></div></section><section class="report-card"><div class="report-heading"><div><h2>Riwayat Permintaan Dana</h2><p>{{ reportRequests.length }} permintaan diajukan pada periode ini · sesuai hak akses peran</p></div></div><div v-if="reportRequests.length" class="table-wrap"><table><thead><tr><th>Tanggal / ID</th><th>Kegiatan</th><th>Pengaju</th><th>Status</th><th>Nominal</th></tr></thead><tbody><tr v-for="item in reportRequests" :key="item.id"><td>{{ dateText(item.createdAt) }}<small>{{ item.id }}</small></td><td>{{ item.title || 'Draf tanpa judul' }}</td><td>{{ nameOf(item.applicantId) }}</td><td><span :class="['status-chip', statusClass(item.status)]">{{ item.status }}</span></td><td>{{ money(item.amount) }}</td></tr></tbody></table></div><div v-else class="empty-light"><h3>Belum ada permintaan dana pada periode ini</h3><p>Pilih periode lain untuk melihat riwayat pengajuan.</p></div></section></template>
        </template>

        <template v-else-if="view === 'Data Master'"><div class="type-switch master-tabs"><button v-for="tab in ['Kategori', 'Anggota']" :key="tab" :class="{ selected: masterTab === tab }" @click="masterTab = tab">{{ tab }}</button></div><section class="report-card"><div class="report-heading"><div><h2>Data {{ masterTab }}</h2><p>Data dinonaktifkan, bukan dihapus. Riwayat transaksi tetap utuh.</p></div></div><div class="table-wrap"><table><thead><tr><th>Nama</th><th>{{ masterTab === 'Kategori' ? 'Jenis' : 'Email' }}</th><th>Status</th><th>Aksi</th></tr></thead><tbody><tr v-for="item in masterRows" :key="item.id"><td>{{ item.name }}</td><td>{{ masterTab === 'Kategori' ? item.type : item.email }}</td><td><span :class="['status-chip', item.active ? 'recorded' : 'draft']">{{ item.active ? 'Aktif' : 'Nonaktif' }}</span></td><td><div class="table-actions"><button class="text-button" @click="openModal(masterTab === 'Kategori' ? 'category' : 'member', item)">Ubah</button><button class="text-button" @click="openModal('toggle', item)">{{ item.active ? 'Nonaktifkan' : 'Aktifkan' }}</button></div></td></tr></tbody></table></div><p v-if="!masterRows.length" class="empty-light">Belum ada data. Tambahkan {{ masterTab.toLowerCase() }} baru.</p></section></template>
      </main>
      <footer class="app-footer"><span>SIKAS Ormawa · Prototipe UAS</span><span>Data lokal, bukan layanan bank. Menghapus data situs akan menghapus data demo.</span></footer>
    </div>
  </div>
  <div v-if="toast" class="toast" role="status" aria-live="polite"><span>{{ toast }}</span><button aria-label="Tutup pesan" @click="toast = ''">Tutup</button></div>

  <dialog ref="dialog" class="modal" aria-labelledby="modal-title" :aria-busy="busy" @cancel.prevent="closeModal" @click="event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeModal() } }">
    <form v-if="modal" novalidate @submit.prevent="submitModal"><div class="modal-heading"><div><h2 id="modal-title">{{ modal === 'request' ? (form.id ? 'Edit Permintaan Dana' : 'Buat Permintaan Dana') : modal === 'transaction' ? 'Catat Transaksi Kas' : modal === 'decision' ? (form.approve ? actor.role === 'Pembina' ? 'Validasi Permintaan' : 'Setujui Permintaan' : 'Tolak Permintaan') : modal === 'category' ? `${form.id ? 'Ubah' : 'Tambah'} Kategori` : modal === 'member' ? `${form.id ? 'Ubah' : 'Tambah'} Anggota` : `${form.active ? 'Nonaktifkan' : 'Aktifkan'} ${form.kind}` }}</h2><p>{{ modal === 'request' ? 'RAB wajib untuk pengiriman. Draf boleh belum lengkap.' : modal === 'transaction' ? 'Periksa rincian. Penyimpanan mengubah saldo kas.' : modal === 'decision' ? `${form.requestId} · Keputusan dan catatan masuk riwayat.` : 'Perubahan tersimpan pada browser ini.' }}</p></div><button type="button" class="close-button" aria-label="Tutup dialog" :disabled="busy" @click="closeModal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div><div v-if="error" class="error-banner" role="alert">{{ error }}</div>
      <template v-if="modal === 'request'"><label>Nama kegiatan<input v-model="form.title" maxlength="160" :aria-invalid="!!fieldErrors.title" aria-describedby="title-error" /><small id="title-error" class="field-error">{{ fieldErrors.title }}</small></label><label>Uraian kebutuhan<textarea v-model="form.description" rows="3" maxlength="2000" :aria-invalid="!!fieldErrors.description" aria-describedby="description-error"></textarea><small id="description-error" class="field-error">{{ fieldErrors.description }}</small></label><div class="form-grid"><label>Nominal (Rp)<input v-model="form.amount" type="number" min="1" max="1000000000000" step="1" :aria-invalid="!!fieldErrors.amount" aria-describedby="amount-error" /><small id="amount-error" class="field-error">{{ fieldErrors.amount }}</small></label><label>Tanggal dibutuhkan<input v-model="form.date" type="date" min="2000-01-01" max="2100-12-31" :aria-invalid="!!fieldErrors.date" aria-describedby="date-error" /><small id="date-error" class="field-error">{{ fieldErrors.date }}</small></label></div><p v-if="Number(form.amount) > LIMIT" class="info-banner">Nominal di atas {{ money(LIMIT) }} memerlukan validasi Pembina setelah persetujuan Ketua.</p></template>
      <template v-if="modal === 'transaction'"><div class="type-switch"><button v-for="type in ['Pemasukan', 'Pengeluaran']" :key="type" type="button" :class="{ selected: form.type === type }" @click="setTransactionType(type)">{{ type }}</button></div><label v-if="form.type === 'Pengeluaran'">Permintaan yang dicairkan<select v-model="form.requestId" @change="selectPayable"><option value="">Pilih permintaan disetujui / tervalidasi</option><option v-for="item in payable" :key="item.id" :value="item.id">{{ item.id }} · {{ item.title }} · {{ money(item.amount) }}</option></select></label><p v-if="form.type === 'Pengeluaran' && !payable.length" class="info-banner">Belum ada permintaan yang memenuhi syarat pencairan.</p><label>Keterangan<input v-model="form.title" maxlength="200" /></label><div class="form-grid"><label>Nominal (Rp)<input v-model="form.amount" type="number" min="1" step="1" /><small v-if="form.type === 'Pengeluaran'">Isi sesuai nominal permintaan yang dicairkan.</small></label><label>Tanggal transaksi<input v-model="form.date" type="date" min="2000-01-01" :max="today()" /></label></div><label>Kategori<select v-model="form.categoryId"><option value="">Pilih kategori aktif</option><option v-for="item in categories" :key="item.id" :value="item.id">{{ item.name }}</option></select></label><p v-if="form.type === 'Pengeluaran' && Number(form.amount) > cash" class="error-banner">Saldo tidak cukup: tersedia {{ money(cash) }}, perlu {{ money(Number(form.amount)) }}. Transaksi akan ditolak.</p></template>
      <template v-if="modal === 'request' || modal === 'transaction'"><label class="upload-box">{{ modal === 'request' ? 'Lampiran RAB' : 'Bukti transaksi' }}<input type="file" accept=".pdf,.jpg,.jpeg,.png" :aria-invalid="!!fieldErrors.attachment" aria-describedby="attachment-error" @change="upload" /><small>PDF, JPG, PNG · maksimal 5 MB · jangan unggah dokumen sensitif.</small><small v-if="form.attachment">Tersimpan: {{ form.attachment.name }}</small><small id="attachment-error" class="field-error">{{ fieldErrors.attachment }}</small></label><button v-if="form.attachment" class="text-button" type="button" @click="form.attachment = null">Hapus lampiran dari formulir</button></template>
      <template v-if="modal === 'decision'"><p class="info-banner">{{ form.approve ? actor.role === 'Pembina' ? 'Konfirmasi validasi. Bendahara dapat mencatat pencairan setelah ini.' : 'Konfirmasi persetujuan. Nominal di atas plafon diteruskan ke Pembina.' : 'Konfirmasi penolakan. Pengaju dapat memperbaiki dan mengajukan ulang.' }}</p><label>Catatan keputusan {{ form.approve ? '(opsional)' : '(wajib)' }}<textarea v-model="form.note" rows="4" maxlength="2000"></textarea></label></template>
      <template v-if="modal === 'category'"><label>Nama kategori<input v-model="form.name" maxlength="80" /></label><label>Jenis<select v-model="form.type"><option>Pemasukan</option><option>Pengeluaran</option></select></label></template>
      <template v-if="modal === 'member'"><label>Nama anggota<input v-model="form.name" maxlength="100" /></label><label>Email<input v-model="form.email" type="email" maxlength="160" /></label><label v-if="!form.id">Kata sandi awal<input v-model="form.passwordText" type="password" minlength="8" maxlength="128" autocomplete="new-password" /><small>Minimal 8 karakter. Gunakan sandi khusus demo, bukan sandi pribadi.</small></label></template>
      <p v-if="modal === 'toggle'">{{ form.active ? 'Nonaktifkan' : 'Aktifkan kembali' }} <strong>{{ form.name }}</strong>? Data dan seluruh riwayat tetap tersimpan.</p>
      <div class="modal-actions"><button class="button secondary" type="button" :disabled="busy" @click="closeModal">Batal</button><button v-if="modal === 'request'" class="button secondary" type="button" :disabled="busy" @click="submitRequest(true)">Simpan Draf</button><button class="button primary" type="submit" :disabled="busy">{{ busy ? 'Menyimpan…' : modal === 'request' ? 'Konfirmasi dan Kirim' : modal === 'decision' ? 'Konfirmasi Keputusan' : modal === 'transaction' ? 'Konfirmasi dan Catat' : 'Konfirmasi dan Simpan' }}</button></div>
    </form>
  </dialog>
</template>
