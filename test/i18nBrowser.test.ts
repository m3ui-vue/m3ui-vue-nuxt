import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createPage, setup, url, waitForHydration } from '@nuxt/test-utils/e2e'

const executablePath = [process.env.CHROMIUM_PATH, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']
  .find(path => path && existsSync(path))

describe.skipIf(!executablePath)('locale: auto in a real browser', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('./fixtures/i18n', import.meta.url)),
    browser: true,
    browserOptions: { type: 'chromium', launch: { executablePath } },
  })

  // Strings only the preset of that language has, to tell which presets a page downloaded
  const NEXT = { fr: 'Page suivante', es: 'Página siguiente', de: 'Nächste Seite', pl: 'Następna strona' }

  /** Opens a path and keeps track of the presets it downloads and of what goes wrong */
  async function open(path: string) {
    const page = await createPage(undefined, { locale: 'en-US' })
    const problems: string[] = []
    const presets = new Set<string>()
    const bodies: Promise<void>[] = []
    page.on('console', message => /hydration|mismatch|\[m3ui\]/i.test(message.text()) && problems.push(message.text()))
    page.on('pageerror', error => problems.push(`pageerror: ${error.message}`))
    page.on('response', (response) => {
      if (!/\.js$/.test(new URL(response.url()).pathname)) return
      bodies.push(response.text().then((body) => {
        for (const [lang, text] of Object.entries(NEXT)) if (body.includes(text)) presets.add(lang)
      }).catch(() => {}))
    })
    await page.goto(url(path))
    await waitForHydration(page, url(path))
    // Whatever the browser would prefetch when idle
    await page.waitForTimeout(1000)
    const downloaded = async () => {
      await Promise.all(bodies)
      return [...presets].sort()
    }
    return { page, problems, downloaded }
  }

  it('downloads no preset in English', async () => {
    const { page, problems, downloaded } = await open('/')
    expect(await page.getByLabel('Next page').count()).toBe(1)
    expect(await downloaded()).toEqual([])
    expect(problems).toEqual([])
    await page.close()
  })

  it('hydrates in the page\'s language with only that preset, and loads another on a switch', async () => {
    const { page, problems, downloaded } = await open('/fr')
    expect(await page.getByLabel(NEXT.fr).count()).toBe(1)
    expect(await downloaded()).toEqual(['fr'])
    await page.click('#es')
    await page.getByLabel(NEXT.es).waitFor()
    expect(await downloaded()).toEqual(['es', 'fr'])
    await page.click('#en')
    await page.getByLabel('Next page').waitFor()
    expect(problems).toEqual([])
    await page.close()
  })

  it('keeps working when a preset can\'t be downloaded', async () => {
    const { page } = await open('/fr')
    await page.context().route('**/*.js', route => route.abort())
    await page.click('#es')
    await page.waitForURL('**/es')
    // The text on screen stays until the new one arrives
    expect(await page.getByLabel(NEXT.fr).count()).toBe(1)
    await page.close()
  })
})
