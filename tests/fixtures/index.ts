import { test as pages } from './pages';
import { CalculatorApi } from '@api';

export const test = pages.extend<{ api: CalculatorApi }>({
  api: async ({ request }, use) => {
    await use(new CalculatorApi(request));
  },
});
export { expect } from '@playwright/test';
