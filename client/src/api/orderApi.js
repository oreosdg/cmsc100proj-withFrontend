import { fetchClient } from './fetchClient';

export const getOrders = () => fetchClient('/orders');
export const createOrder = (orderData) =>
  fetchClient('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
