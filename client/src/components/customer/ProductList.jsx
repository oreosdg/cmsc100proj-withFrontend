import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ProductList.css";

const ProductList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/products", {
          method: "GET",
          credentials: "include",
        });
        const data = await res.json();

        if (!data.success) {
          setErrors([data.message || "Failed to fetch products"]);
        } else {
          setProducts(data.data);
        }
        setLoading(false);
      } catch (err) {
        setErrors(["An unexpected error occurred"]);
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  if (loading) return <p>Loading products...</p>;
  if (errors.length > 0)
    return (
      <ul>
        {errors.map((err, i) => (
          <li key={i}>{err}</li>
        ))}
      </ul>
    );

  return (
    <div className="product-list">
      {products.map((product) => (
        <div key={product._id} className="product-card">
          <h3>{product.productName}</h3>
          <p>{product.productDescription}</p>
          <p>Price: ₱{product.productPrice}</p>
          <button
            onClick={() =>
              navigate("/shop/order-confirm", { state: { product } })
            }
          >
            Order
          </button>
        </div>
      ))}
    </div>
  );
};

export default ProductList;