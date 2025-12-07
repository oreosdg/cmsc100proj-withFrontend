import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const OrderConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { product } = location.state || {}; // fallback

  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Redirect if product is undefined
  useEffect(() => {
    if (!product) {
      navigate("/shop/product-list");
    }
  }, [product, navigate]);

  if (!product) return <p>Redirecting to product list...</p>;

  const handleAddToCart = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch("http://localhost:5000/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          productId: product._id,
          quantity,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        setError(data.message || "Failed to add item to cart");
      } else {
        setSuccess(true);
      }
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="order-confirmation">
      <h2>Confirm your order</h2>
      <p>
        <strong>{product.productName}</strong>
      </p>
      <p>Price: ₱{product.productPrice}</p>

      <label>
        Quantity:
        <input
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
        />
      </label>

      <p>Total: ₱{product.productPrice * quantity}</p>

      <button onClick={handleAddToCart} disabled={loading}>
        {loading ? "Adding..." : "Add to Cart"}
      </button>

      {success && <p style={{ color: "green" }}>Added to cart successfully!</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
};

export default OrderConfirmation;