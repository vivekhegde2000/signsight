// @ts-check
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { readNetlifyHeaders } from './netlify-headers.mjs';

const headers = readNetlifyHeaders(fileURLToPath(new URL('../netlify.toml', import.meta.url)));
const csp = headers['Content-Security-Policy'] ?? '';

/** @param {string} directive */
function sources(directive) {
  const entry = csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${directive} `) || part === directive);
  return entry ? entry.split(/\s+/).slice(1) : undefined;
}

describe('production security headers (netlify.toml)', () => {
  it('sends a Content-Security-Policy', () => {
    expect(csp).not.toBe('');
  });

  it('only runs scripts from our own origin, with no eval or inline scripts', () => {
    expect(sources('script-src')).toEqual(["'self'"]);
    expect(csp).not.toContain('unsafe-eval');
  });

  it('allows no network connections to other origins (photos never leave the device)', () => {
    expect(sources('connect-src')).toEqual(["'self'"]);
  });

  it('serves fonts from our own origin only', () => {
    expect(sources('font-src')).toEqual(["'self'"]);
  });

  it('cannot be framed and blocks plugins', () => {
    expect(sources('frame-ancestors')).toEqual(["'none'"]);
    expect(sources('object-src')).toEqual(["'none'"]);
    expect(headers['X-Frame-Options']).toBe('DENY');
  });

  it('allows the camera only for this site and nothing else sensitive', () => {
    const policy = headers['Permissions-Policy'] ?? '';
    expect(policy).toContain('camera=(self)');
    expect(policy).toContain('microphone=()');
    expect(policy).toContain('geolocation=()');
  });

  it('sets the standard hardening headers', () => {
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Strict-Transport-Security']).toMatch(/max-age=\d{7,}/);
  });

  it('does not enable cross-origin isolation before Phase 3 (see DEPLOYMENT.md)', () => {
    expect(headers['Cross-Origin-Embedder-Policy']).toBeUndefined();
  });
});
