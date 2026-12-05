// @ts-check
/**
 * Reads the site-wide response headers from netlify.toml so that `vite preview`
 * (and therefore the Playwright end-to-end tests) serve exactly the same
 * security headers as production. A CSP regression then fails locally and in CI,
 * not only after deploying.
 */
import { readFileSync } from 'node:fs';

import { parse } from 'smol-toml';

/**
 * @param {string} netlifyTomlPath Absolute path to netlify.toml.
 * @param {string} [route] The `for` pattern to read. Defaults to the catch-all `/*`.
 * @returns {Record<string, string>}
 */
export function readNetlifyHeaders(netlifyTomlPath, route = '/*') {
  const config = parse(readFileSync(netlifyTomlPath, 'utf8'));
  const rules = /** @type {Array<{ for?: string, values?: Record<string, unknown> }>} */ (
    Array.isArray(config.headers) ? config.headers : []
  );

  /** @type {Record<string, string>} */
  const headers = {};
  for (const rule of rules) {
    if (rule.for !== route || !rule.values) continue;
    for (const [name, value] of Object.entries(rule.values)) {
      headers[name] = String(value).replace(/\s+/g, ' ').trim();
    }
  }
  return headers;
}
