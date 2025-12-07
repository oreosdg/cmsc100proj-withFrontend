import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import './CartCounter.css'

const CartCounter = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const navigate = useNavigate();

  const fetchCart = async () => {
    setLoading(true);
    setError(null);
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

  const handleDeleteItem = async (productId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/cart/${productId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Failed to delete item");
      else setCart(data.data);
    } catch (err) {
      setError(err.message || "Something went wrong");
    }
  };

  const handleClearCart = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/cart", {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Failed to clear cart");
      else setCart(data.data);
    } catch (err) {
      setError(err.message || "Something went wrong");
    }
  };

  const handleUpdateQuantity = async (productId, quantity) => {
    if (quantity <= 0) return;
    setUpdatingItemId(productId);
    try {
      const res = await fetch(`http://localhost:5000/api/cart/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ quantity }),
      });
      const data = await res.json();
      if (!data.success) setError(data.message || "Failed to update item");
      else setCart(data.data);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setUpdatingItemId(null);
    }
  };

  if (loading) return <p>Loading cart...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!cart || cart.items.length === 0) return <p>Your cart is empty.</p>;

  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.items.reduce((sum, item) => sum + item.itemTotal, 0);

  return (
    <div className="cart-counter">
      <h3>My Cart ({totalItems} item{totalItems !== 1 ? "s" : ""})</h3>
      <ul>
        {cart.items.map((item) => {
          const id = item.productId?._id || item.productId;
          const name = item.productName || item.productId?.productName;
          const price = item.productPrice || item.productId?.productPrice;

          return (
          <li key={id}>
            <div className="item-left">
              <strong>{name}</strong>
            </div>

            <div className="item-center">
              ₱{price} x{" "}
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(e) => handleUpdateQuantity(id, Number(e.target.value))}
                disabled={updatingItemId === id}
              />
              =
            </div>

            <div className="item-right">₱{item.itemTotal}</div>

            <button
              onClick={() => handleDeleteItem(id)}
              disabled={updatingItemId === id}
            >
              Delete
            </button>
          </li>
          );
        })}
      </ul>
      <p>
        <strong>Total: ₱{totalPrice}</strong>
      </p>
      <button onClick={handleClearCart}>Clear Cart</button>
      <button onClick={() => navigate("/shop/checkout")}>Checkout</button>
    </div>
  );
};

export default CartCounter;