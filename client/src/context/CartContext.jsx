import React, { createContext, useState, useEffect } from "react";

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchCart = async () => {
        try {
        const res = await fetch("http://localhost:5000/api/cart", {
            method: "GET",
            credentials: "include",
        });
        const data = await res.json();
        if (data.success) setCart(data.data);
        } catch (err) {
        console.error("Failed to fetch cart:", err);
        } finally {
        setLoading(false);
        }
    };

    useEffect(() => {
        fetchCart();
    }, []);

    const addItemToCart = async (productId, quantity) => { // Add item to cart and refresh context
        try {
        const res = await fetch("http://localhost:5000/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ productId, quantity }),
        });
        const data = await res.json();
        if (data.success) {
            setCart(data.data); // update cart context
            return { success: true };
        }
        return { success: false, message: data.message };
        } catch (err) {
        return { success: false, message: err.message };
        }
    };

  return (
    <CartContext.Provider value={{ cart, loading, fetchCart, addItemToCart }}>
      {children}
    </CartContext.Provider>
  );
};