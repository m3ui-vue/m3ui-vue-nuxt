import { defineNuxtPlugin } from '#app'
import { loadPreset } from './autoLocale'

/** `locale: 'auto'`: has the language's strings loaded before the app renders in it */
export default defineNuxtPlugin({
  name: 'm3ui:locale',
  // Last, so its `app:created` runs after the router's, whose middleware may still change the language
  enforce: 'post',
  setup(nuxtApp) {
    const hook = nuxtApp.hook as (name: string, fn: (data: { newLocale: string }) => Promise<void>) => void
    hook('app:created', () => loadPreset(nuxtApp))
    // A switch: @nuxtjs/i18n waits for this before changing the language, so the text changes all at once
    hook('i18n:beforeLocaleSwitch', ({ newLocale }) => loadPreset(nuxtApp, newLocale))
  },
})
