const fs = require('node:fs');
const path = require('node:path');
const { Liquid } = require('liquidjs');

const liquid = new Liquid();
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const redirect = read('sections/redirect-page.liquid').split('{% schema %}')[0];
const routesFor = (page) => ({
  storefront_login_url: `/customer_authentication/login?return_to=${encodeURIComponent(page)}&locale=ja`,
});

describe.each([
  ['cpb', 'クレ・ド・ポー ボーテ'],
  ['shiseido', 'SHISEIDO'],
])('%s 会員連携', (brand, vendor) => {
  const page = `/pages/${brand}-connect`;
  const notification = read(`snippets/${brand}-connect-cart-notification.liquid`);

  test('未ログイン時は連携ページに戻るShopifyのログインURLへ転送する', () => {
    const routes = routesFor(page);
    document.body.innerHTML = liquid.parseAndRenderSync(redirect, { routes, request: { design_mode: false } });
    const replace = jest.fn();
    new Function('window', document.querySelector('script').textContent)({ location: { replace } });
    expect(replace).toHaveBeenCalledWith(routes.storefront_login_url);
  });

  test('カートのログインリンクはShopifyが生成したカート復帰URLを保持する', () => {
    const routes = routesFor('/cart');
    document.body.innerHTML = liquid.parseAndRenderSync(notification, { routes, cart: { items: [{ vendor }] } });
    expect(document.querySelector('a.cpb-connect-button').getAttribute('href')).toBe(routes.storefront_login_url);
  });

  test('ログイン済みのカートからは連携ページに直接進める', () => {
    document.body.innerHTML = liquid.parseAndRenderSync(notification, { customer: { id: 1 }, cart: { items: [{ vendor }] } });
    expect(document.querySelector('a.cpb-connect-button').getAttribute('href')).toBe(page);
  });
});

test.each([
  ['ログイン済み', { id: 1 }, false],
  ['テーマエディタ', null, true],
])('%sではログイン画面へ転送しない', (_, customer, designMode) => {
  expect(liquid.parseAndRenderSync(redirect, { customer, request: { design_mode: designMode } }).trim()).toBe('');
});
