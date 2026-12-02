import { expect, test } from '@playwright/test'
import { ACCOUNTS, signIn } from './helpers'

test('a customer orders, the butcher handles it live, the customer gets the invoice', async ({ browser }) => {
  const customer = await signIn(browser, ACCOUNTS.individual, /\/$/)
  const butcher = await signIn(browser, ACCOUNTS.butcher, /\/boucher$/)

  // Customer: one 5 kg bag of lamb chops, picked up at the shop.
  await customer.getByRole('button', { name: /Ajouter un sac de 5 kg de Côtes d'agneau/ }).click()
  await customer.getByRole('link', { name: /Voir le panier/ }).click()
  await customer.getByRole('radio', { name: /Je passe la chercher/ }).click()
  await customer.getByRole('button', { name: 'Valider la commande' }).click()
  await expect(customer).toHaveURL(/\/commandes$/)
  const confirmation = customer.getByRole('status').filter({ hasText: 'envoyée au boucher' })
  const orderNumber = (await confirmation.textContent())?.match(/n° (\d+)/)?.[1]
  expect(orderNumber).toBeTruthy()

  // Butcher: the new order shows up, he validates it.
  await butcher.goto('/boucher/commandes?vue=a_preparer')
  const card = butcher.getByRole('article', { name: `Commande n° ${orderNumber}`, exact: true })
  await expect(card).toContainText('Awa Traoré')
  await card.getByRole('button', { name: 'Valider' }).click()

  // Customer: the status changes without reloading (Action Cable).
  await expect(customer.getByText('En préparation').first()).toBeVisible()

  // Butcher: ready, then picked up.
  await card.getByRole('button', { name: 'Prête' }).click()
  await butcher.goto('/boucher/commandes?vue=pretes')
  await butcher.getByRole('article', { name: `Commande n° ${orderNumber}`, exact: true }).getByRole('button', { name: 'Retirée' }).click()
  await butcher.goto('/boucher/commandes?vue=terminees')
  await expect(butcher.getByRole('article', { name: `Commande n° ${orderNumber}`, exact: true })).toContainText('Retirée')

  // Customer: the invoice is a real PDF with a continuous number.
  await customer.reload()
  const download = customer.waitForEvent('download')
  await customer.getByRole('button', { name: `Facture de la commande n° ${orderNumber}` }).click()
  expect((await download).suggestedFilename()).toMatch(/^facture-\d{4}-\d{6}\.pdf$/)
})

test('the butcher refuses an order with a second tap', async ({ browser }) => {
  const butcher = await signIn(browser, ACCOUNTS.butcher, /\/boucher$/)
  await butcher.goto('/boucher/commandes?vue=a_preparer')
  const card = butcher.getByRole('article').filter({ hasText: 'Reçue' }).first()
  const title = await card.getAttribute('aria-label')
  await card.getByRole('button', { name: 'Refuser' }).click()
  await card.getByRole('button', { name: 'Confirmer le refus' }).click()
  await expect(butcher.getByRole('article', { name: title ?? '', exact: true })).toHaveCount(0)
})

test('a restaurant downloads its weekly statement, the butcher reads his statistics', async ({ browser }) => {
  const restaurant = await signIn(browser, ACCOUNTS.restaurant, /\/$/)
  await restaurant.goto('/commandes')
  await restaurant.getByRole('button', { name: 'Voir le relevé' }).click()
  const download = restaurant.waitForEvent('download')
  await restaurant.getByRole('button', { name: /Télécharger le relevé de la semaine/ }).first().click()
  expect((await download).suggestedFilename()).toMatch(/^releve-.*\.pdf$/)

  const butcher = await signIn(browser, ACCOUNTS.butcher, /\/boucher$/)
  await butcher.getByRole('link', { name: 'Argent' }).click()
  await butcher.getByRole('link', { name: 'Statistiques →' }).click()
  await expect(butcher.getByRole('region', { name: "Chiffre d'affaires" })).toContainText('€')
  await butcher.getByRole('radio', { name: 'Année' }).click()
  await expect(butcher.getByRole('heading', { name: 'Ventes par mois' })).toBeVisible()
})
