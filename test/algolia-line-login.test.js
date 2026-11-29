const { maskHit, SECRET_IMAGE } = require('../assets/algolia-line-login');

const hit = (isLinelogin) => ({
  title: '福袋',
  image: 'https://cdn.shopify.com/product.jpg',
  product_image: 'https://cdn.shopify.com/product.jpg',
  meta: isLinelogin === undefined ? {} : { my_fields: { isLinelogin } },
});

beforeEach(() => localStorage.clear());

test.each(['true', true])('masks LINE-only products for guests: %p', (value) => {
  const masked = maskHit(hit(value));
  expect(masked.image).toBe(SECRET_IMAGE);
  expect(masked.product_image).toBe(SECRET_IMAGE);
  expect(masked.title).toBe('福袋');
});

test.each(['false', undefined])('keeps images of other products: %p', (value) => {
  const original = hit(value);
  expect(maskHit(original)).toBe(original);
});

test('keeps images for LINE-linked users', () => {
  localStorage.setItem('isLineLogin', 'true');
  const original = hit('true');
  expect(maskHit(original)).toBe(original);
});

test('masks LINE-only products when storage is unavailable', () => {
  const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(maskHit(hit('true')).image).toBe(SECRET_IMAGE);
  getItem.mockRestore();
});

test('registers Algolia app hooks for autocomplete and search results', () => {
  const registerHook = jest.fn();
  window.algoliaShopify = { hooks: { registerHook } };
  document.dispatchEvent(new Event('algolia.hooks.initialize'));

  const hooks = Object.fromEntries(registerHook.mock.calls);
  const [hits] = hooks.beforeAutocompleteProductTransformResponseHits([hit('true'), hit()], { results: [] });
  expect(hits.map((h) => h.image)).toEqual([SECRET_IMAGE, 'https://cdn.shopify.com/product.jpg']);

  const items = hooks.beforeInstantSearchTransformItems(hit('true'), hit(), { results: [] });
  expect(items.map((h) => h.image)).toEqual([SECRET_IMAGE, 'https://cdn.shopify.com/product.jpg']);
});
