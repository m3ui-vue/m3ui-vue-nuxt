import { computed, shallowReactive, type ComputedRef } from 'vue'
import type { M3Locale } from '@m3ui-vue/m3ui-vue'
import { localePresets } from '#build/m3ui.options.mjs'

interface LocaleObject { code?: string, language?: string }
interface I18n {
  locale: { value: string }
  locales?: { value: (string | LocaleObject)[] }
}

// The presets loaded so far. Static data, so the server's requests share it
const loaded = shallowReactive<Record<string, Partial<M3Locale>>>({})
const loading = new Map<string, Promise<void>>()

/** The preset's code for the app's locale (current by default): its language tag's language, `es-AR` → `es` */
function presetOf(nuxtApp: object, code?: string): string {
  const i18n = (nuxtApp as { $i18n?: I18n }).$i18n
  const current = code ?? i18n?.locale.value ?? ''
  const properties = i18n?.locales?.value.find((l): l is LocaleObject => typeof l === 'object' && l.code === current)
  return (properties?.language || current).toLowerCase().split('-')[0]!
}

/** Loads the preset of the app's locale, once. A failed download is retried next time and never breaks the app. */
export function loadPreset(nuxtApp: object, code?: string): Promise<void> {
  const preset = presetOf(nuxtApp, code)
  if (loaded[preset] || !Object.hasOwn(localePresets, preset)) return Promise.resolve()
  let promise = loading.get(preset)
  if (!promise) {
    promise = localePresets[preset]!()
      .then((m) => { loaded[preset] = m.default })
      .catch((error) => { console.warn(`[m3ui] Couldn't load the '${preset}' text`, error) })
      .finally(() => loading.delete(preset))
    loading.set(preset, promise)
  }
  return promise
}

/** The current language's strings (English where there's no preset); while a new one loads, the ones on screen stay. */
export function useAutoLocale(nuxtApp: object): ComputedRef<Partial<M3Locale>> {
  return computed<Partial<M3Locale>>((shown) => {
    const preset = presetOf(nuxtApp)
    if (loaded[preset]) return loaded[preset]
    if (!Object.hasOwn(localePresets, preset)) return {}
    void loadPreset(nuxtApp)
    return shown ?? {}
  })
}
