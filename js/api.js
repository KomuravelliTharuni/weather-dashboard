const productsUrl = new URL('../products.json', import.meta.url);

export async function fetchProducts() {
  const response = await fetch(productsUrl);
  if (!response.ok) {
    throw new Error(`Unable to load products (${response.status})`);
  }

  return response.json();
}

export async function getProductById(id) {
  const products = await fetchProducts();
  return products.find((product) => product.id === id);
}
