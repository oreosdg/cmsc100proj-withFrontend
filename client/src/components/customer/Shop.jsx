import React, { useContext } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import "./Shop.css";

const Shop = () => {
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);

  const logout = async () => {
    await fetch("http://localhost:5000/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    setUser(null);
    navigate("/login");
  };

  return (
    <div className="shop-container">
      <nav className="shop-navbar">
        <h2 className="shop-logo">Shop</h2>
        <ul className="shop-nav-links">
          <li>
            <Link to="/shop/profile">Profile</Link>
          </li>
          <li>
            <Link to="/shop/cart">Cart</Link>
          </li>
          <li>
            <Link to="/shop/product-list">Products</Link>
          </li>
        </ul>
        <button className="logout-btn" onClick={logout}>
          Logout
        </button>
      </nav>

      <main className="shop-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Shop;