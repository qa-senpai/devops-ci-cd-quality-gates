import { expect, type Page } from '@playwright/test';
import { BasePage } from '../BasePage';
import { CalculatorPageLocators } from './CalculatorPageLocators';

export class CalculatorPage extends BasePage {
  private readonly ui: CalculatorPageLocators;

  constructor(page: Page) {
    super(page);
    this.ui = new CalculatorPageLocators(page);
  }

  async tap(...names: string[]) {
    for (const name of names) await this.ui.button(name).click();
  }

  async enter(expression: string) {
    await this.page.keyboard.type(expression);
    await this.page.keyboard.press('Enter');
  }

  async expectResult(value: string) {
    await expect(this.ui.result).toHaveText(value);
  }

  async toggleTheme() {
    await this.ui.theme.click();
  }

  async expectDarkTheme() {
    await expect(this.ui.theme).toHaveAttribute('aria-pressed', 'true');
    await expect(this.page.locator('html')).toHaveClass(/dark/);
  }

  async recall(expression: string) {
    await this.ui.history.click();
    await this.ui.dialog.getByRole('button', { name: expression }).click();
    await expect(this.ui.dialog).toBeHidden();
  }

  async clearHistory() {
    await this.ui.history.click();
    await this.ui.clearHistory.click();
    await expect(this.ui.dialog).toContainText('Тут з’являться ваші обчислення');
  }
}
