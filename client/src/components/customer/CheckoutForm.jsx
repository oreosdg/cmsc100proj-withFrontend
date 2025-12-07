import React, { useEffect, useState } from "react";
import './CheckoutForm.css'

const CheckoutForm = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingIds, setProcessingIds] = useState([]);

  const fetchCart = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/cart", {
        method: "GET",
        credentials: "include",
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Failed to fetch cart");
      else setCart(data.data);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const checkoutItem = async (item) => {
    const productId = item.productId?._id || item.productId;
    setProcessingIds((prev) => [...prev, productId]);
    try {
      const res = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: [
            {
              productId,
              productName: item.productName,
              productPrice: item.productPrice,
              orderQuantity: item.quantity,
              itemTotal: item.itemTotal,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Checkout failed");
      else {
        await fetch(`http://localhost:5000/api/cart/${productId}`, { // remove item from cart
          method: "DELETE",
          credentials: "include",
        });
        fetchCart(); // refresh cart
      }
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setProcessingIds((prev) => prev.filter((id) => id !== productId));
    }
  };

  const checkoutAll = async () => {
    if (!cart || cart.items.length === 0) return;

    const items = cart.items.map((item) => ({
      productId: item.productId?._id || item.productId,
      productName: item.productName,
      productPrice: item.productPrice,
      orderQuantity: item.quantity,
      itemTotal: item.itemTotal,
    }));

    try {
      const res = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Checkout failed");
      else {
        await fetch("http://localhost:5000/api/cart", {// Clear entire cart
          method: "DELETE",
          credentials: "include",
        });
        fetchCart(); // refresh cart
      }
    } catch (err) {
      setError(err.message || "Something went wrong");
    }
  };

  if (loading) return <p>Loading checkout...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!cart || cart.items.length === 0) return <p>Your cart is empty.</p>;

  return (
    <div className="checkout">
      <h2>Checkout</h2>
      <ul>
        {cart.items.map((item) => {
          const id = item.productId?._id || item.productId;
          const name = item.productName || item.productId?.productName;
          const price = item.productPrice || item.productId?.productPrice;

          return (
            <li key={id}>
              <strong>{name}</strong> - ₱{price} x {item.quantity} = ₱
              {item.itemTotal}{" "}
              <button
                onClick={() => checkoutItem(item)}
                disabled={processingIds.includes(id)}
              >
                {processingIds.includes(id) ? "Processing..." : "Checkout Item"}
              </button>
            </li>
          );
        })}
      </ul>
      <button onClick={checkoutAll}>Checkout All</button>
    </div>
  );
};

export default CheckoutForm;