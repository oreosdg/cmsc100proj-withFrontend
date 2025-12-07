import { fetchClient } from './fetchClient';

/** GET all users (admin only) */
export const getAllUsers = () => fetchClient('/admin/users');

/** GET all orders (admin only) */
export const getAllOrders = () => fetchClient('/admin/orders');

/** GET sales report (admin only) */
export const getSalesReport = () => fetchClient('/admin/sales');

/** GET dashboard stats (admin only) */
export const getDashboardStats = () => fetchClient('/admin/stats');
