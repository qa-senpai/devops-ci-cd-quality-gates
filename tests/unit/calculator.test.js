import test from 'node:test';
import assert from 'node:assert/strict';
import { format, initial, keyFromKeyboard, press } from '../../src/core/calculator.js';

for (const [raw, expected] of [
  ['1234567', '1 234 567'],
  ['-1024.50', '−1 024,50'],
  ['0.', '0,'],
  ['-1.23e-12', '−1,23e−12'],
]) {
  test('Форматує ' + raw, () => assert.equal(format(raw), expected));
}

for (const [input, key] of [['Enter', '='], [',', '.'], ['Backspace', 'erase'], ['Tab', undefined]]) {
  test('Клавіша ' + input, () => assert.equal(keyFromKeyboard(input), key));
}

for (const [name, sequence, expected] of [
  ['прибирає початкові нулі', ['0','0','7'], { value: '7' }],
  ['починає дріб з нуля', ['.','3'], { value: '0.3' }],
  ['ігнорує другу кому', ['1','.','2','.','5'], { value: '1.25' }],
  ['обмежує ввід до 15 цифр', [...'1234567890123456'], { value: '123456789012345' }],
  ['змінює знак числа', ['2','sign'], { value: '-2' }],
  ['повторна зміна знака відновлює число', ['3','sign','sign'], { value: '3' }],
  ['дозволяє ввести від’ємний другий операнд', ['4','*','sign','2'], { value: '-2', expression: '4 ×' }],
  ['стирання останньої цифри прибирає мінус', ['1','sign','erase'], { value: '0' }],
  ['стирає по одній цифрі', ['1','2','3','erase'], { value: '12' }],
  ['стирає незавершену операцію', ['8','/','erase'], initial('8')],
  ['замінює вибрану операцію', ['8','+','-'], { pending: { left: '8', operator: '-' }, expression: '8 −' }],
  ['очищення скидає весь вираз', ['2','+','3','clear'], initial()],
  ['дорівнює без операції зберігає число', ['5','='], { value: '5', expression: '' }],
  ['позначає другий операнд як відсоток', ['6','+','5','%'], { percent: true, value: '5' }],
  ['стирає відсоток перед цифрами', ['7','-','9','%','erase'], { percent: false, value: '9' }],
  ['ігнорує відсоток до другого операнда', ['1','+','%'], { percent: false, fresh: true }],
  ['нова цифра замінює набраний відсоток', ['2','*','5','%','6'], { value: '6', percent: false }],
]) {
  test(name, async () => {
    let state = initial();
    for (const key of sequence) {
      const next = await press(state, key, () => assert.fail('Неочікуваний запит'));
      assert.equal(next.state.error, '');
      state = next.state;
    }
    for (const [field, value] of Object.entries(expected)) assert.deepEqual(state[field], value);
  });
}
