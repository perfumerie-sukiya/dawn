const fs = require('fs');
const { Liquid } = require('liquidjs');

const liquid = new Liquid();
const read = (file) => fs.readFileSync(file, 'utf8');
const readJson = (file) => JSON.parse(read(file).replace(/^\/\*[\s\S]*?\*\//, ''));

test('the eGift page announces closure and links to the storefront home', async () => {
  const template = readJson('templates/page.egift.json');
  const section = template.sections[template.order[0]];
  document.body.innerHTML = await liquid.parseAndRender(read(`sections/${section.type}.liquid`), {
    routes: { root_url: '/ja/' },
  });
  expect(document.body.textContent).toContain('eギフトの新規受付は終了');
  expect(document.querySelector('a').getAttribute('href')).toBe('/ja/');
  expect(document.body.textContent).not.toContain('eギフトで贈る');
});

test('the FAQ keeps wrapping material requests without directing customers to eGift', () => {
  document.body.innerHTML = read('sections/main-page-faq.liquid').split('{% schema %}')[0];
  expect(document.body.innerHTML).not.toMatch(/eギフト|about-e-gift/i);
  const wrapping = [...document.querySelectorAll('details')].find((item) => item.textContent.includes('ラッピングについて'));
  expect(wrapping.textContent).toContain('チャット');
  expect(wrapping.textContent).toContain('無料のラッピング材');
});

test.each(['ja', 'en.default'])('the %s cart note explains wrapping without offering eGift', (locale) => {
  const note = readJson(`locales/${locale}.json`).sections.cart.note_caution_html;
  expect(note).toMatch(/ラッピング資材|wrapping materials/);
  expect(note).not.toMatch(/eギフト|e[- ]?gift/i);
});

test('the theme does not load the AnyGift app embed', () => {
  const { blocks } = readJson('config/settings_data.json').current;
  expect(Object.values(blocks).some(({ type }) => type.includes('/apps/anygift/'))).toBe(false);
});

test.each([
  [['eGift'], false],
  [[], true],
])('shipping details are visible only for ordinary orders (tags %j)', async (tags, visible) => {
  const section = read('sections/main-order.liquid');
  const shipping = section.split('{{ order.billing_address | format_address }}')[1].split('{% schema %}')[0];
  const html = await liquid.parseAndRender(shipping, { order: { tags, shipping_address: 'Recipient address' } });
  expect(html.includes('customer.order.shipping_address')).toBe(visible);
  expect(html.includes('Recipient address')).toBe(visible);
});
