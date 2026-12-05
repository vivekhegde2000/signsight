#!/usr/bin/env node
// @ts-check
/**
 * Fails (exit code 1) when any installed dependency uses a licence outside the
 * allowlist in docs/CONVENTIONS.md. Reads package-lock.json, which records the
 * licence of every package, so it needs no extra dependencies or network access.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { checkLockfile } from './licence-policy.mjs';

/**
 * Packages reviewed by hand. Key: package name. Value: why it is acceptable.
 * Keep this list short and justify every entry.
 * @type {Record<string, string>}
 */
const EXCEPTIONS = {};

const lockfilePath = fileURLToPath(new URL('../package-lock.json', import.meta.url));
/** @type {Parameters<typeof checkLockfile>[0]} */
const lockfile = JSON.parse(await readFile(lockfilePath, 'utf8')); // eslint-disable-line @typescript-eslint/no-unsafe-assignment -- validated by checkLockfile
const { checked, violations } = checkLockfile(lockfile, EXCEPTIONS);

if (violations.length > 0) {
  console.error(
    `✖ Licence check failed: ${violations.length} of ${checked} packages are not allowed.\n`,
  );
  for (const v of violations) {
    console.error(`  ${v.kind.padEnd(7)} ${v.name}@${v.version}  ${v.reason}`);
  }
  console.error('\nSee docs/CONVENTIONS.md#dependencies-and-licences.');
  process.exitCode = 1;
} else {
  console.log(`✔ Licence check passed: ${checked} packages, all on the allowlist.`);
}
