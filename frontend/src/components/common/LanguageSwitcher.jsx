import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiChevronDown, FiGlobe } from 'react-icons/fi'

const languages = [
  { code: 'en', shortLabel: 'EN', label: 'English' },
  { code: 'hi', shortLabel: 'हि', label: 'हिन्दी' },
]

const LanguageSwitcher = ({ compact = false }) => {
  const { i18n, t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const switcherRef = useRef(null)
  const currentLanguage = i18n.resolvedLanguage?.startsWith('hi') ? 'hi' : 'en'
  const activeLanguage = languages.find((language) => language.code === currentLanguage) || languages[0]

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (switcherRef.current && !switcherRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLanguageChange = async (languageCode) => {
    await i18n.changeLanguage(languageCode)
    localStorage.setItem('i18nextLng', languageCode)
    setIsOpen(false)
    // Reload the current route so every API-backed product/category/banner is requested in the selected language too.
    window.location.reload()
  }

  return (
    <div ref={switcherRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className={`flex items-center justify-center gap-1.5 rounded-lg border border-border bg-white text-dark-text hover:border-primary hover:text-primary transition-colors ${
          compact ? 'h-9 min-w-10 px-2 text-xs' : 'h-10 px-3 text-sm'
        }`}
        aria-label={t('language.changeLanguage')}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <FiGlobe className="h-4 w-4 shrink-0" />
        <span className="font-semibold">{activeLanguage.shortLabel}</span>
        <FiChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t('language.changeLanguage')}
          className="absolute right-0 top-full z-[70] mt-2 w-36 overflow-hidden rounded-xl border border-border bg-white shadow-medium"
        >
          {languages.map((language) => {
            const isActive = language.code === currentLanguage
            return (
              <button
                key={language.code}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => handleLanguageChange(language.code)}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition-colors ${
                  isActive ? 'bg-cream font-semibold text-primary' : 'text-dark-text hover:bg-cream-light'
                }`}
              >
                <span>{language.label}</span>
                <span className="text-xs text-secondary">{language.shortLabel}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default LanguageSwitcher
