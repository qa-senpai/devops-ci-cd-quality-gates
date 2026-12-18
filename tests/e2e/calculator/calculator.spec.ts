import { test } from '@fixtures';

test('знижка, повторне використання результату після перезавантаження й очищення історії', async ({ calculatorPage: calc }) => {
  await calc.open();
  await calc.tap('2', '0', '0', 'Відняти', '1', '0', '%', 'Дорівнює');
  await calc.expectResult('180');
  await calc.open();
  await calc.expectResult('0');
  await calc.recall('200 − 10% = 180');
  await calc.expectResult('180');
  await calc.tap('Поділити', '3', 'Дорівнює');
  await calc.expectResult('60');
  await calc.clearHistory();
});

test('вузький екран, темна тема та відновлення після помилки з клавіатури', async ({ calculatorPage: calc, page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await calc.open();
  await calc.toggleTheme();
  await calc.open();
  await calc.expectDarkTheme();
  await calc.tap('3');
  await calc.enter('+8');
  await calc.expectResult('11');
  await calc.enter('7/0');
  await calc.expectResult('На нуль ділити не можна');
  await calc.enter('1,5*3');
  await calc.expectResult('4,5');
});
