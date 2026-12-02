import { expect, test } from '@playwright/test'
import { ACCOUNTS, signIn } from './helpers'

// Chrome's fake microphone (a tone) stands in for a real one.
test.use({ launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } })

test('a customer sends a text and a voice message, the butcher gets both live and plays the voice', async ({ browser }) => {
  const customer = await signIn(browser, ACCOUNTS.individual, /\/$/)
  await customer.context().grantPermissions(['microphone'])
  const butcher = await signIn(browser, ACCOUNTS.butcher, /\/boucher$/)

  await customer.goto('/messages')
  await customer.getByRole('textbox', { name: 'Écrire un message' }).fill('Bonjour, je passe à 18 h')
  await customer.getByRole('button', { name: 'Envoyer' }).click()
  await expect(customer.getByText('Bonjour, je passe à 18 h')).toBeVisible()
  // The input and the last message are on screen together.
  await expect(customer.getByRole('textbox', { name: 'Écrire un message' })).toBeInViewport()
  await expect(customer.getByText('Bonjour, je passe à 18 h')).toBeInViewport()

  await customer.getByRole('button', { name: 'Enregistrer un message vocal' }).click()
  await expect(customer.getByRole('status', { name: 'Enregistrement en cours' })).toBeVisible()
  await customer.waitForTimeout(2200)
  await customer.getByRole('button', { name: 'Envoyer le message vocal' }).click()
  await expect(customer.getByRole('button', { name: 'Écouter le message vocal' }).last()).toBeVisible()

  await butcher.goto('/boucher/messages')
  await butcher.getByRole('link', { name: /Awa Traoré/ }).click()
  await expect(butcher.getByText('Bonjour, je passe à 18 h')).toBeVisible()
  const audio = butcher.waitForResponse((response) => /\/messages\/\d+\/audio$/.test(response.url()))
  await butcher.getByRole('button', { name: 'Écouter le message vocal' }).last().click()
  const response = await audio
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toMatch(/^audio\//)
  expect(Number(response.headers()['content-length'])).toBeGreaterThan(1000)
  await expect(butcher.getByRole('button', { name: 'Mettre en pause le message vocal' })).toBeVisible()
})

test('the butcher prepares an order in the chat, the customer confirms it live', async ({ browser }) => {
  const customer = await signIn(browser, ACCOUNTS.individual, /\/$/)
  const butcher = await signIn(browser, ACCOUNTS.butcher, /\/boucher$/)
  await customer.goto('/messages')

  await butcher.goto('/boucher/messages')
  await butcher.getByRole('link', { name: /Awa Traoré/ }).click()
  await butcher.getByRole('button', { name: 'Préparer une commande pour ce client' }).click()
  const sheet = butcher.getByRole('dialog', { name: 'Préparer une commande' })
  await sheet.getByRole('button', { name: "Ajouter un sac : Côtes d'agneau 5 kg" }).click()
  await sheet.getByRole('radio', { name: 'Retrait' }).click()
  await sheet.getByRole('button', { name: /Envoyer au client/ }).click()

  const card = customer.getByRole('region', { name: 'Commande créée par le boucher' }).last()
  await expect(card).toContainText("1 × Côtes d'agneau 5 kg")
  await card.getByRole('button', { name: 'Confirmer' }).click()
  await expect(card.getByRole('status')).toContainText('Confirmée · commande n°')
  const number = (await card.getByRole('status').textContent())?.match(/n° (\d+)/)?.[1]

  await expect(butcher.getByRole('region', { name: 'Commande créée par le boucher' }).last()).toContainText(`commande n° ${number}`)
  await butcher.goto('/boucher/commandes?vue=a_preparer')
  await expect(butcher.getByRole('article', { name: `Commande n° ${number}`, exact: true })).toContainText('Awa Traoré')
})
