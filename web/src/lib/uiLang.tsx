import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type UiLang = 'zh' | 'en';

const UI_LANG_STORAGE_KEY = 'bmw-cic-mmi:ui-lang:v1';

interface UiLangContextValue {
  lang: UiLang;
  setLang: (lang: UiLang) => void;
  toggleLang: () => void;
  t: (zh: string, en: string) => string;
}

const UiLangContext = createContext<UiLangContextValue>({
  lang: 'zh',
  setLang: () => {},
  toggleLang: () => {},
  t: (zh) => zh,
});

function loadInitialUiLang(): UiLang {
  if (typeof window === 'undefined') return 'zh';
  try {
    const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'zh';
  } catch {
    return 'zh';
  }
}

export function UiLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<UiLang>(loadInitialUiLang);

  useEffect(() => {
    try {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  const value: UiLangContextValue = {
    lang,
    setLang,
    toggleLang: () => setLang((prev) => (prev === 'zh' ? 'en' : 'zh')),
    t: (zh, en) => (lang === 'en' ? en : zh),
  };

  return <UiLangContext.Provider value={value}>{children}</UiLangContext.Provider>;
}

export function useUiLang() {
  return useContext(UiLangContext);
}
