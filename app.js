/* ==========================================================================
   Flux Fashion — Website Wireframe / Clickable Prototype
   Plain vanilla JavaScript. No framework, no build step, no dependencies.

   Architecture: a single `state` object drives a full re-render of #app on
   every navigation/selection action (render()). Text inputs that need live
   feedback while typing (the search box) are special-cased to update only
   their own sub-tree so the input never loses focus mid-keystroke.
   Everything else — buttons, tiles, cards, radios — uses one delegated
   click listener keyed off `data-action` / `data-*` attributes, so no
   per-element listeners need to be wired up or re-wired after a re-render.
   ========================================================================== */

(function () {
  'use strict';

  // ------------------------------------------------------------------------
  // Demo catalog data (placeholder content — replace with the real catalog)
  // ------------------------------------------------------------------------

  var PRODUCTS = [
    { id: 1, name: 'Organic Cotton Waffle Sweater', category: 'Women', price: 128, imgBg: '#EFD9CC',
      colors: [ { name: 'Terracotta', hex: '#C1633D' }, { name: 'Cream', hex: '#EFE6D8' } ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      description: 'A brushed organic-cotton waffle knit, garment-washed for a lived-in softness from the first wear.' },
    { id: 2, name: 'Brushed Wool Overshirt', category: 'Men', price: 168, imgBg: '#F1E4CE',
      colors: [ { name: 'Camel', hex: '#C9A87C' }, { name: 'Espresso', hex: '#3B2A20' } ],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      description: 'A mid-weight brushed wool overshirt that layers easily between seasons, cut with a relaxed shoulder.' },
    { id: 3, name: 'Linen-Blend Utility Jacket', category: 'Women', price: 145, imgBg: '#E4E1D3',
      colors: [ { name: 'Olive', hex: '#767156' }, { name: 'Cream', hex: '#EFE6D8' } ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      description: 'A breathable linen-cotton blend jacket with patch pockets, built for warm days and cool evenings.' },
    { id: 4, name: 'Heavyweight Canvas Chore Coat', category: 'Men', price: 172, imgBg: '#E7DED5',
      colors: [ { name: 'Espresso', hex: '#3B2A20' }, { name: 'Olive', hex: '#767156' } ],
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      description: 'Heavyweight cotton canvas, triple-stitched seams, and a corduroy collar — built to be worked in and worn out.' },
    { id: 5, name: 'Little Explorer Corduroy Set', category: 'Kids', price: 68, imgBg: '#F1E4CE',
      colors: [ { name: 'Camel', hex: '#C9A87C' }, { name: 'Terracotta', hex: '#C1633D' } ],
      sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
      description: 'A hard-wearing corduroy two-piece, roomy enough to grow into and soft enough for every day.' },
    { id: 6, name: 'Hand-Knit Merino Cardigan', category: 'Women', price: 138, imgBg: '#EFD9CC',
      colors: [ { name: 'Terracotta', hex: '#C1633D' }, { name: 'Camel', hex: '#C9A87C' } ],
      sizes: ['XS', 'S', 'M', 'L', 'XL'],
      description: 'Hand-finished merino wool, knit in small batches with horn buttons and a relaxed, easy drape.' }
  ];

  var DELIVERY_OPTIONS = [
    { id: 'standard', label: 'Standard Delivery', sub: '3-5 working days', fee: 0 },
    { id: 'express', label: 'Express Delivery', sub: '1-2 working days', fee: 12 },
    { id: 'pickup', label: 'Collect In-Store', sub: 'Ready in 24 hours', fee: 0 }
  ];

  var PAYMENT_OPTIONS = [
    { id: 'card', label: 'Credit / Debit Card' },
    { id: 'paypal', label: 'PayPal' },
    { id: 'applepay', label: 'Apple Pay' }
  ];

  function findProduct(id) {
    for (var i = 0; i < PRODUCTS.length; i++) { if (PRODUCTS[i].id === id) return PRODUCTS[i]; }
    return PRODUCTS[0];
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ------------------------------------------------------------------------
  // State
  // ------------------------------------------------------------------------

  var state = {
    screen: 'home',            // home | plp | pdp | cart | checkout | confirmation
    category: 'Women',
    plpQuery: null,             // set when the PLP is showing search results
    selectedProductId: PRODUCTS[0].id,
    size: PRODUCTS[0].sizes[2],
    colorIndex: 0,
    qty: 1,
    justAdded: false,
    bag: [],                    // [{ productId, size, colorIndex, qty }]
    delivery: 'standard',
    payment: 'card',
    lastOrder: null,
    searchOpen: false,
    searchQuery: '',
    accountOpen: false,
    menuOpen: false             // mobile hamburger drawer
  };

  // ------------------------------------------------------------------------
  // Actions — each mutates state, then re-renders (except live search typing)
  // ------------------------------------------------------------------------

  function closePanels() { state.searchOpen = false; state.accountOpen = false; state.menuOpen = false; }

  function goHome() { closePanels(); state.screen = 'home'; state.justAdded = false; render(); }
  function goPLP(category) { closePanels(); state.screen = 'plp'; state.category = category; state.plpQuery = null; render(); }
  function goPDP(id) {
    closePanels();
    var product = findProduct(id);
    var mid = Math.floor(product.sizes.length / 2);
    state.screen = 'pdp';
    state.selectedProductId = id;
    state.size = product.sizes[mid];
    state.colorIndex = 0;
    state.qty = 1;
    state.justAdded = false;
    render();
  }
  function goCart() { closePanels(); state.screen = 'cart'; render(); }
  function goCheckout() { closePanels(); state.screen = 'checkout'; render(); }

  function pickSize(s) { state.size = s; render(); }
  function pickColor(i) { state.colorIndex = i; render(); }
  function incQty() { state.qty = Math.min(state.qty + 1, 5); render(); }
  function decQty() { state.qty = Math.max(state.qty - 1, 1); render(); }

  function addToBag() {
    state.bag.push({ productId: state.selectedProductId, size: state.size, colorIndex: state.colorIndex, qty: state.qty });
    state.justAdded = true;
    render();
  }
  function removeFromBag(idx) { state.bag.splice(idx, 1); render(); }
  function incBagQty(idx) { state.bag[idx].qty += 1; render(); }
  function decBagQty(idx) { if (state.bag[idx].qty > 1) state.bag[idx].qty -= 1; render(); }

  function pickDelivery(id) { state.delivery = id; render(); }
  function pickPayment(id) { state.payment = id; render(); }

  function placeOrder() {
    var lines = state.bag.map(function (it) {
      var product = findProduct(it.productId);
      return { summaryLabel: product.name + ' × ' + it.qty, lineTotal: product.price * it.qty };
    });
    var subtotal = state.bag.reduce(function (sum, it) { return sum + findProduct(it.productId).price * it.qty; }, 0);
    var deliveryOpt = DELIVERY_OPTIONS.filter(function (d) { return d.id === state.delivery; })[0];
    var fee = deliveryOpt ? deliveryOpt.fee : 0;
    var orderNumber = 'FLX-' + Math.floor(10000 + Math.random() * 89999);

    state.lastOrder = { orderNumber: orderNumber, items: lines, subtotal: subtotal, deliveryFee: fee, total: subtotal + fee };
    state.bag = [];
    state.justAdded = false;
    state.screen = 'confirmation';
    render();
  }

  function toggleSearch() {
    state.searchOpen = !state.searchOpen;
    if (state.searchOpen) state.accountOpen = false;
    render();
    if (state.searchOpen) {
      var input = document.getElementById('search-input');
      if (input) input.focus();
    }
  }
  function toggleAccount() {
    state.accountOpen = !state.accountOpen;
    if (state.accountOpen) state.searchOpen = false;
    render();
  }
  function toggleMenu() {
    state.menuOpen = !state.menuOpen;
    if (state.menuOpen) { state.searchOpen = false; state.accountOpen = false; }
    render();
  }
  function closeMenu() { state.menuOpen = false; render(); }
  function searchSubmit() {
    state.screen = 'plp';
    state.plpQuery = state.searchQuery;
    state.category = 'Search Results';
    state.searchOpen = false;
    render();
  }

  function matchingProducts(query) {
    var q = (query || '').trim().toLowerCase();
    if (!q) return [];
    return PRODUCTS.filter(function (p) { return p.name.toLowerCase().indexOf(q) !== -1; });
  }

  // ------------------------------------------------------------------------
  // Small render helpers
  // ------------------------------------------------------------------------

  function hangerIcon(size, opacity) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="#3B2A20" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="' + opacity + '">' +
      '<circle cx="12" cy="4" r="1.6"/><path d="M12 5.6 V8"/><path d="M12 8 L3 15 Q2 16 3.2 16.4 L20.8 16.4 Q22 16 21 15 Z"/></svg>';
  }

  function productCard(p) {
    return '' +
      '<button type="button" class="product-card" data-action="go-pdp" data-id="' + p.id + '">' +
        '<span class="product-thumb" style="background:' + p.imgBg + ';">' + hangerIcon(44, 0.35) + '</span>' +
        '<span class="product-name">' + esc(p.name) + '</span>' +
        '<span class="product-price">$' + p.price + '</span>' +
      '</button>';
  }

  function productGrid(list) {
    return '<div class="product-grid">' + list.map(productCard).join('') + '</div>';
  }

  // ------------------------------------------------------------------------
  // Screen renderers
  // ------------------------------------------------------------------------

  function renderHeader() {
    var navs = [
      { label: 'Women', category: 'Women' },
      { label: 'Men', category: 'Men' },
      { label: 'Kids', category: 'Kids' },
      { label: 'Seasonal', category: 'Seasonal Edit' }
    ];
    var navHtml = navs.map(function (n) {
      var active = state.screen === 'plp' && state.category === n.category;
      return '<button type="button" class="nav-link' + (active ? ' active' : '') + '" data-action="go-plp" data-category="' + esc(n.category) + '">' + n.label + '</button>';
    }).join('');

    var bagCount = state.bag.reduce(function (n, it) { return n + it.qty; }, 0);

    var searchPanel = '';
    if (state.searchOpen) {
      var results = matchingProducts(state.searchQuery);
      var resultsHtml;
      if (!state.searchQuery.trim()) {
        resultsHtml = '<div class="search-empty">Start typing to search the catalog…</div>';
      } else if (results.length === 0) {
        resultsHtml = '<div class="search-empty">No results for &ldquo;' + esc(state.searchQuery) + '&rdquo;.</div>';
      } else {
        resultsHtml = results.map(function (p) {
          return '<button type="button" class="search-result-item" data-action="search-select" data-id="' + p.id + '"><span>' + esc(p.name) + '</span><span>$' + p.price + '</span></button>';
        }).join('');
      }
      searchPanel = '' +
        '<div class="search-panel">' +
          '<input id="search-input" class="search-input" type="text" placeholder="Search products…" value="' + esc(state.searchQuery) + '" autocomplete="off">' +
          '<div id="search-results" class="search-results">' + resultsHtml + '</div>' +
          '<button type="button" class="search-submit" data-action="search-submit">View All Results</button>' +
        '</div>';
    }

    var accountPanel = '';
    if (state.accountOpen) {
      accountPanel = '' +
        '<div class="account-panel">' +
          '<button type="button" class="account-item" data-action="toggle-account">Sign In</button>' +
          '<button type="button" class="account-item" data-action="toggle-account">Create Account</button>' +
          '<div class="account-note">Guest checkout is also available — no account required.</div>' +
        '</div>';
    }

    var drawerNavHtml = navs.map(function (n) {
      var active = state.screen === 'plp' && state.category === n.category;
      return '<button type="button" class="nav-link' + (active ? ' active' : '') + '" data-action="go-plp" data-category="' + esc(n.category) + '">' + n.label + '</button>';
    }).join('');

    return '' +
      '<div class="mobile-drawer-overlay' + (state.menuOpen ? ' open' : '') + '" data-action="close-menu"></div>' +
      '<div class="mobile-drawer' + (state.menuOpen ? ' open' : '') + '">' +
        '<div class="mobile-drawer-head">' +
          '<span class="logo-name">Menu</span>' +
          '<button type="button" class="mobile-drawer-close" data-action="close-menu" aria-label="Close menu">×</button>' +
        '</div>' +
        '<nav class="mobile-drawer-nav">' + drawerNavHtml + '</nav>' +
      '</div>' +
      '<header class="site-header">' +
        '<div class="wrap">' +
          '<button type="button" class="hamburger-btn" data-action="toggle-menu" aria-label="Open menu" aria-expanded="' + state.menuOpen + '">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3B2A20" stroke-width="1.8" stroke-linecap="round"><path d="M3 6 H21"/><path d="M3 12 H21"/><path d="M3 18 H21"/></svg>' +
          '</button>' +
          '<button type="button" class="logo" data-action="go-home">' +
            '<svg width="30" height="30" viewBox="0 0 72 72" fill="none">' +
              '<circle cx="36" cy="36" r="34" fill="#F5EDE1" stroke="#3B2A20" stroke-width="1.5"/>' +
              '<circle cx="36" cy="36" r="27" fill="none" stroke="#C1633D" stroke-width="1"/>' +
              '<path d="M22 40 Q30 24 36 40 Q42 56 50 40" stroke="#767156" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
            '</svg>' +
            '<span class="logo-name">Flux Fashion</span>' +
          '</button>' +
          '<nav class="nav">' + navHtml + '</nav>' +
          '<div class="header-icons">' +
            '<div style="position:relative;">' +
              '<button type="button" class="icon-btn" data-action="toggle-search" aria-label="Search" aria-expanded="' + state.searchOpen + '">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B2A20" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21 L16.6 16.6"/></svg>' +
              '</button>' +
              searchPanel +
            '</div>' +
            '<div style="position:relative;">' +
              '<button type="button" class="icon-btn" data-action="toggle-account" aria-label="Account" aria-expanded="' + state.accountOpen + '">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B2A20" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21 V19 C4 15.5 7.5 13 12 13 C16.5 13 20 15.5 20 19 V21"/><circle cx="12" cy="7" r="4"/></svg>' +
              '</button>' +
              accountPanel +
            '</div>' +
            '<button type="button" class="icon-btn" data-action="go-cart" aria-label="Bag">' +
              '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#3B2A20" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8 H20 L18.5 20 H7.5 Z"/><path d="M9 8 V6 a3 3 0 0 1 6 0 v2"/></svg>' +
              (bagCount > 0 ? '<span class="bag-badge">' + bagCount + '</span>' : '') +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function renderFooter() {
    return '' +
      '<footer class="site-footer">' +
        '<div class="wrap">' +
          '<div class="footer-brand">' +
            '<div class="footer-brand-name">Flux Fashion</div>' +
            '<div class="footer-brand-copy">Made to last, worn to love — natural fibers and honest construction for the whole family.</div>' +
          '</div>' +
          '<div class="footer-cols">' +
            '<div class="footer-col"><div class="footer-col-title">Shop</div><div>Women</div><div>Men</div><div>Kids</div><div>Seasonal</div></div>' +
            '<div class="footer-col"><div class="footer-col-title">Help</div><div>Size Guide</div><div>Returns</div><div>Contact Us</div></div>' +
          '</div>' +
        '</div>' +
      '</footer>';
  }

  function renderHome() {
    var categoryTiles = [
      { label: 'Women', tint: '#EFD9CC', category: 'Women' },
      { label: 'Men', tint: '#E7DED5', category: 'Men' },
      { label: 'Kids', tint: '#F1E4CE', category: 'Kids' }
    ].map(function (c) {
      return '<button type="button" class="category-tile" data-action="go-plp" data-category="' + esc(c.category) + '" style="background:' + c.tint + ';"><span class="category-tile-label">' + c.label + '</span></button>';
    }).join('');

    var seasonTiles = [
      { label: 'Spring', tint: '#F1E4CE', category: 'Spring Collection' },
      { label: 'Summer', tint: '#EFD9CC', category: 'Summer Collection' },
      { label: 'Autumn', tint: '#E4E1D3', category: 'Autumn Collection' },
      { label: 'Winter', tint: '#E7DED5', category: 'Winter Collection' }
    ].map(function (s) {
      return '<button type="button" class="season-tile" data-action="go-plp" data-category="' + esc(s.category) + '" style="background:' + s.tint + ';">' + s.label + '</button>';
    }).join('');

    return '' +
      '<div class="wrap screen">' +
        '<div class="hero">' +
          '<div class="hero-blob"></div>' +
          '<div class="hero-content">' +
            '<div class="eyebrow">Autumn Collection</div>' +
            '<h1 class="hero-title">This Season, Naturally</h1>' +
            '<p class="hero-copy">Natural fibers and easy shapes for the whole family, in colors that age the way good things do.</p>' +
            '<button type="button" class="btn-pill" data-action="go-plp" data-category="New In">Shop New In</button>' +
          '</div>' +
        '</div>' +
        '<h2 class="section-title">Shop by Category</h2>' +
        '<div class="category-grid">' + categoryTiles + '</div>' +
        '<h2 class="section-title">Shop the Season</h2>' +
        '<div class="season-grid">' + seasonTiles + '</div>' +
        '<div class="section-head-row">' +
          '<h2 class="section-title" style="margin:0;">New Arrivals</h2>' +
          '<button type="button" class="link-caps" data-action="go-plp" data-category="New Arrivals">View All</button>' +
        '</div>' +
        productGrid(PRODUCTS.slice(0, 3)) +
      '</div>';
  }

  function renderPLP() {
    var list, title;
    if (state.plpQuery !== null) {
      list = matchingProducts(state.plpQuery);
      title = 'Search Results for “' + esc(state.plpQuery) + '”';
    } else {
      list = PRODUCTS;
      title = esc(state.category);
    }

    var body = list.length > 0
      ? productGrid(list)
      : '<div class="empty-state"><p>No products found. Try a different search or browse a category.</p><button type="button" class="btn-pill" data-action="go-home">Back to Home</button></div>';

    return '' +
      '<div class="wrap screen">' +
        '<div class="breadcrumb"><button type="button" data-action="go-home">Home</button><span>/</span><span>' + title + '</span></div>' +
        '<div class="plp-head">' +
          '<h1 class="plp-title">' + title + '</h1>' +
          '<div class="filter-bar"><span class="btn-outline">Filter</span><span class="btn-outline">Sort: Newest</span></div>' +
        '</div>' +
        body +
      '</div>';
  }

  function renderPDP() {
    var product = findProduct(state.selectedProductId);

    var colorsHtml = product.colors.map(function (c, i) {
      var selected = i === state.colorIndex;
      return '<button type="button" class="color-swatch' + (selected ? ' selected' : '') + '" data-action="pick-color" data-index="' + i + '" style="background:' + c.hex + ';" aria-label="' + esc(c.name) + '"></button>';
    }).join('');

    var sizesHtml = product.sizes.map(function (s) {
      var selected = s === state.size;
      return '<button type="button" class="size-chip' + (selected ? ' selected' : '') + '" data-action="pick-size" data-size="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');

    var related = PRODUCTS.filter(function (p) { return p.id !== product.id; }).slice(0, 3);

    return '' +
      '<div class="wrap screen">' +
        '<div class="breadcrumb">' +
          '<button type="button" data-action="go-home">Home</button><span>/</span>' +
          '<button type="button" data-action="go-plp" data-category="' + esc(product.category) + '">' + esc(product.category) + '</button><span>/</span>' +
          '<span>' + esc(product.name) + '</span>' +
        '</div>' +
        '<div class="pdp-grid">' +
          '<div class="gallery">' +
            '<div class="gallery-main" style="background:' + product.imgBg + ';">' + hangerIcon(80, 0.3) + '</div>' +
            '<div class="gallery-thumbs">' +
              '<div class="gallery-thumb" style="background:' + product.imgBg + ';"></div>' +
              '<div class="gallery-thumb" style="background:' + product.imgBg + ';"></div>' +
              '<div class="gallery-thumb" style="background:' + product.imgBg + ';"></div>' +
            '</div>' +
          '</div>' +
          '<div class="pdp-info">' +
            '<div class="pdp-heading">' +
              '<div class="eyebrow">' + esc(product.category) + '</div>' +
              '<h1 class="pdp-name">' + esc(product.name) + '</h1>' +
              '<div class="pdp-price">$' + product.price + '</div>' +
              '<div class="rating">★★★★★ 4.8 (126 reviews)</div>' +
            '</div>' +
            '<div class="field-block">' +
              '<div class="field-label">Color — ' + esc(product.colors[state.colorIndex].name) + '</div>' +
              '<div class="color-row">' + colorsHtml + '</div>' +
            '</div>' +
            '<div class="field-block">' +
              '<div class="field-label-row"><span class="field-label">Size</span><button type="button" class="size-guide-link">Size Guide</button></div>' +
              '<div class="size-row">' + sizesHtml + '</div>' +
            '</div>' +
            '<div class="field-block">' +
              '<div class="field-label">Quantity</div>' +
              '<div class="qty-stepper">' +
                '<button type="button" data-action="qty-dec">−</button>' +
                '<span>' + state.qty + '</span>' +
                '<button type="button" data-action="qty-inc">+</button>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="btn-primary" data-action="add-to-bag">Add to Bag</button>' +
            (state.justAdded ? '<div class="added-note"><span>Added to your bag —</span><button type="button" data-action="go-cart">View Bag</button></div>' : '') +
            '<div class="pdp-description">' + esc(product.description) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="related-block">' +
          '<h2 class="section-title">You May Also Like</h2>' +
          productGrid(related) +
        '</div>' +
      '</div>';
  }

  function renderCart() {
    var bagCount = state.bag.reduce(function (n, it) { return n + it.qty; }, 0);
    var title = 'Your Bag (' + bagCount + (bagCount === 1 ? ' item)' : ' items)');

    var body;
    if (state.bag.length === 0) {
      body = '<div class="empty-state"><p>Your bag is empty.</p><button type="button" class="btn-pill" data-action="go-home">Continue Shopping</button></div>';
    } else {
      var subtotal = 0;
      var itemsHtml = state.bag.map(function (it, idx) {
        var p = findProduct(it.productId);
        var color = p.colors[it.colorIndex];
        var lineTotal = p.price * it.qty;
        subtotal += lineTotal;
        return '' +
          '<div class="cart-item">' +
            '<div class="cart-item-thumb" style="background:' + p.imgBg + ';"></div>' +
            '<div class="cart-item-info">' +
              '<div>' + esc(p.name) + '</div>' +
              '<div class="cart-item-variant">Size ' + esc(it.size) + ' · ' + esc(color.name) + '</div>' +
              '<div class="cart-item-controls">' +
                '<div class="qty-controls-small">' +
                  '<button type="button" data-action="bag-dec" data-idx="' + idx + '">−</button>' +
                  '<span>' + it.qty + '</span>' +
                  '<button type="button" data-action="bag-inc" data-idx="' + idx + '">+</button>' +
                '</div>' +
                '<button type="button" class="remove-link" data-action="bag-remove" data-idx="' + idx + '">Remove</button>' +
              '</div>' +
            '</div>' +
            '<div class="cart-item-total">$' + lineTotal + '</div>' +
          '</div>';
      }).join('');

      body = '' +
        '<div class="cart-grid">' +
          '<div class="cart-items">' +
            itemsHtml +
            '<div class="promo-row"><input type="text" placeholder="Promo code"><button type="button">Apply</button></div>' +
          '</div>' +
          '<div class="summary-card">' +
            '<h3>Order Summary</h3>' +
            '<div class="summary-row"><span>Subtotal</span><span>$' + subtotal + '</span></div>' +
            '<div class="summary-row muted"><span>Delivery</span><span>Calculated at checkout</span></div>' +
            '<div class="summary-rule"></div>' +
            '<button type="button" class="btn-primary" data-action="go-checkout">Proceed to Checkout</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      '<div class="wrap screen">' +
        '<div class="breadcrumb"><button type="button" data-action="go-home">Home</button><span>/</span><span>Your Bag</span></div>' +
        '<h1 class="cart-title">' + title + '</h1>' +
        body +
      '</div>';
  }

  function renderCheckout() {
    var subtotal = state.bag.reduce(function (sum, it) { return sum + findProduct(it.productId).price * it.qty; }, 0);
    var deliveryOpt = DELIVERY_OPTIONS.filter(function (d) { return d.id === state.delivery; })[0] || DELIVERY_OPTIONS[0];
    var total = subtotal + deliveryOpt.fee;

    var deliveryHtml = DELIVERY_OPTIONS.map(function (d) {
      var selected = d.id === state.delivery;
      return '' +
        '<button type="button" class="option-row' + (selected ? ' selected' : '') + '" data-action="pick-delivery" data-id="' + d.id + '">' +
          '<span class="option-left"><span class="radio-outer"><span class="radio-dot"></span></span>' +
          '<span class="option-text"><span class="label">' + d.label + '</span><span class="sub">' + d.sub + '</span></span></span>' +
          '<span>' + (d.fee === 0 ? 'Free' : '$' + d.fee) + '</span>' +
        '</button>';
    }).join('');

    var paymentHtml = PAYMENT_OPTIONS.map(function (p) {
      var selected = p.id === state.payment;
      return '' +
        '<button type="button" class="option-row' + (selected ? ' selected' : '') + '" data-action="pick-payment" data-id="' + p.id + '">' +
          '<span class="option-left"><span class="radio-outer"><span class="radio-dot"></span></span>' +
          '<span class="option-text"><span class="label">' + p.label + '</span></span></span>' +
        '</button>';
    }).join('');

    var summaryLines = state.bag.map(function (it) {
      var p = findProduct(it.productId);
      return '<div class="summary-row"><span>' + esc(p.name) + ' × ' + it.qty + '</span><span>$' + (p.price * it.qty) + '</span></div>';
    }).join('');

    return '' +
      '<div class="wrap screen">' +
        '<h1 class="cart-title">Checkout</h1>' +
        '<div class="checkout-grid">' +
          '<div class="checkout-form">' +
            '<div class="field-block">' +
              '<div class="field-label">Shipping Address</div>' +
              '<div class="form-grid">' +
                '<input class="full" type="text" placeholder="Full Name">' +
                '<input class="full" type="text" placeholder="Address Line">' +
                '<input type="text" placeholder="City">' +
                '<input type="text" placeholder="Postal Code">' +
                '<input type="text" placeholder="Country">' +
                '<input type="text" placeholder="Phone Number">' +
              '</div>' +
            '</div>' +
            '<div class="field-block"><div class="field-label">Delivery Options</div><div class="option-list">' + deliveryHtml + '</div></div>' +
            '<div class="field-block"><div class="field-label">Payment Method</div><div class="option-list">' + paymentHtml + '</div></div>' +
          '</div>' +
          '<div class="summary-card">' +
            '<h3>Order Summary</h3>' +
            summaryLines +
            '<div class="summary-rule"></div>' +
            '<div class="summary-row"><span>Subtotal</span><span>$' + subtotal + '</span></div>' +
            '<div class="summary-row"><span>Delivery</span><span>' + (deliveryOpt.fee === 0 ? 'Free' : '$' + deliveryOpt.fee) + '</span></div>' +
            '<div class="summary-rule"></div>' +
            '<div class="summary-row total"><span>Total</span><span>$' + total + '</span></div>' +
            '<button type="button" class="btn-primary" data-action="place-order" style="margin-top:8px;">Place Order</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderConfirmation() {
    var order = state.lastOrder;
    if (!order) { goHome(); return ''; }

    var itemsHtml = order.items.map(function (it) {
      return '<div class="confirmation-item"><span>' + esc(it.summaryLabel) + '</span><span>$' + it.lineTotal + '</span></div>';
    }).join('');

    return '' +
      '<div class="confirmation">' +
        '<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#767156" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12.5 L11 15.5 L16 9"/></svg>' +
        '<h1 class="confirmation-title">Thank You, Your Order Is Confirmed</h1>' +
        '<div class="order-number">Order #' + esc(order.orderNumber) + '</div>' +
        '<p class="confirmation-copy">We’re preparing your order with care. Estimated delivery in 3–5 working days.</p>' +
        '<div class="confirmation-items">' +
          itemsHtml +
          '<div class="confirmation-total"><span>Total Paid</span><span>$' + order.total + '</span></div>' +
        '</div>' +
        '<button type="button" class="btn-pill" data-action="go-home" style="margin-top:20px;">Continue Shopping</button>' +
      '</div>';
  }

  // ------------------------------------------------------------------------
  // Root render
  // ------------------------------------------------------------------------

  function render() {
    var screenHtml;
    switch (state.screen) {
      case 'home': screenHtml = renderHome(); break;
      case 'plp': screenHtml = renderPLP(); break;
      case 'pdp': screenHtml = renderPDP(); break;
      case 'cart': screenHtml = renderCart(); break;
      case 'checkout': screenHtml = renderCheckout(); break;
      case 'confirmation': screenHtml = renderConfirmation(); break;
      default: screenHtml = renderHome();
    }

    var showFooter = state.screen === 'home' || state.screen === 'plp' || state.screen === 'pdp' || state.screen === 'cart';

    document.getElementById('app').innerHTML =
      renderHeader() +
      '<main>' + screenHtml + '</main>' +
      (showFooter ? renderFooter() : '');
  }

  // ------------------------------------------------------------------------
  // Live search results (updates only the results sub-tree, no full re-render,
  // so the search input never loses focus while the visitor is typing)
  // ------------------------------------------------------------------------

  function updateSearchResults() {
    var container = document.getElementById('search-results');
    if (!container) return;
    var results = matchingProducts(state.searchQuery);
    if (!state.searchQuery.trim()) {
      container.innerHTML = '<div class="search-empty">Start typing to search the catalog…</div>';
    } else if (results.length === 0) {
      container.innerHTML = '<div class="search-empty">No results for &ldquo;' + esc(state.searchQuery) + '&rdquo;.</div>';
    } else {
      container.innerHTML = results.map(function (p) {
        return '<button type="button" class="search-result-item" data-action="search-select" data-id="' + p.id + '"><span>' + esc(p.name) + '</span><span>$' + p.price + '</span></button>';
      }).join('');
    }
  }

  // ------------------------------------------------------------------------
  // Event delegation
  // ------------------------------------------------------------------------

  document.addEventListener('click', function (e) {
    var actionEl = e.target.closest('[data-action]');

    // Close open panels on an outside click (but not on the click that
    // opens/uses them — those are handled by the action branch below).
    if (!actionEl && (state.searchOpen || state.accountOpen)) {
      var withinSearch = e.target.closest('.search-panel');
      var withinAccount = e.target.closest('.account-panel');
      if (!withinSearch) state.searchOpen = false;
      if (!withinAccount) state.accountOpen = false;
      render();
      return;
    }

    if (!actionEl) return;
    var action = actionEl.getAttribute('data-action');

    switch (action) {
      case 'go-home': goHome(); break;
      case 'go-plp': goPLP(actionEl.getAttribute('data-category')); break;
      case 'go-pdp': goPDP(Number(actionEl.getAttribute('data-id'))); break;
      case 'go-cart': goCart(); break;
      case 'go-checkout': goCheckout(); break;
      case 'pick-size': pickSize(actionEl.getAttribute('data-size')); break;
      case 'pick-color': pickColor(Number(actionEl.getAttribute('data-index'))); break;
      case 'qty-inc': incQty(); break;
      case 'qty-dec': decQty(); break;
      case 'add-to-bag': addToBag(); break;
      case 'bag-inc': incBagQty(Number(actionEl.getAttribute('data-idx'))); break;
      case 'bag-dec': decBagQty(Number(actionEl.getAttribute('data-idx'))); break;
      case 'bag-remove': removeFromBag(Number(actionEl.getAttribute('data-idx'))); break;
      case 'pick-delivery': pickDelivery(actionEl.getAttribute('data-id')); break;
      case 'pick-payment': pickPayment(actionEl.getAttribute('data-id')); break;
      case 'place-order': placeOrder(); break;
      case 'toggle-search': toggleSearch(); break;
      case 'toggle-account': toggleAccount(); break;
      case 'toggle-menu': toggleMenu(); break;
      case 'close-menu': closeMenu(); break;
      case 'search-submit': searchSubmit(); break;
      case 'search-select': goPDP(Number(actionEl.getAttribute('data-id'))); break;
      default: break;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'search-input') {
      state.searchQuery = e.target.value;
      updateSearchResults();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'search-input' && e.key === 'Enter') {
      searchSubmit();
    }
    if (e.key === 'Escape' && (state.menuOpen || state.searchOpen || state.accountOpen)) {
      closePanels();
      render();
    }
  });

  // ------------------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------------------

  render();
})();
