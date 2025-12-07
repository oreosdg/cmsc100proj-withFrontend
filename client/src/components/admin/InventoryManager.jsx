import React, { useEffect, useState } from "react";
import "./InventoryManager.css"; // import the CSS

const InventoryManager = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  const fetchProducts = async () => {
    setLoading(true);
    setErrors([]);
    try {
      const res = await fetch("http://localhost:5000/api/products", {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (!data.success) {
        setErrors([data.message]);
        setLoading(false);
        return;
      }

      setProducts(data.data);
      setLoading(false);
    } catch (error) {
      setErrors(["Failed to fetch products"]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return (
    <div className="inventory-wrapper">
      <h2>Inventory Manager</h2>

      {loading && <p className="inventory-loading">Loading products...</p>}
      {errors.length > 0 && (
        <ul className="inventory-errors">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}

      {products.length > 0 ? (
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Type</th>
              <th>Price</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id}>
                <td>{p.productName}</td>
                <td>{p.productDescription}</td>
                <td>{p.productType === 1 ? "Crops" : "Poultry"}</td>
                <td>{p.productPrice}</td>
                <td>{p.productQuantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        !loading && <p>No products found.</p>
      )}
    </div>
  );
};

export default InventoryManager;