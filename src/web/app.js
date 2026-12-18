import { initial, press, format, keyFromKeyboard } from '../core/calculator.js';

export function mount(doc, fetchRequest) {
  const win = doc.defaultView;
  const find = selector => doc.querySelector(selector);
  const display = find('.display');
  const expression = find('#expression');
  const output = find('output');
  const dialog = find('dialog');
  const entries = find('#entries');
  const theme = find('#theme');
  const keys = new Map([...doc.querySelectorAll('[data-key]')].map(button => [button.dataset.key, button]));
  let state = initial();
  let queue = Promise.resolve();

  function read(name, fallback) {
    try {
      return JSON.parse(win.localStorage.getItem(name)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function save(name, value) {
    try {
      win.localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // In private browsing the in-memory state still works.
    }
  }

  const stored = read('calculations', []);
  let history = Array.isArray(stored) ? stored.filter(item =>
    typeof item?.expression === 'string' && typeof item.result === 'string'
  ).slice(0, 30) : [];

  function setTheme(dark) {
    doc.documentElement.classList.toggle('dark', dark);
    theme.setAttribute('aria-pressed', String(dark));
    theme.title = dark ? 'Світла тема' : 'Темна тема';
  }
  setTheme(read('dark', false) === true);
  theme.onclick = () => {
    const dark = !doc.documentElement.classList.contains('dark');
    setTheme(dark);
    save('dark', dark);
  };

  function render() {
    const text = state.error || (format(state.value) + (state.percent ? '%' : ''));
    expression.textContent = state.expression;
    expression.classList.toggle('compact', state.expression.length > 20);
    output.textContent = text;
    output.style.setProperty('--fit', (145 / text.length) + 'cqw');
    display.classList.toggle('long', text.length >= 5);
    find('#copy').disabled = !!state.error;
    for (const [key, button] of keys) {
      button.classList.toggle('selected', state.fresh && state.pending?.operator === key);
    }
  }

  async function calculate(input) {
    let response;
    try {
      response = await fetchRequest('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new Error('Немає зв’язку');
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.result;
  }

  // Preserve key order even while the previous operation is in flight.
  function dispatch(key) {
    queue = queue.then(async () => {
      const next = await press(state, key, calculate);
      state = next.state;
      if (next.record) {
        history = [next.record, ...history].slice(0, 30);
        save('calculations', history);
        if (dialog.open) showHistory();
      }
      render();
    });
    return queue;
  }

  for (const [key, button] of keys) button.onclick = () => dispatch(key);
  let navigating = false;
  doc.addEventListener('pointerdown', () => { navigating = false; });
  doc.addEventListener('keydown', event => {
    if (event.key === 'Tab') navigating = true;
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    // Tab + Enter activates a focused button. During arithmetic Enter means equals.
    if (event.key === 'Enter' && navigating && event.target.closest?.('button')) return;
    const key = keyFromKeyboard(event.key);
    const button = keys.get(key);
    if (!button) return;
    event.preventDefault();
    navigating = false;
    if (doc.activeElement?.matches('button')) doc.activeElement.blur();
    button.classList.add('pressed');
    win.setTimeout(() => button.classList.remove('pressed'), 110);
    dispatch(key);
  });

  function showHistory() {
    entries.replaceChildren();
    find('#empty').hidden = !!history.length;
    find('#forget').hidden = !history.length;
    for (const { expression, result } of history) {
      const entry = doc.createElement('button');
      const value = doc.createElement('strong');
      value.textContent = format(result);
      entry.append(expression + ' = ', value);
      entry.onclick = () => {
        state = { ...initial(result), expression: expression + ' =' };
        render();
        dialog.close();
      };
      entries.append(entry);
    }
  }
  find('#history').onclick = () => {
    showHistory();
    dialog.showModal();
  };
  find('#close').onclick = () => dialog.close();
  find('#forget').onclick = () => {
    history = [];
    save('calculations', history);
    showHistory();
  };

  let noticeTimer;
  find('#copy').onclick = async () => {
    const notice = find('#notice');
    try {
      await win.navigator.clipboard.writeText(state.value.replace('.', ',') + (state.percent ? '%' : ''));
      notice.textContent = 'Скопійовано';
    } catch {
      notice.textContent = 'Копіювання недоступне';
    }
    win.clearTimeout(noticeTimer);
    noticeTimer = win.setTimeout(() => { notice.textContent = ''; }, 1400);
  };
  render();
  return { idle: () => queue };
}

if (typeof document !== 'undefined') mount(document, fetch);
