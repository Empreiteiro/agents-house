import { translations, type TranslationKey } from '@/lib/translations';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'pt' | 'es' | 'fr' | 'zh';

export const languages = {
  en: 'English',
  pt: 'Português', 
  es: 'Español',
  fr: 'Français',
  zh: '中文'
} as const;

const LANGUAGE_COOKIE = 'langflow_language';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => any;
  getExampleQuestions: () => readonly string[];
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider = ({ children }: LanguageProviderProps) => {
  const [language, setLanguageState] = useState<Language>('en');

  // Load language from cookie on mount
  useEffect(() => {
    const savedLanguage = getCookie(LANGUAGE_COOKIE) as Language;
    if (savedLanguage && Object.keys(languages).includes(savedLanguage)) {
      setLanguageState(savedLanguage);
    }
  }, []);

  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage);
    setCookie(LANGUAGE_COOKIE, newLanguage, 365); // Store for 1 year
  };

  const t = (key: TranslationKey): any => {
    return translations[language][key] || translations.en[key] || key;
  };

  const getExampleQuestions = (): readonly string[] => {
    const questions = translations[language].exampleQuestions || translations.en.exampleQuestions;
    // Ensure we always return an array
    if (Array.isArray(questions)) {
      return questions;
    }
    // Fallback to empty array if somehow it's not an array
    console.warn('exampleQuestions is not an array, returning empty array');
    return [];
  };

  const value = {
    language,
    setLanguage,
    t,
    getExampleQuestions
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// Cookie utilities
function setCookie(name: string, value: string, days: number) {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
}

function getCookie(name: string): string | null {
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
}