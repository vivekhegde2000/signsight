import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_NAMESPACE, FALLBACK_LANGUAGE, resources, SUPPORTED_LANGUAGES } from './resources';

/**
 * Initialise translations synchronously. Resources are bundled, so the first
 * render already has every string and there is no loading flash.
 */
void i18next.use(initReactI18next).init({
  resources,
  lng: FALLBACK_LANGUAGE,
  fallbackLng: FALLBACK_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES,
  defaultNS: DEFAULT_NAMESPACE,
  ns: [DEFAULT_NAMESPACE],
  initAsync: false,
  interpolation: { escapeValue: false }, // React already escapes output.
  returnNull: false,
  react: { useSuspense: false },
});

/** Keep <html lang> and dir in step with the active language for screen readers and fonts. */
function syncDocumentLanguage(language: string): void {
  document.documentElement.lang = language;
  document.documentElement.dir = i18next.dir(language);
}

syncDocumentLanguage(i18next.language);
i18next.on('languageChanged', syncDocumentLanguage);

export { i18next };
