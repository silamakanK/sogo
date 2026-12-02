import { expect, type Browser, type Page } from '@playwright/test'

export const PASSWORD = 'sogo1234'
export const ACCOUNTS = {
  butcher: '0600000000',
  restaurant: '0611111111', // Le Petit Zinc
  individual: '0644444444', // Awa Traoré
} as const

/** A fresh browser context (its own session), signed in on the login page. */
export async function signIn(browser: Browser, phone: string, landing: RegExp): Promise<Page> {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto('/connexion')
  await page.getByLabel('Téléphone').fill(phone)
  await page.getByLabel('Mot de passe').fill(PASSWORD)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(landing)
  return page
}
