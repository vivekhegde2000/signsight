/**
 * Starts Vitest from the canonical project path. Used by the `test*` npm scripts.
 *
 * On Windows a terminal can sit in `d:\project` (lower-case drive letter; VS
 * Code terminals often do). Node then loads Vitest from `d:\…`, while Vitest
 * itself resolves the tests' imports from `D:\…`. Node treats those as two
 * different modules, so the tests get a second copy of the runner and every
 * file fails with "Vitest failed to find the runner".
 *
 * Asking the file system for the real path gives one spelling for both. On
 * other systems this changes nothing.
 */
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = realpathSync.native(process.cwd());
process.chdir(root);

// Arguments after the script name (`run`, `--coverage`…) are read by Vitest itself.
await import(pathToFileURL(join(root, 'node_modules', 'vitest', 'vitest.mjs')).href);
