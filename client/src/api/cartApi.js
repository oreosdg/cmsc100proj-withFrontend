import { fetchClient } from './fetchClient';

export const getCart = () => fetchClient('/cart');
export const addToCart = (productId, quantity) =>
  fetchClient('/cart', {
    method: 'POST',
    body: JSON.stringify({ productId, quantity }),
  });
export const removeFromCart = (itemId) =>
  fetchClient(`/cart/${itemId}`, { method: 'DELETE' });
