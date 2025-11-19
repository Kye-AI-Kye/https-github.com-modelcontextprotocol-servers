/**
 * Playwright global teardown
 */

import { FullConfig } from '@playwright/test';

async function globalTeardown(config: FullConfig): Promise<void> {
  console.log('🧹 Starting Playwright global teardown...');

  // Cleanup services, databases, etc. here

  console.log('✓ Playwright global teardown complete');
}

export default globalTeardown;
