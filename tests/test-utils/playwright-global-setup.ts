/**
 * Playwright global setup
 */

import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig): Promise<void> {
  console.log('🚀 Starting Playwright global setup...');

  // You can start services, databases, etc. here
  // For example, start a test server if needed

  console.log('✓ Playwright global setup complete');
}

export default globalSetup;
