import { readFileSync } from 'node:fs';

// Resolve relative to the built CLI entry point (dist/cli.js) or source CLI
// (src/cli.ts); both are one directory below the package manifest.
const manifest = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version?: unknown };

if (typeof manifest.version !== 'string' || manifest.version.length === 0) {
  throw new Error('package.json must define a non-empty Warrantline version');
}

export const WARRANTLINE_VERSION = manifest.version;
/** @deprecated Use WARRANTLINE_VERSION. */
export const TORCHPASS_VERSION = WARRANTLINE_VERSION;
