// @ts-check
import { describe, expect, it } from 'vitest';

import { checkLockfile, isLicenceAllowed, parseSpdx } from './licence-policy.mjs';

describe('parseSpdx', () => {
  it('parses a single identifier', () => {
    expect(parseSpdx('MIT')).toEqual({ type: 'id', id: 'MIT' });
  });

  it('gives AND a higher precedence than OR', () => {
    expect(parseSpdx('MIT OR Apache-2.0 AND GPL-3.0')).toEqual({
      type: 'or',
      left: { type: 'id', id: 'MIT' },
      right: {
        type: 'and',
        left: { type: 'id', id: 'Apache-2.0' },
        right: { type: 'id', id: 'GPL-3.0' },
      },
    });
  });

  it('respects parentheses', () => {
    expect(parseSpdx('(MIT OR GPL-3.0) AND ISC')).toMatchObject({
      type: 'and',
      left: { type: 'or' },
      right: { type: 'id', id: 'ISC' },
    });
  });

  it('keeps WITH exceptions attached to their licence', () => {
    expect(parseSpdx('GPL-2.0 WITH Classpath-exception-2.0')).toEqual({
      type: 'id',
      id: 'GPL-2.0 WITH Classpath-exception-2.0',
    });
  });

  it.each(['', '(MIT', 'MIT OR', 'AND MIT', 'MIT)'])('rejects malformed expression %j', (expr) => {
    expect(() => parseSpdx(expr)).toThrow();
  });
});

describe('isLicenceAllowed', () => {
  it.each(['MIT', 'Apache-2.0', 'ISC', 'BSD-3-Clause', '0BSD', 'OFL-1.1', '(MIT OR GPL-3.0)'])(
    'allows %s at runtime',
    (licence) => {
      expect(isLicenceAllowed(licence, { devOnly: false })).toEqual({ ok: true });
    },
  );

  it.each(['GPL-3.0', 'LGPL-2.1', 'AGPL-3.0', 'SSPL-1.0', 'CC-BY-NC-4.0', 'MIT AND GPL-3.0'])(
    'rejects %s at runtime',
    (licence) => {
      expect(isLicenceAllowed(licence, { devOnly: false }).ok).toBe(false);
    },
  );

  it('allows weak-copyleft and attribution licences for dev tooling only (D-011)', () => {
    for (const licence of ['MPL-2.0', 'BlueOak-1.0.0', 'CC-BY-4.0']) {
      expect(isLicenceAllowed(licence, { devOnly: true }).ok).toBe(true);
      expect(isLicenceAllowed(licence, { devOnly: false }).ok).toBe(false);
    }
  });

  it('never allows strong copyleft, even for dev tooling', () => {
    expect(isLicenceAllowed('GPL-3.0', { devOnly: true }).ok).toBe(false);
  });

  it('rejects a missing or unparseable licence', () => {
    expect(isLicenceAllowed(undefined, { devOnly: true }).ok).toBe(false);
    expect(isLicenceAllowed('  ', { devOnly: true }).ok).toBe(false);
    expect(isLicenceAllowed('MIT OR', { devOnly: true }).ok).toBe(false);
  });

  it('does not treat a WITH exception as its base licence', () => {
    expect(isLicenceAllowed('MIT WITH Some-exception', { devOnly: false }).ok).toBe(false);
  });
});

describe('checkLockfile', () => {
  const lockfile = {
    packages: {
      '': { version: '0.1.0' },
      'node_modules/react': { version: '19.0.0', license: 'MIT' },
      'node_modules/lightningcss': { version: '1.0.0', license: 'MPL-2.0', dev: true },
      'node_modules/bad-runtime': { version: '1.0.0', license: 'GPL-3.0' },
      'node_modules/a/node_modules/@scope/nested': { version: '2.0.0', license: 'MPL-2.0' },
      'node_modules/linked': { link: true },
    },
  };

  it('checks every installed package except the root and symlinks', () => {
    expect(checkLockfile(lockfile).checked).toBe(4);
  });

  it('reports runtime violations with the full scoped package name', () => {
    const { violations } = checkLockfile(lockfile);
    expect(violations.map((v) => `${v.kind}:${v.name}`)).toEqual([
      'runtime:bad-runtime',
      'runtime:@scope/nested',
    ]);
  });

  it('skips packages that have a recorded exception', () => {
    const { violations } = checkLockfile(lockfile, {
      'bad-runtime': 'test',
      '@scope/nested': 'test',
    });
    expect(violations).toEqual([]);
  });

  it('requires a v2+ lockfile', () => {
    expect(() => checkLockfile({})).toThrow(/lockfileVersion/);
  });
});
