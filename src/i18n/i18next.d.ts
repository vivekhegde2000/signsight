import 'i18next';

import type { DEFAULT_NAMESPACE, resources } from './resources';

/** Makes `t('key')` type-checked against the English resources. */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof DEFAULT_NAMESPACE;
    resources: (typeof resources)['en'];
    strictKeyChecks: true;
  }
}
