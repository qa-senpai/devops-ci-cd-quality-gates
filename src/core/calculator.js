const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

export function format(number) {
  const [whole, fraction] = number.replace('-', '−').replace('e-', 'e−').split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (fraction == null ? '' : ',' + fraction);
}

export function initial(value = '0') {
  return { value, pending: null, fresh: true, expression: '', error: '', percent: false };
}

export function keyFromKeyboard(key) {
  if (/^[0-9+*/%=.-]$/.test(key)) return key;
  return ({ Enter: '=', Escape: 'clear', Delete: 'clear', Backspace: 'erase', ',': '.', x: '*', X: '*' })[key];
}

function startOperation(left, operator) {
  return {
    ...initial(left),
    pending: { left, operator },
    expression: format(left) + ' ' + symbols[operator],
  };
}

// Return a history record only on completion, never on intermediate edits.
export async function press(state, key, calculate) {
  if (state.error || key === 'clear') state = initial();
  const { value, fresh, pending, percent } = state;
  if (/^\d$/.test(key) || key === '.') {
    const base = fresh || percent ? '0' : value;
    if (key === '.' && base.includes('.')) return { state };
    if (/\d/.test(key) && base.replace(/\D/g, '').length >= 15) return { state };
    const next = key !== '.' && /^-?0$/.test(base) ? base.replace('0', key) : base + key;
    return { state: { ...(pending ? state : initial()), fresh: false, percent: false, value: next } };
  }

  if (key === 'erase') {
    if (percent) return { state: { ...state, percent: false } };
    if (fresh || value.includes('e')) return { state: initial(pending?.left) };
    const next = value.slice(0, -1);
    return { state: { ...state, value: !next || next === '-' ? '0' : next } };
  }

  if (key === 'sign') {
    const base = fresh && pending ? '0' : value;
    const next = base.startsWith('-') ? base.slice(1) : '-' + base;
    return { state: { ...state, value: next, expression: pending ? state.expression : '', fresh: fresh && !pending && base !== '0' } };
  }

  if (key === '%' && pending) {
    return { state: fresh ? state : { ...state, percent: !percent } };
  }
  const operation = Object.hasOwn(symbols, key);
  if (operation && (!pending || fresh)) return { state: startOperation(value, key) };
  const standalonePercent = key === '%';
  if (!standalonePercent && (!pending || (!operation && key !== '='))) return { state };

  const request = standalonePercent
    ? { left: value, operator: '/', right: '100' }
    : { ...pending, right: value, percent };
  const expression = standalonePercent
    ? format(value) + '%'
    : state.expression + ' ' + format(value) + (percent ? '%' : '');
  try {
    const result = await calculate(request);
    if (operation) return { state: startOperation(result, key) };
    return {
      state: { ...initial(result), expression: expression + ' =' },
      record: { expression, result },
    };
  } catch (error) {
    return { state: { ...initial(), expression, error: error.message } };
  }
}
