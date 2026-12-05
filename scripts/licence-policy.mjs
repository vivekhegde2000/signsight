// @ts-check
/**
 * Licence policy for SignSight dependencies.
 *
 * Pure functions only (no file system access) so they can be unit tested.
 * The policy itself is documented in docs/CONVENTIONS.md and docs/DECISIONS.md (D-007, D-011).
 */

/** Licences allowed for anything that ships to users (runtime dependencies, fonts, models). */
export const RUNTIME_ALLOWED = Object.freeze([
  'MIT',
  'MIT-0',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  '0BSD',
  'CC0-1.0',
  'Unlicense',
  'OFL-1.1',
]);

/**
 * Extra licences allowed only for development tooling that never ships in the
 * built app (compilers, linters, test runners). See D-011.
 */
export const DEV_ONLY_ALLOWED = Object.freeze([
  'MPL-2.0',
  'BlueOak-1.0.0',
  'CC-BY-3.0',
  'CC-BY-4.0',
  'Python-2.0',
]);

/**
 * @typedef {{ type: 'id', id: string }
 *   | { type: 'and', left: Expr, right: Expr }
 *   | { type: 'or', left: Expr, right: Expr }} Expr
 */

/**
 * Parse an SPDX licence expression such as `(MIT OR Apache-2.0) AND BSD-3-Clause`.
 * `WITH <exception>` clauses are kept as part of the identifier, so they never match
 * the allowlist implicitly. Operator precedence follows the SPDX spec: AND binds
 * tighter than OR.
 *
 * @param {string} expression
 * @returns {Expr}
 */
export function parseSpdx(expression) {
  const tokens = expression
    .replace(/\(/g, ' ( ')
    .replace(/\)/g, ' ) ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) throw new Error('Empty licence expression');

  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  /** @returns {Expr} */
  function parseOr() {
    let left = parseAnd();
    while (peek()?.toUpperCase() === 'OR') {
      next();
      left = { type: 'or', left, right: parseAnd() };
    }
    return left;
  }

  /** @returns {Expr} */
  function parseAnd() {
    let left = parseAtom();
    while (peek()?.toUpperCase() === 'AND') {
      next();
      left = { type: 'and', left, right: parseAtom() };
    }
    return left;
  }

  /** @returns {Expr} */
  function parseAtom() {
    const token = next();
    if (token === undefined) throw new Error(`Unexpected end of expression: "${expression}"`);
    if (token === '(') {
      const inner = parseOr();
      if (next() !== ')') throw new Error(`Missing ")" in expression: "${expression}"`);
      return inner;
    }
    if (token === ')' || /^(AND|OR|WITH)$/i.test(token)) {
      throw new Error(`Unexpected "${token}" in expression: "${expression}"`);
    }
    let id = token;
    if (peek()?.toUpperCase() === 'WITH') {
      next();
      const exception = next();
      if (!exception) throw new Error(`Missing exception after WITH: "${expression}"`);
      id = `${token} WITH ${exception}`;
    }
    return { type: 'id', id: id.replace(/\+$/, '') };
  }

  const result = parseOr();
  if (pos !== tokens.length) {
    throw new Error(`Unexpected "${tokens[pos]}" in expression: "${expression}"`);
  }
  return result;
}

/**
 * @param {Expr} expr
 * @param {ReadonlySet<string>} allowed
 * @returns {boolean}
 */
function evaluate(expr, allowed) {
  switch (expr.type) {
    case 'id':
      return allowed.has(expr.id);
    case 'and':
      return evaluate(expr.left, allowed) && evaluate(expr.right, allowed);
    case 'or':
      return evaluate(expr.left, allowed) || evaluate(expr.right, allowed);
  }
}

/**
 * Whether a licence expression is acceptable for a dependency of the given kind.
 *
 * @param {string | undefined} licence SPDX expression from package metadata.
 * @param {{ devOnly: boolean }} options
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function isLicenceAllowed(licence, { devOnly }) {
  if (!licence?.trim()) return { ok: false, reason: 'no licence declared' };
  const allowed = new Set(devOnly ? [...RUNTIME_ALLOWED, ...DEV_ONLY_ALLOWED] : RUNTIME_ALLOWED);
  let expr;
  try {
    expr = parseSpdx(licence);
  } catch (error) {
    return { ok: false, reason: `unparseable licence: ${/** @type {Error} */ (error).message}` };
  }
  return evaluate(expr, allowed)
    ? { ok: true }
    : { ok: false, reason: `"${licence}" is not on the ${devOnly ? 'dev' : 'runtime'} allowlist` };
}

/**
 * @typedef {object} LockPackage
 * @property {string} [version]
 * @property {string} [license]
 * @property {boolean} [dev]
 * @property {boolean} [devOptional]
 * @property {boolean} [link]
 */

/**
 * @typedef {object} Violation
 * @property {string} name
 * @property {string} version
 * @property {'runtime' | 'dev'} kind
 * @property {string} reason
 */

/**
 * Check every package recorded in an npm v3 lockfile.
 *
 * @param {{ packages?: Record<string, LockPackage> }} lockfile
 * @param {Record<string, string>} [exceptions] Package name → justification, for
 *   packages reviewed by hand (for example a missing licence field with a verified LICENSE file).
 * @returns {{ checked: number, violations: Violation[] }}
 */
export function checkLockfile(lockfile, exceptions = {}) {
  if (!lockfile.packages)
    throw new Error('Lockfile has no "packages" map; npm lockfileVersion 2+ is required');

  /** @type {Violation[]} */
  const violations = [];
  let checked = 0;

  for (const [path, pkg] of Object.entries(lockfile.packages)) {
    if (path === '' || pkg.link) continue; // the root project, or a workspace symlink
    const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
    checked += 1;
    if (Object.hasOwn(exceptions, name)) continue;

    const devOnly = pkg.dev === true || pkg.devOptional === true;
    const result = isLicenceAllowed(pkg.license, { devOnly });
    if (!result.ok) {
      violations.push({
        name,
        version: pkg.version ?? 'unknown',
        kind: devOnly ? 'dev' : 'runtime',
        reason: result.reason,
      });
    }
  }

  return { checked, violations };
}
