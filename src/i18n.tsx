import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { vi } from './locales/vi'

type Language = 'vi' | 'en'
type Values = Record<string, string | number>
const storageKey = 'elcircuit.language'

function readLanguage(): Language {
  try { return localStorage.getItem(storageKey) === 'en' ? 'en' : 'vi' }
  catch { return 'vi' }
}

function useTranslations() {
  const [language, setLanguage] = useState<Language>(readLanguage)
  useEffect(() => { document.documentElement.lang = language }, [language])
  return useMemo(() => {
    const locale = language === 'vi' ? 'vi-VN' : 'en'
    const formats = new Map<number, Intl.NumberFormat>()
    return {
      language,
      setLanguage(next: Language) {
        setLanguage(next)
        try { localStorage.setItem(storageKey, next) } catch { /* The current tab still uses the selected language. */ }
      },
      t(message: string, values?: Values) {
        const text = language === 'vi' && Object.hasOwn(vi, message) ? vi[message] : message
        return text.replace(/\{(\w+)\}/g, (token, key: string) => values?.[key]?.toString() ?? token)
      },
      measure(value: number, unit: string, maximumFractionDigits = 3) {
        let format = formats.get(maximumFractionDigits)
        if (!format) {
          format = new Intl.NumberFormat(locale, { maximumFractionDigits })
          formats.set(maximumFractionDigits, format)
        }
        return format.format(Math.abs(value) < 1e-12 ? 0 : value) + ' ' + unit
      },
    }
  }, [language])
}

const LanguageContext = createContext<ReturnType<typeof useTranslations> | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  return <LanguageContext.Provider value={useTranslations()}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('LanguageProvider is missing')
  return value
}

export function searchKey(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('đ', 'd').trim()
}
