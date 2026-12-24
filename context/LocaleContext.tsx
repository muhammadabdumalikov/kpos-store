'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getTranslations, type Locale, defaultLocale } from '@/i18n';
import { locales } from '@/i18n/config';

type LocaleContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
};

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export const LocaleProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // A link may name its language (?lang=ru): it wins over the saved one and
    // is kept for the next pages. Then it leaves the address, so a reload does
    // not undo a language the shopper picks afterwards.
    const url = new URL(window.location.href);
    const asked = url.searchParams.get('lang') as Locale | null;
    if (asked !== null) {
      url.searchParams.delete('lang');
      window.history.replaceState(window.history.state, '', url);
    }
    if (asked && locales.includes(asked)) localStorage.setItem('locale', asked);
    const savedLocale = localStorage.getItem('locale') as Locale | null;
    if (savedLocale && locales.includes(savedLocale)) {
      setLocaleState(savedLocale);
    }
    setIsInitialized(true);
  }, []);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem('locale', newLocale);
    // Trigger a custom event to notify components
    window.dispatchEvent(new CustomEvent('localechange', { detail: newLocale }));
  };

  const t = getTranslations(locale);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
};

export const useLocale = () => {
  const context = useContext(LocaleContext);
  if (context === undefined) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return context;
};
