import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from '../../src/core/math.js';

for (const [name, left, operator, right, expected, percent = false] of [
  ['додавання цілих', 123, '+', 456, '579'],
  ['додавання десяткових дробів', '0.1', '+', '0.2', '0.3'],
  ['віднімання з від’ємним результатом', 7, '-', 10, '-3'],
  ['віднімання від’ємного числа', -4, '-', -6, '2'],
  ['множення від’ємних дробів', '-0.5', '*', '-2.5', '1.25'],
  ['множення на нуль без знака мінус', -12, '*', 0, '0'],
  ['ділення з кінцевим дробом', 7, '/', 8, '0.875'],
  ['округлення періодичного дробу', 2, '/', 3, '0.666666666666667'],
  ['збільшення на відсоток', 80, '+', 25, '100', true],
  ['знижка з дробовим відсотком', 200, '-', '12.5', '175', true],
  ['частка від числа', 60, '*', 15, '9', true],
  ['ділення на відсоток', 12, '/', 25, '48', true],
  ['перехід до експоненційної форми', '999999999999999', '+', 1, '1e+15'],
  ['обчислення з малим числом у науковому записі', '1e-10', '*', 100, '0.00000001'],
]) {
  test(name, () => assert.equal(calculate({ left, operator, right, percent }), expected));
}

for (const [name, input, error] of [
  ['відсутній запит', null, TypeError],
  ['немає правого операнда', { left: 4, operator: '+' }, TypeError],
  ['число з пробілом', { left: ' 1', operator: '+', right: 2 }, TypeError],
  ['масив замість числа', { left: [1], operator: '+', right: 2 }, TypeError],
  ['нескінченне значення', { left: 1, operator: '+', right: Infinity }, TypeError],
  ['невідомий оператор', { left: 1, operator: '^', right: 2 }, TypeError],
  ['прапорець відсотка має бути логічним', { left: 2, operator: '*', right: 3, percent: 'false' }, TypeError],
  ['ділення на від’ємний нуль', { left: 6, operator: '/', right: '-0.0' }, RangeError],
  ['завеликий порядок операнда', { left: '10e999', operator: '+', right: 1 }, RangeError],
  ['завеликий порядок результату', { left: '1e999', operator: '*', right: 10 }, RangeError],
  ['замалий порядок результату', { left: '1e-999', operator: '/', right: 10 }, RangeError],
]) {
  test('Відхиляє: ' + name, () => assert.throws(() => calculate(input), error));
}
