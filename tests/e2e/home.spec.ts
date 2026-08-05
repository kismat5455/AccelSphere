import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('homepage renders the starter', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', {
      name: 'A clean, typed full-stack foundation.',
    }),
  ).toBeVisible()

  const accessibilityScanResults = await new AxeBuilder({ page }).analyze()
  expect(accessibilityScanResults.violations).toEqual([])
})
