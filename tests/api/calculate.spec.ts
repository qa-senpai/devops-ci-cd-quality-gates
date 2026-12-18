import { test, expect } from '@fixtures';

test('POST повертає точний десятковий результат у JSON', async ({ api }) => {
  const response = await api.calculate({ left: '0.1', operator: '+', right: '0.2' });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  expect(await response.json()).toEqual({ result: '0.3' });
});

test('POST приймає числові операнди та відсоток', async ({ api }) => {
  const response = await api.calculate({ left: 240, operator: '-', right: 15, percent: true });
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ result: '204' });
});

test('ділення на нуль повертає 422', async ({ api }) => {
  const response = await api.calculate({ left: 5, operator: '/', right: 0 });
  expect(response.status()).toBe(422);
  expect(await response.json()).toEqual({ error: 'На нуль ділити не можна' });
});

test('невідомий оператор повертає 400', async ({ api }) => {
  const response = await api.calculate({ left: 5, operator: '^', right: 2 });
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: 'Невідома операція' });
});

test('пошкоджений JSON повертає 400', async ({ api }) => {
  const response = await api.calculate('{"left":');
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: 'Некоректний JSON' });
});
