import Decimal from 'decimal.js';

const Number10 = Decimal.clone({ precision: 32, toExpNeg: -10, toExpPos: 15 });

// Keep inputs bounded, including exponents from previous results.
function operand(value) {
  if (typeof value === 'number' && Number.isFinite(value)) value = String(value);
  if (typeof value !== 'string' || !/^-?\d{1,15}(?:\.\d{0,24})?(?:e[+-]?\d{1,3})?$/.test(value)) {
    throw new TypeError('Некоректне число');
  }
  const number = new Number10(value);
  if (Math.abs(number.e) > 999) throw new RangeError('Число поза діапазоном');
  return number;
}

export function calculate(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Очікується об’єкт');
  const { left, operator, right, percent = false } = input;
  const a = operand(left);
  let b = operand(right);
  if (typeof percent !== 'boolean') throw new TypeError('Некоректний відсоток');
  if (percent) {
    b = b.div(100);
    if (operator === '+' || operator === '-') b = a.times(b);
  }
  let result;
  switch (operator) {
    case '+': result = a.plus(b); break;
    case '-': result = a.minus(b); break;
    case '*': result = a.times(b); break;
    case '/':
      if (b.isZero()) throw new RangeError('На нуль ділити не можна');
      result = a.div(b);
      break;
    default: throw new TypeError('Невідома операція');
  }
  result = result.toSignificantDigits(15);
  if (Math.abs(result.e) > 999) throw new RangeError('Число поза діапазоном');
  return result.toString();
}
