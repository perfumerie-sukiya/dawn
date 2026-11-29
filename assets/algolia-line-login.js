(function () {
  var SECRET_IMAGE = 'https://cdn.shopify.com/s/files/1/0496/5436/6365/files/secret-product.jpg?v=1763088092';

  function isLineLoginRequired(hit) {
    var value = hit && hit.meta && hit.meta.my_fields && hit.meta.my_fields.isLinelogin;
    return value === true || value === 'true';
  }

  function isLineLinked() {
    try {
      return localStorage.getItem('isLineLogin') === 'true';
    } catch (e) {
      return false;
    }
  }

  function maskHit(hit) {
    if (!isLineLoginRequired(hit) || isLineLinked()) return hit;
    return Object.assign({}, hit, {
      image: SECRET_IMAGE,
      product_image: SECRET_IMAGE,
      images: [{ url: SECRET_IMAGE }],
    });
  }

  function registerHooks() {
    var hooks = window.algoliaShopify && window.algoliaShopify.hooks;
    if (!hooks || typeof hooks.registerHook !== 'function' || hooks.lineLoginRegistered) return;
    hooks.lineLoginRegistered = true;
    // フックには配列が展開されて渡され、最後の引数は検索結果になる
    hooks.registerHook('beforeAutocompleteProductTransformResponseHits', function () {
      return Array.prototype.slice.call(arguments, 0, -1).map(function (hits) {
        return hits.map(maskHit);
      });
    });
    hooks.registerHook('beforeInstantSearchTransformItems', function () {
      return Array.prototype.slice.call(arguments, 0, -1).map(maskHit);
    });
  }

  window.algoliaLineLogin = { maskHit: maskHit };
  document.addEventListener('algolia.hooks.initialize', registerHooks);
  registerHooks();

  if (typeof module !== 'undefined') {
    module.exports = { maskHit: maskHit, SECRET_IMAGE: SECRET_IMAGE };
  }
})();
