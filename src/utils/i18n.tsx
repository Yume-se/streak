import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
// 同步导入英语翻译作为默认语言
import enTranslations from '../locales/en.json'

type Language = 'zh_cn' | 'en' | 'zh_tw' | 'ja' | 'ar' | 'ko' | 'de' | 'fr' | 'ru' | 'es' | 'pt' | 'th' | 'indo' | 'it' | 'vi' | 'tr'

interface I18nContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string, params?: Record<string, string | number>) => string
  isReady: boolean
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

// 初始化翻译字典，英语同步加载
const translations: Record<Language, any> = {
  en: enTranslations, // 英语立即可用
}

// 异步加载其他语言
const loadOtherLanguages = async () => {
  const langs: Language[] = ['zh_cn', 'zh_tw', 'ja', 'ar', 'ko', 'de', 'fr', 'ru', 'es', 'pt', 'th', 'indo', 'it', 'vi', 'tr']

  for (const lang of langs) {
    try {
      const module = await import(`../locales/${lang}.json`)
      translations[lang] = module.default
    } catch (error) {
      console.error(`Failed to load translation for ${lang}:`, error)
    }
  }
}

// 后台静默加载其他语言
loadOtherLanguages()

export function I18nProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false)
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('language')
    return (saved as Language) || 'en'
  })

  // 初始化：确保当前语言翻译已加载
  useEffect(() => {
    const initLanguage = async () => {
      // 如果当前语言是英语，直接就绪
      if (language === 'en') {
        setIsReady(true)
        return
      }

      // 如果当前语言不是英语，检查是否已加载
      if (!translations[language] || Object.keys(translations[language]).length === 0) {
        try {
          const module = await import(`../locales/${language}.json`)
          translations[language] = module.default
        } catch (error) {
          console.error(`Failed to load translation for ${language}:`, error)
          // 加载失败，降级到英语
          setLanguageState('en')
          localStorage.setItem('language', 'en')
        }
      }
      setIsReady(true)
    }

    initLanguage()
  }, [language])

  const setLanguage = async (lang: Language) => {
    setIsReady(false) // 切换语言时暂时标记未就绪

    // 如果目标语言未加载，先加载
    if (!translations[lang] || Object.keys(translations[lang]).length === 0) {
      try {
        const module = await import(`../locales/${lang}.json`)
        translations[lang] = module.default
      } catch (error) {
        console.error(`Failed to load translation for ${lang}:`, error)
        setIsReady(true)
        return
      }
    }

    setLanguageState(lang)
    localStorage.setItem('language', lang)
    // Update HTML lang attribute
    document.documentElement.lang = lang
    // Update direction for RTL languages
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    setIsReady(true)
  }

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.')
    let value: any = translations[language]

    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k]
      } else {
        return key
      }
    }

    if (typeof value !== 'string') {
      return key
    }

    // Replace parameters like {score} with actual values
    if (params) {
      return value.replace(/\{(\w+)\}/g, (match: string, paramKey: string) => {
        return params[paramKey]?.toString() || match
      })
    }

    return value
  }

  // 未就绪时显示简单loading
  if (!isReady) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#000',
        color: '#fff',
        fontSize: '14px',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(255, 255, 255, 0.1)',
            borderTopColor: '#0071e3',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <div style={{ opacity: 0.6 }}>Loading...</div>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, isReady }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return context
}
