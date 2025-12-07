import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import Login from './components/auth/Login.jsx';
import Register from './components/auth/Register.jsx';

import Dashboard from './components/admin/Dashboard.jsx';
import InventoryManager from './components/admin/InventoryManager.jsx';
import CustomerManager from './components/admin/CustomerManager.jsx';
import OrderStatusManager from './components/admin/OrderStatusManager.jsx';

import Shop from './components/customer/Shop.jsx';
import UserProfile from './components/customer/UserProfile.jsx';
import CartCounter from './components/customer/CartCounter.jsx';
import ProductList from './components/customer/ProductList.jsx';
import OrderConfirmation from './components/customer/OrderConfirmation.jsx';
import CheckoutForm from './components/customer/CheckoutForm.jsx';

import AdminRoute from './routes/AdminRoute.jsx';
import CustomerRoute from './routes/CustomerRoute.jsx';

import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from "./context/CartContext.jsx";

// Define routes
const router = createBrowserRouter([
  {
    path: '/dashboard',
    element: (
      <AdminRoute>
        <Dashboard />
      </AdminRoute>
    ),
    children:[
      { path: 'product-list', element: <InventoryManager /> },
      { path: 'customer-list', element: <CustomerManager /> },
      { path: 'pending', element: <OrderStatusManager />}
    ]
  },
  {
    path: "/shop",
    element: (
      <CustomerRoute>
        <Shop />
      </CustomerRoute>
    ),
    children:[
      { path: 'profile', element: <UserProfile /> },
      { path: 'cart', element: <CartCounter /> },
      { path: 'product-list', element: <ProductList /> },
      { path: 'order-confirm', element: <OrderConfirmation /> },
      { path: 'checkout', element: <CheckoutForm /> },

    ]
  },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
]);

const root = ReactDOM.createRoot(document.getElementById('root'));


root.render(
  <React.StrictMode>
    <AuthProvider>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </AuthProvider>
  </React.StrictMode>
);