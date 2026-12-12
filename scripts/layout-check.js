async (page) => {
  const assert = (value, message) => { if (!value) throw new Error(message) }
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://127.0.0.1:5173')
  await page.locator('.loading-screen').waitFor({ state: 'hidden' })
  const nav = () => page.getByRole('navigation', { name: 'Navigasi utama' })
  if (await page.locator('.profile-button').count()) {
    await page.locator('.profile-button').click()
    await page.getByRole('button', { name: 'Keluar', exact: true }).click()
  }
  for (const role of ['Anggota', 'Ketua', 'Pembina', 'Bendahara']) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.getByRole('button', { name: role, exact: true }).click()
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await page.getByRole('heading', { name: /Halo,/ }).waitFor()
    assert(await page.locator('.metric-card').count() === 4, `${role}: four metrics required`)
    const priority = { Anggota: 'Perlu Dilengkapi', Ketua: 'Menunggu Persetujuan', Pembina: 'Menunggu Validasi', Bendahara: 'Siap Dicairkan' }[role]
    assert(await page.locator('.action-panel h2').innerText() === priority, `${role}: incorrect priority`)
    for (const selector of ['.action-request', '.dashboard-notifications .notification-item', '.agenda-item', '.recent-requests .request-item']) {
      assert(await page.locator(selector).count() <= 2, `${role}: dashboard exceeds two items in ${selector}`)
    }
    await page.locator('.action-panel .text-button').click()
    const filter = { Anggota: 'Semua', Ketua: 'Menunggu Persetujuan', Pembina: 'Disetujui, Menunggu Validasi', Bendahara: 'Siap Dicairkan' }[role]
    assert(await page.locator('#status').inputValue() === filter, `${role}: incorrect priority filter`)
    await nav().getByRole('button', { name: 'Dasbor', exact: true }).click()
    await page.locator('.quick-action').first().click()
    if (role === 'Anggota') {
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
    } else {
      await page.locator('.request-workspace').waitFor()
    }
    await nav().getByRole('button', { name: 'Dasbor', exact: true }).click()
    if (await page.locator('.agenda-item').count()) {
      await page.locator('.agenda-item').first().click()
      await page.locator('.request-detail h2').waitFor()
      await nav().getByRole('button', { name: 'Dasbor', exact: true }).click()
    }
    if (role === 'Bendahara') {
      await page.keyboard.press('Tab')
      await nav().getByRole('button', { name: 'Dasbor', exact: true }).focus()
      assert(await nav().locator('.active .nav-label').evaluate((node) => getComputedStyle(node).visibility === 'visible'), 'Keyboard tooltip hidden')
      for (const height of [600, 900]) {
        await page.setViewportSize({ width: 1440, height })
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
        const profile = await page.locator('.sidebar-profile').boundingBox()
        assert(profile.y >= 0 && profile.y + profile.height <= height, `Sticky profile clipped at height ${height}`)
        await page.locator('.sidebar-profile').click()
        assert(await page.locator('.profile-popover').isVisible(), 'Sidebar profile failed to open')
        const popover = await page.locator('.profile-popover').boundingBox()
        assert(popover.y >= 0 && popover.y + popover.height <= height, 'Profile popover outside viewport')
        await page.keyboard.press('Escape')
        assert(!await page.locator('.profile-popover').count(), 'Profile Escape failed')
      }
      await page.evaluate(() => scrollTo(0, 0))
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        for (const view of ['Dasbor', 'Permintaan Dana', 'Transaksi Kas', 'Laporan Kas', 'Data Master']) {
          await nav().getByRole('button', { name: view, exact: true }).click()
          assert(!await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${view}: overflow at ${width}px`)
          if (width < 768) {
            assert(await nav().locator('.nav-label').first().evaluate((node) => getComputedStyle(node).visibility === 'visible'), 'Mobile menu labels hidden')
          }
        }
      }
    }
    await page.locator('.profile-button').click()
    await page.getByRole('button', { name: 'Keluar', exact: true }).click()
  }
  assert(errors.length === 0, errors.join('\n'))
  return 'PASS: four roles and priority filters, two-item dashboard panels, keyboard tooltip, sticky profile at 600/900px with popover Escape, quick actions, agenda links, four metrics, five views at five widths, mobile labels visible, no overflow or page errors.'
}
