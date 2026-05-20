import { fetchProducts } from './api.js';

let root;
let cartCount;
let navLinks;

const state = {
  products: [],
  cart: JSON.parse(localStorage.getItem('catalog-cart') || '[]'),
  category: 'All',
  query: '',
};

const routes = {
  catalog: renderCatalog,
  product: renderProductDetails,
  cart: renderCart,
  notfound: renderNotFound,
};

function initDom() {
  root = document.getElementById('router-view');
  cartCount = document.getElementById('cartCount');
  navLinks = document.querySelectorAll('.nav-list a');
}

function saveCart() {
  localStorage.setItem('catalog-cart', JSON.stringify(state.cart));
}

function updateCartCount() {
  if (!cartCount) {
    return;
  }

  const count = state.cart.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = count;
}

function formatCurrency(value) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function parseRoute() {
  const hash = window.location.hash.slice(1).replace(/^\/+/, '').split('/');
  return {
    page: hash[0] || 'catalog',
    id: hash[1],
  };
}

function setActiveNav() {
  if (!navLinks) {
    return;
  }

  const route = parseRoute().page;
  navLinks.forEach((link) => {
    const rawHref = link.getAttribute('href') || '';
    const target = rawHref.replace(/^#\/?/, '') || 'catalog';
    const isActive = target === route;
    link.classList.toggle('active', isActive);
    link.setAttribute('aria-current', isActive ? 'page' : '');
  });
}

function renderLoading(message = 'Loading products�') {
  if (!root) {
    return;
  }

  root.innerHTML = `<div class="status-card"><p>${message}</p></div>`;
}

function renderError(message) {
  if (!root) {
    return;
  }

  root.innerHTML = `
    <div class="status-card status-error">
      <p>${message}</p>
      <button class="button primary" id="retryButton">Retry</button>
    </div>
  `;
}

function renderSearchBar() {
  return `
    <div class="catalog-header">
      <div class="search-field">
        <label for="searchInput">Search products</label>
        <input id="searchInput" type="search" placeholder="Search by name or category" value="${state.query}">
      </div>
      <div class="category-filter">
        ${['All', 'Apparel', 'Accessories', 'Electronics', 'Footwear', 'Home', 'Outerwear']
          .map(
            (category) => `
            <button class="filter-chip ${state.category === category ? 'active' : ''}" type="button" data-category="${category}">
              ${category}
            </button>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}

function filterProducts() {
  return state.products.filter((product) => {
    const matchesCategory = state.category === 'All' || product.category === state.category;
    const text = `${product.name} ${product.category} ${product.summary}`.toLowerCase();
    const query = state.query.trim().toLowerCase();
    const matchesQuery = query === '' || text.includes(query);
    return matchesCategory && matchesQuery;
  });
}

function renderCatalog() {
  if (!root) {
    return;
  }

  const catalog = filterProducts();
  root.innerHTML = `
    <section class="catalog-view">
      ${renderSearchBar()}
      <div class="catalog-grid">
        ${catalog
          .map((product) => {
            return `
              <article class="product-card">
                <a class="product-link" href="#/product/${product.id}">
                  <div class="product-copy">
                    <span class="product-category">${product.category}</span>
                    <h3>${product.name}</h3>
                    <p>${product.summary}</p>
                  </div>
                </a>
                <div class="product-footer">
                  <strong>${formatCurrency(product.price)}</strong>
                  <button class="button secondary add-button" type="button" data-id="${product.id}">Add to cart</button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>
  `;

  if (catalog.length === 0) {
    const message = document.createElement('div');
    message.className = 'status-card';
    message.innerHTML = '<p>No products match your search or category. Try another filter.</p>';
    root.appendChild(message);
  }
}

function renderProductDetails(id) {
  if (!root) {
    return;
  }

  const product = state.products.find((item) => item.id === id);
  if (!product) {
    routes.notfound();
    return;
  }

  root.innerHTML = `
    <section class="product-detail">
      <div class="detail-grid">
        <div class="detail-panel">
          <div class="detail-meta">
            <span class="product-category">${product.category}</span>
            <h2>${product.name}</h2>
            <p>${product.summary}</p>
            <div class="detail-price">${formatCurrency(product.price)}</div>
            <div class="detail-actions">
              <button class="button primary add-button" type="button" data-id="${product.id}">Add to cart</button>
              <a class="button tertiary" href="#/catalog">Back to catalog</a>
            </div>
          </div>
        </div>
        <div class="detail-specs">
          <div>
            <h3>Product details</h3>
            <dl>
              ${Object.entries(product.specs)
                .map(
                  ([label, value]) => `
                    <div class="spec-row">
                      <dt>${label}</dt>
                      <dd>${value}</dd>
                    </div>
                  `
                )
                .join('')}
            </dl>
          </div>
          <div>
            <h3>Available variants</h3>
            <ul class="variant-list">
              ${product.variants
                .map((variant) => `
                  <li><strong>${variant.color}</strong> � ${variant.stock} in stock</li>
                `)
                .join('')}
            </ul>
          </div>
        </div>
      </div>
      <div class="review-panel">
        <h3>Customer reviews</h3>
        <ul>
          ${product.reviews
            .map(
              (review) => `
                <li>
                  <strong>${review.name}</strong>
                  <span class="review-rating">${'?'.repeat(review.rating)}${'?'.repeat(5 - review.rating)}</span>
                  <p>${review.comment}</p>
                </li>
              `
            )
            .join('')}
        </ul>
      </div>
    </section>
  `;
}

function renderCart() {
  if (!root) {
    return;
  }

  if (state.cart.length === 0) {
    root.innerHTML = `
      <section class="cart-view">
        <div class="status-card">
          <h2>Your bag is empty</h2>
          <p>Browse the catalog and add products to build your order.</p>
          <a class="button primary" href="#/catalog">Browse catalog</a>
        </div>
      </section>
    `;
    return;
  }

  const items = state.cart.map((item) => {
    const product = state.products.find((product) => product.id === item.id);
    if (!product) return '';
    return `
      <div class="cart-item" data-id="${item.id}">
        <div>
          <strong>${product.name}</strong>
          <p>${product.category}</p>
        </div>
        <div class="cart-actions">
          <span>${formatCurrency(product.price)} � ${item.quantity}</span>
          <button class="button tertiary remove-button" type="button" data-id="${item.id}">Remove</button>
        </div>
      </div>
    `;
  });

  const total = state.cart.reduce((sum, item) => {
    const product = state.products.find((product) => product.id === item.id);
    return sum + (product?.price || 0) * item.quantity;
  }, 0);

  root.innerHTML = `
    <section class="cart-view">
      <h2>Shopping cart</h2>
      <div class="cart-list">${items.join('')}</div>
      <div class="cart-summary">
        <div><span>Total</span><strong>${formatCurrency(total)}</strong></div>
        <button class="button primary" type="button" id="checkoutButton">Checkout</button>
      </div>
    </section>
  `;
}

function renderNotFound() {
  if (!root) {
    return;
  }

  root.innerHTML = `
    <section class="status-card status-error">
      <h2>Page not found</h2>
      <p>We couldn't find that product or route.</p>
      <a class="button primary" href="#/catalog">Return to catalog</a>
    </section>
  `;
}

function addToCart(productId) {
  const existing = state.cart.find((item) => item.id === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({ id: productId, quantity: 1 });
  }

  saveCart();
  updateCartCount();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.id !== productId);
  saveCart();
  updateCartCount();
  renderCurrentRoute();
}

function handleAppClick(event) {
  const addButton = event.target.closest('.add-button');
  if (addButton) {
    event.preventDefault();
    addToCart(addButton.dataset.id);
    return;
  }

  const removeButton = event.target.closest('.remove-button');
  if (removeButton) {
    event.preventDefault();
    removeFromCart(removeButton.dataset.id);
    return;
  }

  const retryButton = event.target.closest('#retryButton');
  if (retryButton) {
    initializeApp();
    return;
  }

  const checkoutButton = event.target.closest('#checkoutButton');
  if (checkoutButton) {
    alert('Checkout is a demo flow. Your cart is ready for a real payment integration.');
    return;
  }

  const categoryButton = event.target.closest('.filter-chip');
  if (categoryButton) {
    state.category = categoryButton.dataset.category;
    renderCatalog();
    return;
  }
}

function handleAppInput(event) {
  if (event.target && event.target.id === 'searchInput') {
    state.query = event.target.value;
    renderCatalog();
  }
}

function bindAppEvents() {
  if (!root) {
    return;
  }

  root.addEventListener('click', handleAppClick);
  root.addEventListener('input', handleAppInput);
}

function renderCurrentRoute() {
  setActiveNav();
  const { page, id } = parseRoute();
  const renderer = routes[page] || routes.notfound;
  renderer(id);
}

async function initializeApp() {
  updateCartCount();
  renderLoading();

  try {
    state.products = await fetchProducts();
    renderCurrentRoute();
  } catch (error) {
    renderError(error.message);
    const retryButton = document.getElementById('retryButton');
    if (retryButton) {
      retryButton.addEventListener('click', initializeApp);
    }
  }
}

window.addEventListener('hashchange', renderCurrentRoute);
window.addEventListener('DOMContentLoaded', () => {
  initDom();
  bindAppEvents();
  initializeApp();
});
