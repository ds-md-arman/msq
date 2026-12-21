import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import bn from './locales/bn'
import en from './locales/en'

export const supportedLanguages = ['en', 'bn'] as const
export type AppLanguage = (typeof supportedLanguages)[number]

const storageKey = 'msq.language'

function detectLanguage(): AppLanguage {
  const stored = localStorage.getItem(storageKey)
  if (stored === 'en' || stored === 'bn') {
    return stored
  }
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('bn')) {
    return 'bn'
  }
  return 'en'
}

const initialLanguage = detectLanguage()

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    bn: { translation: bn },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  supportedLngs: [...supportedLanguages],
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (language) => {
  localStorage.setItem(storageKey, language)
  document.documentElement.lang = language
})

export function hasStoredLanguage(): boolean {
  const stored = localStorage.getItem(storageKey)
  return stored === 'en' || stored === 'bn'
}

export function applyDefaultLanguage(language: AppLanguage): void {
  if (hasStoredLanguage()) return
  void i18n.changeLanguage(language)
}

document.documentElement.lang = initialLanguage

export default i18n
