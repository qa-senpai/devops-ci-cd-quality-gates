import type { Locator, Page } from '@playwright/test';

export class CalculatorPageLocators {
  readonly result: Locator;
  readonly history: Locator;
  readonly dialog: Locator;
  readonly clearHistory: Locator;
  readonly theme: Locator;

  constructor(private readonly page: Page) {
    this.result = page.getByLabel('Результат', { exact: true });
    this.history = this.button('Історія обчислень');
    this.dialog = page.getByRole('dialog');
    this.clearHistory = this.button('Очистити історію');
    this.theme = this.button('Темна тема');
  }

  button(name: string) {
    return this.page.getByRole('button', { name, exact: true });
  }
}
