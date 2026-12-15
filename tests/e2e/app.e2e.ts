import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const TCKN = '10000000146'

// The rules-only level needs no model download, so results are instant and repeatable.
async function open(page: Page, text: string) {
  await page.goto('/')
  await page.locator('label.level', { hasText: 'Kesin' }).click()
  await page.getByLabel('Metin', { exact: true }).fill(text)
}

test('masks the text and restores the reply', async ({ page }) => {
  await open(page, `TC ${TCKN}, mail ali@ornek.com yazdı.`)
  await expect(page.locator('#masked')).toHaveValue('TC [TCKN_1], mail [EPOSTA_1] yazdı.')

  await page.getByLabel('Gelen yanıt').fill('Merhaba [EPOSTA_1], TC [TCKN_1] ve [IBAN_9] var.')
  await expect(page.locator('#restored')).toHaveText(`Merhaba ali@ornek.com, TC ${TCKN} ve [IBAN_9] var.`)
  await expect(page.locator('#restored mark.back')).toHaveCount(2)
  await expect(page.locator('#restored mark.unknown')).toHaveText('[IBAN_9]')
})

test('a mark in the preview switches masking off and on', async ({ page }) => {
  await open(page, 'mail ali@ornek.com yazdı.')
  const mark = page.locator('.preview mark', { hasText: 'ali@ornek.com' })
  await mark.click()
  await expect(page.locator('#masked')).toHaveValue('mail ali@ornek.com yazdı.')
  await mark.click()
  await expect(page.locator('#masked')).toHaveValue('mail [EPOSTA_1] yazdı.')
})

test('a selected phrase is masked with the select bar', async ({ page }) => {
  await open(page, 'Zeynep Hanım geldi.')
  const box = page.getByLabel('Metin', { exact: true })
  await box.click()
  await page.keyboard.press('Control+Home')
  for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+ArrowRight')
  await page.getByRole('group', { name: 'Seçimi maskele' }).getByRole('button', { name: 'Maskele' }).click()
  await expect(page.locator('#masked')).toHaveValue('[KISI_1] Hanım geldi.')
})

test('a txt file is loaded into the text box', async ({ page }) => {
  await page.goto('/')
  await page.locator('#file').setInputFiles({ name: 'not.txt', mimeType: 'text/plain', buffer: Buffer.from(`TC ${TCKN}`) })
  await expect(page.getByLabel('Metin', { exact: true })).toHaveValue(`TC ${TCKN}`)
})

test('the mapping table is saved encrypted and loaded back with the password', async ({ page }, testInfo) => {
  await open(page, `TC ${TCKN}`)
  await page.getByRole('button', { name: 'Tabloyu kaydet' }).click()
  await page.getByLabel('Parola', { exact: true }).fill('test-parola-1234')
  await page.getByLabel('Parolayı tekrarlayın').fill('test-parola-1234')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Kaydet', exact: true }).click()])
  const file = testInfo.outputPath('tablo.json')
  await download.saveAs(file)
  expect(readFileSync(file, 'utf8')).not.toContain(TCKN)

  await page.reload()
  await page.locator('input[type=file][accept=".json,application/json"]').setInputFiles(file)
  await page.getByLabel('Parola', { exact: true }).fill('yanlis-parola-0')
  await page.getByRole('button', { name: 'Yükle', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Parola yanlış')
  await page.getByLabel('Parola', { exact: true }).fill('test-parola-1234')
  await page.getByRole('button', { name: 'Yükle', exact: true }).click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  await page.getByLabel('Gelen yanıt').fill('Hesap sahibi [TCKN_1]')
  await expect(page.locator('#restored')).toHaveText(`Hesap sahibi ${TCKN}`)
})

test('the info dialog links to the GitHub page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Bilgi' }).click()
  await expect(page.getByRole('link', { name: 'Projenin GitHub sayfası' })).toHaveAttribute(
    'href',
    'https://github.com/sebinreceptaha/maskback',
  )
})
