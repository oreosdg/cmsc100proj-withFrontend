import { fetchClient } from './fetchClient';

export const getProducts = () => fetchClient('/products');
export const getProduct = (id) => fetchClient(`/products/${id}`);
export const createProduct = (data) =>
  fetchClient('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
