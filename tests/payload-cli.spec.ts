import { execFileSync } from 'node:child_process';

import { expect, it } from 'vitest';

// The deploy runs `payload migrate`, which loads the config with Node rather than the bundler, so
// anything the config imports must load in plain Node too (a `.md?raw` import does not).
it('loads the config in the Payload command line', { timeout: 120_000 }, () => {
  const output = execFileSync('pnpm', ['payload', 'migrate:status'], {
    encoding: 'utf8',
    env: { ...process.env, PAYLOAD_SECRET: 'ignore', VITEST: '' },
    stdio: 'pipe',
  });
  expect(output).toMatch(/Done/u);
});
