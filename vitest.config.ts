import { defineConfig } from 'vitest/config';
export default defineConfig({
  // Never load PostCSS/Tailwind configs from parent directories — keeps the
  // test run hermetic when this repo is nested inside another project.
  css: { postcss: { plugins: [] } },
  test: {
    include: ['test/**/*.test.ts'],
    // v1.3.2 P3 (test speed): build dist/cli.js once when stale so tests
    // spawn node dist/cli.js instead of npx tsx src/cli.ts per command.
    globalSetup: './test/global-setup.ts',
    // CLI integration tests spawn multiple subprocesses; slower Windows/Node 20
    // runners can exceed 10s without hanging. Keep a bounded 20s ceiling.
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: 'coverage',
      // Ratchet (v1.6.0): thresholds are pinned at the measured baseline
      // (24.29 stmts/lines, 73.52 branches, 38.81 funcs) with ~1pt headroom.
      // POLICY: these numbers may only move UP. Note the measured in-process
      // number undercounts real coverage — the 408 integration tests exercise
      // the CLI by spawning node dist/cli.js as subprocesses, which in-process
      // v8 instrumentation cannot see. See CONTRIBUTING.md "Coverage ratchet".
      thresholds: { statements: 23, lines: 23, functions: 37, branches: 72 },
    },
  },
  resolve: {
    extensions: ['.ts', '.js', '.mjs', '.json'],
  },
});
