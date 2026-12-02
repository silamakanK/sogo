import { expect, test, type Page } from '@playwright/test'
import { ACCOUNTS, signIn } from './helpers'

// Captures for the README (docs/screenshots). Run with `npm run screenshots`.
const shot = (page: Page, name: string) => page.screenshot({ path: `../docs/screenshots/${name}.png` })

test('README screenshots @screenshots', async ({ browser }) => {
  const anonymous = await browser.newPage()
  await anonymous.goto('/connexion')
  await expect(anonymous.getByRole('heading', { name: 'Bienvenue' })).toBeVisible()
  await shot(anonymous, 'connexion')

  const customer = await signIn(browser, ACCOUNTS.restaurant, /\/$/)
  await expect(customer.getByRole('region', { name: 'Produits' })).toBeVisible()
  await customer.waitForLoadState('networkidle')
  await shot(customer, 'catalogue')
  await customer.getByRole('button', { name: /Ajouter un sac de 10 kg de Côtes d'agneau/ }).click()
  await customer.getByRole('button', { name: /Ajouter un sac de 5 kg de Viande hachée/ }).click()
  await customer.getByRole('link', { name: /Voir le panier/ }).click()
  await expect(customer.getByRole('button', { name: 'Valider la commande' })).toBeVisible()
  await shot(customer, 'panier')
  await customer.goto('/commandes')
  await expect(customer.getByRole('region', { name: 'Solde de la semaine' })).toBeVisible()
  await shot(customer, 'commandes')

  const butcher = await signIn(browser, ACCOUNTS.butcher, /\/boucher$/)
  await expect(butcher.getByText(/à valider/)).toBeVisible()
  await shot(butcher, 'boucher-aujourdhui')
  for (const [path, name, ready] of [
    ['/boucher/commandes?vue=a_preparer', 'boucher-commandes', 'Valider'],
    ['/boucher/stock', 'boucher-stock', 'Arrivage'],
    ['/boucher/tournee', 'boucher-tournee', 'Tournée'],
    ['/boucher/argent', 'boucher-argent', 'Encaissé'],
    ['/boucher/argent/stats', 'boucher-stats', 'Ventes par jour'],
  ] as const) {
    await butcher.goto(path)
    await expect(butcher.getByText(ready).first()).toBeVisible()
    await butcher.waitForLoadState('networkidle')
    await shot(butcher, name)
  }
  // Second stats capture, scrolled to the chart and the restaurants / individuals split.
  await butcher.evaluate(() => {
    const chart = document.getElementById('revenue-chart-title')?.closest('section')
    if (chart) window.scrollTo(0, chart.getBoundingClientRect().top + window.scrollY - 24)
  })
  await shot(butcher, 'boucher-stats-graphique')
})
