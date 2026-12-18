import { test as base } from '@playwright/test';
import { CalculatorPage } from '@pages';

export const test = base.extend<{ calculatorPage: CalculatorPage }>({
  calculatorPage: async ({ page }, use) => {
    await use(new CalculatorPage(page));
  },
});
