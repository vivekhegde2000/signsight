import enCommon from './locales/en/common.json';

export const DEFAULT_NAMESPACE = 'common';

export const SUPPORTED_LANGUAGES = ['en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const FALLBACK_LANGUAGE: SupportedLanguage = 'en';

/** Translation resources. Phase 2 adds Hindi (`hi`) and Kannada (`kn`) here (P2-08). */
export const resources = {
  en: { common: enCommon },
} as const satisfies Record<SupportedLanguage, Record<string, unknown>>;
