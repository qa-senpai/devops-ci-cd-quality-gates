import { test, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { JSDOM } from 'jsdom';
import { createApp } from '../../src/server.js';
import { mount } from '../../src/web/app.js';

const server = createApp();
let origin, dom, app, doc;
const find = selector => doc.querySelector(selector);
const result = () => find('output').textContent;
const history = () => JSON.parse(dom.window.localStorage.getItem('calculations') ?? '[]');

before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
after(() => new Promise(resolve => server.close(resolve)));

beforeEach(async () => {
  dom = await JSDOM.fromURL(origin);
  doc = dom.window.document;
  app = mount(doc, (path, options) => fetch(origin + path, options));
});
afterEach(() => dom.window.close());

async function tap(...keys) {
  for (const key of keys) find('[data-key="' + key + '"]').click();
  await app.idle();
}

test('виводить суму та завершений вираз після натискання кнопок', async () => {
  await tap('1','2','+','8','=');
  assert.equal(result(), '20');
  assert.equal(find('#expression').textContent, '12 + 8 =');
});

test('клавіатура приймає обидва десяткові роздільники', async () => {
  for (const key of ['0',',','1','+','0','.','2','Enter']) {
    doc.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key }));
  }
  await app.idle();
  assert.equal(result(), '0,3');
});

test('швидке послідовне введення не губить дії під час запиту', async () => {
  await tap('8','+','4','*','3','/','2','=');
  assert.equal(result(), '18');
  assert.deepEqual(history(), [{ expression: '36 ÷ 2', result: '18' }]);
});

test('розраховує знижку та показує її в історії', async () => {
  await tap('2','0','0','-','1','0','%','=');
  assert.equal(result(), '180');
  assert.deepEqual(history(), [{ expression: '200 − 10%', result: '180' }]);
});

test('перетворює окремий відсоток на дріб, з яким можна рахувати далі', async () => {
  await tap('2','5','%');
  assert.equal(result(), '0,25');
  await tap('*','8','=');
  assert.equal(result(), '2');
});

test('ділення на нуль не потрапляє в історію й не блокує новий ввід', async () => {
  await tap('9','/','0','=');
  assert.equal(result(), 'На нуль ділити не можна');
  assert.equal(find('#copy').disabled, true);
  assert.deepEqual(history(), []);
  await tap('6','/','3','=');
  assert.equal(result(), '2');
  assert.equal(find('#copy').disabled, false);
});

test('зміна знака та виправлення цифри впливають на запит', async () => {
  await tap('3','*','1','4','erase','2','sign','=');
  assert.equal(result(), '−36');
  assert.equal(find('#expression').textContent, '3 × −12 =');
});

test('AC очищує дисплей, але зберігає історію від найновішого запису', async () => {
  await tap('1','+','1','=','9','-','2','=','clear');
  assert.equal(result(), '0');
  assert.equal(find('#expression').textContent, '');
  assert.deepEqual(history().map(item => item.result), ['7', '2']);
});

test('копіює число з комою без пробілів між розрядами', async () => {
  let copied;
  Object.defineProperty(dom.window.navigator, 'clipboard', {
    value: { writeText: async text => { copied = text; } },
  });
  await tap('2','4','0','1','/','2','=');
  assert.equal(result(), '1 200,5');
  find('#copy').click();
  await Promise.resolve();
  assert.equal(copied, '1200,5');
  assert.equal(find('#notice').textContent, 'Скопійовано');
});

test('зміна теми зберігається й залишає активний вираз на дисплеї', async () => {
  await tap('5','+');
  find('#theme').click();
  assert.ok(doc.documentElement.classList.contains('dark'));
  assert.equal(dom.window.localStorage.getItem('dark'), 'true');
  assert.equal(find('#theme').getAttribute('aria-pressed'), 'true');
  await tap('4','=');
  assert.equal(result(), '9');
});
