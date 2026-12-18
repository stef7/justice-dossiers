import { rm } from 'node:fs/promises';

// Start every test run from an empty local database.
export default async function setup() {
  await rm('.wrangler/test-state', { force: true, recursive: true });
}
